// The measurement hook is only added to the temporary test copy.
export function instrument(source){
  const signature='const watch = fn => fn'
  if(!source.includes(signature))throw Error('measurement hook not found')
  return source.replace(signature,`const meter = {calls:0,ms:0,peak:0,reset(){this.calls=this.ms=this.peak=0}}
    globalThis.__codexScriptLoader.scripts['local.outline-lens'].meter=meter
    const watch = fn => (...args) => {
      const tick=performance.now()
      try{return fn(...args)}
      finally{const elapsed=performance.now()-tick;meter.ms+=elapsed;meter.calls++;meter.peak=Math.max(meter.peak,elapsed)}
    }`)
}
export async function measure(send,ms){
  const read=async()=>Object.fromEntries((await send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
  const start=await read(),time=performance.now()
  await new Promise(resolve=>setTimeout(resolve,ms))
  const end=await read(),duration=performance.now()-time
  const percent=field=>+((end[field]-start[field])*100000/duration).toFixed(3)
  return {duration:Math.round(duration),thread:percent('ThreadTime'),process:percent('ProcessTime')}
}
export async function heap(send){
  await send('HeapProfiler.collectGarbage')
  const h=await send('Runtime.getHeapUsage')
  return +(h.usedSize/1048576).toFixed(3)
}
export const delta=(a,b)=>+(a-b).toFixed(3)
export const meter="globalThis.__codexScriptLoader.scripts['local.outline-lens'].meter"

