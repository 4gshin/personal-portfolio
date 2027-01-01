import test from 'node:test'
import assert from 'node:assert/strict'
import {contact,project,verifyContact} from '../validation.js'
const message={name:'Ada',email:'Ada@EXAMPLE.com',text:'A short introduction'}
test('clean contact data and reject extra fields, filled traps and long messages',()=>{
  assert.equal(contact.parse(message).email,'ada@example.com')
  for(const change of [{website:'filled'},{admin:true},{email:'bad'},{text:'x'.repeat(1001)}])
    assert.equal(contact.safeParse({...message,...change}).success,false)
})
test('check project fields and links',()=>{
  const p={title:'Work',type:'App',stack:['React'],description:'Description',order:1,featured:true}
  assert.equal(project.safeParse(p).success,true)
  assert.equal(project.safeParse({...p,liveLink:'file:///test'}).success,false)
  assert.equal(project.safeParse({...p,order:1.5}).success,false)
})
test('Turnstile action and origin must match',async t=>{
  process.env.TURNSTILE_SECRET='test'
  t.mock.method(globalThis,'fetch',async()=>Response.json({success:true,hostname:'site.example',action:'contact'}))
  assert.equal(await verifyContact('demo','https://site.example'),true)
  assert.equal(await verifyContact('demo','https://other.example'),false)
})
