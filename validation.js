import { z } from 'zod'

const short=z.string().trim().min(1).max(90)
const link=z.union([z.literal(''),z.url({protocol:/^https$/}).max(2048).refine(value=>{
  const url=new URL(value)
  return !url.username&&!url.password
})]).optional()
export const project=z.strictObject({
  title:short, type:short, category:z.enum(['Frontend','Full-Stack']).optional(),
  description:z.string().trim().min(1).max(500),
  detailedDescription:z.string().trim().max(5000).optional(),
  stack:z.array(short).min(1).max(32), githubLink:link,liveLink:link,
  featured:z.boolean(),order:z.number().int().min(0).max(9999)
})
export const contact=z.strictObject({
  name:z.string().trim().min(2).max(50),email:z.string().trim().toLowerCase().pipe(z.email().max(254)),
  text:z.string().trim().min(10).max(1000),
  topic:z.enum(['Just Saying Hi','Collaboration','Work']).default('Just Saying Hi'),
  website:z.literal('').optional(), token:z.string().max(2048).optional()
})
export const login=z.strictObject({
  username:z.string().min(1).max(100), password:z.string().min(1).max(256),
  code:z.string().regex(/^\d{6}$/).optional()
})
export async function verifyContact(token,origin){
  const secret=process.env.TURNSTILE_SECRET
  if(!secret)return process.env.NODE_ENV==='development'
  if(!token||!origin)return false
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',body:new URLSearchParams({secret,response:token}),signal:AbortSignal.timeout(6000)
  })
  if(!response.ok)return false
  const data=await response.json()
  return data.success===true&&data.action==='contact'&&data.hostname===new URL(origin).hostname
}
