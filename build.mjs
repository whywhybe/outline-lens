import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {Script} from 'node:vm'
import {archive} from './scripts/archive.mjs'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
const {version}=JSON.parse(read('package.json'))
const id='local.outline-lens'
const source=['"use strict";','const CSS='+JSON.stringify(read('src/lens.css'))+';',
  ...['model','markdown','panel','documents','runtime'].map(f=>read('src/'+f+'.js'))].join('\n')
new Script('(function(module,exports,api){\n'+source+'\n})')
const manifest={schemaVersion:1,id,name:'Outline Lens',version,author:'whywhybe',
  description:'回答与 Markdown 文档目录 · Chat and Markdown outlines',
  update:{provider:'github-releases',repository:'whywhybe/outline-lens',asset:'outline-lens-{version}.zip'},
  main:'index.js',scope:'renderer',runAt:'document-start',
  permissions:['dom'],settings:{mode:'none'},documentation:'README.md',
  integrity:'sha256-'+createHash('sha256').update(source).digest('hex')}
const dir='dist/'+id
fs.mkdirSync(dir,{recursive:true})
const files={'manifest.json':JSON.stringify(manifest,null,2)+'\n','index.js':source,'README.md':read('README.md'),'LICENSE.txt':read('LICENSE')}
for(const entry of fs.readdirSync(dir,{withFileTypes:true}))
  if(!entry.isFile()||!Object.hasOwn(files,entry.name))throw Error('Unexpected package entry: '+entry.name)
for(const [name,body] of Object.entries(files))
  fs.writeFileSync(dir+'/'+name,body)
const zip=archive(files),filename='outline-lens-'+version+'.zip'
fs.writeFileSync('dist/'+filename,zip)
fs.writeFileSync('dist/'+filename+'.sha256',createHash('sha256').update(zip).digest('hex')+'  '+filename+'\n')
console.log(id,version,Buffer.byteLength(source),manifest.integrity)
