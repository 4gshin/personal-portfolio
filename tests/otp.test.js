import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decodeSecret,matchStep} from '../otp.js'
test('authenticator matches the six trailing digits of RFC 6238 vectors',()=>{
  const secret=decodeSecret('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ')
  assert.equal(matchStep(secret,'287082',59000),1)
  assert.equal(matchStep(secret,'081804',1111111109000),37037036)
  assert.equal(matchStep(secret,'287082',120000),null)
  assert.throws(()=>decodeSecret('short'))
})
