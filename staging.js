import {readFileSync} from 'node:fs'
import {project} from './validation.js'

export function stagingConfig(env){
  if(env.PORTFOLIO_STAGE!=='preview')return null
  if(env.NODE_ENV!=='production'||env.VITE_V2_API_URL)
    throw Error('Use secure cookies and same-origin requests in preview')
  const origin=env.RENDER_EXTERNAL_URL
  if(!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin))
    throw Error('Missing Render preview origin')
  return {origin,dbName:'portfolio_v2_preview'}
}

export function starterProjects(){
  const rows=JSON.parse(readFileSync(new URL('./src/letters/projects.json',import.meta.url),'utf8'))
  return rows.map(({preview,...fields})=>project.parse(fields))
}

export async function preparePreview(db,Project){
  if(db.name!=='portfolio_v2_preview')throw Error('Expected the isolated preview database')
  const flags=db.collection('setup')
  const key={_id:'initial-projects'}
  if(await flags.findOne(key))return
  if(!await Project.exists({}))await Project.insertMany(starterProjects())
  await flags.updateOne(key,{$setOnInsert:{createdAt:new Date()}},{upsert:true})
}
