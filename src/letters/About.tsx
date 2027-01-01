import {useState} from 'react'
import {useClock} from './Header'

const places=[
  {city:'Baku', country:'AZ', code:'GYD', zone:'Asia/Baku', title:'Baku Is Home',
    story:['The best part of being back in Baku is sitting around the table with my family. Dinner ends long before the conversation does.','Then a friend texts “You free?” and somehow a quick walk turns into a whole evening out.']},
  {city:'Ankara', country:'TR', code:'ESB', zone:'Europe/Istanbul', title:'After Class in Ankara',
    story:['Most days in Ankara, I go straight from class to the library. A seat by the window, a notebook and a couple of quiet hours usually do the trick.','The walk back is my favourite part. Sometimes there’s music, sometimes it’s just a bit of fresh air after a long day.']}
]
export default function About(){
  const [place,change]=useState(places[0])
  const [clock,toggle]=useState(false)
  const time=useClock(place.zone)
  const [h,m,s]=time.split(':').map(Number)
  return <section id="about">
    <div className="bar"><h2>About Me</h2><div className="places">{places.map(p=><button key={p.code} aria-pressed={place===p} onClick={()=>change(p)}>{p.city}</button>)}</div></div>
    <div className="story"><figure>
      <div className="film" hidden={clock}>{places.map(p=><img key={p.code} className={place===p?'live':''} aria-hidden={place!==p} alt={p.city+' ticket'} src={'/letters/'+p.city.toLowerCase()+'.svg'}/>)}</div>
      <div className="dial" hidden={!clock} aria-hidden="true"><div className="face"><b>{place.code}</b>{[30*h+m/2,6*m+s/10,6*s].map((v,i)=><i key={i} style={{transform:'rotate('+v+'deg)'}}/>)}</div></div>
      <figcaption><span>{place.city}, {place.country}</span><time>{time}</time><button id="swap" onClick={()=>toggle(!clock)}>{clock?'Ticket View':'Clock View'}</button></figcaption></figure>
      <div className="copy"><div id="words" aria-live="polite"><div key={place.code}><h3>{place.title}<span>.</span></h3>{place.story.map(p=><p key={p}>{p}</p>)}</div></div>
      <dl><div><dt>Studying</dt><dd>Software Engineering, Year 2</dd></div><div><dt>Exploring</dt><dd>AI Engineering</dd></div><div><dt>Working With</dt><dd>React, TypeScript, Node.js</dd></div></dl></div>
    </div></section>
}
