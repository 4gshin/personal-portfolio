import {lazy,StrictMode,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
const path=location.pathname.replace(/\/+$/,'')||'/'
const Page=lazy(()=>path==='/admin'?import('./pages/Admin.jsx'):import('./letters/Portfolio'))
createRoot(document.getElementById('root')!).render(<StrictMode><Suspense fallback={<p>Loading…</p>}><Page/></Suspense></StrictMode>)
