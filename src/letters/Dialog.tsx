import {useEffect,useRef,type ReactNode} from 'react'
export default function Dialog({label,close,children}:{label:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    document.documentElement.classList.add('locked')
    return ()=>{dialog.close();document.documentElement.classList.remove('locked')}
  },[])
  return <dialog ref={ref} aria-labelledby="meta" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="inside"><div className="bar"><span id="meta">{label}</span><button className="close" onClick={close} aria-label="Close">×</button></div><div id="detail">{children}</div></div>
  </dialog>
}
