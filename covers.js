import {randomUUID} from 'node:crypto'

export function cover(bytes,mime){
  if(!Buffer.isBuffer(bytes)||bytes.length<24||bytes.length>2*1024*1024)return null
  const png=bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&bytes.toString('latin1',12,16)==='IHDR'&&bytes.subarray(-8).toString('hex')==='49454e44ae426082'
  const jpeg=bytes.subarray(0,3).toString('hex')==='ffd8ff'&&bytes.readUInt16BE(bytes.length-2)===0xffd9
  const webp=bytes.toString('latin1',0,4)==='RIFF'&&bytes.readUInt32LE(4)===bytes.length-8&&bytes.toString('latin1',8,15)==='WEBPVP8'
  const ext=png?'png':jpeg?'jpeg':webp?'webp':null
  if(!ext||mime!=='image/'+ext)return null
  return {coverName:randomUUID()+'.'+ext,coverData:bytes}
}
