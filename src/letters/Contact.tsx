import {useEffect,useRef,useState,type FormEvent} from 'react'
import Dialog from './Dialog'
import {api} from './Archive'

const sitekey=import.meta.env.VITE_TURNSTILE_SITE_KEY
type Widget={render:(el:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void}
declare global {interface Window {turnstile?:Widget}}
function Challenge({token}:{token:(s:string)=>void}){
  const ref=useRef<HTMLDivElement>(null)
  const [failed,fail]=useState(false)
  useEffect(()=>{
    if(!sitekey)return
    let id:string|undefined
    const script=document.createElement('script')
    function render(){
      if(!window.turnstile||!ref.current)return fail(true)
      id=window.turnstile.render(ref.current,{sitekey,action:'contact',callback:token,'expired-callback':()=>token(''),'error-callback':()=>{token('');fail(true)}})
    }
    if(window.turnstile)render()
    else{script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=render;script.onerror=()=>fail(true);document.head.append(script)}
    return ()=>{script.onload=null;script.onerror=null;script.remove();if(id)window.turnstile?.remove(id)}
  },[token])
  return <><div ref={ref}/>{failed&&<p role="alert">Verification unavailable. Please try again or use LinkedIn.</p>}</>
}
const topics=['Just Saying Hi','Collaboration','Work']
const empty={name:'',email:'',text:'',website:'',topic:topics[0]}
export default function Contact(){
  const [open,toggle]=useState(false)
  const [draft,set]=useState(empty)
  const [stage,step]=useState('write')
  const [token,verify]=useState('')
  const [error,report]=useState('')
  const [attempt,retry]=useState(0)
  function review(e:FormEvent){
    e.preventDefault()
    if(draft.name.trim().length<2||draft.text.trim().length<10)return report('Enter your name and at least 10 characters in the message.')
    report('');verify('');step('review')
  }
  async function send(){
    report('');step('sending')
    try{
      const r=await fetch(api+'/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...draft,token}),signal:AbortSignal.timeout(15000)})
      if(!r.ok||!(await r.json()).success)throw Error(r.status===429?'limit':'send')
      set(empty);step('done')
    }catch(e){
      verify('');retry(n=>n+1);step('review')
      report(e instanceof Error&&e.message==='limit'?'Too many messages. Please try again later.':'Delivery could not be confirmed. Your draft is still here.')
    }
  }
  return <footer id="contact"><h2>Contact</h2><div className="end"><button className="talk" onClick={()=>toggle(true)}>Write to Me<span>.</span></button><div><a href="https://github.com/4gshin">GitHub</a><a href="https://linkedin.com/in/4gshin">LinkedIn</a></div></div>
    <div className="base"><span>© {new Date().getFullYear()} Agshin Heybatli · <a href="https://unsplash.com/photos/IKUYGCFmfw4" target="_blank" rel="noopener noreferrer">Photo</a></span><a href="#top">Back to Top</a></div>
    {open&&<Dialog label="Contact" close={()=>{toggle(false);verify('');report('');if(stage==='done')step('write')}}>
    <div className="letter"><h3>Write to Me<span>.</span></h3>
    {stage==='write'?<form onSubmit={review}>
      <div className="pair"><label>Your Name<input required autoComplete="name" value={draft.name} onChange={e=>set({...draft,name:e.target.value})} maxLength={50} placeholder="Alex Morgan"/></label>
      <label>Email<input type="email" required autoComplete="email" value={draft.email} onChange={e=>set({...draft,email:e.target.value})} maxLength={254} placeholder="alex@example.com"/></label></div>
      <label hidden>Website<input tabIndex={-1} autoComplete="off" name="website" value={draft.website} onChange={e=>set({...draft,website:e.target.value})}/></label>
      <fieldset><legend>What’s on your mind?</legend><div className="topics">{topics.map(t=><button key={t} type="button" aria-pressed={draft.topic===t} onClick={()=>set({...draft,topic:t})}>{t}</button>)}</div></fieldset>
      <label>Message<textarea required rows={4} minLength={10} maxLength={1000} value={draft.text} onChange={e=>set({...draft,text:e.target.value})} placeholder="Hey Agshin, …"/></label>
      <div className="foot"><small>{draft.text.length} / 1000</small><button className="action">Preview Message ↗</button></div>
    </form>:stage==='done'?<section id="done"><p role="status">Thanks! Your message reached my inbox.</p><button className="action" onClick={()=>step('write')}>New Message</button></section>:
    <section id="review"><p>{draft.name} / {draft.email} · {draft.topic}</p><p id="body">{draft.text}</p>
      <Challenge key={attempt} token={verify}/>
      <div className="foot"><button disabled={stage==='sending'} onClick={()=>step('write')}>← Edit</button><button className="action" disabled={stage==='sending'||!!sitekey&&!token} onClick={send}>{stage==='sending'?'Sending…':'Send message ↗'}</button></div></section>}
    {error&&<p role="alert">{error}</p>}</div></Dialog>}
  </footer>
}
