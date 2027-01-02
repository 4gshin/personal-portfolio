import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cover} from '../covers.js'

test('check cover signatures, lengths and generated names',()=>{
  for(const [name,type] of [['spendly.png','png'],['desk.jpg','jpeg'],['flowershop.webp','webp']]){
    const image=readFileSync('public/letters/'+name)
    const saved=cover(image,'image/'+type)
    assert.ok(saved.coverName.endsWith('.'+type))
    assert.notEqual(saved.coverName,cover(image,'image/'+type).coverName)
    assert.equal(cover(image,'text/plain'),null)
    assert.equal(cover(image.subarray(0,40),'image/'+type),null)
  }
  assert.equal(cover(Buffer.alloc(2097153),'image/png'),null)
})
