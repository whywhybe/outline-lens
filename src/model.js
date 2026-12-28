// Only public, final assistant messages in the local scroll host are eligible.
const HOST = '[data-app-action-timeline-scroll],.thread-scroll-container'
const TURN = '[data-turn-key]'
const RESPONSE = '[data-final-response]'
const HEADING = 'h1,h2,h3,h4,h5,h6'
const query = (root, selector) => Array.from(root.querySelectorAll(selector))
const turnKey = el => el?.closest(TURN)?.getAttribute('data-turn-key')
const rect = el => el.getBoundingClientRect()
const clamp = (v,min,max) => Math.max(min,Math.min(v,max))
const textOf = node => {
  if (!node.querySelector('.katex,math,img')) return node.textContent.trim().replace(/\s+/g,' ')
  const parts=[]
  function collect(n) {
    if(n.nodeType===3) { parts.push(n.nodeValue); return }
    if(n.nodeType!==1) return
    if(n.matches('img')) { parts.push(n.alt); return }
    if(n.matches('.katex,math')) {
      const tex=n.querySelector('annotation[encoding="application/x-tex"]')
      if(tex){parts.push(tex.textContent);return}
    }
    for(const c of n.childNodes)collect(c)
  }
  collect(node)
  return parts.join('').trim().replace(/\s+/g,' ')
}
function entries(r) {
  return query(r,HEADING).filter(h=>!h.closest('[data-conversation-role],.sr-only,pre,code,nav,[hidden],[aria-hidden=true],[role=dialog]') &&
    h.closest(RESPONSE)===r).map(node=>({level:Number(node.tagName[1]),text:textOf(node),node})).filter(item=>item.text)
}
function hierarchy(items) {
  const stack=[]
  return items.map(({level},i)=>{
    while(stack.length && items[stack.at(-1)].level>=level)stack.pop()
    const depth=stack.length,parent=stack.at(-1)??-1
    stack.push(i)
    return {depth,parent,branch:items[i+1]?.level>level}
  })
}
// Optional compatibility adapter. Use turn metadata for virtualized navigation,
// never retain the React tree or the original response text.
function virtualRows(s) {
  const v=s.querySelector('[data-virtualized-turn]')
  if(!v)return []
  let f=v[Object.keys(v).find(k=>k.startsWith('__reactFiber$'))]
  for(let n=0;f&&n<20;f=f.return,n++) {
    const rows=f.memoizedProps?.rows
    if(Array.isArray(rows)&&rows[0]?.turnKey)
      return rows.map(({turnKey,rowKey,conversationId})=>({turnKey,rowKey,conversationId}))
  }
  return []
}
function rowIndex(rows,key) {return rows.findIndex(r=>r.turnKey===key||r.rowKey===key)}
function chatId(s,first=s.querySelector(RESPONSE)){
  return first?.getAttribute('data-response-update-thread')||virtualRows(s)[0]?.conversationId
}
function sameHeadings(a,b) {
  return a.length===b.length&&a.every((h,i)=>h.level===b[i].level&&h.text===b[i].text)
}
function readingAnswer(answers,line) {
  let last
  for(const r of answers){
    const b=rect(r)
    if(!b.height)continue
    if(b.top>line)return last??r
    last=r
    if(b.bottom>=line)return r
  }
  return last
}
function positionOf(items,line){
  let low=0,high=items.length
  while(low<high) {
    const mid=(low+high)>>1
    if(rect(items[mid].node).top<=line)low=mid+1
    else high=mid
  }
  return low-1
}
function sizing(width,height) {
  // A long tree should occupy at most ~12% of a normal double-pane viewport.
  const w=Math.min(264,Math.max(176,Math.round(width*.27)),width-24)
  const h=Math.min(416,Math.max(100,Math.floor(height*.40)),height-26)
  return {w,h}
}
function coarsePosition(s,rows,index,low,high){
  const visible=query(s,TURN).filter(el=>el.closest(HOST)===s)
  const start=visible[0],end=visible.at(-1)
  const a=rowIndex(rows,turnKey(start)),b=rowIndex(rows,turnKey(end))
  const origin=rect(s).top-s.scrollTop
  if(index<a&&a>=0) high=Math.min(high,rect(start).top-origin)
  else if(index>b&&b>=0)low=Math.max(low,rect(end).bottom-origin)
  const fraction=(index<a&&low===0)?(index+.45)/a:.5
  return {low,high,top:low+Math.max(0,high-low)*fraction}
}
