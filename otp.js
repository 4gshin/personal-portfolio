import {createHmac,timingSafeEqual} from 'node:crypto'

// RFC 6238, 30-second periods, SHA-1, six decimal digits.
export function decodeSecret(input){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const clean=input.toUpperCase().replace(/\s/g,'')
  if(!/^[A-Z2-7]{32}$/.test(clean))throw Error('Use a 20-byte Base32 authenticator key')
  let bits=0,count=0
  const bytes=[]
  for(const ch of clean){
    bits=(bits<<5)|alphabet.indexOf(ch)
    count+=5
    if(count>=8){count-=8;bytes.push((bits>>>count)&255)}
  }
  return Buffer.from(bytes)
}
export function matchStep(secret,code,time=Date.now()){
  if(!/^\d{6}$/.test(code))return null
  const current=Math.floor(time/30000)
  for(const step of [current,current-1,current+1]){
    if(step<0)continue
    const input=Buffer.alloc(8)
    input.writeBigUInt64BE(BigInt(step))
    const h=createHmac('sha1',secret).update(input).digest()
    const num=(h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000
    if(timingSafeEqual(Buffer.from(String(num).padStart(6,'0')),Buffer.from(code)))return step
  }
  return null
}
