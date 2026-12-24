import {useMemo,useState} from 'react'
import {Link,useParams,useNavigate} from 'react-router-dom'
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query'
import {Search,MapPin,ShieldCheck,CheckCircle2,Flag,Clock,FlaskConical,RefreshCw,LocateFixed} from 'lucide-react'
import {api} from '../services/api'
import type {Report} from '../types'
import {Page,SectionTitle,ReportCard,LoadingGrid,ErrorState,Empty,Skeleton,Badge,ReportBadges} from '../components/ui'
import {ReportsMap} from '../components/Map'
import {useReports} from './Public'
import {CATEGORIES,SEVERITIES,STATUSES,AREAS,catLabel,label,timeAgo,sevColor,haversine} from '../utils/format'
import {useAuth} from '../contexts/AuthContext'

export function Filters({f,setF,showStatus=true}:{f:any;setF:(x:any)=>void;showStatus?:boolean}){
  const set=(k:string,v:string)=>setF({...f,[k]:v,page:1})
  return <div className="glass mb-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-5">
    <div className="relative lg:col-span-2"><Search className="absolute left-3 top-3 text-slate-500" size={17}/>
      <input className="input !pl-9" placeholder="Search title, description, area…" value={f.search||''} onChange={e=>set('search',e.target.value)}/></div>
    <select className="input" value={f.category||''} onChange={e=>set('category',e.target.value)}><option value="">All categories</option>
      {CATEGORIES.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}</select>
    <select className="input" value={f.severity||''} onChange={e=>set('severity',e.target.value)}><option value="">All severities</option>
      {SEVERITIES.map(s=><option key={s} value={s}>{label(s)}</option>)}</select>
    {showStatus?<select className="input" value={f.status||''} onChange={e=>set('status',e.target.value)}><option value="">All statuses</option>
      {STATUSES.map(s=><option key={s} value={s}>{label(s)}</option>)}</select>
    :<input className="input" placeholder="Area (e.g. Saddar)" value={f.area||''} onChange={e=>set('area',e.target.value)} list="rrk-areas"/>}
    <datalist id="rrk-areas">{AREAS.map(a=><option key={a} value={a}/>)}</datalist>
  </div>}

export function MapPage(){
  const [f,setF]=useState<any>({limit:200,page:1});const [density,setDensity]=useState(true);const [area,setArea]=useState('')
  const q=useReports({...f,area:area||undefined},'map-reports')
  const reports=q.data?.items||[]
  const updated=reports.reduce((m,r)=>Math.max(m,new Date(r.updatedAt||r.createdAt||0).getTime()),0)
  return <Page><SectionTitle eyebrow="Live Karachi map" title="Hazards reported across the city"
    text="Markers are colored by severity. Areas with no markers are unknown — not proven safe."/>
    <Filters f={f} setF={setF}/>
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="relative"><MapPin className="absolute left-3 top-3 text-slate-500" size={16}/>
        <input className="input !w-56 !pl-9" placeholder="Search by area…" value={area} onChange={e=>setArea(e.target.value)} list="rrk-areas"/></div>
      <label className="glass flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold">
        <input type="checkbox" checked={density} onChange={e=>setDensity(e.target.checked)} className="accent-cyan-400"/>Hazard density circles</label>
      <button className="btn btn-ghost !py-2.5" onClick={()=>q.refetch()}><RefreshCw size={15}/>Refresh</button>
      <span className="text-sm text-slate-400">{q.isLoading?'Loading…':`${reports.length} reports shown`}{updated?` · last updated ${timeAgo(new Date(updated).toISOString())}`:''}</span>
    </div>
    {q.isLoading?<Skeleton className="h-[560px]"/>:q.isError?<ErrorState error={q.error} retry={()=>q.refetch()}/>:
      <ReportsMap reports={reports} height="560px" density={density}/>}
    <div className="glass mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl p-4 text-xs font-semibold">
      <span className="text-slate-400">SEVERITY</span>
      {SEVERITIES.map(s=><span key={s} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{background:sevColor(s)}}/>{label(s)}</span>)}
      <span className="flex items-center gap-1 text-emerald-300"><ShieldCheck size={14}/>Verified</span>
      <span className="flex items-center gap-1 text-yellow-200">Unverified</span>
      <span className="flex items-center gap-1 text-slate-400"><Clock size={14}/>Outdated (&gt;48h)</span>
      <span className="flex items-center gap-1 text-purple-300"><FlaskConical size={14}/>Simulated demo</span>
    </div>
    <h3 className="mb-4 mt-10 font-display text-xl font-bold">Reports in this view</h3>
    {reports.length?<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{reports.slice(0,9).map(r=><ReportCard key={r._id} r={r}/>)}</div>
      :!q.isLoading&&<Empty title="No reports match" text="Try clearing filters — remember, no reports does not mean no hazard."/>}
  </Page>
}

export function ReportsPage(){
  const [f,setF]=useState<any>({limit:12,page:1})
  const q=useReports(f,'public-reports');const d=q.data
  return <Page><SectionTitle eyebrow="Public reports" title="Community hazard reports"
    text="Every report shows its verification state and freshness. Simulated demo data is always labeled."/>
    <Filters f={f} setF={setF}/>
    {q.isLoading?<LoadingGrid/>:q.isError?<ErrorState error={q.error} retry={()=>q.refetch()}/>:
     d!.items.length?<><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{d!.items.map(r=><ReportCard key={r._id} r={r}/>)}</div>
      <div className="mt-8 flex items-center justify-center gap-3 text-sm">
        <button className="btn btn-ghost" disabled={f.page<=1} onClick={()=>setF({...f,page:f.page-1})}>← Previous</button>
        <span className="text-slate-400">Page {d!.page} of {d!.pages} · {d!.total} reports</span>
        <button className="btn btn-ghost" disabled={f.page>=d!.pages} onClick={()=>setF({...f,page:f.page+1})}>Next →</button></div></>
     :<Empty/>}
  </Page>
}

export function ReportDetail(){
  const {id}=useParams();const {user}=useAuth();const nav=useNavigate();const qc=useQueryClient()
  const [note,setNote]=useState('');const [msg,setMsg]=useState<string|null>(null)
  const q=useQuery({queryKey:['report',id],queryFn:async()=>{const d:any=await api(`/reports/${id}`);return (d.report||d) as Report}})
  const nearby=useReports({limit:50,page:1},'nearby-all')
  const verify=useMutation({mutationFn:(decision:string)=>api(`/reports/${id}/verify`,{method:'POST',body:{decision,note} as any}),
    onSuccess:()=>{setMsg('Thanks — your verification was recorded.');qc.invalidateQueries()},
    onError:(e:any)=>setMsg(e.message)})
  if(q.isLoading)return <Page><Skeleton className="h-96"/></Page>
  if(q.isError)return <Page><ErrorState error={q.error} retry={()=>q.refetch()}/></Page>
  const r=q.data!;const c=r.location?.coordinates
  const near=(nearby.data?.items||[]).filter(x=>x._id!==r._id&&x.location&&c)
    .map(x=>({...x,_d:haversine(c![1],c![0],x.location!.coordinates[1],x.location!.coordinates[0])}))
    .sort((a,b)=>a._d-b._d).slice(0,3)
  const timeline=[['Reported',r.createdAt],['Current status: '+label(r.status),r.updatedAt||r.createdAt],
    [`Community: ${r.verificationCount||0} confirm · ${r.goneCount||0} gone · ${r.flagCount||0} flags`,undefined]]
  return <Page><Link to="/reports" className="text-sm font-semibold text-cyan-300">← All reports</Link>
    <div className="mt-4 grid gap-8 lg:grid-cols-5">
      <div className="lg:col-span-3">
        {r.imageUrl?<img src={r.imageUrl} alt={r.title} className="max-h-[420px] w-full rounded-3xl object-cover"/>
          :<div className="flex h-56 items-end rounded-3xl bg-gradient-to-br from-blue-900 via-cyan-950 to-slate-900 p-6"><span className="font-display font-bold text-cyan-200">{catLabel(r.category)} · no photo evidence</span></div>}
        <div className="mt-6"><ReportBadges r={r}/>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">{r.title}</h1>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
            <span className="flex items-center gap-1"><MapPin size={15}/>{r.address||r.area||'Karachi'}{r.area&&r.address?` · ${r.area}`:''}</span>
            <span>{timeAgo(r.createdAt)}{r.createdAt?` · ${new Date(r.createdAt).toLocaleString()}`:''}</span>
            <span>Tracking: <b className="text-slate-200">{r.trackingId||r._id}</b></span>
            <span>By {typeof r.user==='object'?r.user?.name||'Community member':'Community member'}</span></p>
          <p className="mt-5 leading-relaxed text-slate-200">{r.description}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[['Category',catLabel(r.category)],['Road condition',label(r.roadCondition)||'Not specified'],['Severity',label(r.severity)]].map(([k,v])=>
            <div key={k} className="glass rounded-xl p-4"><span className="text-xs uppercase tracking-wider text-slate-500">{k}</span><p className="mt-1 font-bold">{v}</p></div>)}
          </div>
          {r.aiAnalysis&&<div className="glass mt-6 rounded-2xl p-5"><h3 className="font-display font-bold">AI analysis <Badge>Assistive only</Badge></h3>
            <div className="mt-3 space-y-2 text-sm text-slate-300">
              {r.aiAnalysis.summary&&<p>{r.aiAnalysis.summary}</p>}
              {r.aiAnalysis.category&&<p>Suggested: <b>{catLabel(r.aiAnalysis.category)}</b> · {label(r.aiAnalysis.severity)} severity{r.aiAnalysis.confidence!=null?` · ${Math.round(r.aiAnalysis.confidence*100)}% confidence`:''}</p>}
              {Array.isArray(r.aiAnalysis.observations)&&<ul className="list-disc pl-5">{r.aiAnalysis.observations.map((o:string,i:number)=><li key={i}>{o}</li>)}</ul>}
              {r.aiAnalysis.safetyNote&&<p className="text-amber-200">{r.aiAnalysis.safetyNote}</p>}
              <p className="text-xs text-slate-500">AI does not verify this report. Status is controlled by community evidence and admin review.</p></div></div>}
        </div>
      </div>
      <aside className="space-y-5 lg:col-span-2">
        <ReportsMap reports={[r]} height="300px"/>
        <div className="glass rounded-2xl p-5"><h3 className="font-display font-bold">Status timeline</h3>
          <ol className="mt-4 space-y-4">{timeline.map(([t,d],i)=><li key={i} className="flex gap-3">
            <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${i===timeline.length-1?'bg-cyan-300':'bg-blue-500'}`}/>
            <div><p className="text-sm font-semibold">{t}</p>{d&&<p className="text-xs text-slate-500">{new Date(d as string).toLocaleString()}</p>}</div></li>)}</ol></div>
        <div className="glass rounded-2xl p-5"><h3 className="font-display font-bold">Community verification</h3>
          <p className="mt-1 text-sm text-slate-400">Seen this yourself? One vote per person — it stays transparent.</p>
          {user?<><textarea className="input mt-3" rows={2} placeholder="Optional note (e.g. water now ankle-deep)" value={note} onChange={e=>setNote(e.target.value)}/>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button disabled={verify.isPending} onClick={()=>verify.mutate('confirm')} className="btn bg-emerald-600 text-white !px-2 text-sm"><CheckCircle2 size={15}/>Confirm</button>
              <button disabled={verify.isPending} onClick={()=>verify.mutate('gone')} className="btn bg-slate-600 text-white !px-2 text-sm">It's gone</button>
              <button disabled={verify.isPending} onClick={()=>verify.mutate('flag')} className="btn bg-red-600/80 text-white !px-2 text-sm"><Flag size={15}/>Flag</button>
            </div></>
          :<button className="btn btn-primary mt-4 w-full" onClick={()=>nav('/login')}>Log in to verify this report</button>}
          {msg&&<p className="mt-3 rounded-xl bg-cyan-400/10 p-3 text-sm text-cyan-100">{msg}</p>}
          <div className="mt-4 grid grid-cols-3 text-center text-sm">
            <div><b className="text-emerald-300">{r.verificationCount||0}</b><span className="block text-xs text-slate-500">confirmed</span></div>
            <div><b>{r.goneCount||0}</b><span className="block text-xs text-slate-500">gone</span></div>
            <div><b className="text-red-300">{r.flagCount||0}</b><span className="block text-xs text-slate-500">flagged</span></div></div>
        </div>
        {near.length>0&&<div><h3 className="mb-3 flex items-center gap-2 font-display font-bold"><LocateFixed size={17} className="text-cyan-300"/>Nearby reports</h3>
          <div className="space-y-3">{near.map(x=><Link key={x._id} to={`/reports/${x._id}`} className="glass block rounded-xl p-4 hover:border-cyan-300/40">
            <b className="text-sm">{x.title}</b><p className="mt-1 text-xs text-slate-400">{x.area||'Karachi'} · {x._d.toFixed(1)} km away · {label(x.severity)}</p></Link>)}</div></div>}
      </aside>
    </div></Page>
}
