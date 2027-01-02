import test from 'node:test'
import assert from 'node:assert/strict'
import {stagingConfig,preparePreview} from '../staging.js'

test('preview requires an isolated database and a secure Render origin',async()=>{
  const env={PORTFOLIO_STAGE:'preview',NODE_ENV:'production',RENDER_EXTERNAL_URL:'https://portfolio-preview.onrender.com'}
  assert.equal(stagingConfig({}),null)
  assert.equal(stagingConfig(env).dbName,'portfolio_v2_preview')
  assert.throws(()=>stagingConfig({...env,VITE_V2_API_URL:'https://api.agshin.xyz'}))
  assert.throws(()=>stagingConfig({...env,RENDER_EXTERNAL_URL:'https://agshin.xyz'}))
  await assert.rejects(preparePreview({name:'portfolio'}))
})
test('initialize only once, even if the editor later clears the archive',async()=>{
  let done=false,rows=[]
  const db={name:'portfolio_v2_preview',collection:()=>({findOne:async()=>done,updateOne:async()=>{done=true}})}
  const model={exists:async()=>rows.length,insertMany:async items=>{rows=items}}
  await preparePreview(db,model)
  assert.equal(rows.length,5)
  rows=[]
  await preparePreview(db,model)
  assert.equal(rows.length,0)
  done=false
  rows=[{title:'Existing'}]
  await preparePreview(db,model)
  assert.deepEqual(rows,[{title:'Existing'}])
})
