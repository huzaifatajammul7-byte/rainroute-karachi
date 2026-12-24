import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useQuery} from '@tanstack/react-query'
import {motion} from 'framer-motion'
import {useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {z} from 'zod'
import {Droplets,Map,Route,Sparkles,Users,ShieldCheck,AlertTriangle,CheckCircle2,Camera,Brain,Radio,ArrowRight,Mail,Send,Lock,Phone,MessageCircle,BellRing,BarChart3,Siren,LogIn,UserPlus,ClipboardCheck} from 'lucide-react'
import {api,normalizeList} from '../services/api'
import type {Report,Analytics,AlertItem} from '../types'
import {Page,Stat,SectionTitle,ReportCard,LoadingGrid,ErrorState,Empty,fadeUp,Badge} from '../components/ui'
import {ReportsMap} from '../components/Map'
import {useAuth} from '../contexts/AuthContext'
import {Skeleton} from '../components/ui'
import {timeAgo} from '../utils/format'

export const useReports=(params:Record<string,any>={},key='reports')=>useQuery({
  queryKey:[key,params],
  queryFn:async()=>{const q=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==''&&v!=null)q.set(k,String(v))});
    return normalizeList<Report>(await api(`/reports?${q}`))}})
export const useAnalytics=()=>useQuery({queryKey:['analytics'],queryFn:()=>api<Analytics>('/analytics/overview')})


const CONTACT_CARDS=[
 [Mail,'Email us','huzaifatajammul7@gmail.com','mailto:huzaifatajammul7@gmail.com?subject=RainRoute%20Karachi%20enquiry','text-cyan-300'],
 [MessageCircle,'WhatsApp chat','+92 325 8110049','https://wa.me/923258110049','text-emerald-400'],
 [Phone,'Call / SIM','+92 325 8110049','tel:+923258110049','text-blue-300'],
]

function GuestHome(){
  const features=[
   [Map,'Live hazard map','Waterlogged roads, blocked drains and flooding pins across Karachi, colored by severity and labeled by freshness.'],
   [Brain,'AI photo analysis','Upload a photo and Gemini suggests the category, severity and a clear English summary — Roman Urdu and Urdu included.'],
   [Route,'Safe-route intelligence','Compare real routes by the reported hazards along each one, with a transparent 0–100 risk score.'],
   [ClipboardCheck,'Community verification','Neighbors confirm, update or flag every report — one transparent vote per person.'],
   [Siren,'Field-officer response','Admins assign officers who inspect with photo evidence; completion is verified before a report closes.'],
   [BarChart3,'Alerts & analytics','Area alerts, notifications and city-wide patterns by area, category and severity.'],
  ]
  const steps=[
   [UserPlus,'1 · Create your free account','Register in under a minute with your name, email and password.'],
   [Map,'2 · See what is happening','Open the live map, alerts and latest reports for your area.'],
   [Camera,'3 · Report & verify','Photograph a hazard, drop a pin, and confirm your neighbors’ reports.'],
   [Route,'4 · Travel warned','Check your route before you leave and avoid reported danger.'],
  ]
  const audiences=[
   [Users,'Citizens','Report hazards near your home and check conditions before every journey.'],
   [ShieldCheck,'Volunteers','Verify reports in your neighborhood so warnings stay accurate and fresh.'],
   [Siren,'Field officers','Receive assignments, inspect sites and submit photo evidence of the fix.'],
   [BarChart3,'Admins','Verify incidents, dispatch officers, broadcast alerts and read city analytics.'],
  ]
  return <>
  <section className="relative overflow-hidden">
    <div className="pointer-events-none absolute inset-0 opacity-60" style={{background:'radial-gradient(600px 300px at 75% 20%,rgba(34,211,238,.25),transparent),radial-gradient(500px 260px at 15% 80%,rgba(37,99,235,.3),transparent)'}}/>
    <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-16 text-center sm:px-6 lg:px-8 lg:pt-24">
      <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}><Badge><span className="pulse-dot h-2 w-2 rounded-full bg-cyan-300"/>Civic intelligence for Karachi · Water &amp; Rain</Badge></motion.div>
      <motion.h1 initial={{opacity:0,y:26}} animate={{opacity:1,y:0}} transition={{delay:.08}} className="mt-6 font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">
        Know the <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">danger</span><br/>before you reach it.</motion.h1>
      <motion.p initial={{opacity:0,y:26}} animate={{opacity:1,y:0}} transition={{delay:.16}} className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
        RainRoute Karachi is a community-powered warning system for waterlogged roads, blocked drains and flooding.
        Residents report hazards with photos, AI helps classify them, neighbors verify them — and you check the live map
        and your route before you travel.</motion.p>
      <motion.div initial={{opacity:0,y:26}} animate={{opacity:1,y:0}} transition={{delay:.24}} className="mt-9 flex flex-wrap justify-center gap-3">
        <Link to="/register" className="btn btn-primary !px-7 !py-3.5 text-base"><UserPlus size={19}/>Create free account</Link>
        <Link to="/login" className="btn btn-ghost !px-7 !py-3.5 text-base"><LogIn size={19}/>Log in</Link>
      </motion.div>
      <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.34}} className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
        {[ShieldCheck,Users,BellRing].map((Icon,i)=><span key={i} className="flex items-center gap-2"><Icon size={16} className="text-cyan-300"/>
          {['Free for every Karachi resident','Community-verified reports','AI assists — humans decide'][i]}</span>)}
      </motion.div>
      <p className="mx-auto mt-6 flex max-w-xl items-center justify-center gap-2 text-sm text-amber-200/90"><Lock size={15} className="shrink-0"/>
        The live map, reports and route planner open after login — this page explains what RainRoute is and how it works.</p>
    </div>
  </section>

  <Page>
    <section><SectionTitle eyebrow="What is RainRoute Karachi" title="The first person who sees a hazard warns everyone behind them"
      text="Every monsoon, Karachi residents discover flooded underpasses and submerged streets by driving into them. RainRoute turns street-level evidence — a photo, a pin, a short description in English, Urdu or Roman Urdu — into labeled, verifiable warnings the whole city can act on."/>
      <div className="grid gap-5 md:grid-cols-3">{[
        [Camera,'Report in seconds','GPS or map pin, a photo, and a few words. Every report gets a unique tracking ID.'],
        [Brain,'AI assists, humans decide','Gemini suggests category and severity. It never verifies a report or declares a road safe.'],
        [Route,'Travel with warnings','Verified reports power the live map, area alerts and hazard-aware route comparisons.'],
      ].map(([Icon,t,d]:any)=><motion.div key={t} {...fadeUp} className="glass rounded-2xl p-6">
        <span className="inline-flex rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><Icon/></span>
        <h3 className="mt-4 font-display text-lg font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></motion.div>)}</div>
    </section>

    <section className="mt-20"><SectionTitle eyebrow="Inside the platform" title="Everything that opens after you log in"/>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{features.map(([Icon,t,d]:any)=>
        <motion.div key={t} {...fadeUp} className="glass group rounded-2xl p-6 transition hover:border-cyan-300/40">
          <div className="flex items-start justify-between"><span className="inline-flex rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><Icon/></span>
          <span className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-400"><Lock size={11}/>After login</span></div>
          <h3 className="mt-4 font-display font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></motion.div>)}</div>
    </section>

    <section className="mt-20"><SectionTitle eyebrow="How it works" title="From sign-up to safer journeys"/>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([Icon,t,d]:any)=>
        <motion.div key={t} {...fadeUp} className="glass rounded-2xl p-6"><span className="inline-flex rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><Icon/></span>
        <h3 className="mt-4 font-display font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></motion.div>)}</div>
      <div className="mt-6 text-center"><Link to="/how-it-works" className="btn btn-ghost">Read the full pipeline <ArrowRight size={16}/></Link></div>
    </section>

    <section className="mt-20"><SectionTitle eyebrow="Who it is for" title="One platform, four roles"/>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{audiences.map(([Icon,t,d]:any)=>
        <motion.div key={t} {...fadeUp} className="glass rounded-2xl p-6"><Icon className="text-cyan-300"/>
        <h3 className="mt-4 font-display font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></motion.div>)}</div>
    </section>

    <section className="mt-20 grid items-start gap-8 lg:grid-cols-2">
      <motion.div {...fadeUp} className="glass rounded-3xl p-7">
        <h3 className="flex items-center gap-2 font-display text-xl font-bold"><ShieldCheck className="text-cyan-300"/>Trust &amp; safety rules</h3>
        <ul className="mt-4 space-y-3 text-sm text-slate-300">{[
          'Unknown or unreported areas are never shown as “safe”.',
          'Simulated demo reports are always labeled — never blended with real incidents.',
          'AI never verifies an incident or declares a route safe; people stay accountable.',
          'Outdated reports are labeled so you can judge freshness before trusting them.',
          'Role-based access: citizens, volunteers, officers and admins each see only their tools.',
        ].map(x=><li key={x} className="flex gap-2.5"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-300"/>{x}</li>)}</ul>
      </motion.div>
      <motion.div {...fadeUp}>
        <SectionTitle eyebrow="Talk to us" title="Questions? Reach the team directly"
          text="Email, WhatsApp or a plain phone call — whichever is easiest for you."/>
        <div className="space-y-3">{CONTACT_CARDS.map(([Icon,l,v,href,cls]:any)=>
          <a key={l} href={href} {...(href.startsWith('http')?{target:'_blank',rel:'noopener noreferrer'}:{})}
            className="glass flex items-center gap-4 rounded-2xl p-4 transition hover:border-cyan-300/40">
            <span className={`inline-flex rounded-xl bg-white/5 p-3 ${cls}`}><Icon size={20}/></span>
            <span><span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">{l}</span>
            <span className="font-bold text-white">{v}</span></span>
            <ArrowRight size={17} className="ml-auto text-slate-500"/></a>)}</div>
      </motion.div>
    </section>

    <motion.section {...fadeUp} className="mt-20 overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 p-8 text-center sm:p-12">
      <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold sm:text-4xl">See water where it shouldn't be? Warn the next person.</h2>
      <p className="mx-auto mt-3 max-w-xl text-blue-100">Create your free account to open the live map, check your route and report hazards in your area.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3"><Link to="/register" className="btn bg-white !px-7 !py-3.5 text-blue-800"><UserPlus size={18}/>Create free account</Link>
      <Link to="/login" className="btn border border-white/50 !px-7 !py-3.5 text-white"><LogIn size={18}/>Log in</Link></div>
    </motion.section>
  </Page></>
}

export function Home(){
  const {user,loading}=useAuth()
  if(loading)return <Page><Skeleton className="h-[420px]"/><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {[0,1,2,3].map(i=><Skeleton key={i} className="h-32"/>)}</div></Page>
  return user?<MemberHome/>:<GuestHome/>
}

function MemberHome(){
  const stats=useAnalytics();const latest=useReports({limit:6,page:1},'latest')
  const alerts=useQuery({queryKey:['alerts'],queryFn:async()=>normalizeList<AlertItem>(await api('/alerts')).items})
  const a=stats.data
  return <>
  <section className="relative overflow-hidden">
    <div className="pointer-events-none absolute inset-0 opacity-60" style={{background:'radial-gradient(600px 300px at 75% 20%,rgba(34,211,238,.25),transparent),radial-gradient(500px 260px at 15% 80%,rgba(37,99,235,.3),transparent)'}}/>
    <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:pt-20">
      <div>
        <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}><Badge><span className="pulse-dot h-2 w-2 rounded-full bg-cyan-300"/>Live civic intelligence · Karachi</Badge></motion.div>
        <motion.h1 initial={{opacity:0,y:26}} animate={{opacity:1,y:0}} transition={{delay:.08}} className="mt-5 font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
          Know the <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">danger</span><br/>before you reach it.</motion.h1>
        <motion.p initial={{opacity:0,y:26}} animate={{opacity:1,y:0}} transition={{delay:.16}} className="mt-5 max-w-xl text-lg text-slate-300">
          RainRoute Karachi turns community reports, AI photo analysis and live mapping into clear warnings about waterlogged roads, blocked drains and flooding hazards — before your journey hits them.</motion.p>
        <motion.div initial={{opacity:0,y:26}} animate={{opacity:1,y:0}} transition={{delay:.24}} className="mt-8 flex flex-wrap gap-3">
          <Link to="/map" className="btn btn-primary"><Map size={18}/>Open live map</Link>
          <Link to="/routes" className="btn btn-ghost"><Route size={18}/>Check my route</Link>
          <Link to="/dashboard/create-report" className="btn btn-ghost"><Camera size={18}/>Report a hazard</Link>
        </motion.div>
        <p className="mt-5 flex items-center gap-2 text-sm text-amber-200/90"><AlertTriangle size={16}/>No report on a road does not mean it is safe — it may simply be unreported.</p>
      </div>
      <motion.div initial={{opacity:0,scale:.96}} animate={{opacity:1,scale:1}} transition={{delay:.2,duration:.6}} className="relative">
        <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-blue-600/30 to-cyan-400/20 blur-2xl"/>
        <div className="relative">{latest.isLoading?<div className="glass h-[440px] animate-pulse rounded-2xl"/>:
          latest.isError?<ErrorState error={latest.error} retry={()=>latest.refetch()}/>:
          <ReportsMap reports={latest.data?.items||[]} height="440px" density/>}</div>
        <div className="glass absolute bottom-4 left-4 rounded-xl px-4 py-3 text-sm"><b className="text-cyan-300">{a?a.activeHazards:'—'}</b> active hazards reported
          <span className="block text-xs text-slate-400">Live from the RainRoute API · markers colored by severity</span></div>
      </motion.div>
    </div>
  </section>

  <Page>
    {alerts.data&&alerts.data.length>0&&<div className="mb-8 space-y-2">{alerts.data.slice(0,3).map(al=>
      <div key={al._id} className="flex gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4"><AlertTriangle className="shrink-0 text-amber-300"/>
      <div><b>{al.title}</b>{al.area&&<span className="text-slate-300"> · {al.area}</span>}<p className="text-sm text-slate-300">{al.message||al.description}</p>
      <span className="text-xs text-slate-500">{timeAgo(al.createdAt)}</span></div></div>)}</div>}

    {stats.isError?<ErrorState error={stats.error} retry={()=>stats.refetch()}/>:
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label="Total reports" value={a?a.totalReports:'…'} icon={Droplets} sub="All community submissions"/>
      <Stat label="Active hazards" value={a?a.activeHazards:'…'} icon={AlertTriangle} sub="Not yet resolved"/>
      <Stat label="Verified incidents" value={a?a.verifiedIncidents:'…'} icon={ShieldCheck} sub="Community + admin confirmed"/>
      <Stat label="Resolved" value={a?a.resolvedIncidents:'…'} icon={CheckCircle2} sub={a?.avgResolutionHours!=null?`Avg. resolution ${a.avgResolutionHours}h`:'Cleared incidents'}/>
    </div>}

    <section className="mt-20"><div className="flex flex-wrap items-end justify-between gap-4">
      <SectionTitle eyebrow="Latest evidence" title="Recently reported hazards" text="Verified, unverified, outdated and simulated-demo reports are always labeled — never blended together."/>
      <Link to="/reports" className="btn btn-ghost mb-8">All reports <ArrowRight size={16}/></Link></div>
      {latest.isLoading?<LoadingGrid/>:latest.isError?<ErrorState error={latest.error} retry={()=>latest.refetch()}/>:
       latest.data!.items.length?<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{latest.data!.items.map(r=><ReportCard key={r._id} r={r}/>)}</div>:
       <Empty title="No reports yet" text="Be the first to report a water hazard in your area."/>}
    </section>

    <section className="mt-20"><SectionTitle eyebrow="How it works" title="From street evidence to safer decisions"/>
      <div className="grid gap-5 md:grid-cols-3">{[
        [Camera,'1 · Report in seconds','Drop a pin or use GPS, add a photo, describe the hazard — in English, Urdu or Roman Urdu.'],
        [Brain,'2 · AI assists, humans decide','Gemini suggests category, severity and an English summary. It never verifies a report or declares a road safe.'],
        [Route,'3 · Travel with warnings','Community verification and admin review power the live map and hazard-aware route comparisons.'],
      ].map(([Icon,t,d]:any)=><motion.div key={t} {...fadeUp} className="glass rounded-2xl p-6"><span className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300 inline-flex"><Icon/></span>
        <h3 className="mt-4 font-display text-lg font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></motion.div>)}</div>
    </section>

    <section className="mt-20 grid items-center gap-8 lg:grid-cols-2">
      <motion.div {...fadeUp}><SectionTitle eyebrow="AI intelligence" title="Photo analysis with honest limits"
        text="Upload a photo and Gemini suggests what it sees — category, severity, observations and a safety note — as structured, validated data. Duplicate candidates are flagged for review. If AI is unavailable, reporting still works normally."/>
        <ul className="space-y-3 text-sm text-slate-300">{['Roman Urdu & Urdu descriptions summarized in clear English','Possible duplicates surfaced by location, category and description','Daily administrative summaries for operations teams','AI never independently verifies an incident or calls a route safe'].map(x=>
          <li key={x} className="flex gap-2"><Sparkles className="shrink-0 text-cyan-300" size={17}/>{x}</li>)}</ul></motion.div>
      <motion.div {...fadeUp} className="glass rounded-3xl p-6 shadow-glow">
        <div className="flex items-center justify-between"><b className="font-display">AI analysis preview</b><Badge>Illustrative format</Badge></div>
        <div className="mt-5 space-y-3 text-sm">{[['Suggested category','Flooded road'],['Suggested severity','High'],['Summary','Standing water covers most of the carriageway; vehicles slowing.'],['Safety note','Avoid driving through water of unknown depth.']].map(([k,v])=>
          <div key={k} className="rounded-xl bg-black/30 p-3"><span className="text-xs uppercase tracking-wider text-slate-500">{k}</span><p className="mt-1 font-semibold">{v}</p></div>)}
        <p className="text-xs text-slate-500">Example of the response format only — real analysis runs on your uploaded photo via the backend.</p></div>
      </motion.div>
    </section>

    <section className="mt-20"><SectionTitle eyebrow="Community impact" title="Karachi watching out for Karachi"/>
      <div className="grid gap-5 md:grid-cols-3">{[
        [Users,'Community verification','Neighbors confirm, update or flag reports — one transparent vote per person per report.'],
        [Radio,'Real-time updates','New reports, status changes and area alerts appear live via Socket.IO.'],
        [ShieldCheck,'Accountable response','Field officers are assigned, inspect with photo evidence, and admins verify completion.'],
      ].map(([Icon,t,d]:any)=><motion.div key={t} {...fadeUp} className="glass rounded-2xl p-6"><Icon className="text-cyan-300"/>
        <h3 className="mt-4 font-display font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></motion.div>)}</div>
    </section>

    <motion.section {...fadeUp} className="mt-20 overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 p-8 sm:p-12">
      <h2 className="max-w-2xl font-display text-3xl font-extrabold sm:text-4xl">See water where it shouldn't be? Warn the next person.</h2>
      <p className="mt-3 max-w-xl text-blue-100">One photo and a pin can reroute a family, an ambulance or a delivery rider around danger.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link to="/register" className="btn bg-white text-blue-800">Create free account</Link>
      <Link to="/map" className="btn border border-white/50 text-white">Explore the live map</Link></div>
    </motion.section>
  </Page></>
}

export function HowItWorks(){
  const steps=[
   ['Report','Citizens submit waterlogging, flooded roads, blocked drains, overflowing manholes, sewerage overflow, damaged drainage or water-supply issues with GPS/map pin and photo evidence. Each report gets a unique tracking ID.'],
   ['AI assist','Gemini (backend-only) analyzes the photo, suggests category/severity, summarizes Urdu/Roman Urdu in English and flags possible duplicates. Output is validated JSON. If AI is down, submission continues without it.'],
   ['Community verification','Other users confirm the hazard, mark it gone, or flag it inaccurate — once per person. Updated photo evidence can be attached.'],
   ['Admin & officers','Admins verify/reject/merge duplicates and assign field officers, who accept, inspect with notes + photos, and mark work complete for admin verification.'],
   ['Live map & routes','Verified and unverified reports appear with clear labels. Route planning checks reported hazards along alternatives and explains a transparent risk score — it never guarantees safety.'],
   ['Alerts & analytics','Area alerts, notifications and database-driven analytics help residents and operations teams see patterns by area, category and severity.']]
  return <Page><SectionTitle eyebrow="How it works" title="Evidence in. Warnings out." text="A transparent pipeline where AI assists and people remain accountable for every official status."/>
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{steps.map(([t,d],i)=>
      <motion.div key={t} {...fadeUp} className="glass rounded-2xl p-6"><span className="font-display text-4xl font-extrabold text-cyan-400/40">0{i+1}</span>
      <h3 className="mt-2 font-display text-lg font-bold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-slate-400">{d}</p></motion.div>)}</div>
    <div className="glass mt-10 rounded-2xl p-6"><h3 className="font-display font-bold">Trust rules we never break</h3>
    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-300">
      <li>Unknown or unreported areas are never shown as “safe”.</li><li>Simulated demo reports are always labeled “Simulated demo”.</li>
      <li>AI never verifies an incident or declares a route safe.</li><li>Outdated reports (&gt;48h) are labeled so you can judge freshness.</li></ul></div>
  </Page>
}

export function About(){
  return <Page><SectionTitle eyebrow="About" title="A civic-tech response to Karachi's rain reality"
    text="Every monsoon, Karachi residents discover flooded underpasses, submerged streets and overflowing drains by driving into them. RainRoute Karachi exists so the first person who sees a hazard can warn everyone behind them."/>
    <div className="grid gap-5 md:grid-cols-3">{[
      ['The problem','Waterlogging and drainage failures are hyper-local and fast-changing. Official information rarely reaches a driver in time.'],
      ['Our approach','Community evidence + AI assistance + accountable admin/officer workflows, on a members-only live map that opens after login, so reports stay accountable.'],
      ['The vision','A trusted, real-time water-hazard layer for Karachi that helps residents, responders and the city make better decisions during heavy rain.'],
    ].map(([t,d])=><motion.div key={t} {...fadeUp} className="glass rounded-2xl p-6"><h3 className="font-display font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></motion.div>)}</div>
    <div className="glass mt-8 rounded-2xl p-6 text-sm leading-relaxed text-slate-300">
      <b className="text-white">Track: Water and Rain.</b> Built as a full-stack prototype — React, Express, MongoDB, Socket.IO, Leaflet/OpenStreetMap and Google Gemini — with role-based access for citizens, volunteers, field officers and admins. Demo data is clearly labeled simulated and never presented as real verified incidents.</div>
  </Page>
}

const contactSchema=z.object({name:z.string().min(2,'Enter your name'),email:z.string().email('Enter a valid email'),subject:z.string().min(3,'Add a subject'),message:z.string().min(10,'Message must be at least 10 characters')})
export function Contact(){
  const [done,setDone]=useState(false)
  const {register,handleSubmit,formState:{errors},getValues}=useForm({resolver:zodResolver(contactSchema)})
  const submit=(v:any)=>{const prev=JSON.parse(localStorage.getItem('rrk_contact_messages')||'[]');prev.push({...v,at:new Date().toISOString()});
    localStorage.setItem('rrk_contact_messages',JSON.stringify(prev));setDone(true)}
  return <Page><SectionTitle eyebrow="Contact" title="Talk to the RainRoute team"/>
    <div className="grid gap-8 lg:grid-cols-5">
      <div className="space-y-3 lg:col-span-2">
        {CONTACT_CARDS.map(([Icon,l,v,href,cls]:any)=>
          <a key={l} href={href} {...(href.startsWith('http')?{target:'_blank',rel:'noopener noreferrer'}:{})}
            className="glass flex items-center gap-4 rounded-2xl p-5 transition hover:border-cyan-300/40">
            <span className={`inline-flex rounded-xl bg-white/5 p-3 ${cls}`}><Icon size={21}/></span>
            <span><span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">{l}</span>
            <span className="break-all font-bold text-white">{v}</span></span>
            <ArrowRight size={17} className="ml-auto shrink-0 text-slate-500"/></a>)}
        <p className="px-1 pt-1 text-xs text-slate-500">WhatsApp and calls both reach us on the same number. For emergencies or life-threatening flooding, contact local emergency services first — RainRoute is an information platform, not an emergency service.</p></div>
      <div className="glass rounded-2xl p-6 lg:col-span-3">
        {done?<div className="py-8 text-center"><CheckCircle2 className="mx-auto text-emerald-300" size={40}/>
          <h3 className="mt-3 font-display text-xl font-bold">Saved on this device</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">There is no contact endpoint in the API yet, so your message was stored locally in this browser only — it has <b>not</b> been sent. Use the email link to actually reach us, or open your mail app with it pre-filled:</p>
          <a className="btn btn-primary mt-5" href={`mailto:huzaifatajammul7@gmail.com?subject=${encodeURIComponent(getValues('subject')||'')}&body=${encodeURIComponent(getValues('message')||'')}`}>Open in mail app</a>
          <button className="btn btn-ghost ml-2 mt-5" onClick={()=>setDone(false)}>Write another</button></div>
        :<form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Name</label><input className="input" {...register('name')}/>{errors.name&&<p className="mt-1 text-xs text-red-300">{String(errors.name.message)}</p>}</div>
            <div><label className="label">Email</label><input className="input" type="email" {...register('email')}/>{errors.email&&<p className="mt-1 text-xs text-red-300">{String(errors.email.message)}</p>}</div></div>
          <div><label className="label">Subject</label><input className="input" {...register('subject')}/>{errors.subject&&<p className="mt-1 text-xs text-red-300">{String(errors.subject.message)}</p>}</div>
          <div><label className="label">Message</label><textarea rows={5} className="input" {...register('message')}/>{errors.message&&<p className="mt-1 text-xs text-red-300">{String(errors.message.message)}</p>}</div>
          <button className="btn btn-primary"><Send size={16}/>Save message locally</button>
          <p className="text-xs text-slate-500">Clearly labeled: this form stores to localStorage only until a backend contact endpoint exists.</p>
        </form>}
      </div>
    </div></Page>
}
