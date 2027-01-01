import React, {useState, useRef, useEffect} from 'react'
import './Admin.css'
const desk = '/letters/desk.jpg'

const api = (import.meta.env.VITE_V2_API_URL || '/api').replace(/\/$/,'')
const blank = {category:'Frontend',title:'',type:'',description:'',detailedDescription:'',githubLink:'',liveLink:'',stack:[],order:1,featured:false}
const pad = n=>String(n).padStart(2,'0')
const safe = s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
const sort = items=>[...items].sort((a,b)=>(Number(a.order)||Infinity)-(Number(b.order)||Infinity))
const date = d=>isNaN(Date.parse(d))?'':new Date(d).toLocaleDateString('en-GB',{month:'short',day:'numeric',year:'numeric'})
export async function request(path,method='GET',body){
  const res=await fetch(api+path,{method,credentials:'include',cache:'no-store',headers:{'X-Portfolio-Admin':'1',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
  if(!res.ok)throw Object.assign(new Error(res.status===429?'Too many attempts. Try again later.':'Request failed.'),{status:res.status})
  return res.status===204?null:res.json().catch(()=>null)
}
function Modal({children,close}){
  const ref=useRef(null)
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close()},[])
  return <dialog ref={ref} aria-labelledby="panelTitle" onCancel={e=>{e.preventDefault();close()}}><div className="inside"><button className="close" aria-label="Close" onClick={close}>×</button>{children}</div></dialog>
}
export default function Admin({demo=null}){
  const [session,setSession]=useState(demo?'out':'checking')
  const [visible,reveal]=useState(false)
  const [db,setDb]=useState(()=>{if(demo)try{const data=JSON.parse(localStorage.getItem('agshin-admin-demo-v1'));if(Array.isArray(data?.projects)&&Array.isArray(data?.messages))return data}catch{}return demo||{projects:[],messages:[]}})
  const [tab,setTab]=useState('Overview'),[query,setQuery]=useState(''),[filter,setFilter]=useState(false)
  const [panel,setPanel]=useState(null),[note,setNote]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false)
  const timer=useRef(),sequence=useRef(0)
  function tell(msg){clearTimeout(timer.current);setNote(msg);timer.current=setTimeout(()=>setNote(''),3200)}
  function go(t){setTab(t);setQuery('');setFilter(false);setErr('');window.scrollTo(0,0)}
  function open(kind,item){setErr('');setPanel({kind,item})}
  function close(){if(!busy){setPanel(null);setErr('')}}
  function lock(){sequence.current++;setSession('out');setPanel(null);setErr('');setTab('Overview');setQuery('');setFilter(false);if(!demo)setDb({projects:[],messages:[]})}
  async function load(){
    const seq=++sequence.current
    try{
      await request('/admin/check')
      const [projects,messages]=await Promise.all([request('/projects'),request('/messages')])
      if(seq!==sequence.current)return
      if(!Array.isArray(projects)||!Array.isArray(messages))throw Error()
      setDb({projects,messages});setSession('in')
    }catch(e){if(seq===sequence.current){if([401,403].includes(e.status))lock();else setSession('failed')}}
  }
  useEffect(()=>{if(!demo)load();return ()=>{sequence.current++;clearTimeout(timer.current)}},[demo])
  async function run(fn){
    if(busy)return
    setBusy(true);setErr('')
    try{await fn()}catch(e){if(e.status===401||e.status===403){lock();setErr('Please sign in again.')}else setErr(e.status===429?e.message:'Could not complete the request. Please try again.')}
    finally{setBusy(false)}
  }
  function login(e){
    e.preventDefault()
    reveal(false)
    if(demo){setSession('in');return}
    const values=Object.fromEntries(new FormData(e.currentTarget))
    run(async()=>{const result=await request('/admin/login','POST',values);if(!result?.success){setErr('Sign-in failed.');return}await load()})
  }
  const projects=sort(db.projects),messages=[...db.messages].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))
  function update(collection,item,remove=false){
    run(async()=>{
      const id=item._id
      if(demo){
        const list=remove?db[collection].filter(x=>x._id!==id):id?db[collection].map(x=>x._id===id?item:x):[...db[collection],{...item,_id:String(Date.now())}]
        const next={...db,[collection]:list}
        setDb(next)
        try{localStorage.setItem('agshin-admin-demo-v1',JSON.stringify(next));tell(remove?'Removed locally':'Saved locally')}catch{tell('Changes kept in this tab only')}
      }else{
        const payload=Object.fromEntries(Object.keys(blank).map(k=>[k,item[k]]))
        await request('/'+collection+(id?'/'+encodeURIComponent(id):''),remove?'DELETE':id?'PUT':'POST',remove?undefined:payload)
        await load();tell(remove?'Removed':'Saved')
      }
      setPanel(null)
    })
  }
  function upload(item,file){
    if(!file)return
    if(file.size>2097152||!['image/png','image/jpeg','image/webp'].includes(file.type))return setErr('Choose a PNG, JPEG or WebP up to 2 MB.')
    run(async()=>{
      const r=await fetch(api+'/projects/'+encodeURIComponent(item._id)+'/cover',{
        method:'PUT',credentials:'include',headers:{'Content-Type':file.type,'X-Portfolio-Admin':'1'},body:file
      })
      if(!r.ok)throw Object.assign(Error(),{status:r.status})
      await load();setPanel(null);tell('Cover saved')
    })
  }
  function save(e){
    e.preventDefault()
    const raw=Object.fromEntries(new FormData(e.currentTarget)),item={...panel.item}
    for(const k of Object.keys(blank))item[k]=(raw[k]||'').trim()
    item.stack=[...new Set(item.stack.split(',').map(s=>s.trim()).filter(Boolean))]
    item.featured=!!raw.featured;item.order=Number(raw.order)
    if(!item.title||!item.type||!item.description||!item.stack.length)return setErr('Enter a title, type, summary and technology.')
    if([item.liveLink,item.githubLink].some(link=>link&&!safe(link)))return setErr('Links must start with https://')
    update('projects',item)
  }
  const status=demo?'Local preview':'Admin'
  const alert=err&&<p role="alert">{err}</p>
  const brand=<div className="brand">agshin<span>.</span> <small>/ {status}</small></div>
  if(session!=='in')return <div className="agadmin"><main className="access">
    <div className="cover"><img src={desk} alt=""/><div className="brand">agshin<span>.</span></div><div className="byline"><div className="tag">Personal portfolio</div><div>Agshin<br/>Heybatli<span>.</span></div></div></div>
    <div className="entry"><div className="login">
    <div className="tag"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v3"/></svg> Portfolio admin</div>
    <h1>Sign in<span>.</span></h1>
    {session==='checking'?<p>Checking session…</p>:<form onSubmit={login}>
    {session==='failed'&&<p role="alert">Admin API unavailable. <button type="button" onClick={()=>run(load)} disabled={busy}>Retry ↻</button></p>}
    <fieldset disabled={session==='failed'}>
    <label>Username<input name="username" autoCapitalize="none" spellCheck={false} autoComplete={demo?'off':'username'} defaultValue={demo?'agshin.demo':''} readOnly={!!demo} required maxLength={100}/></label>
    <label htmlFor="secret">Password</label><div className="password"><input id="secret" type={visible?'text':'password'} name="password" autoComplete={demo?'off':'current-password'} defaultValue={demo?'preview-only':''} readOnly={!!demo} required maxLength={256}/><button type="button" onClick={()=>reveal(!visible)}>{visible?'Hide':'Show'}</button></div>
    {!demo&&<label>Authenticator code<input name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required placeholder="000000"/></label>}
    {alert}<button type="submit" disabled={busy} className="primary">{busy?'Signing in…':'Sign in'} <span>→</span></button>
    </fieldset>
    {demo&&<small>Local preview · Demo credentials filled in for you.</small>}</form>}
    </div></div></main></div>
  const overview=tab==='Overview',isProjects=tab==='Projects'
  const match=str=>str.toLowerCase().includes(query.trim().toLowerCase())
  const shown=overview?projects:projects.filter(p=>(!filter||p.featured)&&match([p.title,p.type,...(p.stack||[])].join(' ')))
  const mail=overview?messages.slice(0,3):messages.filter(m=>match([m.name,m.email,m.text].join(' ')))
  const add=<button className="primary" onClick={()=>open('edit',{...blank,order:Math.max(0,...projects.map(p=>+p.order||0))+1})}>＋ New project</button>
  const x=panel?.item,k=panel?.kind
  return <div className="agadmin"><div className="shell">
    <header>{brand}<nav>{['Overview','Projects','Inbox'].map(t=><button key={t} aria-current={tab===t?'page':undefined} onClick={()=>go(t)}>{t}</button>)}</nav>
    <button className="muted" disabled={busy} onClick={()=>run(async()=>{if(!demo)await request('/admin/logout','POST');lock()})}>{demo?'Exit preview':'Sign out'} ↗</button></header>
    {overview?<section className="welcome"><img src={desk} alt=""/><div className="welcomeText"><div className="tag">Portfolio management</div><h1>Welcome back,<br/>Agshin<span>.</span></h1>{add}</div>
    <div className="metrics">{[['Projects',projects.length],['Featured',projects.filter(p=>p.featured).length],['Messages',messages.length]].map(([label,n])=><button key={label} onClick={()=>{go(label==='Messages'?'Inbox':'Projects');setFilter(label==='Featured')}}><strong>{pad(n)}</strong>{label}</button>)}</div></section>:
    <div className="heading"><h1>{tab}<span>.</span></h1>{isProjects&&add}</div>}
    {!panel&&alert}
    {!overview&&<div className="tools"><input aria-label="Search" type="search" placeholder={isProjects?'Search projects or technologies':'Search messages'} value={query} onChange={e=>setQuery(e.target.value)}/>{isProjects&&<button className="outline" aria-pressed={filter} onClick={()=>setFilter(!filter)}>★ Featured</button>}</div>}
    <div className={overview?'columns':''}>
    {(overview||isProjects)&&<section><div className="bar"><h2>Project archive</h2>{overview?<button onClick={()=>go('Projects')}>Manage ↗</button>:<small>{shown.length} results</small>}</div>
    {shown.map(p=><div className="row" key={p._id}><small>{pad(p.order||0)}</small><button className="title" onClick={()=>open('view',p)}>{p.title}</button><small className="type">{p.type}</small>
    <button className="star" disabled={busy} aria-label={'Feature '+p.title} aria-pressed={!!p.featured} onClick={()=>update('projects',{...p,featured:!p.featured})}>{p.featured?'★':'☆'}</button><button className="edit" onClick={()=>open('edit',p)}>Edit</button></div>)}{!shown.length&&<p>No matching projects.</p>}</section>}
    {!isProjects&&<section><div className="bar"><h2>{overview?'Latest messages':'Messages'}</h2>{overview?<button onClick={()=>go('Inbox')}>All mail ↗</button>:<small>{mail.length} results</small>}</div>
    {mail.map(m=><button className="mail" key={m._id} onClick={()=>open('message',m)}><b>{m.name}</b><small>{date(m.createdAt)}</small><span>{m.text}</span></button>)}{!mail.length&&<p>No messages found.</p>}</section>}</div>
    <footer><small>{demo?'Sample inbox · Local changes only':'Portfolio admin'}</small>{demo?<button onClick={()=>open('reset',{})}>Reset preview</button>:<button disabled={busy} onClick={()=>run(load)}>Refresh data ↻</button>}</footer>
    {panel&&<Modal close={close}><div className="tag">{k==='message'?date(x.createdAt):status}</div>
    <h2 id="panelTitle">{k==='edit'?x._id?'Edit project':'New project':k==='view'?x.title:k==='message'?x.name:k==='reset'?'Reset preview?':'Delete '+(x.title||'message')+'?'}<span>.</span></h2>
    {k==='edit'&&<form onSubmit={save}><div className="pair">{[['title','Title'],['type','Project type']].map(([key,label])=><label key={key}>{label}<input required name={key} maxLength={90} defaultValue={x[key]}/></label>)}</div>
    <label>Archive filter<select name="category" defaultValue={x.category||(x.type==='Full-Stack'?'Full-Stack':'Frontend')}><option>Frontend</option><option>Full-Stack</option></select></label>
    <label>Short description<textarea name="description" required maxLength={500} defaultValue={x.description}/></label>
    <label>Detailed description<textarea name="detailedDescription" maxLength={5000} rows={4} defaultValue={x.detailedDescription}/></label>
    <label>Technologies · comma separated<input name="stack" required maxLength={400} defaultValue={(x.stack||[]).join(', ')}/></label>
    <div className="pair"><label>GitHub URL<input type="url" name="githubLink" defaultValue={x.githubLink}/></label><label>Live URL<input type="url" name="liveLink" defaultValue={x.liveLink}/></label>
    <label>Display order<input type="number" name="order" min="0" max="9999" required defaultValue={x.order}/></label><label className="check"><input type="checkbox" name="featured" defaultChecked={x.featured}/> Featured</label></div>
    <div className="actions">{x._id&&<button type="button" className="danger" onClick={()=>open('delete',x)}>Delete</button>}<button disabled={busy} className="primary">Save project →</button></div></form>}
    {k==='view'&&<><p>{x.description}</p><p>{x.detailedDescription}</p>
    {!demo&&<label>Replace cover · PNG, JPEG or WebP up to 2 MB<input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={e=>upload(x,e.target.files[0])}/></label>}<small>{(x.stack||[]).join(' · ')}</small><div className="actions">{[x.githubLink,x.liveLink].map((s,i)=>safe(s)&&<a key={i} href={safe(s)} target="_blank" rel="noreferrer">{i?'Live site':'GitHub'} ↗</a>)}<button className="primary" onClick={()=>open('edit',x)}>Edit project</button></div></>}
    {k==='message'&&<><small>{x.email} · {x.topic||'Contact'}</small><p>{x.text}</p><div className="actions"><button className="danger" onClick={()=>open('remove',x)}>Delete</button>{/^[\w.+-]+@[\w.-]+$/.test(x.email)&&<a className="primary" href={'mailto:'+x.email}>Reply ↗</a>}</div></>}
    {['delete','remove','reset'].includes(k)&&<><p>{k==='reset'?'Replace local edits with the original sample data.':'This action cannot be undone.'}</p><div className="actions"><button onClick={close}>Cancel</button><button disabled={busy} className="primary" onClick={()=>{if(k==='reset'){try{localStorage.removeItem('agshin-admin-demo-v1')}catch{}setDb(demo);close();go('Overview')}else update(k==='delete'?'projects':'messages',x,true)}}>{k==='reset'?'Reset':'Delete'}</button></div></>}
    {alert}</Modal>}
    <div role="status">{note}</div>
  </div></div>
}
