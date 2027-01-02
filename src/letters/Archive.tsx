import {useState,useEffect} from 'react'
import originals from './projects.json'
import Dialog from './Dialog'
export const api=(import.meta.env.VITE_V2_API_URL||'/api').replace(/\/$/,'')
type Project = Omit<typeof originals[number],'preview'|'category'> & {preview?:string; coverName?:string; category?:string; liveLink?:string; detailedDescription?:string; _id?:string}
function url(value?:string){
  if(!value)return
  try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{return}
}
function Art({item}:{item:Project}){
  const image=item.coverName&&/^[a-f0-9-]{36}\.(jpeg|webp|png)$/.test(item.coverName)
    ?api+'/covers/'+item.coverName:originals.find(x=>x.githubLink===item.githubLink)?.preview
  if(image)return <img src={image} alt={item.title+' preview'}/>
  if(item.githubLink.endsWith('/cv-ai-matcher'))return <span className="mock cv"><strong>AI Resume Evaluator</strong><span>Upload your technical resume in PDF format for instant AI analysis.</span><span className="drop">Drop your PDF here</span><span className="analyze">Analyze Profile</span></span>
  if(item.githubLink.endsWith('/rentflow'))return <span className="mock rent"><span>THE FUTURE OF PREMIUM RENTALS</span><strong>Move like<br/>tomorrow.</strong><span className="fleet">Explore Fleet</span></span>
  return <span className="mock cv"><strong>{item.title}</strong><span>{item.stack.join(' · ')}</span></span>
}
export default function Archive(){
  const [items,setItems]=useState<Project[]>(originals)
  const [filter,setFilter]=useState('All')
  const [selected,select]=useState(0)
  const [open,toggle]=useState(false)
  useEffect(()=>{
    const ctrl=new AbortController()
    fetch(api+'/projects',{signal:ctrl.signal}).then(async r=>{
      if(!r.ok)return
      const data=await r.json()
      if(!Array.isArray(data))return
      const normalized:Project[]=data.filter(p=>typeof p?.title==='string').map(p=>({
        ...p,type:p.type||'Web',githubLink:p.githubLink||'',stack:Array.isArray(p.stack)?p.stack:[],
        category:p.category||originals.find(o=>o.githubLink===p.githubLink)?.category||p.type
      }))
      if(!ctrl.signal.aborted)setItems(normalized.sort((a,b)=>Number(b.featured||false)-Number(a.featured||false)||(a.order||Infinity)-(b.order||Infinity)))
    }).catch(()=>{/* Keep the curated archive available offline. */})
    return ()=>ctrl.abort()
  },[])
  const list=items.filter(p=>filter==='All'||p.category===filter)
  const index=selected<list.length?selected:0
  const p=list[index],next=(index+1)%Math.max(list.length,1)
  return <section id="work"><div className="bar"><h2>Project Archive</h2>
    <div className="filters" aria-label="Filter projects">{['All','Frontend','Full-Stack'].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{select(0);setFilter(f)}}>{f}</button>)}</div></div>
    {!p?<p>No projects in this category.</p>:<>
    <div className="gallery"><div id="list">{list.map((item,i)=><button key={item._id||item.title} className={'row'+(i===index?' on':'')} onPointerEnter={e=>{if(e.pointerType==='mouse')select(i)}} onFocus={()=>select(i)} onClick={()=>{select(i);toggle(true)}} onKeyDown={e=>{
      if(!['ArrowDown','ArrowUp'].includes(e.key))return
      e.preventDefault()
      const rows=e.currentTarget.parentElement!.querySelectorAll('button')
      rows[(i+(e.key==='ArrowDown'?1:-1)+list.length)%list.length].focus()
    }}><span>{item.title}</span><small>{item.type}</small><i/></button>)}</div>
    <div className="showcase"><button id="screen" onClick={()=>toggle(true)} aria-label={'View '+p.title}><span className="stage">{list.map((item,i)=><span key={item._id||item.title} className={'frame'+(index===i?' live':'')} aria-hidden={index!==i}><Art item={item}/></span>)}</span>
    <span className="cap"><span>{p.title} / {p.type}</span><span className="open">View Project</span></span></button>
    <div id="summary"><div key={p.title}><p>{p.description}</p><small>{p.stack.join(' · ')}</small>{url(p.githubLink)&&<a href={url(p.githubLink)} target="_blank" rel="noopener noreferrer">GitHub</a>}</div></div></div></div>
    {open&&<Dialog label={p.type} close={()=>toggle(false)}><h3>{p.title}<span>.</span></h3><div className="art"><Art item={p}/></div><p>{p.detailedDescription||p.description}</p><small>{p.stack.join(' · ')}</small>
      <div className="actions">{url(p.githubLink)&&<a className="action" href={url(p.githubLink)} target="_blank" rel="noopener noreferrer">View on GitHub</a>}{url(p.liveLink)&&<a href={url(p.liveLink)} target="_blank" rel="noopener noreferrer">Live site ↗</a>}
      {list.length>1&&<button id="next" onClick={e=>{select(next);e.currentTarget.closest('dialog')!.scrollTop=0}}>Next / {list[next].title}</button>}</div></Dialog>}
    </>}</section>
}
