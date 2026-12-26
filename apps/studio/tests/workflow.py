"""Local UI regression on isolated projects only. No Codex invocation."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, parse_qs
import json,uuid
root=Path(os.environ['AIRMOSAIC_STUDIO_TEST_ROOT'])
work=root/'test-projects'
assert work.resolve()==work and (work/'0003_gridded_gdp').exists()
review=work/'0003_gridded_gdp'/'review'
def until(pg,expr):
    for _ in range(125):
        if pg.evaluate(expr):return
        pg.wait_for_timeout(40)
    raise AssertionError(expr)
def test(pg):
    def click(action,v=None,where=''):
        if not where and action in ['template','doc','apply','drop-chart']:where='dialog[open]'
        pg.locator(where+' [data-do="'+action+'"]'+('' if v is None else '[data-value="'+str(v)+'"]')).first.click()
    def at(selector):return pg.locator(selector)
    def wait():until(pg,'saved && !busy')
    def go(view):click('page',view)
    problems=[]
    pg.on('pageerror',lambda x:problems.append(str(x)))
    pg.on('dialog',lambda d:d.accept())
    pg.set_default_timeout(4500)
    pg.goto(os.environ['STUDIO_TEST_URL']+'#gdp/goals')
    pg.wait_for_selector('#text')
    until(pg,'preferences.cli===true')
    pg.evaluate("async()=>{await settingsRequest('select',{id:'desktop'})}")
    assert at('.project').count()==2 and at('.steps button').count()==5
    click('stage',0)
    at('#text').fill(str(uuid.uuid4()))
    click('draft');wait()
    click('stage',4)
    assert at('#text').get_attribute('readonly') is not None
    click('stage',0)
    label='测试话题-'+uuid.uuid4().hex[:6]
    at('#text').fill(label)
    click('agent',where='#top')
    at('#ask').fill('本步如何核对？')
    click('compose')
    url=at('.openApp').get_attribute('href')
    params=parse_qs(urlparse(url).query)
    assert url.startswith('codex://new?') and label not in url and 'test-projects' in params['path'][0]
    job=pg.evaluate('activeJob')
    assert job['task'] in params['prompt'][0]
    fname=job['task']+'.json'
    pending=json.loads((review/'requests'/fname).read_text(encoding='utf-8'))
    assert pending==job and pending['plan']['content'][0]==label
    reply={k:job[k] for k in ['task','target','project','scope']}
    reply.update(reply='测试回复',suggestion='',project='air')
    target=review/'replies'/fname
    target.write_text(json.dumps(reply),encoding='utf-8')
    click('poll')
    pg.wait_for_selector('#dialogAlert')
    assert '不匹配' in at('#dialogAlert').inner_text()
    reply['project']='gdp';target.write_text(json.dumps(reply),encoding='utf-8')
    pg.wait_for_selector('[data-do=confirm]',timeout=7400)
    assert '测试回复' in at('.sideCard').inner_text()
    click('confirm')
    print('PASS desktop prompt, handoff file, mismatch rejection, automatic reply and explicit confirmation')
    pg.evaluate("async()=>{await settingsRequest('select',{id:'cli'})}")
    for n in range(1,5):
        until(pg,f"stage==={n} && saved && !busy")
        at('#text').fill(label+str(n))
        click('agent',where='#top')
        at('#ask').fill('请检查这一步 '+str(n))
        if n==1:
            pg.route('**/agent/plan',lambda route:route.fulfill(json={**{k:route.request.post_data_json[k] for k in ['task','target','project','scope']},'reply':'模拟回复','suggestion':''}))
            click('compose');click('send')
        else:
            at('#inside summary').last.click()
            at('#answer').fill('人工转录测试')
            click('record')
        click('confirm')
        wait()
    pg.wait_for_selector('#board')
    wait()
    assert pg.evaluate('doneCount()')==5
    click('flow-menu');click('template')
    pg.wait_for_selector('.node')
    assert at('.node').count()==5
    at('.nodeText').first.click()
    at('#nodeName').fill('新的研究步骤')
    at('#inputs').fill('输入数据')
    at('#related').select_option('data/sources.json')
    click('apply')
    pg.wait_for_selector('.node')
    assert '新的研究步骤' in at('.nodeText').first.inner_text()
    print('PASS five-stage progression, simulated CLI, manual answers, file association and node edit')
    def drag(a,x,y):
        r=a.bounding_box()
        pg.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);pg.mouse.down()
        pg.mouse.move(x,y,steps=10);pg.mouse.up();pg.wait_for_timeout(140)
    def center(a):
        r=a.bounding_box();return (r['x']+r['width']/2,r['y']+r['height']/2)
    first=at('.nodeText').first
    x,y=center(first);drag(first,x+20,y-15)
    assert center(first)[0]>x+10
    drag(at('.out').first,*center(at('.in').nth(1)))
    assert at('.edge').count()==5
    drag(at('.out').last,*center(at('.in').first))
    assert at('.edge').count()==5
    click('undo');pg.wait_for_timeout(80);assert at('.edge').count()==4
    click('redo');pg.wait_for_timeout(80);assert at('.edge').count()==5
    click('layout');click('fit');click('bind');click('bound');wait()
    assert pg.evaluate('graph().binding===matches(4)')
    click('flow-menu')
    with pg.expect_download() as dl:click('export-flow')
    f=dl.value.path()
    assert len(json.loads(f.read_text())['steps'])==5
    at('#flowFile').set_input_files(f)
    pg.wait_for_selector('.node')
    print('PASS move, connect, no cycle, undo, redo, layout, goal binding, graph roundtrip')
    go('results')
    assert at('[data-tip]').count()==800
    at('#year').select_option('2022')
    assert '2022' in at('.foot .filelink').inner_text()
    click('chart-export')
    with pg.expect_download() as dl:click('svg')
    assert 'XGBoost' in dl.value.path().read_text(encoding='utf-8')
    click('new-chart')
    at('#figTitle').fill('自定义图')
    at('#sourceKind').select_option('custom');at('#raw').fill('一,0\n二,10\n三,20')
    click('store-chart');wait()
    assert at('[data-tip]').count()==3
    click('question');at('#body').fill('研究者问题');click('post')
    click('respond');at('#body').fill('研究者回答');click('post')
    assert '研究者回答' in at('.timeline').inner_text()
    click('locate')
    assert '自定义图' in at('.chart h2').inner_text()
    click('edit-chart');click('drop-chart')
    print('PASS GDP map, SVG, custom charts and linked Q&A')
    click('files','script');click('source-script')
    until(pg,'document.getElementById("dialogTitle").textContent==="run_gdp.R"')
    click('close')
    click('project','air')
    until(pg,'project==="air"&&!busy')
    assert '合成站点样本' in at('.chart .hint').inner_text() and '480' in at('.chart .hint').inner_text()
    go('flow');pg.wait_for_selector('#board')
    if pg.locator('#page [data-do=template]').count():click('template',where='#page')
    pg.wait_for_selector('.nodeText')
    pg.wait_for_selector('.nodeText')
    at('.nodeText').first.click()
    click('doc')
    pg.wait_for_selector('#inside .document')
    assert len(at('#inside .document').inner_text())>30
    click('close')
    go('goals')
    click('project','gdp')
    until(pg,'project==="gdp"&&!busy')
    click('stage',0);at('#text').fill('更改话题');click('draft');wait()
    assert pg.evaluate('doneCount()')==0 and pg.evaluate('db.study[4]')==label+'4'
    assert (review.parent/'study'/'topic.md').read_text(encoding='utf-8')=='更改话题'
    assert (review.parent/'.history').is_dir()
    print('PASS script and Method preview, project isolation, downstream recheck and backups')
    alt=pg.context.new_page();alt.goto(pg.url);alt.wait_for_selector('#text')
    at('#text').fill('已保存的版本');click('draft');wait()
    alt.fill('#text','过期的版本');alt.click('[data-do=draft]')
    until(alt,'!saved && document.getElementById("sync").textContent.includes("未保存")')
    assert (review.parent/'study'/'topic.md').read_text(encoding='utf-8')=='已保存的版本'
    assert pg.evaluate("fetch('/disk/file',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'gdp',file:'../package.json'})}).then(r=>r.status)") == 404
    assert not problems,problems
    print('PASS concurrent edit conflict, traversal blocked, no page errors')
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch();test(b.new_context(viewport={'width':1440,'height':900}).new_page());b.close()
