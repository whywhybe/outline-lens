import {crc32,deflateRawSync} from 'node:zlib'

// Deterministic ZIP32 for the root-level package files. Fixed DOS date 1980-01-01.
export function archive(files){
  const local=[],directory=[]
  let offset=0
  for(const [name,value] of Object.entries(files)){
    if(!/^[a-zA-Z0-9_-]+\.[a-z]+$/.test(name))throw Error('Invalid archive name')
    const key=Buffer.from(name),body=Buffer.from(value),packed=deflateRawSync(body,{level:9})
    const header=Buffer.alloc(30)
    header.writeUInt32LE(0x04034b50)
    header.writeUInt16LE(20,4)
    header.writeUInt16LE(8,8)
    header.writeUInt16LE(33,12)
    header.writeUInt32LE(crc32(body),14)
    header.writeUInt32LE(packed.length,18)
    header.writeUInt32LE(body.length,22)
    header.writeUInt16LE(key.length,26)
    const record=Buffer.alloc(46)
    record.writeUInt32LE(0x02014b50)
    record.writeUInt16LE(20,4)
    header.copy(record,6,4)
    record.writeUInt32LE(offset,42)
    directory.push(record,key)
    local.push(header,key,packed)
    offset+=header.length+key.length+packed.length
  }
  const central=Buffer.concat(directory),end=Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(directory.length/2,8)
  end.writeUInt16LE(directory.length/2,10)
  end.writeUInt32LE(central.length,12)
  end.writeUInt32LE(offset,16)
  return Buffer.concat([...local,central,end])
}
