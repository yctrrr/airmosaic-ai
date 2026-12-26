"""Exercise only the public sample and the isolated --test service on loopback."""
import os
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
from xml.etree import ElementTree as ET
import json,struct
here=Path(__file__).resolve().parent
demo=(here.parent/'tools/monthly-error.plot.js').read_text(encoding='utf8')
calls=[]
class Service(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_POST(self):
        assert self.path=='/v1/chat/completions'
        body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        assert '制图助手' in body['messages'][0]['content']
        q=body['messages'][1]['content']
        assert 'random_forest' in q and 'month' in q and '比较两模型' in q
        assert len(q)<3500 and 'workspaces' not in q
        calls.append(q)
        result={'choices':[{'message':{'content':'```js\n'+demo+'\n```'}}]}
        self.send_response(200);self.end_headers()
        self.wfile.write(json.dumps(result).encode('utf8'))

def verify(pg):
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.set_default_timeout(6500)
    pg.on('dialog',lambda d:d.accept())
    def click(key):pg.locator('[data-do="'+key+'"]').first.click()
    def until(expr):
        for _ in range(140):
            if pg.evaluate(expr):return
            pg.wait_for_timeout(50)
        raise AssertionError((expr,pg.locator('#inside').inner_text()[-380:]))
    def wait():until("saved&&!busy")
    def preview():until("document.querySelector('#drawPreview svg')&&!document.querySelector('[data-do=draw-save]').disabled")
    def close():pg.locator('dialog header [data-do=close]').first.click()
    for project in ('air','gdp'):
        pg.goto(os.environ['STUDIO_PREVIEW_URL']+'#'+project+'/results')
        pg.wait_for_selector('.project.active[data-value='+project+']')
        for w in [360,390,720,800,1050,1280,1440]:
            pg.set_viewport_size(dict(width=w,height=875))
            for i in range(3):
                pg.locator('.film button').nth(i).click()
                pg.wait_for_selector('#figure')
                assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), (project,w,i)
                assert pg.locator('.film .picked').inner_text()==pg.locator('.figureName h2').inner_text()
                assert pg.locator('.thumbnail svg').count()==3
        click('draw-full');pg.wait_for_selector('dialog.expanded svg');close()
        click('draw-new');preview()
        keys=pg.evaluate('Object.keys(tableChoices())')
        for key in keys:
            pg.select_option('#drawSource',key);preview()
            for example in pg.evaluate('chooseExample(desk.source)'):
                click('draw-examples');pg.click('[data-do=draw-example][data-value='+example+']');preview()
                assert not pg.locator('#drawError').is_visible()
        close()
    print('PASS all six charts, seven viewport sizes, enlargement and seven runnable templates')
    pg.goto(os.environ['STUDIO_PREVIEW_URL']+'#air/results')
    pg.wait_for_selector('.project.active[data-value=air]')
    click('draw-new');preview()
    pg.fill('#drawRequest','比较两模型')
    click('draw-ask')
    pg.wait_for_selector('#drawCode')
    pg.fill('#drawCode',demo);click('draw-run');preview()
    assert pg.locator('.showPlot circle').count()==26
    pg.fill('#drawTitle','PM2.5 模型误差');click('draw-save');wait()
    assert pg.locator('.film button').count()==4
    click('chart-export')
    with pg.expect_download() as dl:click('svg')
    tree=ET.parse(dl.value.path())
    ns='{http://www.w3.org/2000/svg}'
    assert any(x.text=='2.5' for x in tree.iter(ns+'tspan'))
    assert sum(1 for x in tree.iter(ns+'circle'))==26
    click('chart-export')
    with pg.expect_download() as dl:click('draw-png')
    img=dl.value.path().read_bytes()
    assert img[:4]==b'\x89PNG' and struct.unpack('!I',img[16:20])[0]==2640
    click('chart-export')
    with pg.expect_download() as dl:click('draw-download')
    assert dl.value.path().read_text(encoding='utf8').strip()==demo.strip()
    pg.reload()
    pg.wait_for_selector('.film')
    pg.locator('.film button').last.click();pg.wait_for_selector('#figure circle')
    assert pg.locator('#figure circle').count()==26
    click('draw-edit');preview()
    pg.fill('#drawTitle','重绘 PM2.5');click('draw-update');wait()
    assert pg.locator('.film button').count()==4 and '重绘' in pg.inner_text('.figureName')
    print('PASS script execution, save/reopen/update, full subscript, SVG, 3x PNG and source download')
    click('draw-new');preview()
    pg.set_input_files('#dataInput',{'name':'data.csv','mimeType':'text/csv','buffer':'region,rate,mass\n"A,B",7,10\nC,9,11\n'.encode()})
    until("desk.source==='csv'");preview()
    pg.locator('#codePanel summary').click()
    def run(code):
        pg.fill('#drawCode',code)
        click('draw-run')
    for code in ['fetch("abc")','while(true){}','Plot.plot({title:"",marks:[Plot.dot(rows,{x:"rate"})]})','Plot.plot({title:"X",marks:[Plot.dot(rows,{x:"rate",fill:"url(abc)"})]})']:
        run(code)
        pg.wait_for_selector('#drawError',timeout=8500)
        assert pg.is_disabled('[data-do=draw-save]')
    run('const data=rows.map(d=>({...d,total:d.rate*d.mass}));Plot.plot({title:"地区总量",marks:[Plot.barY(data,{x:"region",y:"total",title:d=>String(d.total)})]})')
    preview()
    assert pg.locator('.showPlot [data-tip]').evaluate_all('items=>items.map(x=>x.dataset.tip)')==['70','99']
    click('draw-save');wait()
    click('draw-data')
    assert 'A,B' in pg.inner_text('#inside');close()
    print('PASS CSV with quoted commas, new derived column, sandbox isolation, timeout, missing title and unsafe paint refusal')
    pg.goto(os.environ['STUDIO_TEST_URL']+'#air/results')
    pg.wait_for_selector('#figure');wait()
    assert 'test-projects' in pg.evaluate('base')
    pg.evaluate("async url=>{for(const p of preferences.profiles)await settingsRequest('remove',{id:p.id,revision:p.revision});await settingsRequest('save',{name:'绘图测试',kind:'chat',address:url,model:'plot-fixture',key:'',activate:true})}",f'http://127.0.0.1:{stub.server_port}/v1')
    assert pg.evaluate("connection().kind")== 'chat'
    click('draw-new');preview()
    pg.fill('#drawRequest','比较两模型并标注最大 RMSE 月份')
    click('draw-ask')
    pg.wait_for_selector('#drawConfirm')
    assert not calls
    click('draw-send')
    pg.wait_for_selector('.showPlot circle:nth-of-type(12)')
    preview()
    assert len(calls)==1 and pg.locator('.showPlot circle').count()==26
    click('draw-save');wait()
    path=Path(pg.evaluate('base'))
    f=json.loads((path/'result/charts.json').read_text(encoding='utf8'))[-1]
    assert (path/f['scriptFile']).read_text(encoding='utf8')==demo.strip()
    assert f['request'].startswith('比较两模型')
    circles=pg.locator('#figure circle').evaluate_all("items=>items.map(x=>[x.getAttribute('cx'),x.getAttribute('cy')])")
    other=[[n.attrib['cx'],n.attrib['cy']] for n in ET.parse(Path(os.environ['AIRMOSAIC_STUDIO_TEST_ROOT'])/'monthly.svg').iter(ns+'circle')]
    assert circles==other and len(other)==26
    pg.evaluate("async()=>{for(const p of preferences.profiles)await settingsRequest('remove',{id:p.id,revision:p.revision});await settingsRequest('select',{id:'desktop'})}")
    click('draw-new');preview()
    pg.fill('#drawRequest','比较两模型');click('draw-ask');click('draw-send')
    pg.wait_for_selector('[data-do=draw-poll]')
    job=pg.evaluate('desk.task')
    assert (path/'review/requests'/(job['task']+'.json')).exists()
    answer={k:job[k] for k in ('task','project','target','scope')}
    answer.update(reply=demo,suggestion='')
    (path/'review/replies'/(job['task']+'.json')).write_text(json.dumps(answer),encoding='utf8')
    click('draw-poll');preview()
    assert pg.locator('.showPlot circle').count()==26
    close()
    print('PASS confirmed request to mock chat API, returned script auto-preview, disk script, desktop handoff and exact 26-point CLI/browser match')
    assert not errors,errors

stub=ThreadingHTTPServer(('127.0.0.1',0),Service)
Thread(target=stub.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        verify(b.new_page(viewport={'width':1440,'height':900}))
        b.close()
finally:stub.shutdown();stub.server_close()
