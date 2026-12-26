"""Render an AirMosaic Plot script without starting a server or accessing an AI service."""
from pathlib import Path
import argparse
import json
import sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--script',type=Path,required=True,help='JavaScript plot script')
    sources=ap.add_mutually_exclusive_group(required=True)
    sources.add_argument('--data',type=Path,help='CSV or TSV file with column names (UTF-8)')
    sources.add_argument('--dataset',choices=['models','months','grid2022','grid2023'],help='Built-in sample or the specified project results')
    ap.add_argument('--project',type=Path,help='Explicit Studio project containing the result directory')
    ap.add_argument('--out',type=Path,required=True,help='New .svg or .png file')
    ap.add_argument('--title',help='Override the script title')
    ap.add_argument('--note',help='Optional source caption')
    args=ap.parse_args()
    if args.project and args.data:ap.error('--project requires --dataset')
    if args.out.suffix.lower() not in ('.svg','.png') or args.out.exists():ap.error('Choose a new SVG or PNG output path')
    if args.script.stat().st_size>120000 or args.data and args.data.stat().st_size>540000:ap.error('Input is too large')
    key=args.dataset or 'csv'
    project='gdp' if key.startswith('grid') else 'air'
    payload=None
    if args.project:
        folder=args.project/'result'
        def read(name):return json.loads((folder/name).read_text(encoding='utf-8-sig'))
        payload={'models':read('model_metrics.json'),'caption':'本机项目评价'} if project=='air' else {'grids':[read('grid_'+key[4:]+'.json')]}
    args_js=dict(key=key,project=project,local=payload,code=args.script.read_text(encoding='utf-8-sig'),
                 raw=args.data.read_text(encoding='utf-8-sig') if args.data else None,filename=args.data.name if args.data else None,
                 title=args.title,note=args.note)
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        pg=browser.new_page(viewport={'width':1360,'height':920},device_scale_factor=3)
        pg.route('**/*',lambda route:route.abort())
        pg.set_content('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>body{margin:0}svg{display:block;max-width:none}</style><body><dialog id="dialog"></dialog><div id="render"></div></body></html>')
        # Only trusted application components enter the page. The user's script is data for QuickJS.
        for name in ['sample','typesetting','main','charts','plot-vendor','drawing','recipes','gallery']:
            pg.add_script_tag(path=str(root/'web'/(name+'.js')))
        result=pg.evaluate("""async args=>{
          project=args.project;payload=args.local||sample
          if(args.local)window.workspace={local:true}
          const input={source:args.key,raw:args.raw,filename:args.filename}
          const rows=sourceTable(args.key,args.raw)
          const spec=await runDrawing(args.code,rows)
          const title=args.title||spec.title
          const container=document.getElementById('render')
          container.innerHTML=drawSpec({...spec,title})
          typography.apply(container)
          const svg=withTitle(container.firstElementChild,title,args.note||sourceCaption(input))
          container.innerHTML=svg
          return {svg,title,count:rows.length}
        }""",args_js)
        image=result['svg'].encode('utf-8') if args.out.suffix.lower()=='.svg' else pg.locator('#render>svg').screenshot()
        browser.close()
    with args.out.open('xb') as fp: fp.write(image)
    print(result['title'],result['count'],'rows',args.out)

if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(errors='replace')
    main()
