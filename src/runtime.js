// All observers and listeners belong to one document or one scroll host.
const watch = fn => fn
const frame = fn => requestAnimationFrame(watch(fn))
const wait = ms=>new Promise(resolve=>setTimeout(resolve,ms))
const live = () => document.visibilityState!=='hidden'
const containsMatch=(node,selector)=>node.nodeType===1&&(node.matches(selector)||(node.childElementCount&&!!node.querySelector(selector)))
const hasMatch=(nodes,selector)=>Array.prototype.some.call(nodes,n=>containsMatch(n,selector))

class Reader {
  constructor(s){
    this.s=s
    this.abort=new AbortController()
    this.view=new Panel(this)
    this.answers=[]
    this.items=[]
    this.active=-1
    this.token=0
    this.observer=new MutationObserver(watch(list=>this.changed(list)))
    this.sizer=new ResizeObserver(watch(entries=>{
      if(entries.some(e=>e.target===s))this.requestLayout()
      this.schedule()
    }))
    this.sizer.observe(s)
    this.requestLayout()
  }
  resume(){
    if(this.observing)return
    this.observing=true
    this.abort=new AbortController()
    const listen=(event,fn)=>this.s.addEventListener(event,watch(fn),{passive:true,signal:this.abort.signal})
    listen('scroll',()=>{
      if(this.landed&&Math.abs(this.s.scrollTop-this.landed.y)>2)this.landed=null
      this.schedule()
    })
    for(const type of ['pointerdown','wheel','touchstart'])listen(type,()=>this.cancel())
    this.observer.observe(this.s,{childList:true,subtree:true,characterData:true,attributes:true,
      attributeFilter:['data-turn-key','data-final-response','data-response-update-thread']})
  }
  suspend(){
    this.observing=false
    this.abort.abort()
    this.observer.disconnect()
    cancelAnimationFrame(this.raf);this.raf=0
    clearTimeout(this.dirty);this.dirty=0
    for(const r of this.answers)this.sizer.unobserve(r)
    this.answers=[];this.items=[]
    this.current=this.chat=this.key=this.landed=null
    this.active=-1
  }
  requestLayout(){
    if(this.layoutFrame||this.dead||!live())return
    this.layoutFrame=frame(()=>{this.layoutFrame=0;if(!this.dead)this.view.layout()})
  }
  changed(list){
    if(!live()||this.dead||this.dirty)return
    for(const m of list){
      if(m.type==='characterData'){
        if(m.target.parentElement?.closest(HEADING)){this.invalidate();return}
        continue
      }
      if(m.type==='attributes'||m.target.closest?.(HEADING)||
        hasMatch(m.addedNodes,HEADING+','+RESPONSE)||hasMatch(m.removedNodes,HEADING+','+RESPONSE)){
        this.invalidate()
        return
      }
    }
  }
  invalidate(){
    if(this.dirty||this.dead)return
    this.dirty=setTimeout(watch(()=>{this.dirty=0;if(live())this.refresh()}),85)
  }
  schedule(){
    if(!this.observing||this.raf||!live()||this.dead||this.jumping)return
    this.raf=frame(()=>{this.raf=0;this.track()})
  }
  refresh(){
    if(this.dead||!this.observing)return
    clearTimeout(this.dirty);this.dirty=0
    const next=query(this.s,RESPONSE).filter(e=>e.closest(HOST)===this.s&&turnKey(e))
    const chat=chatId(this.s,next[0])
    if(chat&&this.chat&&chat!==this.chat){
      this.cancel()
      this.view.setLocked(false)
      this.view.hide()
      this.requestLayout()
      return
    }
    if(chat)this.chat=chat
    for(const r of this.answers)if(!next.includes(r))this.sizer.unobserve(r)
    for(const r of next)if(!this.answers.includes(r))this.sizer.observe(r)
    this.answers=next
    this.track(true)
  }
  track(force=false){
    if(this.dead||this.jumping||!live())return
    const s=this.s,view=this.view,b=rect(s)
    if(!b.height||!b.width)return
    if(this.lastLeft!==b.left||this.lastTop!==b.top){
      this.lastLeft=b.left;this.lastTop=b.top;this.requestLayout()
    }
    const line=b.top+Math.min(b.height*.32,Math.max(60,b.height-190))
    const anchor=this.landed
    const r=(view.locked||anchor)?this.answers.find(a=>turnKey(a)===this.key):readingAnswer(this.answers,line)
    if(!r&&anchor&&!view.locked){this.landed=null;return this.track(true)}
    if(!r&&view.locked){
      // Retain labels and turn key, never a detached virtual subtree.
      if(this.items.some(item=>item.node))this.items=this.items.map(({level,text})=>({level,text}))
      this.current=null
      view.mark(-1)
      return
    }
    const key=turnKey(r)
    if(force||r!==this.current||key!==this.key){
      const items=r?entries(r):[]
      const changed=key!==this.key||!sameHeadings(this.items,items)
      if(key!==this.key){
        this.landed=null
        view.collapsed.clear()
        view.tree.scrollTop=0
      }
      this.items=items
      this.key=key
      this.current=r
      this.active=-1
      view.describe(items.length)
      if(changed && view.open) {
        view.render()
      }
    }
    if(!view.open)return
    this.active=this.landed&&this.items[this.landed.i]?this.landed.i:positionOf(this.items,line)
    view.mark(this.active)
  }
  cancel(){
    if(!this.jumping)return
    this.token++
    this.jumping=false
    this.schedule()
  }
  async jump(i){
    const original=this.items[i],key=this.key,s=this.s,v=this.view,chat=this.chat
    if(!original||!key)return
    const snapshot=this.items.map(({level,text})=>({level,text}))
    const token=++this.token
    const valid=()=>{
      if(token!==this.token||this.dead||!s.isConnected||!live())return false
      const now=chatId(s)
      if(s.closest('[inert]')||(chat&&now&&chat!==now)){
        v.hide()
        return false
      }
      return true
    }
    const get=()=>query(s,RESPONSE).find(r=>turnKey(r)===key&&r.closest(HOST)===s)
    this.jumping=true
    const initial=s.scrollTop,limit=s.scrollHeight-s.clientHeight
    const scroll=top=>s.scrollTo({top:clamp(top,0,s.scrollHeight-s.clientHeight),behavior:'instant'})
    let moved=false
    try {
      if(!valid())return
      let response=get()
      if(!response){
        const rows=virtualRows(s),target=rowIndex(rows,key)
        if(target<0)throw Error('not loaded')
        v.message('locating')
        let low=0,high=limit
        for(let attempt=0;attempt<8&&valid()&&!response;attempt++){
          const range=coarsePosition(s,rows,target,low,high)
          low=range.low;high=range.high
          scroll(range.top);moved=true
          for(let poll=0;poll<5&&!response&&valid();poll++){await wait(55);response=get()}
        }
      }
      if(!valid())return
      if(!response)throw Error('missing')
      let h,selected=i
      const resolve=()=>{
        const el=get()
        if(!el)return
        const list=entries(el)
        if(original.node?.isConnected){
          selected=list.findIndex(item=>item.node===original.node)
        }else{
          if(!sameHeadings(snapshot,list))return
          selected=i
        }
        const item=list[selected]
        return item&&item.level===original.level&&item.text===original.text?item.node:null
      }
      for(let pass=0;pass<7&&valid();pass++){
        h=resolve()
        if(!h){
          if(pass===6)throw Error('mismatch')
          await wait(60);continue
        }
        const top=rect(h).top-rect(s).top
        const delta=top-54
        const next=clamp(s.scrollTop+delta,0,s.scrollHeight-s.clientHeight)
        if(Math.abs(s.scrollTop-next)<1)break
        scroll(next);moved=true
        await wait(pass===0?110:65)
      }
      if(!valid())return
      if(!h?.isConnected||resolve()!==h||rect(h).bottom<=rect(s).top||rect(h).top>=rect(s).bottom)throw Error('unreachable')
      v.message('')
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        this.flash?.cancel()
        this.flash=h.animate?.([{backgroundColor:'color-mix(in srgb, var(--color-text-accent, #488aff) 21%, transparent)'},{backgroundColor:'transparent'}],{duration:850})
        if(this.flash)this.flash.onfinish=()=>this.flash=null
      }
      this.landed={y:s.scrollTop,i:selected}
      if(!v.pinned)v.hide()
      else {this.active=selected;v.mark(selected)}
    }catch{
      if(valid()){
        if(moved)scroll(initial+s.scrollHeight-s.clientHeight-limit)
        v.message('changed')
      }
    }finally{
      if(token===this.token){
        this.jumping=false
        if(this.observing)this.refresh()
      }
    }
  }
  destroy(){
    this.dead=true
    this.cancel()
    this.abort.abort()
    this.sizer.disconnect();this.observer.disconnect()
    this.flash?.cancel()
    clearTimeout(this.dirty)
    cancelAnimationFrame(this.raf);cancelAnimationFrame(this.layoutFrame)
    this.view.destroy()
  }
}
function start(){
  let stopped=false,task=0
  const states=new Map(),retried=new WeakSet()
  const lifecycle=HOST+',.cm-editor,[data-editor-search-surface],'+PANE+','+TAB
  const readers=new Map(),abort=new AbortController(),known=new Set()
  const monitor=new ResizeObserver(watch(list=>{
    for(const {target:s} of list){
      if((s.clientWidth>0&&s.clientHeight>0)!==readers.has(s)){schedule();break}
    }
  }))
  const listen=(target,type,fn)=>target.addEventListener(type,watch(fn),{signal:abort.signal,capture:true})
  function sync(){
    task=0
    if(stopped||!document.body||!live())return
    const chats=query(document,HOST).filter(s=>!s.querySelector(HOST))
    const editors=query(document,EDITOR)
    const all=chats.concat(editors)
    const tabs=new Map(query(document,TAB).map(t=>[t.getAttribute('aria-controls'),t]))
    const targets=new Map()
    for(const s of editors){
      const pane=s.closest(PANE),tab=tabs.get(pane?.id)
      if(tab?.getAttribute('aria-selected')!=='true'||!s.clientWidth)continue
      const target=documentTarget(s,tab,pane)
      if(target)targets.set(s,target)
      else if(!retried.has(s)){retried.add(s);schedule()}
    }
    for(const s of known)if(!all.includes(s)){monitor.unobserve(s);known.delete(s)}
    for(const s of all)if(!known.has(s)){monitor.observe(s);known.add(s)}
    const hosts=chats.filter(s=>s.clientWidth>0&&s.clientHeight>0&&!s.closest('[inert]')).concat([...targets.keys()])
    for(const [s,r] of readers){
      const target=targets.get(s)
      if(!hosts.includes(s)||r.documentMode&&(!r.valid()||target?.cm!==r.cm||target.tab!==r.tab||target.pane!==r.pane)){
        r.destroy()
        readers.delete(s)
      }
    }
    for(const id of states.keys())if(!tabs.has(id))states.delete(id)
    for(const s of hosts){
      if(!readers.has(s))readers.set(s,targets.has(s)?new DocumentReader(s,targets.get(s),states):new Reader(s))
      else{const r=readers.get(s);if(r.observing)r.refresh();r.requestLayout()}
    }
  }
  function schedule(){
    if(!stopped&&!task&&live())task=setTimeout(watch(sync),70)
  }
  const observer=new MutationObserver(watch(list=>{
    if(task||!live())return
    for(const m of list){
      if(m.type==='attributes'){
        if(m.attributeName==='aria-pressed'&&!m.target.matches(SUMMARY_TOGGLE))continue
        if(m.target.closest?.(TITLE_ROW)){
          for(const r of readers.values())r.requestLayout()
        }
        if(m.attributeName==='aria-pressed')continue
        if(m.attributeName==='aria-selected'){
          if(m.target.matches(TAB)){schedule();break}
        }else if(containsMatch(m.target,lifecycle)){schedule();break}
        continue
      }
      if(m.target.closest?.(HOST+',.cm-editor'))continue
      if(hasMatch(m.addedNodes,lifecycle)||hasMatch(m.removedNodes,lifecycle)){schedule();break}
      // Header replacement can leave the original scroll pane untouched.
      // Layout is frame-coalesced and does not rescan answer text.
      if(m.target.closest?.(TITLE_ROW)||hasMatch(m.addedNodes,TITLE_ROW)||hasMatch(m.removedNodes,TITLE_ROW)){
        for(const r of readers.values())r.requestLayout()
      }
    }
  }))
  const localeObserver=new MutationObserver(watch(()=>{
    for(const r of readers.values())r.view.translate()
  }))
  function ready(){
    if(stopped)return
    localeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['inert','aria-selected','aria-controls','data-tab-id','aria-pressed']})
    sync()
  }
  if(document.body)ready()
  else listen(document,'DOMContentLoaded',ready)
  listen(document,'visibilitychange',()=>{
    if(live())schedule()
    else for(const r of readers.values()){r.cancel();if(!r.view.pinned)r.view.hide()}
  })
  listen(window,'resize',()=>{for(const r of readers.values())r.requestLayout()})
  listen(document,'pointerdown',e=>{
    for(const r of readers.values()){
      const v=r.view
      if(v.open&&!v.pinned&&!e.composedPath().includes(v.host))v.hide()
    }
  })
  listen(document,'keydown',e=>{
    if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key))
      for(const r of readers.values())r.cancel()
    if(e.key!=='Escape')return
    for(const r of readers.values()){
      const v=r.view
      if(v.open&&(e.composedPath().includes(v.host)||!v.pinned)){
        if(e.composedPath().includes(v.host)){e.stopPropagation();v.trigger.focus({preventScroll:true})}
        v.hide()
      }
    }
  })
  return ()=>{
    if(stopped)return
    stopped=true;abort.abort();observer.disconnect();localeObserver.disconnect();monitor.disconnect();known.clear();clearTimeout(task)
    for(const r of readers.values())r.destroy()
    readers.clear()
    states.clear()
  }
}
module.exports={start}
