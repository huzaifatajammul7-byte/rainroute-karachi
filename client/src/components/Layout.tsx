import {useEffect,useState} from 'react'
import {InstallAppButton} from './InstallApp'
import {Link,NavLink,Outlet,useNavigate} from 'react-router-dom'
import {AnimatePresence,motion} from 'framer-motion'
import {useQueryClient} from '@tanstack/react-query'
import {io} from 'socket.io-client'
import {CloudRain,Menu,X,Bell,LogOut,LayoutDashboard,Shield,Siren,WifiOff,MessageCircle,Mail,Phone} from 'lucide-react'
import {useAuth} from '../contexts/AuthContext'
import {SOCKET_URL,API_URL} from '../services/api'

const guestLinks=[['/','Home'],['/how-it-works','How It Works'],['/about','About'],['/contact','Contact']]
const memberLinks=[['/','Home'],['/map','Live Map'],['/reports','Reports'],['/routes','Safe Routes'],['/how-it-works','How It Works'],['/about','About'],['/contact','Contact']]
export const CONTACT={email:'huzaifatajammul7@gmail.com',phoneDisplay:'+92 325 8110049',tel:'tel:+923258110049',whatsapp:'https://wa.me/923258110049'}
export function Logo(){return <Link to="/" className="flex items-center gap-2.5">
  <span className="pulse-dot flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white"><CloudRain/></span>
  <span className="leading-none"><span className="block font-display text-lg font-extrabold tracking-tight">RAINROUTE</span>
  <span className="text-[11px] font-bold uppercase tracking-[.3em] text-cyan-300">Karachi</span></span></Link>}

export function Layout(){
  const {user,logout}=useAuth();const [open,setOpen]=useState(false);const [banner,setBanner]=useState<string|null>(null);const [offline,setOffline]=useState(false)
  const qc=useQueryClient();const nav=useNavigate()
  useEffect(()=>{
    const token=localStorage.getItem('rrk_token')
    const socket=io(SOCKET_URL,{auth:token?{token}:undefined,transports:['websocket','polling'],reconnectionAttempts:2,timeout:6000})
    const show=(msg:string)=>{setBanner(msg);setTimeout(()=>setBanner(null),6500)}
    socket.on('connect',()=>setOffline(false))
    // Real-time sockets need a long-lived server; on serverless hosting they
    // may be unavailable, so poll for updates and judge "offline" by the
    // API health endpoint instead of the socket.
    const poll=setInterval(()=>qc.invalidateQueries(),30000)
    const health=()=>fetch(`${API_URL}/health`).then(r=>setOffline(!r.ok)).catch(()=>setOffline(true))
    health();const healthTimer=setInterval(health,30000)
    socket.on('report:new',(r:any)=>{qc.invalidateQueries();show(`New report: ${r?.title||'a hazard was reported in Karachi'}`)})
    socket.on('report:updated',()=>{qc.invalidateQueries();show('A report status was updated.')})
    socket.on('verification:updated',()=>{qc.invalidateQueries();show('Community verification updated.')})
    socket.on('alert:new',(a:any)=>{qc.invalidateQueries({queryKey:['alerts']});show(`Alert: ${a?.title||'new area alert'}`)})
    socket.on('notification:new',(n:any)=>{qc.invalidateQueries({queryKey:['notifications']});show(n?.title||n?.message||'You have a new notification.')})
    return ()=>{socket.disconnect();clearInterval(poll);clearInterval(healthTimer)}
  },[qc,user?._id])
  const links=user?memberLinks:guestLinks
  const roleLink:[string,string,any]|null=user?.role==='field-officer'?['/officer','Officer',Siren]:(user?.role==='admin'||user?.role==='super-admin')?['/admin','Admin',Shield]:null
  return <div className="rain-bg min-h-screen">
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#050b18]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo/>
        <nav className="hidden items-center gap-1 lg:flex">{links.map(([to,l])=>
          <NavLink key={to} to={to} className={({isActive})=>`rounded-lg px-3 py-2 text-sm font-semibold ${isActive?'bg-cyan-400/15 text-cyan-200':'text-slate-300 hover:bg-white/5 hover:text-white'}`}>{l}</NavLink>)}</nav>
        <div className="hidden items-center gap-2 lg:flex">
          {user?<>
            {roleLink&&<Link className="btn btn-ghost !py-2" to={roleLink[0] as string}>{(()=>{const I=roleLink[2] as any;return <I size={16}/>})()}{roleLink[1]}</Link>}
            <Link className="btn btn-ghost !py-2" to="/dashboard"><LayoutDashboard size={16}/>Dashboard</Link><InstallAppButton/>
            <Link className="rounded-lg p-2 hover:bg-white/10" to="/dashboard/notifications" aria-label="Notifications"><Bell size={19}/></Link>
            <button className="rounded-lg p-2 hover:bg-white/10" aria-label="Log out" onClick={()=>{logout();nav('/')}}><LogOut size={19}/></button>
            <span className="max-w-[130px] truncate text-sm font-semibold">{user.name}</span></>
          :<><InstallAppButton/><Link className="btn btn-ghost !py-2" to="/login">Log in</Link><Link className="btn btn-primary !py-2" to="/register">Report a hazard</Link></>}
        </div>
        <button className="rounded-lg p-2 lg:hidden" onClick={()=>setOpen(!open)} aria-label="Menu">{open?<X/>:<Menu/>}</button>
      </div>
      <AnimatePresence>{open&&<motion.nav initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden border-t border-white/10 lg:hidden">
        <div className="space-y-1 px-4 py-4">{links.map(([to,l])=><NavLink key={to} onClick={()=>setOpen(false)} to={to} className="block rounded-lg px-3 py-2.5 font-semibold hover:bg-white/5">{l}</NavLink>)}
        {user?<><Link onClick={()=>setOpen(false)} className="block rounded-lg px-3 py-2.5 font-semibold" to="/dashboard">Dashboard</Link>
          {roleLink&&<Link onClick={()=>setOpen(false)} className="block rounded-lg px-3 py-2.5 font-semibold" to={roleLink[0] as string}>{roleLink[1]}</Link>}
          <button className="block px-3 py-2.5 font-semibold" onClick={()=>{logout();setOpen(false);nav('/')}}>Log out ({user.name})</button></>
        :<div className="flex gap-2 pt-2"><Link onClick={()=>setOpen(false)} className="btn btn-ghost flex-1" to="/login">Log in</Link><Link onClick={()=>setOpen(false)} className="btn btn-primary flex-1" to="/register">Register</Link></div>}
        <div className="pt-3"><InstallAppButton className="btn btn-primary w-full justify-center"/></div>
        </div></motion.nav>}</AnimatePresence>
    </header>
    {offline&&<div className="border-b border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-center text-sm text-amber-200">
      <WifiOff className="mr-2 inline" size={16}/>Live connection to the API ({API_URL}) is unavailable. Data shown may be incomplete — submissions will show an error, never a fake success.</div>}
    <AnimatePresence>{banner&&<motion.div initial={{opacity:0,y:-16}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="fixed left-1/2 top-20 z-[60] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border border-cyan-300/40 bg-[#081a33]/95 p-4 shadow-glow">
      <div className="flex gap-3"><Bell className="shrink-0 text-cyan-300"/><p className="text-sm font-semibold">{banner}</p>
      <button className="ml-auto" onClick={()=>setBanner(null)} aria-label="Dismiss"><X size={16}/></button></div></motion.div>}</AnimatePresence>
    <Outlet/>
    <footer className="mt-16 border-t border-white/10 bg-black/30">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-5 lg:px-8">
        <div className="md:col-span-2"><Logo/><p className="mt-4 max-w-md text-sm text-slate-400">Know the danger before you reach it. Community-powered waterlogging, drainage and flooding intelligence for Karachi.</p>
        <p className="mt-3 text-xs text-slate-500">Unknown areas are not automatically safe. Always judge conditions on the ground.</p></div>
        <div><h4 className="font-display font-bold">Explore</h4><ul className="mt-3 space-y-2 text-sm text-slate-400">
          {(user?memberLinks.slice(1,5):[['/how-it-works','How it works'],['/about','About'],['/contact','Contact'],['/register','Create account']]).map(([to,l])=><li key={to}><Link className="hover:text-cyan-300" to={to}>{l}</Link></li>)}</ul></div>
        <div><h4 className="font-display font-bold">Contact</h4><ul className="mt-3 space-y-2.5 text-sm text-slate-400">
          <li><a className="flex items-center gap-2 break-all hover:text-cyan-300" href={`mailto:${CONTACT.email}`}><Mail size={15} className="shrink-0 text-cyan-300"/>{CONTACT.email}</a></li>
          <li><a className="flex items-center gap-2 hover:text-cyan-300" href={CONTACT.tel}><Phone size={15} className="shrink-0 text-cyan-300"/>{CONTACT.phoneDisplay}</a></li>
          <li><a className="flex items-center gap-2 hover:text-cyan-300" href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} className="shrink-0 text-emerald-400"/>WhatsApp chat</a></li></ul></div>
        <div><h4 className="font-display font-bold">Platform</h4><ul className="mt-3 space-y-2 text-sm text-slate-400">
          <li><Link className="hover:text-cyan-300" to="/how-it-works">How it works</Link></li><li><Link className="hover:text-cyan-300" to="/about">About</Link></li>
          <li><Link className="hover:text-cyan-300" to="/contact">Contact</Link></li><li><Link className="hover:text-cyan-300" to="/register">Join the community</Link></li></ul></div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">© {new Date().getFullYear()} RainRoute Karachi · Map data © OpenStreetMap contributors · Simulated demo reports are always labeled.</div>
    </footer>
    <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Chat with RainRoute Karachi on WhatsApp"
      className="fixed bottom-5 right-5 z-[70] flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-[0_12px_32px_rgba(37,211,102,.45)] transition-transform duration-200 hover:scale-110 active:scale-95">
      <MessageCircle size={27}/></a>
  </div>
}
