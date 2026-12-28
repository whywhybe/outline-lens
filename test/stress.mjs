import {instrument,measure,heap,delta} from './metrics.mjs'
import {titlebar} from './titlebar.mjs'
import {createRequire} from 'node:module'
import {loadScriptDescriptor} from '../../codex-script-loader/src/manifest.mjs'
import {wrapScript} from '../../codex-script-loader/src/injection.mjs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const desc=await loadScriptDescriptor('dist/local.outline-lens')
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'msedge',headless:true})
const results=[]
try{
  const page=await browser.newPage({viewport:{width:1720,height:1440}})
  const session=await page.context().newCDPSession(page)
  const send=(name,params)=>session.send(name,params)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await send('Performance.enable',{timeDomain:'threadTicks'})
  const elapse=async()=>{await page.waitForTimeout(240);return heap(send)}
  const fold=async(open=true)=>page.evaluate(open=>{
    for(const h of document.querySelectorAll('[data-outline-lens]')){
      const sh=h.shadowRoot
      if(open){sh.querySelector('.trigger').click();sh.querySelector('.pin').click()}
      else sh.querySelector('button.close').click()
    }
  },open)
  const sequence=async count=>page.evaluate(async count=>{
    const roots=[...document.querySelectorAll('section')]
    const meter=window.__codexScriptLoader?.scripts['local.outline-lens']?.meter
    const samples=[]
    const frame=()=>new Promise(r=>requestAnimationFrame(r))
    const start=performance.now()
    for(let i=0;i<count;i++){
      meter?.reset()
      roots.forEach((r,j)=>{r.scrollTop=(r.scrollHeight-r.clientHeight)*.47*(1-Math.cos(i*.034+j*.3))})
      await frame()
      await frame()
      if(meter)samples.push(meter.ms)
    }
    const elapsed=performance.now()-start
    const changes=document.querySelectorAll('[data-outline-lens]')
    const active=Array.from(changes,e=>e.shadowRoot.querySelector('[data-current]')?.dataset.i)
    return {elapsed,active,samples}
  },count)
  const cycle=async n=>page.evaluate(async n=>{
    const views=Array.from(document.querySelectorAll('[data-outline-lens]'),e=>e.shadowRoot)
    for(let i=0;i<n;i++){
      for(const v of views)v.querySelector('.trigger').click()
      await new Promise(r=>requestAnimationFrame(r))
      for(const v of views)v.querySelector('.close').click()
      await new Promise(r=>requestAnimationFrame(r))
    }
  },n)
  for(const [chats,heads] of [[1,30],[2,140]]){
    await page.setContent('<style>body{margin:0;display:flex;padding-top:82px}section{flex:1;min-width:0;height:1358px;overflow:auto}p{height:340px}</style>'+Array.from({length:chats},(_,i)=>'<section data-app-action-timeline-scroll '+(i?'data-work-side-chat':'')+'><div data-turn-key="test"><div data-final-response>'+Array.from({length:heads},(_,j)=>'<h'+(j%3+1)+'>问题 '+j+'</h'+(j%3+1)+'><p>一段内容</p>').join('')+'</div></div></section>').join(''))
    await page.evaluate(html=>document.body.insertAdjacentHTML('afterbegin',html),titlebar(chats))
    await sequence(10)
    const off=await measure(send,3200),base=await elapse()
    await page.evaluate(wrapScript({...desc,source:instrument(desc.source)}))
    const closed=await elapse()
    const idle=await measure(send,4200)
    await fold()
    const opened=await elapse()
    const pinned=await measure(send,4200)
    const n=150
    const {samples,elapsed,active}=await sequence(n)
    samples.sort((a,b)=>a-b)
    const p95=samples[Math.ceil(n*.95)-1]
    const mean=samples.reduce((a,b)=>a+b)/n
    await fold(false)
    await cycle(8)
    const warm=await elapse()
    await cycle(50)
    const after=await elapse()
    const detached=await send('Memory.getDOMCounters')
    await cycle(50)
    const final=await elapse(),endDom=await send('Memory.getDOMCounters')
    await page.evaluate(()=>{const reg=globalThis.__codexScriptLoader.scripts;reg['local.outline-lens'].stop();delete reg['local.outline-lens']})
    const remaining=await elapse()
    const result={chats,heads,off,idle,pinned,idleDelta:delta(idle.thread,off.thread),pinnedDelta:delta(pinned.thread,off.thread),
      heap:{base,closed,opened,warm,after,final,remaining},openDelta:delta(opened,base),growth:delta(final,warm),detached,endDom,
      n,elapsed:Math.round(elapsed),mean:+mean.toFixed(3),p95:+p95.toFixed(3),peak:+samples.at(-1).toFixed(3),active}
    console.log(JSON.stringify(result))
    results.push(result)
  }
  assert.deepEqual(errors,[])
  for(const r of results){
    assert.ok(r.p95<=4&&r.active.length===r.chats&&r.active.every(a=>Number(a)>0))
    assert.ok(r.idleDelta<=.5&&r.pinnedDelta<=.5)
    assert.ok(r.openDelta<=5&&r.growth<=.5)
    assert.ok(r.endDom.jsEventListeners<=r.detached.jsEventListeners+1)
  }
}finally{await browser.close()}
