// The file pane uses a virtualized CodeMirror editor. Read its live document,
// including unsaved changes, without installing editor extensions or reading files.
const EDITOR='[data-editor-search-surface] .cm-editor'
const TAB='[role=tab][aria-controls]'
const PANE='[role=tabpanel]'
function editorController(dom){
  // Codex currently keeps the controller in a React hook on a parent component.
  // Bound the lookup and verify the exact view. Never keep a fiber reference.
  const seen=new Set()
  function check(ref){
    if(ref?.editorView?.dom===dom)return ref
    if(ref?.current?.editorView?.dom===dom)return ref.current
  }
  for(let n=dom,d=0;n&&d<8;d++,n=n.parentElement){
    const key=Object.keys(n).find(k=>k.startsWith('__reactFiber$'))
    for(let f=key&&n[key],i=0;f&&i<24&&!seen.has(f);f=f.return,i++){
      seen.add(f)
      for(let hook=f.memoizedState,j=0;hook&&j<120;hook=hook.next,j++){
        const value=hook.memoizedState
        const direct=check(value)||check(hook.baseState)
        if(direct)return direct
        if(Array.isArray(value))for(const ref of value.slice(0,32)){
          const nested=check(ref)
          if(nested)return nested
        }
      }
    }
  }
}
function fileKey(controller){
  return controller.hostId+'\n'+(controller.filePath||'')
}
function documentTarget(dom,tab,pane){
  if(!tab||!pane||!dom.clientWidth||!dom.clientHeight||dom.closest(HOST+',[hidden],[inert],[aria-hidden=true]'))return
  const ctrl=editorController(dom),cm=ctrl?.editorView
  if(!cm||cm.destroyed||!cm.state?.doc||!cm.scrollDOM||typeof cm.constructor.scrollIntoView!=='function'||
    typeof cm.lineBlockAtHeight!=='function'||typeof cm.coordsAtPos!=='function')return
  if(ctrl.fileKind!=null?ctrl.fileKind!=='markdown':!(/\.(md|markdown)$/i.test(ctrl.filePath)))return
  return {cm,ctrl,tab,pane,identity:fileKey(ctrl)}
}
class DocumentReader{
  constructor(s,target,states){
    Object.assign(this,target)
    this.s=s
    this.documentMode=true
    this.items=[]
    this.active=-1
    this.token=0
    this.view=new Panel(this)
    this.states=states
    this.tabId=this.pane.id
    const saved=states.get(this.pane.id)
    if(saved?.identity===this.identity)this.restore=saved
    states.delete(this.pane.id)
    this.sizer=new ResizeObserver(watch(()=>{this.requestLayout();this.schedule()}))
    this.sizer.observe(s)
    this.sizer.observe(this.pane)
    this.requestLayout()
  }
  valid(){
    return !this.dead&&this.s.isConnected&&this.s.clientWidth&&this.tab.isConnected&&
      this.tab.getAttribute('aria-selected')==='true'&&this.tab.getAttribute('aria-controls')===this.tabId&&this.pane.id===this.tabId&&
      this.ctrl.editorView===this.cm&&!this.cm.destroyed&&fileKey(this.ctrl)===this.identity&&
      (this.ctrl.fileKind==null||this.ctrl.fileKind==='markdown')
  }
  requestLayout(){
    if(this.layoutFrame||this.dead||!live())return
    this.layoutFrame=frame(()=>{
      this.layoutFrame=0
      if(!this.valid())return
      this.view.layout()
      if(this.restore&&this.view.host.isConnected){
        const saved=this.restore
        this.restore=null
        this.pendingFolds=saved.folds
        this.view.show(false)
        if(this.view.open)this.view.setPinned(true)
      }
    })
  }
  resume(){
    if(this.observing||!this.valid())return
    this.observing=true
    this.abort=new AbortController()
    const listen=(event,fn)=>this.cm.scrollDOM.addEventListener(event,watch(fn),{passive:true,signal:this.abort.signal})
    listen('scroll',()=>this.schedule())
    for(const event of ['wheel','pointerdown','touchstart'])listen(event,()=>this.cancel())
    // CodeMirror redraws on scroll as well as edits. An immutable Text object
    // gives us a constant-time check before scheduling a fresh parse.
    this.observer=new MutationObserver(watch(()=>this.changed()))
    this.observer.observe(this.s,{childList:true,subtree:true,characterData:true})
    listen('input',()=>this.changed())
  }
  changed(){
    if(!this.observing||this.cm.destroyed||this.doc===this.cm.state.doc)return
    clearTimeout(this.dirty)
    this.dirty=setTimeout(watch(()=>this.refresh()),115)
  }
  refresh(){
    clearTimeout(this.dirty)
    if(!this.observing||!this.valid())return
    const doc=this.cm.state.doc
    if(this.doc===doc){this.schedule();return}
    this.cancel()
    const next=parseOutlineMarkdown(doc.toString(),{positions:true,setext:true}).filter(h=>h.text)
    this.doc=doc
    const changed=!sameHeadings(next,this.items)
    this.items=next
    const panel=this.view
    if(changed)panel.collapsed.clear()
    for(const [i,level,text] of this.pendingFolds||[]){
      if(next[i]?.level===level&&next[i].text===text)panel.collapsed.add(i)
    }
    this.pendingFolds=null
    panel.describe(next.length)
    if(changed&&panel.open)panel.render()
    this.track()
  }
  schedule(){
    if(!this.observing||this.raf||this.jumping||!live())return
    this.raf=frame(()=>{this.raf=0;this.track()})
  }
  track(){
    if(!this.observing||this.jumping||!this.valid())return
    if(this.doc!==this.cm.state.doc){this.changed();return}
    const sc=this.cm.scrollDOM
    if(this.landed&&Math.abs(sc.scrollTop-this.landed.top)<2)this.active=this.landed.i
    else{
      this.landed=null
      const line=rect(sc).top+Math.min(140,sc.clientHeight*.24)-this.cm.documentTop
      const pos=this.cm.lineBlockAtHeight(Math.max(0,line)).from
      let lo=0,hi=this.items.length
      while(lo<hi){
        const mid=(lo+hi)>>1
        if(this.items[mid].from<=pos)lo=mid+1
        else hi=mid
      }
      this.active=lo-1
    }
    this.view.mark(this.active)
  }
  cancel(){
    this.token++
    this.jumping=false
    this.landed=null
  }
  async jump(i){
    if(!this.valid()||!this.items[i])return
    const cm=this.cm,doc=this.doc,view=this.view,from=this.items[i].from
    if(cm.state.doc!==doc){this.refresh();view.message('changed');return}
    const token=++this.token
    this.jumping=true
    try{
      for(let attempt=0;attempt<3;attempt++){
        if(!this.valid()||token!==this.token||cm.state.doc!==doc)return
        cm.dispatch({effects:cm.constructor.scrollIntoView(from,{y:'start',yMargin:36})})
        await wait(90+attempt*45)
        if(!this.valid()||token!==this.token||cm.state.doc!==doc)return
        const hit=cm.coordsAtPos(from),b=rect(cm.scrollDOM)
        if(hit&&hit.top>=b.top-2&&hit.top<b.bottom-4){
          this.landed={i,top:cm.scrollDOM.scrollTop}
          this.active=i
          if(view.pinned){view.mark(i);view.message('')}
          else view.hide()
          return
        }
      }
      view.message('changed')
    }catch{
      if(this.valid()&&this.token===token)view.message('changed')
    }finally{
      if(this.token===token)this.jumping=false
    }
  }
  suspend(){
    this.observing=false
    this.abort?.abort()
    this.observer?.disconnect()
    clearTimeout(this.dirty)
    cancelAnimationFrame(this.raf)
    this.raf=0
    this.doc=null
    this.items=[]
    this.active=-1
  }
  destroy(){
    this.dead=true
    if(this.view.pinned){
      const folds=[]
      for(const i of this.view.collapsed){
        const item=this.items[i]
        if(item)folds.push([i,item.level,item.text])
      }
      this.states.set(this.tabId,{identity:this.identity,folds})
    }
    this.sizer.disconnect()
    cancelAnimationFrame(this.layoutFrame)
    this.view.destroy()
  }
}
