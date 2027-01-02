import Header from './Header'
import Archive from './Archive'
import About from './About'
import Contact from './Contact'
import './letters.css'
import {useEffect} from 'react'

export default function Portfolio(){
  const path=location.pathname.replace(/\/+$/,'')
  useEffect(()=>{
    const id=path==='/projects'?'work':location.hash.slice(1)
    if(id)document.getElementById(id)?.scrollIntoView()
  },[path])
  if(path&&path!=='/projects')return <main className="wrap"><h1>404<span>.</span></h1><a className="action" href="/">Back to portfolio</a></main>
  return <><Header/><main className="wrap"><Archive/><About/><Contact/></main></>
}
