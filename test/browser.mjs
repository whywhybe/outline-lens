// Detached two-pane fixture. No account, chat history or production profile is used.
import {createRequire} from 'node:module'
import {titlebar} from './titlebar.mjs'
import {checkSummary} from './summary.mjs'
import {loadScriptDescriptor} from '../../codex-script-loader/src/manifest.mjs'
import {wrapScript} from '../../codex-script-loader/src/injection.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'msedge',headless:true})
const descriptor=await loadScriptDescriptor('dist/local.outline-lens')
const source=wrapScript(descriptor)
try{
  await checkSummary(browser,source)
  console.log('PASS Summary: shared toolbar, resizing, pin, lock, jump and missing chat action')
  const page=await browser.newPage({viewport:{width:1720,height:1440}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent(`<style>html{color-scheme:light}body{margin:0;display:flex;padding-top:82px}section{width:50%;height:calc(100vh - 82px);overflow:auto}p{height:180px} h2{font-size:20px}</style>${titlebar(2)}<section data-app-action-timeline-scroll></section><section data-app-action-timeline-scroll data-work-side-chat></section>`)
  await page.evaluate(()=>{
    const blocks=Array.from({length:140},(_,i)=>'<h'+(1+i%5)+'>'+(i===22||i===77?'同名小节':i+' 很长很长的标题'.repeat(12))+'</h'+(1+i%5)+'><p>内容</p>').join('')
    for(const [i,s] of [...document.querySelectorAll('section')].entries())
      s.innerHTML='<div data-turn-key="a"><div data-response-update-thread="abc" data-final-response><h4 class="sr-only">role</h4><pre><h2>code</h2></pre>'+blocks+'</div></div><div data-turn-key="b"><div data-response-update-thread="abc" data-final-response><h2>第二篇</h2><p style="height:1500px"></p></div></div>'
  })
  await page.evaluate(source)
  await page.waitForTimeout(250)
  const main=page.locator('[data-outline-lens="main"]'), side=page.locator('[data-outline-lens="side"]')
  const handles=()=>page.locator('[data-outline-lens]').count()
  const scroll=()=>page.evaluate(()=>Array.from(document.querySelectorAll('section'),e=>e.scrollTop))
  assert.equal(await handles(),2)
  const checkToolbar=async()=>{
    const results=await page.evaluate(()=>[...document.querySelectorAll('.slot')].map((slot,i)=>{
      const group=slot.querySelector('[data-control-group]'),name=slot.querySelector('.chat-name')
      const host=group.firstElementChild
      const b=host.shadowRoot.querySelector('.trigger').getBoundingClientRect()
      const r=slot.getBoundingClientRect(),s=document.querySelectorAll('section')[i].getBoundingClientRect()
      return host.dataset.outlineLens===(i?'side':'main')&&name.scrollWidth>name.clientWidth&&
        b.top>=r.top&&b.bottom<=r.bottom&&b.bottom<s.top&&s.top===82&&
        b.left>=name.getBoundingClientRect().right&&b.right<=r.right&&
        document.elementFromPoint(b.x+14,b.y+14)===host&&
        [...group.querySelectorAll('button')].every(btn=>{
          const q=btn.getBoundingClientRect()
          return q.left>=b.right&&q.right<=r.right&&document.elementFromPoint(q.x+14,q.y+14)===btn
        })
    }))
    assert.deepEqual(results,[true,true])
  }
  for(const width of [1720,1400,902,898,790,540,1720]){
    await page.setViewportSize({width,height:1440})
    await page.waitForTimeout(120)
    await checkToolbar()
  }
  await side.locator('.trigger').click()
  await side.locator('.pin').click()
  await page.evaluate(()=>{
    const old=document.querySelector('[data-app-shell-header-slot] [data-control-group]')
    window.replacement=old.cloneNode(true)
    window.replacement.querySelector('[data-outline-lens]').remove()
    old.remove()
    const decoy=document.createElement('div')
    decoy.style.cssText='position:fixed;right:6px;top:43px'
    decoy.append(window.replacement)
    document.body.append(decoy)
  })
  await page.waitForTimeout(160)
  assert.equal(await handles(),1)
  assert.equal(await main.count(),1)
  await page.evaluate(()=>document.querySelector('[data-app-shell-header-slot]').append(window.replacement))
  await page.waitForTimeout(160)
  assert.equal(await side.locator('.panel').isVisible(),false)
  await checkToolbar()
  await side.locator('.trigger').click()
  await side.locator('.pin').click()
  await side.locator('.pin').press('Home')
  await page.keyboard.press('Escape')
  assert.ok(await side.locator('.trigger').evaluate(t=>t.getRootNode().activeElement===t))
  await side.locator('.trigger').click()
  await side.locator('.trigger').click()
  assert.equal(await side.locator('.panel').isVisible(),false)
  for(const view of [main,side]){
    const trigger=view.locator('.trigger')
    assert.equal(await trigger.textContent(),'')
    const r=await trigger.boundingBox()
    assert.deepEqual([r.width,r.height],[28,28])
    assert.equal((await trigger.locator('svg').boundingBox()).width,16)
  }
  await main.locator('.trigger').hover()
  await page.waitForTimeout(350)
  assert.equal(await main.locator('.row').count(),140)
  const tree=main.locator('.tree'),panel=main.locator('.panel')
  const size=await panel.boundingBox()
  assert.ok(size.y===86 && size.height<=416 && size.width<=264 && size.x+size.width<860)
  assert.ok(await tree.evaluate(t=>t.scrollHeight>t.clientHeight))
  assert.equal(await panel.evaluate(e=>getComputedStyle(e).backdropFilter),'none')
  const light=await panel.evaluate(e=>getComputedStyle(e).backgroundColor)
  await page.mouse.move(200,700)
  await page.waitForTimeout(410)
  assert.equal(await panel.isVisible(),false)
  await main.locator('.trigger').click()
  await main.locator('.pin').click()
  // Capture the intermediate frame seen on a real split-view resize, when
  // the main chat slides left before the new pane widths are committed.
  for(const left of [-596,0]){
    await page.evaluate(left=>{
      for(const e of [document.querySelector('section'),document.querySelector('.slot')])
        e.style.transform=left?'translateX('+left+'px)':''
      window.dispatchEvent(new Event('resize'))
    },left)
    await page.waitForTimeout(140)
    const r=await panel.boundingBox()
    assert.ok(r&&r.x>=0&&r.x+r.width<=860+left)
    assert.equal(await main.locator('.pin').getAttribute('aria-pressed'),'true')
    assert.equal(await handles(),2)
  }
  await page.evaluate(()=>document.documentElement.style.colorScheme='dark')
  const dark=await panel.evaluate(e=>getComputedStyle(e).backgroundColor)
  assert.notEqual(light,dark)
  await main.locator('button.fold').first().click()
  assert.equal(await main.locator('.row').nth(1).isVisible(),false)
  await main.locator('.lock').click()
  await main.locator('button.fold').first().focus()
  const locale=lang=>page.evaluate(x=>document.documentElement.lang=x,lang)
  for(const lang of ['zh-CN','en-US','zh','en']){
    await locale(lang)
    const zh=lang.startsWith('zh')
    assert.equal(await side.locator('.trigger').getAttribute('title'),zh?'回答目录':'Outline')
    assert.equal(await main.locator('.pin').getAttribute('title'),zh?'取消固定':'Unpin panel')
    assert.equal(await main.locator('.lock').getAttribute('aria-label'),zh?'跟随阅读位置':'Follow reading position')
    assert.equal(await main.locator('.close').getAttribute('title'),zh?'关闭目录':'Close outline')
    assert.equal(await main.locator('.trigger').getAttribute('title'),zh?'回答目录 · 140 个标题':'Outline · 140 headings')
    assert.ok((await main.locator('button.fold').first().getAttribute('title')).startsWith(zh?'折叠或展开 ':'Collapse or expand '))
    assert.equal(await main.locator('.row').nth(1).isVisible(),false)
    assert.ok(await main.locator('button.fold').first().evaluate(e=>e.getRootNode().activeElement===e))
  }
  await main.locator('.lock').click()
  await main.locator('button.fold').first().click()
  await main.locator('.name').nth(77).click()
  await page.waitForTimeout(350)
  const [left,right]=await scroll()
  assert.ok(left>12000&&right===0)
  assert.equal(await main.locator('[data-current]').getAttribute('data-i'),'77')
  await side.locator('.trigger').click()
  await side.locator('.name').nth(22).click()
  await page.waitForTimeout(400)
  assert.equal(await side.locator('.panel').isVisible(),false)
  assert.equal((await scroll())[0],left)
  assert.ok((await scroll())[1]>3400)
  assert.equal(await panel.isVisible(),true)
  // Same DOM, new heading while the answer streams.
  await page.evaluate(()=>document.querySelector('[data-final-response]').insertAdjacentHTML('beforeend','<h6>流式新增</h6>'))
  await page.waitForTimeout(180)
  assert.equal(await main.locator('.row').count(),141)
  await main.locator('.lock').click()
  await page.evaluate(()=>document.querySelector('section').scrollTop=9999999)
  await page.waitForTimeout(140)
  assert.equal(await main.locator('.row').count(),141)
  await main.locator('.lock').click()
  assert.equal(await main.locator('.name').first().textContent(),'第二篇')
  await page.evaluate(()=>document.querySelectorAll('section')[1].inert=true)
  await page.waitForTimeout(230)
  assert.equal(await handles(),1,'inert chats must release the panel')
  await page.evaluate(()=>document.querySelectorAll('section')[1].inert=false)
  await page.waitForTimeout(230)
  assert.equal(await handles(),2)
  await page.evaluate(()=>document.querySelectorAll('section')[1].style.display='none')
  await page.waitForTimeout(250)
  assert.equal(await handles(),1)
  await page.evaluate(()=>document.querySelectorAll('section')[1].style.display='')
  await page.waitForTimeout(250)
  assert.equal(await handles(),2)
  await page.setViewportSize({width:790,height:740})
  await page.waitForTimeout(180)
  assert.ok((await panel.boundingBox()).x+(await panel.boundingBox()).width<395)
  await page.evaluate(()=>document.querySelectorAll('[data-final-response]').forEach(r=>r.dataset.responseUpdateThread='changed'))
  await page.waitForTimeout(160)
  assert.equal(await panel.isVisible(),false)
  await page.evaluate(source)
  assert.equal(await handles(),2)
  await page.evaluate(wrapScript(descriptor,{force:true}))
  await page.waitForTimeout(180)
  assert.equal(await handles(),2)
  await page.evaluate(()=>{const reg=window.__codexScriptLoader.scripts;let p=reg['local.outline-lens'];p.stop();p.stop();delete reg['local.outline-lens']})
  await page.waitForTimeout(100)
  assert.equal(await handles(),0)
  // Model virtualized turns. Only the currently mounted answer has a DOM node.
  await page.setContent(titlebar(1)+'<style>body{margin:0;padding-top:82px}section{overflow:auto;height:610px}article{position:relative;height:10800px}div[data-virtualized-turn]{position:absolute;width:100%;height:3600px}h2{margin:0;height:650px}</style><section data-app-action-timeline-scroll><article></article></section>')
  await page.evaluate(()=>{
    const s=document.querySelector('section')
    const rows=['a','b','c'].map(turnKey=>({turnKey,conversationId:'test',turn:{items:[{
      type:'assistant-message',completed:true,phase:'final_answer',get content(){throw Error('unexpected cached body read')}
    }]}}))
    function update(){
      const index=Math.floor(s.scrollTop/3600)
      if(s.dataset.visible===String(index))return
      s.dataset.visible=String(index)
      const v=document.createElement('div')
      v.dataset.virtualizedTurn=''
      v.style.top=(index*3600)+'px'
      v.__reactFiber$fixture={memoizedProps:{rows}}
      v.innerHTML='<div data-turn-key="'+rows[index].turnKey+'"><div data-final-response><h2>同名</h2><h2>小节</h2><h2>同名</h2></div></div>'
      s.firstElementChild.replaceChildren(v)
    }
    update()
    s.addEventListener('scroll',update)
  })
  await page.evaluate(source)
  await main.locator('.trigger').click()
  await main.locator('.pin').click()
  await main.locator('.lock').click()
  await page.evaluate(()=>document.querySelector('section').scrollTop=9000)
  await page.waitForTimeout(190)
  assert.equal(await page.locator('[data-turn-key="a"]').count(),0)
  await main.locator('.name').nth(2).click()
  await page.waitForTimeout(600)
  assert.equal(await page.locator('[data-turn-key="a"]').count(),1)
  assert.ok(Math.abs((await scroll())[0]-1246)<2)
  assert.equal(await main.locator('[data-current]').getAttribute('data-i'),'2')
  // Insert before the selected duplicate synchronously, before the observer's debounce.
  await page.evaluate(()=>{
    const r=document.querySelector('[data-final-response]')
    r.children[1].textContent='同名'
  })
  await page.waitForTimeout(170)
  await page.evaluate(()=>{
    const r=document.querySelector('[data-final-response]')
    r.insertAdjacentHTML('afterbegin','<h2>新标题</h2>')
    document.querySelector('[data-outline-lens]').shadowRoot.querySelectorAll('.name')[2].click()
  })
  await page.waitForTimeout(470)
  assert.ok(Math.abs((await scroll())[0]-1896)<2,'keep the originally selected heading node')
  assert.equal(await main.locator('[data-current]').getAttribute('data-i'),'3')
  await page.evaluate(()=>{
    document.querySelector('[data-final-response]').insertAdjacentHTML('beforeend','<h2><img alt="架构示意"></h2><h2><img alt=""></h2>')
  })
  await page.waitForTimeout(170)
  assert.equal(await main.locator('.name').count(),5)
  assert.equal(await main.locator('.name').last().textContent(),'架构示意')
  // The same key and same text at the old index are insufficient after a remount.
  await page.evaluate(()=>{
    const s=document.querySelector('section')
    s.scrollTop=0
    const r=s.querySelector('[data-final-response]')
    const copy=r.cloneNode(true)
    copy.firstElementChild.textContent='另一个标题'
    r.replaceWith(copy)
    document.querySelector('[data-outline-lens]').shadowRoot.querySelectorAll('.name')[3].click()
  })
  await page.waitForTimeout(490)
  assert.equal((await scroll())[0],0)
  assert.equal(await main.locator('.notice').isVisible(),true)
  await locale('zh-CN')
  assert.equal(await main.locator('.notice').textContent(),'位置已变化，请重新选择标题')
  await locale('en')
  assert.equal(await main.locator('.notice').textContent(),'The location changed. Select the heading again.')
  assert.equal(await main.locator('.name').first().textContent(),'另一个标题')
  await page.evaluate(()=>{
    const s=document.querySelector('section')
    s.scrollTop=0
    document.querySelector('[data-virtualized-turn]').__reactFiber$fixture.memoizedProps.rows[0].conversationId='different-thread'
    document.querySelector('[data-outline-lens]').shadowRoot.querySelectorAll('.name')[3].click()
  })
  await page.waitForTimeout(260)
  assert.equal((await scroll())[0],0,'an old panel cannot scroll a new conversation')
  assert.equal(await main.locator('.panel').isVisible(),false)
  await page.evaluate(()=>window.__codexScriptLoader.scripts['local.outline-lens'].stop())
  assert.equal(await handles(),0)
  assert.deepEqual(errors,[])
  console.log('PASS Edge: theme, hover, 140 headings, sizing, folding, duplicate ordinal, jumps, panel isolation, live append, lock, switch, resize, reload and teardown', {light,dark,size})
}finally{await browser.close()}
