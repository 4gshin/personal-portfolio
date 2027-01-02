import {useEffect, useState} from 'react'

export function useClock(zone:string) {
  const [now,setNow]=useState(()=>new Date())
  useEffect(()=>{
    const id=setInterval(()=>setNow(new Date()),1000)
    return ()=>clearInterval(id)
  },[])
  return now.toLocaleTimeString('en-GB',{timeZone:zone,hour12:false})
}

export default function Header(){
  const [active,setActive]=useState('')
  const time=useClock('Europe/Istanbul')
  const links=['Work','About','Contact']
  useEffect(()=>{
    function scroll(){
      const visible=Array.from(document.querySelectorAll('#work,#about,#contact')).filter(el=>el.getBoundingClientRect().top<innerHeight*.4)
      setActive(scrollY+innerHeight>=document.documentElement.scrollHeight-3?'contact':visible.at(-1)?.id||'')
    }
    scroll()
    window.addEventListener('scroll',scroll,{passive:true})
    return ()=>window.removeEventListener('scroll',scroll)
  },[])
  return <>
    <header><div className="wrap"><a className="brand" href="#top" aria-label="Agshin Heybatli, home">agshin</a>
      <nav>{links.map(link=><a key={link} className={link.toLowerCase()===active?'here':''} href={'#'+link.toLowerCase()}>{link}</a>)}</nav>
    </div></header>
    <section className="hero wrap">
      <img className="road" src="/letters/desk.jpg" alt="Code on a desktop monitor beside a laptop at night"/>
      <div className="name"><div className="tag">Baku <i/> Ankara</div><h1>Agshin<br/>Heybatli<span>.</span></h1><p>Software Engineering Student <b>/</b> Web Developer</p></div>
      <div className="edge"><a href="#work" className="scroll">Explore Work <span/></a><div>Ankara, TR &nbsp; <time>{time}</time></div></div>
    </section>
  </>
}
