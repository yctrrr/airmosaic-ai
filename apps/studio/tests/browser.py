"""Run the browser checks in one disposable, synthetic workspace."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def check(folder):
    env = dict(os.environ, AIRMOSAIC_STUDIO_TEST_ROOT=str(folder), AIRMOSAIC_STUDIO_PORT='0')
    servers = []
    try:
        for key, option in [('STUDIO_TEST_URL', '--codex'), ('STUDIO_PREVIEW_URL', '--showcase')]:
            server = subprocess.Popen(
                ['node', 'server/serve.mjs', '--test', option], cwd=ROOT, env=env,
                stdout=subprocess.PIPE, text=True,
            )
            servers.append(server)
            url = server.stdout.readline().strip()
            if not re.fullmatch(r'http://127\.0\.0\.1:[0-9]+/', url):
                raise RuntimeError('Isolated local service failed to start')
            env[key] = url

        def run(*args):
            subprocess.run([sys.executable, '-X', 'utf8', *args], cwd=ROOT,
                           env=env, check=True, timeout=155)

        run('tools/share.py', folder / 'sample.zip')
        run('tools/draw.py', '--dataset', 'months', '--script', 'tools/monthly-error.plot.js',
            '--out', folder / 'monthly.svg')
        # Provider checks also verify the milestones created by the workflow exercise.
        for exercise in ('workflow', 'providers', 'plots'):
            run(f'tests/{exercise}.py')
    finally:
        for server in servers:
            server.terminate()
            server.wait(timeout=10)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='studio-browser-') as temporary:
        check(Path(temporary).resolve())
