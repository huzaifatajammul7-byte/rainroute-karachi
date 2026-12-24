import {motion} from 'framer-motion'
import {Link} from 'react-router-dom'
import {AlertTriangle,MapPin,RefreshCw,ShieldCheck,Clock,FlaskConical} from 'lucide-react'
import type {Report} from '../types'
import {catLabel,label,sevColor,timeAgo,isOutdated} from '../utils/format'

export const fadeUp={initial:{opacity:0,y:24},whileInView:{opacity:1,y:0},viewport:{once:true,margin:'-60px'},transition:{duration:.55}}
export function Page({children}:{children:any}){return <motion.main initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.35}} className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">{children}</motion.main>}
export function Skeleton({className='h-32'}:{className?:string}){return <div className={`glass animate-pulse rounded-2xl ${className}`}/>}
export function LoadingGrid({n=6}:{n?:number}){return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({length:n}).map((_,i)=><Skeleton key={i}/>)}</div>}
export function ErrorState({error,retry}:{error:any;retry?:()=>void}){
  return <div className="glass rounded-2xl p-6 text-center"><AlertTriangle className="mx-auto text-amber-300" size={34}/>
  <h3 className="mt-3 font-display text-lg font-bold">Live data unavailable</h3>
  <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">{error?.message||'The API could not be reached. We will not invent reports, statistics or routes.'}</p>
  {retry&&<button onClick={retry} className="btn btn-primary mt-4"><RefreshCw size={16}/> Retry</button>}</div>}
export function Empty({title='Nothing here yet',text='No records match this view right now.'}:{title?:string;text?:string}){
  return <div className="glass rounded-2xl p-8 text-center"><MapPin className="mx-auto text-cyan-300"/><h3 className="mt-3 font-display font-bold">{title}</h3><p className="mt-1 text-sm text-slate-400">{text}</p></div>}
export function Badge({children,color}:{children:any;color?:string}){
  return <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide" style={{background:color?color+'26':'rgba(34,211,238,.14)',color:color||'#67e8f9',border:`1px solid ${color||'#22d3ee'}55`}}>{children}</span>}
export function ReportBadges({r}:{r:Report}){
  const verified=r.status==='verified'||(r.verificationCount||0)>=3
  return <div className="flex flex-wrap gap-1.5">
    <Badge color={sevColor(r.severity)}>{r.severity}</Badge><Badge>{label(r.status)}</Badge>
    {verified?<Badge color="#22c55e"><ShieldCheck size={11}/>Verified</Badge>:<Badge color="#facc15">Unverified</Badge>}
    {isOutdated(r.createdAt)&&<Badge color="#94a3b8"><Clock size={11}/>Outdated</Badge>}
    {r.simulated&&<Badge color="#c084fc"><FlaskConical size={11}/>Simulated demo</Badge>}
  </div>}
export function ReportCard({r}:{r:Report}){
  return <motion.article {...fadeUp} whileHover={{y:-4}} className="glass overflow-hidden rounded-2xl shadow-card">
    {r.imageUrl?<img src={r.imageUrl} alt={r.title} className="h-40 w-full object-cover"/>:
    <div className="flex h-32 items-end bg-gradient-to-br from-blue-900 via-cyan-950 to-slate-900 p-4"><span className="font-display text-sm font-bold text-cyan-200">{catLabel(r.category)}</span></div>}
    <div className="p-5"><ReportBadges r={r}/>
      <Link to={`/reports/${r._id}`} className="mt-3 block font-display text-lg font-bold leading-snug hover:text-cyan-300">{r.title}</Link>
      <p className="mt-2 line-clamp-2 text-sm text-slate-400">{r.description}</p>
      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1"><MapPin size={13}/>{r.area||r.address||'Karachi'}</span><span>{timeAgo(r.createdAt)}</span></div>
      <div className="mt-3 flex justify-between border-t border-white/10 pt-3 text-xs"><span className="text-slate-500">{r.trackingId||r._id.slice(-8)}</span>
      <span className="font-semibold text-cyan-300">✓ {r.verificationCount||0} confirmations</span></div>
    </div></motion.article>}
export function Stat({label:lbl,value,icon,sub}:{label:string;value:any;icon:any;sub?:string}){
  const Icon=icon;return <motion.div {...fadeUp} className="glass rounded-2xl p-5 shadow-card">
  <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-widest text-slate-400">{lbl}</span>
  <span className="rounded-xl bg-cyan-400/10 p-2 text-cyan-300"><Icon size={19}/></span></div>
  <div className="mt-2 font-display text-3xl font-extrabold">{value}</div>{sub&&<p className="mt-1 text-xs text-slate-400">{sub}</p>}</motion.div>}
export function SectionTitle({eyebrow,title,text}:{eyebrow:string;title:string;text?:string}){
  return <motion.div {...fadeUp} className="mb-8 max-w-3xl"><p className="text-xs font-extrabold uppercase tracking-[.25em] text-cyan-300">{eyebrow}</p>
  <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{title}</h2>{text&&<p className="mt-3 text-slate-400">{text}</p>}</motion.div>}
