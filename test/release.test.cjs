const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const z=require('node:zlib')
const {createHash}=require('node:crypto')
const root=path.resolve(__dirname,'..')
const read=file=>fs.readFileSync(path.join(root,file))
const hash=b=>createHash('sha256').update(b).digest('hex')

test('the release archive, directory, integrity and version agree',()=>{
  const {version}=JSON.parse(read('package.json'))
  const zip='outline-lens-'+version+'.zip'
  const repository='https://github.com/whywhybe/outline-lens'
  const readme=read('README.md')
  for(const [file,translation] of [['README.md','README.en.md'],['README.en.md','README.md']]){
    const page=read(file).toString()
    assert.equal(page.match(/^# .+$/m)?.[0],`# [Outline Lens for Codex](${repository})`,file)
    assert.equal(page.slice(0,800).match(/https:\/\/github\.com\/[^\s)]+/)?.[0],repository,file)
    assert.doesNotMatch(page,/\b[vV]?\d+\.\d+\.\d+\b/)
    assert.ok(page.includes(']('+translation+')'))
    assert.ok(page.includes('](docs/release-notes.md)'))
    assert.ok(page.includes('https://github.com/whywhybe/outline-lens/releases/latest'))
    for(const name of ['chat-zh','chat-en','markdown']){
      const image='docs/images/'+name+'.png'
      assert.ok(page.includes(']('+image+')'))
      assert.equal(read(image).subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    }
  }
  assert.deepEqual(read('dist/local.outline-lens/README.md'),readme)
  assert.ok(read('docs/release-notes.md').toString().includes(zip))
  const data=read('dist/'+zip),end=data.length-22
  assert.equal(read('dist/'+zip+'.sha256').toString(),hash(data)+'  '+zip+'\n')
  assert.equal(data.readUInt32LE(end),0x06054b50)
  assert.equal(data.readUInt16LE(end+10),4)
  const names=[]
  let offset=data.readUInt32LE(end+16)
  for(let i=0;i<4;i++){
    assert.equal(data.readUInt32LE(offset),0x02014b50)
    const local=data.readUInt32LE(offset+42),length=data.readUInt16LE(offset+28)
    const name=data.subarray(offset+46,offset+46+length).toString()
    assert.ok(['LICENSE.txt','README.md','index.js','manifest.json'].includes(name))
    assert.equal(data.readUInt32LE(local),0x04034b50)
    assert.equal(data.subarray(local+30,local+30+length).toString(),name)
    const start=local+30+length
    const body=z.inflateRawSync(data.subarray(start,start+data.readUInt32LE(offset+20)))
    assert.equal(z.crc32(body),data.readUInt32LE(offset+16))
    assert.equal(body.length,data.readUInt32LE(offset+24))
    assert.deepEqual(body,read('dist/local.outline-lens/'+name))
    names.push(name)
    offset+=46+length
  }
  assert.equal(offset,end)
  assert.equal(new Set(names).size,4)
  assert.deepEqual(read("dist/local.outline-lens/LICENSE.txt"),read("LICENSE"))
  const manifest=JSON.parse(read('dist/local.outline-lens/manifest.json'))
  assert.equal(manifest.version,version)
  assert.equal(manifest.id,'local.outline-lens')
  assert.equal(manifest.author,'whywhybe')
  assert.deepEqual(manifest.update,{provider:'github-releases',repository:'whywhybe/outline-lens',asset:'outline-lens-{version}.zip'})
  assert.equal(manifest.update.asset.replace('{version}',version),zip)
  assert.ok(data.length<8*1024*1024)
  assert.deepEqual(manifest.permissions,['dom'])
  assert.equal(manifest.integrity,'sha256-'+hash(read('dist/local.outline-lens/index.js')))
})

test('hierarchy, duplicate sequence, small panes and metadata-only virtual navigation',()=>{
  const lib=vm.runInNewContext(read('src/model.js').toString()+'\n;({hierarchy,sizing,sameHeadings,virtualRows})')
  const list=[1,3,4,3,1].map(level=>({level,text:'同名'}))
  assert.deepEqual(Array.from(lib.hierarchy(list),m=>m.parent),[-1,0,1,0,-1])
  assert.equal(lib.sameHeadings(list,list.slice(1)),false)
  assert.equal(lib.sameHeadings(list,structuredClone(list)),true)
  assert.ok(lib.sizing(280,400).w<=256&&lib.sizing(280,400).h<=160)
  const rows=[{conversationId:'a',turnKey:'b',get turn(){throw Error('cached body accessed')}}]
  const first=lib.virtualRows({querySelector:()=>({__reactFiber$test:{memoizedProps:{rows}}})})[0]
  assert.equal(first.turnKey,'b')
  assert.equal('turn' in first,false)
})
