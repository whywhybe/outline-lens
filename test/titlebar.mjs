// Match the distinct native toolbar and workspace control groups, with no
// position hint on the individual chats. A body toolbar is an invalid target.
export function titlebar(count){
  return `<style>
    [data-app-shell-titlebar]{display:flex;position:fixed;left:0;top:36px;width:100%;height:46px;overflow:clip visible}
    .slot{display:flex;min-width:0;flex:1;align-items:center;gap:6px;padding:0 6px;contain:layout style;isolation:isolate;overflow:clip}
    .chat-name{min-width:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    [data-control-group]{display:flex;align-items:center;gap:6px;flex:none;padding:2px}
    [data-control-group]>button{height:28px;width:28px}
  </style><div data-app-shell-titlebar>${Array.from({length:count},(_,i)=>
    `<div class="slot" ${i?'data-app-shell-header-slot':'data-app-shell-tab-row'}>
      <button class="chat-name">${'很长的聊天名称'.repeat(60)}</button>
      <div data-control-group><button ${i?'data-app-shell-workspace-layout-toggle':'data-chat-share-button'}>A</button><button>B</button></div>
    </div>`).join('')}</div>`
}
