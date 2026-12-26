"""UI and loopback fixtures. No real model calls or credentials."""
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import json,secrets
from playwright.sync_api import sync_playwright
root=Path(os.environ['AIRMOSAIC_STUDIO_TEST_ROOT'])
token=secrets.token_urlsafe(20)
calls=[]
class Service(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_POST(self):
        data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        if self.headers.get('Authorization')!='Bearer '+token:
            self.send_error(401)
            return
        answer='## 核对意见\n**建议**\n- 问题已收到\n- 核对年份\n\n| 年份 | 数值 |\n|---|---|\n| 2023 | 11 |'
        if self.path=='/v1/responses':
            assert data['store'] is False
            q=data['input']
            body={'output':[{'type':'message','content':[{'type':'output_text','text':answer}]}]}
        elif self.path=='/v1/chat/completions':
            q=data['messages'][-1]['content']
            assert data['stream']==False
            body={'choices':[{'message':{'content':answer}}]}
        elif self.path=='/v1/chat-messages':
            q=data['query']
            assert data['response_mode']=='blocking' and 'model' not in data
            body={'answer':answer}
        else:
            self.send_error(404);return
        assert 'responseSchema' not in q and token not in q
        calls.append((self.path,'如何核对' in q))
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())
def verify(pg,url):
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('dialog',lambda d:d.accept())
    pg.set_default_timeout(6000)
    def wait(expr):
        for _ in range(210):
            if pg.evaluate(expr):return
            pg.wait_for_timeout(40)
        raise AssertionError(expr)
    def button(action,v=None):
        pg.locator('[data-do="'+action+'"]'+('' if v is None else '[data-value="'+v+'"]')).first.click()
    def element(s):return pg.locator(s)
    def close():element('#dialog header [data-do=close]').click()
    pg.goto(os.environ['STUDIO_TEST_URL']+'#air/goals')
    pg.wait_for_selector('#text')
    wait("preferences.cli && !busy")
    pg.evaluate("async()=>{for(const p of preferences.profiles)await settingsRequest('remove',{id:p.id,revision:p.revision});await settingsRequest('select',{id:'cli'})}")
    for k in ['chat','responses','dify']:
        button('settings')
        button('connection-new')
        element('#serviceName').fill('本地核对 '+k)
        element('#providerKind').select_option(k)
        element('#endpoint').fill(url)
        if k!='dify':element('#modelName').fill('fixture')
        element('#serviceKey').fill(token)
        if k=='chat' and os.name=='nt':element('#rememberKey').check()
        button('connection-check')
        pg.wait_for_selector('.provider.using')
        wait('!busy')
        assert '测试通过' in element('#dialogAlert').inner_text()
        close()
        pg.reload()
        pg.wait_for_selector('#text')
        assert pg.evaluate("connection().kind")==k
        assert pg.evaluate("preferences.selected.gdp==='cli'")
        assert token not in pg.evaluate('JSON.stringify(preferences)') and token not in (root/'mock-profile/connections.json').read_text(encoding='utf8')
        pg.locator('#top [data-do=agent]').click()
        pg.fill('#ask','如何核对研究范围？')
        pg.locator('#inside summary').first.click()
        assert not any(t in pg.inner_text('#inside') for t in ['Codex','responseSchema','{"','JSON'])
        button('compose');button('send')
        wait('!busy && !document.querySelector("dialog").open')
        assert '核对年份' in pg.inner_text('.sideCard') and element('.sideCard table').count()
        assert element('.sideCard h4').count() and token not in pg.evaluate("JSON.stringify(db)")
        print('PASS',k,'connection test, project choice, end-to-end send and formatted return')
    assert len(calls)==6 and all(calls[i][1]==(i%2==1) for i in range(len(calls)))
    result=pg.evaluate("""async()=>{
      const check=async action=>{try{await action();return false}catch{return true}}
      const p=connection()
      const blocked=await check(()=>workspace.configure('save',{...p,address:'https://example.org/v1',project}))
      const refused=await check(()=>workspace.configure('save',{...p,address:'http://example.org',project}))
      return [blocked,refused]
    }""")
    assert result==[True,True]
    with pg.expect_download() as d:button('export')
    raw=d.value.path().read_text(encoding='utf8')
    assert token not in raw and url not in raw and 'envelope' not in raw and 'Authorization' not in raw
    print('PASS isolated secrets, no key or connection in project/export, unsafe address edits refused')
    button('page','review');button('tab','events')
    assert '准备核对任务' not in pg.inner_text('.timeline') and '移动步骤' not in pg.inner_text('.timeline')
    button('file','review/record.json')
    pg.wait_for_selector('.readingList')
    assert 'JSON' not in pg.inner_text('#inside') and '准备核对任务' not in pg.inner_text('#inside')
    close()
    button('project','gdp');wait("project==='gdp' && !busy")
    button('tab','events')
    assert '确认研究话题' in pg.inner_text('.timeline') and '修改研究话题' not in pg.inner_text('.timeline')
    button('page','results')
    pg.locator('.chart .filelink').click()
    pg.wait_for_selector('.document table')
    assert element('.document tbody tr').count()==800
    close()
    pg.locator('#top [data-do=agent]').click()
    pg.locator('#inside summary').first.click()
    assert '人均 GDP' in pg.inner_text('#inside') and 'JSON' not in pg.inner_text('#inside')
    assert '元/人' in pg.evaluate('readablePrompt(planFor(contextFor(),"问题"))')
    close()
    pg.evaluate("async()=>{for(const p of preferences.profiles)await settingsRequest('remove',{id:p.id,revision:p.revision})}")
    assert not errors, errors
    print('PASS key milestones only, file previews, 800 grid records, no page errors')
if __name__=='__main__':
    stub=ThreadingHTTPServer(('127.0.0.1',0),Service)
    Thread(target=stub.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch()
            verify(b.new_page(viewport={'width':1440,'height':900}),f'http://127.0.0.1:{stub.server_port}/v1')
            b.close()
    finally:
        stub.shutdown();stub.server_close()
