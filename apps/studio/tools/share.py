"""Create a new browser-only archive from a fixed list of Studio assets."""
import argparse
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
FILES = ['index.html'] + ['web/' + name for name in (
    'style.css figures.css glyphs.js sample.js typesetting.js main.js research.js '
    'editor.js charts.js reading.js settings.js plot-vendor.js drawing.js recipes.js '
    'gallery.js composer.js events.js'
).split()]


def package(output):
    html = (ROOT / 'index.html').read_text(encoding='utf8')
    links = re.findall(r'(?:src|href)="([^"?]+)', html)
    if set(links) != set(FILES[1:]) or 'web/local.js' in html:
        raise ValueError('Check the browser-only asset list against index.html')
    data = {}
    for name in FILES:
        source = ROOT / name
        if source.resolve() != source or not source.is_file():
            raise ValueError(f'Build or check the asset {name}')
        data[name] = source.read_bytes()
    sample = json.loads(data['web/sample.js'].decode().removeprefix('const sample='))
    if (set(sample) != {'models', 'grids', 'title', 'topics', 'registry'}
            or len(sample['models']) != 6 or any(m['n'] != 480 for m in sample['models'])
            or len(sample['grids']) != 2
            or not all(g['synthetic'] and len(g['values']) == 800 for g in sample['grids'])):
        raise ValueError('Expected only the bundled synthetic examples')
    with zipfile.ZipFile(output, 'x', zipfile.ZIP_DEFLATED) as archive:
        for name, body in data.items():
            archive.writestr(name, body)
    with zipfile.ZipFile(output) as archive:
        if archive.testzip() or set(archive.namelist()) != set(FILES):
            raise ValueError('Archive verification failed')
    print(f'{len(data)} browser assets verified in {output}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='New ZIP file')
    package(parser.parse_args().output)
