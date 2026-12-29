const icons={
  list:'M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4',
  pin:'M8 3h8l-1 7 4 4v1H5v-1l4-4zM12 15v6',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 15v2',
  close:'M6 6l12 12M18 6L6 18',fold:'M6 9l6 6 6-6'
}
function el(tag,cls,text){
  const e=document.createElement(tag)
  if(cls)e.className=cls
  if(text)e.textContent=text
  return e
}
function icon(id) {
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  for(const [name,val] of Object.entries({d:icons[id],fill:'none',stroke:'currentColor','stroke-width':id==='list'?2.3:1.8,'stroke-linecap':'round','stroke-linejoin':'round'}))
    path.setAttribute(name,val)
  svg.append(path)
  return svg
}
function label(b,value){b.title=value;b.setAttribute('aria-label',value)}
function button(cls,name,id){
  const b=el('button',cls)
  b.type='button'
  label(b,name)
  if(id)b.append(icon(id))
  return b
}
function setBox(e,props){
  for(const [k,v] of Object.entries(props)){
    const value=Math.round(v)+'px'
    if(e.style[k]!==value)e.style[k]=value
  }
}
const copy={
  zh:{outline:'回答目录',pin:'固定展开',unpin:'取消固定',lock:'锁定当前回答',follow:'跟随阅读位置',
    close:'关闭目录',fold:'折叠或展开 ',empty:'当前回答暂无标题',locating:'正在定位…',
    changed:'位置已变化，请重新选择标题',count:n=>'回答目录 · '+n+' 个标题'},
  en:{outline:'Outline',pin:'Pin panel',unpin:'Unpin panel',lock:'Lock current response',follow:'Follow reading position',
    close:'Close outline',fold:'Collapse or expand ',empty:'No headings in this response',locating:'Locating heading…',
    changed:'The location changed. Select the heading again.',count:n=>'Outline · '+n+(n===1?' heading':' headings')}
}
const language=()=>/^zh(?:[-_]|$)/i.test(document.documentElement.lang||navigator.language)?'zh':'en'

function panelWords(documentMode){
  const lang=language(),words=copy[lang]
  if(!documentMode)return words
  return {...words,...(lang==='zh'?
    {outline:'文档目录',empty:'当前文档暂无标题',count:n=>'文档目录 · '+n+' 个标题'}:
    {outline:'Document outline',empty:'No headings in this document',count:n=>'Document outline · '+n+(n===1?' heading':' headings')})}
}

// Codex renders its toolbar separately from the scroll pane. Match their
// horizontal bounds, never a localized label or a control inside the transcript.
const TITLE_ROW='[data-app-shell-header-toolbar],[data-app-shell-tab-row],[data-app-shell-header-slot],[data-app-shell-titlebar]'
const TITLE_GROUP='[data-control-group]'
const SUMMARY_TOGGLE='[data-thread-summary-panel-toggle]'
const END_SLOT='[data-app-shell-titlebar] [data-app-shell-header-slot="end"]'
// With Summary open, the main toolbar still owns the chat actions but also
// contains the dock to their right. Only measure native actions on the chat
// side. The main titlebar doesn't always mark the Share button.
function chatActionGap(pane,buttons){
  let gap=Infinity
  for(const button of buttons){
    if(!button.offsetWidth||button.matches(SUMMARY_TOGGLE+',[data-app-shell-workspace-layout-toggle]')||
      button.closest('[hidden],[inert],[aria-hidden=true]'))continue
    const b=rect(button)
    if(b.left>=pane.left-2&&b.right<=pane.right+2&&b.bottom<=pane.top+2&&pane.top-b.bottom<=60)
      gap=Math.min(gap,pane.right-b.right)
  }
  return gap
}
function titleActions(pane,host){
  let best=null,score=Infinity
  for(const group of query(document,TITLE_GROUP)){
    if(!group.closest(TITLE_ROW)||group.closest(HOST+', [inert], [hidden], [aria-hidden=true]'))continue
    const b=rect(group)
    if(!b.width||!b.height||b.bottom>pane.top+2||pane.top-b.bottom>60||b.left<pane.left-2)continue
    let gap=pane.right-b.right
    if(gap< -10&&host.dataset.outlineLens!=='main')continue
    if(group.querySelector('[data-outline-lens]')&&!group.contains(host))continue
    const buttons=group.querySelectorAll('button,[role=button]')
    const endToggle=host.dataset.outlineLens==='main'&&group.closest(END_SLOT)&&group.querySelector(SUMMARY_TOGGLE)
    if(gap< -10){
      const toggle=endToggle||group.querySelector(SUMMARY_TOGGLE)
      if(!toggle?.offsetWidth||toggle.getAttribute('aria-pressed')!=='true'||rect(toggle).left<pane.right-2)continue
      if(!endToggle&&!group.closest('[data-app-shell-main-titlebar]'))continue
    }
    // In ChatGPT windows the end slot also contains workspace controls.
    // Only the direct Share button identifies the chat, even with Summary closed.
    if(endToggle)gap=chatActionGap(pane,group.querySelectorAll(':scope > [data-chat-share-button]'))
    else if(gap< -10)gap=chatActionGap(pane,buttons)
    if(gap>pane.width*.5)continue
    if(!Array.from(buttons).some(e=>e.offsetWidth))continue
    // Prefer the chat actions over the separate workspace controls in a single pane.
    const preferred=group.closest('[data-app-shell-tab-row],[data-app-shell-header-toolbar]')||
      group.querySelector('[data-chat-share-button]')
    const rank=Math.abs(gap)+(preferred?0:pane.width)
    if(rank<score){best=group;score=rank}
  }
  return best
}
class Panel {
  constructor(owner) {
    this.owner=owner
    this.host=el('div')
    this.host.dataset.outlineLens=owner.documentMode?'document':owner.s.closest('[data-work-side-chat],aside')?'side':'main'
    this.shadow=this.host.attachShadow({mode:'open'})
    this.host.hidden=true
    const style=el('style',null,CSS)
    this.words=panelWords(owner.documentMode)
    this.trigger=button('trigger',this.words.outline,'list')
    this.trigger.setAttribute('aria-expanded','false')
    this.trigger.setAttribute('aria-controls','lens-panel')
    this.panel=el('section','panel')
    // The toolbar contains layout and clips descendants. Only the expanded
    // panel belongs in the top layer, with one manual popover per pane.
    this.panel.popover='manual'
    this.panel.id='lens-panel'
    this.panel.setAttribute('aria-label',this.words.outline)
    this.panel.hidden=true
    const header=el('header')
    this.pin=button('pin',this.words.pin,'pin')
    this.lock=button('lock',this.words.lock,'unlock')
    const close=this.close=button('close',this.words.close,'close')
    header.append(el('strong',null,'Outline Lens'))
    if(!owner.documentMode)header.append(this.lock)
    header.append(this.pin,close)
    this.tree=el('div','tree')
    this.notice=el('div','notice')
    this.notice.hidden=true
    this.notice.setAttribute('role','status')
    this.panel.append(header,this.tree,this.notice)
    this.shadow.append(style,this.trigger,this.panel)
    this.rows=[]
    this.collapsed=new Set()
    this.setPinned(false)
    this.setLocked(false)
    this.listen(close,'click',()=>this.hide())
    this.listen(this.trigger,'click',()=>{
      if(this.open&&!this.preview)this.hide()
      else this.show(false)
    })
    this.listen(this.pin,'click',()=>this.setPinned(!this.pinned))
    this.listen(this.lock,'click',()=>{
      this.setLocked(!this.locked)
      if(!this.locked){this.owner.landed=null;this.owner.track()}
    })
    this.listen(this.trigger,'pointerenter',e=>{
      clearTimeout(this.leave)
      if(e.pointerType==='mouse' && !this.open&&!this.trigger.disabled)
        this.hover=setTimeout(()=>this.show(true),200)
    })
    this.listen(this.panel,'pointerenter',()=>clearTimeout(this.leave))
    for(const target of [this.trigger,this.panel]){
      this.listen(target,'pointerleave',()=>{
        clearTimeout(this.hover)
        clearTimeout(this.leave)
        if(this.preview&&!this.pinned)this.leave=setTimeout(()=>this.hide(),330)
      })
    }
    this.listen(this.tree,'click',e=>{
      const b=e.target.closest('button')
      if(!b)return
      const i=Number(b.parentElement.dataset.i)
      if(b.classList.contains('fold'))this.fold(i)
      else this.owner.jump(i)
    })
    this.listen(this.shadow,'keydown',e=>{
      if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return
      if(!this.open)this.show(false)
      const list=this.rows.filter(row=>!row.hidden).map(row=>row.lastElementChild)
      if(!list.length)return
      e.stopPropagation();e.preventDefault()
      const i=list.indexOf(this.shadow.activeElement)
      list[clamp(({Home:0,End:list.length-1,ArrowDown:i+1,ArrowUp:i-1})[e.key],0,list.length-1)].focus()
    })
  }
  listen(target,type,listener){target.addEventListener(type,listener)}
  get open(){return !this.panel.hidden}
  describe(n){
    label(this.trigger,n==null?this.words.outline:n?this.words.count(n):this.words.empty)
  }
  translate(){
    this.words=panelWords(this.owner.documentMode)
    const w=this.words
    this.describe(this.open?this.owner.items.length:null)
    this.panel.setAttribute('aria-label',w.outline)
    label(this.close,w.close)
    label(this.pin,this.pinned?w.unpin:w.pin)
    label(this.lock,this.locked?w.follow:w.lock)
    for(const row of this.rows){
      if(row.firstChild.tagName==='BUTTON')label(row.firstChild,w.fold+row.lastChild.textContent)
    }
    const empty=this.tree.querySelector('.empty')
    if(empty)empty.textContent=w.empty
    if(this.noticeKey)this.notice.textContent=w[this.noticeKey]
  }
  setPinned(on){
    this.pinned=on
    this.preview=false
    clearTimeout(this.leave)
    this.pin.setAttribute('aria-pressed',String(on))
    label(this.pin,on?this.words.unpin:this.words.pin)
  }
  setLocked(on){
    this.locked=on
    this.lock.setAttribute('aria-pressed',String(on))
    label(this.lock,on?this.words.follow:this.words.lock)
    this.lock.replaceChildren(icon(on?'lock':'unlock'))
  }
  show(preview){
    clearTimeout(this.hover);clearTimeout(this.leave)
    if(!this.host.isConnected||this.host.hidden||this.owner.dead)return
    this.owner.resume()
    this.owner.refresh()
    if(!this.owner.observing)return
    this.preview=preview
    this.panel.hidden=false
    if(!this.panel.matches(':popover-open'))this.panel.showPopover()
    this.trigger.setAttribute('aria-expanded','true')
    this.render()
    this.owner.track()
  }
  hide(){
    this.owner.cancel()
    clearTimeout(this.hover);clearTimeout(this.leave);clearTimeout(this.messageTimer)
    this.owner.suspend()
    this.describe()
    if(this.panel.matches(':popover-open'))this.panel.hidePopover()
    this.panel.hidden=true
    this.trigger.setAttribute('aria-expanded','false')
    this.setPinned(false)
    this.setLocked(false)
    this.notice.hidden=true
    this.clear()
  }
  clear(){
    this.collapsed.clear()
    this.tree.replaceChildren()
    this.rows=[]
    this.last=-1
  }
  message(key){
    this.noticeKey=key
    const value=key?this.words[key]:''
    clearTimeout(this.messageTimer)
    this.notice.textContent=value;this.notice.hidden=!value
    if(value)this.messageTimer=setTimeout(()=>this.notice.hidden=true,2200)
  }
  render(){
    if(!this.open)return
    const items=this.owner.items,frag=document.createDocumentFragment()
    if(!items.length){
      this.clear()
      this.tree.append(el('div','empty',this.words.empty))
      return
    }
    const meta=hierarchy(items)
    this.rows=items.map(({text},i)=>{
      const {depth,branch,parent}=meta[i]
      const row=el('div','row')
      row.dataset.i=i
      if(!depth)row.dataset.root=''
      row.style.setProperty('--depth',Math.min(depth,5))
      if(branch){
        const toggle=button('fold',this.words.fold+text,'fold')
        toggle.setAttribute('aria-expanded',String(!this.collapsed.has(i)))
        row.append(toggle)
      }else row.append(el('span','fold'))
      const b=button('name',text)
      b.textContent=text
      row.append(b);frag.append(row)
      row.parentIndex=parent
      return row
    })
    this.tree.replaceChildren(frag)
    this.last=-1
    this.visibility()
    this.mark(this.owner.active)
  }
  fold(i){
    if(this.collapsed.has(i))this.collapsed.delete(i)
    else this.collapsed.add(i)
    this.rows[i].firstChild.setAttribute('aria-expanded',String(!this.collapsed.has(i)))
    this.visibility()
    this.mark(this.owner.active)
  }
  visibility(){
    for(const r of this.rows) {
      const p=r.parentIndex
      r.hidden=p>=0&&(this.rows[p].hidden||this.collapsed.has(p))
    }
  }
  mark(i){
    if(!this.open)return
    while(this.rows[i]?.hidden)i=this.rows[i].parentIndex
    if(i===this.last)return
    const old=this.rows[this.last],row=this.rows[i]
    old?.removeAttribute('data-current')
    old?.lastChild.removeAttribute('aria-current')
    this.last=i
    if(row){
      row.dataset.current=''
      row.lastChild.setAttribute('aria-current','location')
      if(!this.tree.matches(':hover')){
        const t=rect(this.tree),b=rect(row)
        if(b.top<t.top||b.bottom>t.bottom)this.tree.scrollTop+=b.top-t.top-t.height*.38
      }
    }
  }
  layout(){
    const s=this.owner.s,r=rect(s)
    // During split-view resize Codex can move both the toolbar and transcript
    // past the window edge before applying the new widths. They still belong
    // together. Keep the button and pin while the pane intersects the window.
    const visible=r.width>=205&&r.height>=170&&r.right>0&&r.left<innerWidth&&r.top<innerHeight-100
    const group=visible&&titleActions(this.owner.pane?rect(this.owner.pane):r,this.host)
    if(!group){
      this.host.hidden=true
      this.host.remove()
      if(this.open||this.hover||this.leave)this.hide()
      return
    }
    if(group.firstElementChild!==this.host)group.prepend(this.host)
    this.host.hidden=false
    if(this.open&&!this.panel.matches(':popover-open'))this.panel.showPopover()
    const right=Math.min(r.right,innerWidth)
    const {w,h}=sizing(Math.max(205,right-Math.max(0,r.left)),r.height)
    const panelTop=r.top+4
    setBox(this.panel,{left:Math.max(0,right-w-15),top:panelTop,width:w,maxHeight:Math.min(h,innerHeight-panelTop-15)})
  }
  destroy(){
    this.hide()
    this.host.remove()
  }
}
