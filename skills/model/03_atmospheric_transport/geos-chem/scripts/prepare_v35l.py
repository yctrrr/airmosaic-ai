"""Prepare a version-selected adjoint chemistry-component source in a fresh directory.

Plan by default; --execute applies the reviewed patch to a copy, never upstream.
This does not compile, download inputs, submit jobs or validate the science.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
import shutil
import subprocess
import sys

from gc_paths import bounded_links, digest, sandbox_root, save_new, within

RESOURCES = Path(__file__).resolve().parents[1] / 'templates/adjoint_v35l'
FACTORY_RESOURCES = RESOURCES.with_name('adjoint_v35l_factory_gemm')


def normalized_hash(path):
    return hashlib.sha256(Path(path).read_bytes().replace(b'\r\n', b'\n')).hexdigest()


def profile_members(code, manifest):
    records=[]
    for entry in manifest['changed_files']:
        rel = Path(entry['path'])
        if rel.is_absolute() or '..' in rel.parts:
            raise ValueError('invalid_profile_member')
        target = code / rel
        if not target.is_file() or target.is_symlink():
            raise ValueError('profile_source_member_missing:' + entry['path'])
        records.append({'path':entry['path'],'sha256':normalized_hash(target)})
    return records


def apply_patch(output, patch, members):
    for entry in members:
        path = output / entry['path']
        path.write_bytes(path.read_bytes().replace(b'\r\n', b'\n'))
    command = ['git', '-C', str(output), 'apply']
    content = patch.read_bytes().replace(b'\r\n', b'\n')
    subprocess.run([*command, '--check', '-'], input=content, check=True, timeout=30)
    subprocess.run([*command, '-'], input=content, check=True, timeout=30)


def prepare(root, source, output, execute=False, model_version='v35l',
            profile='chemistry-component'):
    root = sandbox_root(root)
    source = within(root, source, must_exist=True)
    output = within(root, output)
    if output.exists():
        raise ValueError('fresh_profile_directory_required')
    bounded_links(root, source)
    if not isinstance(model_version,str) or not re.fullmatch(r'v\d+[a-z]?',model_version):
        raise ValueError('adjoint_model_version_number_required')
    if profile not in ('chemistry-component', 'factory-gemm'):
        raise ValueError('unsupported_v35l_profile')
    if profile == 'factory-gemm' and model_version != 'v35l':
        raise ValueError('factory_gemm_profile_requires_v35l')
    manifest = json.loads((RESOURCES / 'profile-manifest.json').read_text())
    patch = RESOURCES / 'chemistry-component.patch'
    deps = RESOURCES / 'module-dependencies.mk'
    if digest(patch) != manifest['patch_sha256'] or digest(deps) != manifest['dependencies_sha256']:
        raise ValueError('profile_resource_hash_mismatch')
    before=profile_members(source / 'code', manifest)
    extensions = []
    if profile == 'factory-gemm':
        for name in ('factory-hooks.patch', 'aerosol-feedback.patch'):
            artifact = FACTORY_RESOURCES / name
            paths = re.findall(rb'^--- a/([^\r\n]+)', artifact.read_bytes(), re.M)
            if not paths:
                raise ValueError('factory_gemm_patch_has_no_members:' + name)
            members = {'changed_files': [{'path': path.decode('ascii')} for path in paths]}
            extensions.append((artifact, members, profile_members(source / 'code', members)))
    from build_classic import source_identity
    result = {'mode': 'plan_only', 'model_version': model_version,'source_identity':source_identity(source),
              'profile': manifest['profile'], 'changed_files': len(manifest['changed_files']),
              'patch_applicability':'checked_on_fresh_copy_at_execution',
              'model_executed': False, 'scientific_acceptance': False}
    if extensions:
        result['profile'] += '+factory-gemm'
        result['factory_gemm_patches'] = [
            {'name': artifact.name, 'sha256': digest(artifact), 'source_files_before': files}
            for artifact, _, files in extensions]
    if not execute:
        return result
    if (source/'.git').exists():
        from build_classic import verify_checkout
        verify_checkout(root, source)
    output.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(source / 'code', output)
    apply_patch(output, patch, manifest['changed_files'])
    after=profile_members(output, manifest)
    output_deps = output / 'airmosaic_module_dependencies.mk'
    shutil.copyfile(deps, output_deps)
    if extensions:
        for (artifact, members, _), receipt in zip(extensions, result['factory_gemm_patches']):
            apply_patch(output, artifact, members['changed_files'])
            receipt['source_files_after'] = profile_members(output, members)
        with output_deps.open('a', encoding='ascii', newline='\n') as stream:
            stream.write('\n# Factory GEMM feedback module dependencies\n'
                         'aerosol_mod.o: gckpp_adj_Global.o logical_adj_mod.o\n'
                         'calcrate.o fast_j.o physproc.o: aerosol_mod.o\n')
    reference_match=all(b['sha256']==entry['before_sha256'] and c['sha256']==entry['after_sha256']
                        for b,c,entry in zip(before,after,manifest['changed_files']))
    result.update(mode='prepared',patch_applicability='passed',source_files_before=before,source_files_after=after,
                  reference_model_version=manifest['model_version'],reference_file_hashes_match=reference_match,
                  patch_sha256=digest(patch), dependencies_sha256=digest(output_deps))
    save_new(output / 'profile-receipt.json', result)
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ('root', 'source', 'output'):
        p.add_argument('--' + name, required=True)
    p.add_argument('--execute', action='store_true')
    p.add_argument('--version', default='v35l',help='Selected model version; bundled patch was tested with v35l')
    p.add_argument('--profile', choices=('chemistry-component', 'factory-gemm'), default='chemistry-component')
    a = p.parse_args()
    try:
        print(json.dumps(prepare(a.root, a.source, a.output, a.execute, a.version, a.profile)))
        return 0
    except Exception as exc:
        print(json.dumps({'status': 'failed', 'error_type': type(exc).__name__, 'error': str(exc)}))
        return 1


if __name__ == '__main__':
    sys.exit(main())
