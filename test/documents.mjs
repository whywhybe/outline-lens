// Simulated CodeMirror geometry with a full document but just one mounted line.
// Exercise the packaged script through Loader in an isolated Edge page.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {loadScriptDescriptor} from '../../codex-script-loader/src/manifest.mjs'
import {wrapScript} from '../../codex-script-loader/src/injection.mjs'
import {titlebar} from './titlebar.mjs'
import {instrument,measure,heap,delta} from './metrics.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const desc=await loadScriptDescriptor('dist/local.outline-lens')
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'msedge',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1500,height:940}})
  page.setDefaultTimeout(3000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const session=await page.context().newCDPSession(page)
  const send=(method,params)=>session.send(method,params)
  await send('Performance.enable',{timeDomain:'threadTicks'})
  await page.setContent(titlebar(2)+'<style>body{margin:0;padding-top:82px;display:flex}main,aside{width:50%;height:850px}main,.cm-editor,[data-work-side-chat]{overflow:auto;height:800px}</style><main data-app-action-timeline-scroll></main><aside></aside>')
  await page.evaluate(()=>{
    document.documentElement.lang='en-US'
    const bar=document.querySelector('[data-app-shell-header-slot]'),side=document.querySelector('aside')
    const keys=['file','other','web','pdf','text','side','big']
    for(const key of keys){
      const tab=document.createElement('button')
      tab.setAttribute('role','tab')
      tab.setAttribute('aria-controls',key)
      tab.textContent=key
      bar.prepend(tab)
    }
    const file='# Title\n\n## Same\n\n'+'text\n'.repeat(100)+'### Child\n\n## Same\n'+'line\n'.repeat(120)
    const large=Array.from({length:1000},(_,i)=>('## Part '+i+'\n').padEnd(1023,'x')+'\n').join('')+'a'.repeat(24576)
    let parses=0
    window.parses=()=>parses
    class Editor {
      static scrollIntoView(from){return {from}}
      constructor(dom,text){
        this.dom=this.scrollDOM=dom
        this.state={selection:17}
        this.set(text)
      }
      set(text){
        this.src=text
        this.state.doc={toString(){parses++;return text},length:text.length}
        this.offsets=[0,...Array.from(text.matchAll(/\n/g),m=>m.index+1)]
        this.dom.firstChild.style.height=this.offsets.length*24+'px'
        this.dom.firstChild.textContent='rendered line '+text.length
      }
      get documentTop(){return this.dom.getBoundingClientRect().top-this.dom.scrollTop}
      lineBlockAtHeight(y){return {from:this.offsets[Math.floor(y/24)]||0}}
      coordsAtPos(from){return {top:this.documentTop+this.offsets.indexOf(from)*24}}
      dispatch({effects}){
        this.last=effects.from
        this.dom.scrollTop=this.offsets.indexOf(this.last)*24-36
      }
    }
    window.showFile=key=>{
      document.querySelectorAll('[role=tab]').forEach(t=>t.setAttribute('aria-selected',String(t.textContent===key)))
      side.id=key
      side.setAttribute('role','tabpanel')
      if(key==='side'){side.innerHTML='<div data-app-action-timeline-scroll data-work-side-chat></div>';return}
      if(['web','pdf'].includes(key)){side.innerHTML='<h1>Ignore me</h1>';return}
      side.innerHTML='<div style="height:49px"></div><div data-editor-search-surface><div class="cm-editor"><div></div></div></div>'
      const dom=side.querySelector('.cm-editor')
      const cm=window.cm=new Editor(dom,key==='big'?large:key==='other'?'# Independent':file)
      dom.__reactFiber$mock={memoizedState:{memoizedState:{current:{editorView:cm,filePath:key,fileKind:key==='text'?'text':'markdown'}}}}
    }
    showFile('file')
  })
  const view=page.locator('[data-outline-lens=document]'),icon=view.locator('.trigger')
  const rows=view.locator('.name'),panel=view.locator('.panel')
  const switchTo=async name=>{await page.evaluate(k=>showFile(k),name);await page.waitForTimeout(145)}
  const inject=async()=>{await page.evaluate(wrapScript({...desc,source:instrument(desc.source)}));await page.waitForTimeout(330)}
  const stop=async()=>page.evaluate(()=>{const r=window.__codexScriptLoader.scripts;r['local.outline-lens'].stop();delete r['local.outline-lens']})
  await inject()
  assert.equal(await page.evaluate(()=>parses()),0)
  assert.equal(await icon.getAttribute('title'),'Document outline')
  assert.ok(await view.evaluate(h=>{
    const b=h.shadowRoot.querySelector('.trigger').getBoundingClientRect()
    return h.closest('[data-app-shell-header-slot]')&&b.y>=36&&b.bottom<=82&&document.elementFromPoint(b.x+14,b.y+14)===h
  }))
  await icon.click()
  assert.deepEqual(await rows.allTextContents(),['Title','Same','Child','Same'])
  assert.equal(await view.locator('.lock').count(),0)
  await view.locator('.pin').click()
  await rows.last().click()
  await page.waitForTimeout(200)
  assert.ok(await page.evaluate(()=>cm.last===cm.src.lastIndexOf('## Same')&&cm.dom.scrollTop>1000&&cm.state.selection===17&&document.querySelector('main').scrollTop===0))
  await view.locator('button.fold').last().click()
  await switchTo('other')
  assert.equal(await panel.isVisible(),false)
  await icon.click()
  assert.deepEqual(await rows.allTextContents(),['Independent'])
  for(const k of ['web','text','pdf','side']){
    await switchTo(k)
    assert.equal(await view.count(),0)
    assert.equal(await page.locator('[data-outline-lens=side]').count(),Number(k==='side'))
  }
  await switchTo('file')
  assert.equal(await panel.isVisible(),true)
  assert.equal(await rows.nth(2).isVisible(),false)
  await page.evaluate(()=>document.documentElement.lang='zh-CN')
  assert.equal(await panel.getAttribute('aria-label'),'文档目录')
  await page.evaluate(()=>{cm.set('## Added\n'+cm.src);document.querySelector('[data-outline-lens=document]').shadowRoot.querySelector('.name').click()})
  await page.waitForTimeout(200)
  assert.equal(await page.evaluate(()=>cm.last),undefined)
  assert.equal(await rows.count(),5)
  await page.evaluate(()=>cm.set('## Changed'))
  await page.waitForTimeout(250)
  assert.deepEqual(await rows.allTextContents(),['Changed'])
  await page.evaluate(()=>cm.set('No headings'))
  await page.waitForTimeout(230)
  assert.equal(await view.locator('.empty').textContent(),'当前文档暂无标题')
  await switchTo('text')
  await page.evaluate(()=>document.querySelector('[aria-controls=file]').remove())
  await page.waitForTimeout(160)
  await page.evaluate(()=>{
    const t=document.createElement('button')
    t.setAttribute('role','tab')
    t.setAttribute('aria-controls','file')
    t.textContent='file'
    document.querySelector('[data-app-shell-header-slot]').prepend(t)
  })
  await switchTo('file')
  assert.equal(await view.count(),1)
  assert.equal(await panel.isVisible(),false,'closing a tab must release its pin')
  await stop()
  assert.equal(await page.locator('[data-outline-lens]').count(),0)
  const size=async()=>{await page.waitForTimeout(310);return heap(send)}
  const open=()=>page.evaluate(()=>{
    const sh=document.querySelector('[data-outline-lens=document]').shadowRoot
    const t=performance.now()
    sh.querySelector('.trigger').click()
    sh.querySelector('.pin').click()
    sh.querySelector('.panel').getBoundingClientRect()
    return performance.now()-t
  })
  for(const key of ['file','big']){
    await switchTo(key)
    const base=await size(),off=await measure(send,3200)
    await inject()
    await size()
    const idle=await measure(send,4200)
    const first=await open(),used=delta(await size(),base)
    assert.equal(await rows.count(),key==='big'?1000:4)
    const pinned=await measure(send,4200)
    const perf=await page.evaluate(async()=>{
      const m=window.__codexScriptLoader.scripts['local.outline-lens'].meter
      const tick=()=>new Promise(r=>requestAnimationFrame(r)),times=[],n=parses()
      for(let i=0;i<120;i++){
        m.reset()
        cm.dom.scrollTop=cm.dom.scrollHeight*(.46-.45*Math.cos(.04*i))
        cm.dom.firstChild.textContent=String(i)
        await tick();await tick()
        times.push(m.ms)
      }
      return {p95:times.sort((a,b)=>a-b)[113],extra:parses()-n,active:document.querySelector('[data-outline-lens=document]').shadowRoot.querySelector('[data-current]')?.dataset.i}
    })
    console.log({key,first,used,off,idle,pinned,perf})
    assert.ok(used<=(key==='file'?5:10)&&perf.p95<=4&&perf.extra===0&&Number(perf.active)>0)
    if(key==='file')assert.ok(first<=100)
    assert.equal(await view.locator('.lock').count(),0)
    assert.ok(delta(idle.thread,off.thread)<=.5&&delta(pinned.thread,off.thread)<=.5)
    if(key==='file'){
      const cycle=async n=>{
        for(let i=0;i<n;i++)await switchTo(i%2?'file':'web')
        assert.equal(await panel.isVisible(),true)
      }
      await cycle(6)
      const warm=await size()
      await cycle(100)
      const growth=delta(await size(),warm)
      console.log({growth})
      assert.ok(growth<=1)
    }
    await stop()
  }
  assert.deepEqual(errors,[])
  console.log('PASS file, duplicate, edits, tabs, pin, isolated scroll, language, cleanup and budgets')
}finally{await browser.close()}
