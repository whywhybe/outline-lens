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
class Panel {
  constructor(owner) {
    this.owner=owner
    this.host=el('div')
    this.host.dataset.outlineLens=owner.s.closest('[data-work-side-chat],aside')?'side':'main'
    this.shadow=this.host.attachShadow({mode:'open'})
    this.host.hidden=true
    const style=el('style',null,CSS)
    this.words=copy[language()]
    this.trigger=button('trigger',this.words.outline,'list')
    this.trigger.setAttribute('aria-expanded','false')
    this.trigger.setAttribute('aria-controls','lens-panel')
    this.panel=el('section','panel')
    this.panel.id='lens-panel'
    this.panel.setAttribute('aria-label',this.words.outline)
    this.panel.hidden=true
    const header=el('header')
    this.pin=button('pin',this.words.pin,'pin')
    this.lock=button('lock',this.words.lock,'unlock')
    const close=this.close=button('close',this.words.close,'close')
    header.append(el('strong',null,'Outline Lens'),this.lock,this.pin,close)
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
    // The shadow tree belongs solely to the disposable host. Never attach a listener to the app here.
    document.body.append(this.host)
  }
  listen(target,type,listener){target.addEventListener(type,listener)}
  get open(){return !this.panel.hidden}
  describe(n){
    label(this.trigger,n==null?this.words.outline:n?this.words.count(n):this.words.empty)
  }
  translate(){
    this.words=copy[language()]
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
    if(this.host.hidden||this.owner.dead)return
    this.owner.resume()
    this.owner.refresh()
    if(!this.owner.observing)return
    this.preview=preview
    this.panel.hidden=false
    this.trigger.setAttribute('aria-expanded','true')
    this.render()
    this.owner.track()
  }
  hide(){
    this.owner.cancel()
    clearTimeout(this.hover);clearTimeout(this.leave);clearTimeout(this.messageTimer)
    this.owner.suspend()
    this.describe()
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
    const visible=r.width>=205&&r.height>=170&&r.left>=-2&&r.right<=innerWidth+2&&r.top<innerHeight-100
    this.host.hidden=!visible
    if(!visible){if(this.open)this.hide();return}
    // Use the empty part of the local title strip. Leave native actions and the splitter alone.
    const y=Math.round(r.top-23)
    let end=r.right-12,start=r.left+10
    // Test only the compact strip needed by this button. Avoid asking Chromium
    // for layout of every offscreen link in a long virtualized conversation.
    if(y>=14) {
      for(let tries=0;tries<12;tries++){
        let obstacle=null
        for(const dx of [1,9,18,27]){
          const e=document.elementFromPoint(end-dx,y)
          if(e===this.host)continue
          obstacle=e?.closest('button,a[href],[role=tab],[role=button],input,[contenteditable=true]')
          if(obstacle)break
        }
        if(!obstacle)break
        const q=rect(obstacle)
        if(q.left<r.left+r.width*.55){start=q.right+7;break}
        end=q.left-8
      }
    }
    const fallback=end-start<28||y<14
    const left=fallback?r.right-46:end-28,top=fallback?r.top+8:y-14
    setBox(this.host,{left,top})
    const {w,h}=sizing(r.width,r.height)
    const panelTop=fallback?top+34:r.top+4
    setBox(this.panel,{left:r.right-w-15,top:panelTop,width:w,maxHeight:Math.min(h,innerHeight-panelTop-15)})
  }
  destroy(){
    this.hide()
    this.host.remove()
  }
}
