import 'dotenv/config'
import {cover} from './covers.js'
import {decodeSecret,matchStep} from './otp.js'
import express from 'express'
import { fileURLToPath } from 'node:url'
import {stagingConfig,preparePreview} from './staging.js'
import mongoose from 'mongoose'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcrypt'
import cookieParser from 'cookie-parser'
import { randomBytes, createHash } from 'node:crypto'
import { contact, project, login, verifyContact } from './validation.js'
import Message from './models/Message.js'
import Project from './models/Project.js'

const app=express()
const dev=process.env.NODE_ENV==='development'
const preview=stagingConfig(process.env)
const origins=preview?[preview.origin]:(process.env.FRONTEND_ORIGINS||(dev?'http://localhost:5173':'')).split(',').map(s=>s.trim()).filter(Boolean)
if(!origins.length||!process.env.ADMIN_USER||!process.env.ADMIN_PASSWORD_HASH||!process.env.MONGODB_URI)
  throw new Error('Configure allowed origins, admin and database before starting')
if(!dev&&(!process.env.TURNSTILE_SECRET||origins.some(o=>!o.startsWith('https://'))))
  throw new Error('Production requires Turnstile and HTTPS origins')

const secret=decodeSecret(process.env.ADMIN_TOTP_SECRET||'')
const usedCodes=mongoose.model('UsedCode',new mongoose.Schema({
  _id:Number,expiresAt:{type:Date,expires:0}
}))
const sessions=mongoose.model('AdminSession',new mongoose.Schema({
  digest:{type:String,unique:true},expiresAt:{type:Date,expires:0}
}))
const digest=value=>createHash('sha256').update(value).digest('hex')
const cookie=dev?'admin_v2':'__Host-admin_v2'
const options={httpOnly:true,secure:!dev,sameSite:'strict',path:'/'}
const lifetime=2*60*60*1000
app.set('trust proxy',Number(process.env.TRUST_PROXY_HOPS||0))
app.use(helmet(preview?{contentSecurityPolicy:{directives:{
  scriptSrc:["'self'",'https://challenges.cloudflare.com'],
  frameSrc:['https://challenges.cloudflare.com'],
  connectSrc:["'self'",'https://challenges.cloudflare.com'],
  frameAncestors:["'none'"]
}}}:{}))
if(preview){
  const root=fileURLToPath(new URL('./dist/',import.meta.url))
  app.use((_req,res,next)=>{res.set('X-Robots-Tag','noindex, nofollow');next()})
  app.get(['/','/projects','/admin'],(_req,res)=>res.sendFile('index.html',{root}))
  app.use(express.static(root,{index:false}))
}
app.use(cors({origin:origins,credentials:true,allowedHeaders:['Content-Type','X-Portfolio-Admin']}))
app.use(cookieParser())
app.use((req,res,next)=>{
  res.set('Cache-Control','no-store')
  if(!['GET','HEAD','OPTIONS'].includes(req.method)){
    if(!origins.includes(req.get('origin')))return res.sendStatus(403)
    if(req.path!=='/api/contact'&&req.get('X-Portfolio-Admin')!=='1')return res.sendStatus(403)
  }
  next()
})
app.use(express.json({limit:'16kb'}))
const limit=(minutes,count)=>rateLimit({windowMs:minutes*60000,limit:count,standardHeaders:true,legacyHeaders:false})
async function protect(req,res,next){
  const value=req.cookies[cookie]
  if(typeof value!=='string'||!await sessions.exists({digest:digest(value),expiresAt:{$gt:new Date()}}))
    return res.sendStatus(401)
  next()
}
app.post('/api/admin/login',limit(15,8),async(req,res)=>{
  const data=login.safeParse(req.body)
  if(!data.success)return res.sendStatus(400)
  const valid=await bcrypt.compare(data.data.password,process.env.ADMIN_PASSWORD_HASH)
  if(!valid||data.data.username!==process.env.ADMIN_USER)return res.sendStatus(401)
  const step=matchStep(secret,data.data.code)
  if(step===null)return res.sendStatus(401)
  try{await usedCodes.create({_id:step,expiresAt:new Date(Date.now()+120000)})}
  catch(error){if(error.code===11000)return res.sendStatus(401);throw error}
  const value=randomBytes(32).toString('hex')
  await sessions.create({digest:digest(value),expiresAt:new Date(Date.now()+lifetime)})
  res.cookie(cookie,value,{...options,maxAge:lifetime}).json({success:true})
})
app.post('/api/admin/logout',async(req,res)=>{
  const value=req.cookies[cookie]
  if(typeof value==='string')await sessions.deleteOne({digest:digest(value)})
  res.clearCookie(cookie,options).json({success:true})
})
app.get('/api/admin/check',protect,(_req,res)=>res.json({success:true}))
app.get('/api/messages',protect,async(_req,res)=>res.json(await Message.find().sort({createdAt:-1}).lean()))
app.post('/api/contact',limit(60,5),async(req,res)=>{
  const result=contact.safeParse(req.body)
  if(!result.success)return res.sendStatus(400)
  const {token,name,email,text,topic}=result.data
  if(!await verifyContact(token,req.get('origin')))return res.sendStatus(403)
  await Message.create({name,email,text,topic})
  res.status(201).json({success:true})
})
app.param('id',(req,res,next,id)=>mongoose.isObjectIdOrHexString(id)?next():res.sendStatus(400))
app.put('/api/projects/:id/cover',protect,limit(15,30),
  express.raw({type:['image/jpeg','image/png','image/webp'],limit:'2mb',inflate:false}),async(req,res)=>{
    const image=cover(req.body,req.get('Content-Type'))
    if(!image)return res.sendStatus(415)
    const result=await Project.updateOne({_id:req.params.id},{$set:image})
    if(!result.matchedCount)return res.sendStatus(404)
    res.json({coverName:image.coverName})
  })
app.get('/api/covers/:name',async(req,res)=>{
  if(!/^[a-f0-9-]{36}\.(png|jpeg|webp)$/.test(req.params.name))return res.sendStatus(404)
  const item=await Project.findOne({coverName:req.params.name}).select('+coverData')
  if(!item?.coverData)return res.sendStatus(404)
  res.set('Cross-Origin-Resource-Policy','same-site').type(item.coverName.split('.').pop()).send(Buffer.from(item.coverData))
})
app.get('/api/projects',async(_req,res)=>res.json(await Project.find().sort({order:1,createdAt:-1}).lean()))
app.post('/api/projects',protect,async(req,res)=>{
  const data=project.safeParse(req.body)
  if(!data.success)return res.sendStatus(400)
  res.status(201).json(await Project.create(data.data))
})
app.put('/api/projects/:id',protect,async(req,res)=>{
  const data=project.safeParse(req.body)
  if(!data.success)return res.sendStatus(400)
  const saved=await Project.findByIdAndUpdate(req.params.id,{$set:data.data},{new:true,runValidators:true})
  if(!saved)return res.sendStatus(404)
  res.json(saved)
})
for(const [route,Model] of [['messages',Message],['projects',Project]]){
  app.delete('/api/'+route+'/:id',protect,async(req,res)=>{
    if(!await Model.findByIdAndDelete(req.params.id))return res.sendStatus(404)
    res.sendStatus(204)
  })
}
app.get('/api/ping',(_req,res)=>res.send('pong'))
app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err)
  res.sendStatus([400,413,415].includes(err.status)?err.status:500)
})
await mongoose.connect(process.env.MONGODB_URI,preview?{dbName:preview.dbName}:{})
if(preview)await preparePreview(mongoose.connection,Project)
app.listen(process.env.PORT||5001)
