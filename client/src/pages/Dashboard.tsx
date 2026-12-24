import {useMemo,useState} from 'react'
import {NavLink,Outlet,Link,useNavigate} from 'react-router-dom'
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query'
import {useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {z} from 'zod'
import {LayoutDashboard,FileText,PlusCircle,LocateFixed,Bookmark,Bell,Settings,Camera,Sparkles,Trash2,CheckCheck,Droplets,ShieldCheck,CheckCircle2} from 'lucide-react'
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,PieChart,Pie,Cell} from 'recharts'
import {api,normalizeList} from '../services/api'
import type {Report,NotificationItem} from '../types'
import {Page,Stat,ReportCard,LoadingGrid,ErrorState,Empty,Skeleton,Badge,SectionTitle} from '../components/ui'
import {ReportsMap} from '../components/Map'
import {useReports} from './Public'
import {CATEGORIES,SEVERITIES,AREAS,PRESETS,catLabel,label,timeAgo,haversine} from '../utils/format'
import {useAuth} from '../contexts/AuthContext'

const NAV=[['','Overview',LayoutDashboard],['my-reports','My Reports',FileText],['create-report','Create Report',PlusCircle],
 ['nearby','Nearby Hazards',LocateFixed],['saved-routes','Saved Routes',Bookmark],['notifications','Notifications',Bell],['profile','Profile & Settings',Settings]]
export function DashboardLayout(){
  const {user}=useAuth()
  return <Page><div className="grid gap-6 lg:grid-cols-[240px_1fr]">
    <aside className="glass h-fit rounded-2xl p-3 lg:sticky lg:top-24">
      <div className="px-3 py-2"><b className="font-display">{user?.name}</b>
        <p className="text-xs capitalize text-cyan-300">{user?.role.replace('-',' ')} · {user?.area||'Karachi'}</p></div>
      <nav className="flex gap-1 overflow-x-auto lg:flex-col">{NAV.map(([to,l,Icon]:any)=>
        <NavLink key={to} end={to===''} to={`/dashboard${to?'/'+to:''}`}
          className={({isActive})=>`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive?'bg-gradient-to-r from-blue-600 to-cyan-600 text-white':'text-slate-300 hover:bg-white/5'}`}>
          <Icon size={17}/>{l}</NavLink>)}</nav>
      {(user?.role==='admin'||user?.role==='super-admin')&&<Link className="mt-2 block rounded-xl bg-amber-400/10 px-3 py-2.5 text-sm font-bold text-amber-200" to="/admin">Open Admin Dashboard →</Link>}
      {user?.role==='field-officer'&&<Link className="mt-2 block rounded-xl bg-amber-400/10 px-3 py-2.5 text-sm font-bold text-amber-200" to="/officer">Open Officer Dashboard →</Link>}
    </aside>
    <div className="min-w-0"><Outlet/></div>
  </div></Page>
}

function useMyReports(){const {user}=useAuth()
  return useQuery({queryKey:['my-reports',user?._id],queryFn:async()=>{
    try{return normalizeList<Report>(await api('/reports?mine=true&limit=100'))}
    catch{const all=normalizeList<Report>(await api('/reports?limit=200'))
      return {...all,items:all.items.filter(r=>typeof r.user==='object'?(r.user as any)?._id===user?._id:r.user===user?._id)}}}})}
const useNotifications=()=>useQuery({queryKey:['notifications'],queryFn:async()=>normalizeList<NotificationItem>(await api('/notifications')).items})

export function DashOverview(){
  const mine=useMyReports();const notifs=useNotifications();const {user}=useAuth()
  const items=mine.data?.items||[]
  const byCat=CATEGORIES.map(c=>({name:c.label,value:items.filter(r=>r.category===c.value).length})).filter(x=>x.value)
  const byStatus=['pending','verified','in-progress','resolved'].map(s=>({name:label(s),value:items.filter(r=>r.status===s).length})).filter(x=>x.value)
  return <div><SectionTitle eyebrow="Citizen dashboard" title={`Assalam-o-Alaikum, ${user?.name?.split(' ')[0]||'there'}`}
    text="Your reporting impact, computed from your real reports."/>
    {mine.isError?<ErrorState error={mine.error} retry={()=>mine.refetch()}/>:<>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="My reports" value={mine.isLoading?'…':items.length} icon={Droplets}/>
      <Stat label="Verified" value={items.filter(r=>r.status==='verified').length} icon={ShieldCheck}/>
      <Stat label="Resolved" value={items.filter(r=>r.status==='resolved').length} icon={CheckCircle2}/>
      <Stat label="Unread alerts" value={(notifs.data||[]).filter(n=>!(n.read??n.isRead)).length} icon={Bell}/>
    </div>
    <div className="mt-6 grid gap-5 xl:grid-cols-2">
      <div className="glass rounded-2xl p-5"><h3 className="mb-4 font-display font-bold">My reports by category</h3>
        {byCat.length?<ResponsiveContainer width="100%" height={240}><BarChart data={byCat}><CartesianGrid stroke="#ffffff14"/><XAxis dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} interval={0} angle={-18} textAnchor="end" height={55}/><YAxis allowDecimals={false} tick={{fill:'#94a3b8'}}/><Tooltip contentStyle={{background:'#081426',border:'1px solid #22d3ee55'}}/><Bar dataKey="value" fill="#22d3ee" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer>
        :<Empty title="No reports yet" text="Submit your first hazard report to see your impact here."/>}</div>
      <div className="glass rounded-2xl p-5"><h3 className="mb-4 font-display font-bold">Status breakdown</h3>
        {byStatus.length?<ResponsiveContainer width="100%" height={240}><PieChart><Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} label>
          {byStatus.map((_,i)=><Cell key={i} fill={['#facc15','#22c55e','#38bdf8','#a78bfa'][i%4]}/>)}</Pie>
          <Tooltip contentStyle={{background:'#081426',border:'1px solid #22d3ee55'}}/></PieChart></ResponsiveContainer>
        :<Empty title="Nothing to chart yet"/>}</div>
    </div>
    <div className="mt-6 flex flex-wrap gap-3"><Link className="btn btn-primary" to="/dashboard/create-report"><PlusCircle size={17}/>Report a hazard</Link>
      <Link className="btn btn-ghost" to="/dashboard/nearby">Hazards near me</Link><Link className="btn btn-ghost" to="/routes">Check a route</Link></div>
    </>}</div>
}

export function MyReports(){
  const q=useMyReports();const qc=useQueryClient();const [msg,setMsg]=useState('')
  const del=useMutation({mutationFn:(id:string)=>api(`/reports/${id}`,{method:'DELETE'}),
    onSuccess:()=>{setMsg('Report deleted.');qc.invalidateQueries()},onError:(e:any)=>setMsg(e.message)})
  return <div><SectionTitle eyebrow="My reports" title="Track your submissions"/>
    {msg&&<p className="mb-4 rounded-xl bg-cyan-400/10 p-3 text-sm">{msg}</p>}
    {q.isLoading?<LoadingGrid/>:q.isError?<ErrorState error={q.error} retry={()=>q.refetch()}/>:
     q.data!.items.length?<div className="space-y-4">{q.data!.items.map(r=>
      <div key={r._id} className="relative"><ReportCard r={r}/>
        <button className="btn absolute right-4 top-4 bg-red-600/85 text-white !px-3 !py-2 text-xs"
          onClick={()=>{if(confirm('Delete this report permanently?'))del.mutate(r._id)}}><Trash2 size={14}/>Delete</button></div>)}</div>
     :<Empty title="You haven't reported yet" text="Your submitted hazards and their statuses will appear here."/>}
    <Link className="btn btn-primary mt-6" to="/dashboard/create-report"><PlusCircle size={16}/>New report</Link></div>
}

const reportSchema=z.object({title:z.string().min(5,'Give it a clear title (5+ characters)'),
  description:z.string().min(10,'Describe what you see (10+ characters) — Urdu / Roman Urdu welcome'),
  category:z.string().min(1),severity:z.string().min(1),area:z.string().min(2,'Enter the area'),
  address:z.string().optional(),roadCondition:z.string().optional()})
export function CreateReport(){
  const [pin,setPin]=useState({lat:24.8608,lng:67.0011});const [file,setFile]=useState<File|null>(null)
  const [preview,setPreview]=useState('');const [ai,setAi]=useState<any>(null);const [aiMsg,setAiMsg]=useState('')
  const [done,setDone]=useState<any>(null);const [err,setErr]=useState('');const qc=useQueryClient()
  const {register,handleSubmit,setValue,getValues,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(reportSchema),
    defaultValues:{category:'waterlogging',severity:'moderate',roadCondition:'slow',area:'',title:'',description:'',address:''}})
  const gps=()=>navigator.geolocation?.getCurrentPosition(p=>setPin({lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6)}),
    ()=>setErr('GPS permission denied — click the map to place your pin instead.'),{timeout:10000})
  const analyze=async()=>{setAiMsg('');if(!file&&!getValues('description')){setAiMsg('Add a photo or a description first, then run AI analysis.');return}
    const fd=new FormData();if(file)fd.append('image',file);fd.append('description',getValues('description')||'')
    fd.append('lat',String(pin.lat));fd.append('lng',String(pin.lng))
    try{const d:any=await api('/ai/analyze',{method:'POST',body:fd});setAi(d)
      if(d.category)setValue('category',d.category);if(d.severity)setValue('severity',d.severity)
      setAiMsg('AI suggestions applied below — review them before submitting. AI never verifies your report.')}
    catch(e:any){setAiMsg(`AI unavailable (${e.message}) You can still submit normally without it.`)}}
  const submit=async(v:any)=>{setErr('');const fd=new FormData()
    Object.entries(v).forEach(([k,val])=>{if(val)fd.append(k,String(val))})
    fd.append('lat',String(pin.lat));fd.append('lng',String(pin.lng))
    fd.append('location',JSON.stringify({type:'Point',coordinates:[pin.lng,pin.lat]}))
    if(file)fd.append('image',file)
    if(ai)fd.append('aiAnalysis',JSON.stringify(ai))
    try{const d:any=await api('/reports',{method:'POST',body:fd});setDone(d.report||d);qc.invalidateQueries()}
    catch(e:any){setErr(e.message)}}
  if(done)return <div className="glass rounded-3xl p-8 text-center"><CheckCircle2 className="mx-auto text-emerald-300" size={48}/>
    <h2 className="mt-4 font-display text-2xl font-extrabold">Report submitted — thank you</h2>
    <p className="mt-2 text-slate-300">Tracking ID: <b className="text-cyan-300">{done.trackingId||done._id}</b> · Status: {label(done.status||'pending')}</p>
    <p className="mt-1 text-sm text-slate-400">It now appears on the live map as unverified until community/admin confirmation.</p>
    <div className="mt-6 flex justify-center gap-3"><Link className="btn btn-primary" to={`/reports/${done._id}`}>View report</Link>
    <Link className="btn btn-ghost" to="/dashboard/my-reports">My reports</Link></div></div>
  const errText=(n:string)=>(errors as any)[n]&&<p className="mt-1 text-xs text-red-300">{String((errors as any)[n].message)}</p>
  return <div><SectionTitle eyebrow="Create report" title="Report a water hazard"
    text="Real submission to the backend — if the API is down you will see an error, never a fake success."/>
    <form onSubmit={handleSubmit(submit)} className="grid gap-6 xl:grid-cols-2" noValidate>
      <div className="glass space-y-4 rounded-2xl p-6">
        <div><label className="label">Title</label><input className="input" placeholder="e.g. Knee-deep water near Hyderi Market" {...register('title')}/>{errText('title')}</div>
        <div><label className="label">Description (English / Urdu / Roman Urdu)</label>
          <textarea rows={4} className="input" placeholder="Pani ghutno tak hai, bikes band ho rahi hain…" {...register('description')}/>{errText('description')}</div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Category</label><select className="input" {...register('category')}>{CATEGORIES.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
          <div><label className="label">Severity</label><select className="input" {...register('severity')}>{SEVERITIES.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></div>
          <div><label className="label">Area</label><input className="input" list="rrk-areas2" placeholder="North Nazimabad" {...register('area')}/>
            <datalist id="rrk-areas2">{AREAS.map(a=><option key={a} value={a}/>)}</datalist>{errText('area')}</div>
          <div><label className="label">Road condition</label><select className="input" {...register('roadCondition')}>
            <option value="passable">Passable with care</option><option value="slow">Slow / partially blocked</option>
            <option value="difficult">Difficult — small vehicles at risk</option><option value="impassable">Impassable / dangerous</option>
            <option value="unknown">Unknown</option></select></div></div>
        <div><label className="label">Address / landmark (optional)</label><input className="input" {...register('address')}/></div>
        <div><label className="label">Photo evidence</label>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-cyan-300/40 p-4 text-sm hover:bg-cyan-400/5">
            <Camera className="text-cyan-300"/><span>{file?file.name:'Tap to upload a photo (JPG/PNG)'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0]||null;setFile(f);setPreview(f?URL.createObjectURL(f):'')}}/></label>
          {preview&&<img src={preview} alt="Evidence preview" className="mt-3 max-h-52 w-full rounded-xl object-cover"/>}</div>
        <button type="button" className="btn w-full bg-gradient-to-r from-violet-600 to-blue-600 text-white" onClick={analyze}>
          <Sparkles size={17}/>Analyze with AI (suggest category & severity)</button>
        {aiMsg&&<p className="rounded-xl bg-violet-400/10 p-3 text-sm text-violet-100">{aiMsg}</p>}
        {ai&&<div className="rounded-xl bg-black/30 p-4 text-sm">
          {ai.summary&&<p>{ai.summary}</p>}
          <p className="mt-1 text-slate-400">Suggested {catLabel(ai.category)} · {label(ai.severity)}{ai.confidence!=null?` · ${Math.round(ai.confidence*100)}% confidence`:''}{ai.source?` · source: ${ai.source}`:''}</p>
          {ai.safetyNote&&<p className="mt-1 text-amber-200">{ai.safetyNote}</p>}
          {ai.duplicateCandidates?.length>0&&<p className="mt-1 text-amber-200">Possible duplicates nearby: {ai.duplicateCandidates.map((d:any)=>d.title||d.trackingId||d._id).join(', ')}</p>}</div>}
        {err&&<p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}
        <button className="btn btn-primary w-full !py-3.5" disabled={isSubmitting}>{isSubmitting?'Submitting to backend…':'Submit report'}</button>
      </div>
      <div><div className="mb-3 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-ghost" onClick={gps}><LocateFixed size={16}/>Use GPS</button>
          <span className="text-sm text-slate-400">or click the map · pin: {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</span></div>
        <ReportsMap reports={[]} height="520px" pick={pin} onPick={(lat,lng)=>setPin({lat:+lat.toFixed(6),lng:+lng.toFixed(6)})}/>
        <p className="mt-3 text-xs text-slate-500">Your exact pin is stored as GeoJSON coordinates with the report.</p></div>
    </form></div>
}

export function Nearby(){
  const [center,setCenter]=useState(PRESETS[0]);const [msg,setMsg]=useState('')
  const q=useReports({limit:200,page:1},'nearby-page')
  const sorted=useMemo(()=>(q.data?.items||[]).filter(r=>r.location?.coordinates)
    .map(r=>({...r,_d:haversine(center.lat,center.lng,r.location!.coordinates[1],r.location!.coordinates[0])}))
    .sort((a,b)=>a._d-b._d),[q.data,center])
  const gps=()=>navigator.geolocation?.getCurrentPosition(p=>setCenter({lat:p.coords.latitude,lng:p.coords.longitude,label:'My GPS location'}),
    ()=>setMsg('GPS denied — choose an area center instead.'),{timeout:10000})
  return <div><SectionTitle eyebrow="Nearby hazards" title={`Hazards near ${center.label}`}
    text="Sorted by straight-line distance computed from report coordinates."/>
    <div className="mb-6 flex flex-wrap gap-3">
      <button className="btn btn-primary" onClick={gps}><LocateFixed size={16}/>Use my GPS</button>
      <select className="input !w-60" value={PRESETS.find(p=>p.label===center.label)?.label||''}
        onChange={e=>{const p=PRESETS.find(x=>x.label===e.target.value);if(p)setCenter(p)}}>
        <option value="">Area center…</option>{PRESETS.map(p=><option key={p.label}>{p.label}</option>)}</select>
      {msg&&<span className="self-center text-sm text-amber-300">{msg}</span>}</div>
    {q.isLoading?<Skeleton className="h-96"/>:q.isError?<ErrorState error={q.error} retry={()=>q.refetch()}/>:<>
      <ReportsMap reports={sorted.slice(0,30)} height="380px" pick={center}/>
      <div className="mt-6 space-y-3">{sorted.slice(0,20).map(r=>
        <Link key={r._id} to={`/reports/${r._id}`} className="glass flex items-center gap-4 rounded-2xl p-4 hover:border-cyan-300/40">
          <span className="w-20 shrink-0 text-center"><b className="font-display text-lg text-cyan-300">{r._d.toFixed(1)}</b><span className="block text-[11px] text-slate-500">km away</span></span>
          <span className="min-w-0"><b className="block truncate">{r.title}</b>
          <span className="text-xs text-slate-400">{r.area||'Karachi'} · {catLabel(r.category)} · {timeAgo(r.createdAt)}{r.simulated?' · Simulated demo':''}</span></span>
          <span className="ml-auto"><Badge>{label(r.severity)}</Badge></span></Link>)}
        {!sorted.length&&<Empty title="No located reports found"/>}</div></>}</div>
}

export function SavedRoutes(){
  const q=useQuery({queryKey:['saved-routes'],queryFn:async()=>{const d:any=await api('/users/me/saved-routes');return normalizeList<any>(d).items}})
  const qc=useQueryClient();const [msg,setMsg]=useState('')
  const del=useMutation({mutationFn:(id:string)=>api(`/users/me/saved-routes/${id}`,{method:'DELETE'}),
    onSuccess:()=>qc.invalidateQueries({queryKey:['saved-routes']}),onError:(e:any)=>setMsg(e.message)})
  return <div><SectionTitle eyebrow="Saved routes" title="Your saved journeys"/>
    {msg&&<p className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{msg}</p>}
    {q.isLoading?<LoadingGrid n={3}/>:q.isError?<ErrorState error={q.error} retry={()=>q.refetch()}/>:
     q.data!.length?<div className="grid gap-4 md:grid-cols-2">{q.data!.map((r:any,i:number)=>
      <div key={r._id||i} className="glass rounded-2xl p-5"><div className="flex justify-between gap-3">
        <b className="font-display">{r.name||`${r.start?.label||'Start'} → ${r.destination?.label||'Destination'}`}</b>
        {r._id&&<button className="text-red-300" aria-label="Delete saved route" onClick={()=>del.mutate(r._id)}><Trash2 size={17}/></button>}</div>
        <p className="mt-2 text-sm text-slate-400">{label(r.mode||'driving')}{r.distanceKm?` · ${r.distanceKm} km`:''}{r.durationMin?` · ~${r.durationMin} min`:''}
        {r.riskScore!=null?` · last risk ${r.riskScore}/100 (${label(r.riskLevel)})`:''}</p>
        <p className="mt-1 text-xs text-slate-500">Risk changes as new reports arrive — re-check before travelling.</p>
        <Link className="btn btn-ghost mt-4 !py-2 text-sm" to="/routes">Re-check this journey</Link></div>)}</div>
     :<Empty title="No saved routes" text="Plan a route and save it to see it here."/>}</div>
}

export function Notifications(){
  const q=useNotifications();const qc=useQueryClient()
  const read=useMutation({mutationFn:(id:string)=>api(`/notifications/${id}/read`,{method:'PATCH'}),onSuccess:()=>qc.invalidateQueries({queryKey:['notifications']})})
  const readAll=useMutation({mutationFn:()=>api('/notifications/read-all',{method:'PATCH'}),onSuccess:()=>qc.invalidateQueries({queryKey:['notifications']})})
  return <div><div className="flex flex-wrap items-start justify-between gap-3">
    <SectionTitle eyebrow="Notifications" title="Updates for you"/>
    <button className="btn btn-ghost" disabled={readAll.isPending} onClick={()=>readAll.mutate()}><CheckCheck size={16}/>Mark all read</button></div>
    {q.isLoading?<LoadingGrid n={3}/>:q.isError?<ErrorState error={q.error} retry={()=>q.refetch()}/>:
     q.data!.length?<div className="space-y-3">{q.data!.map(n=>{const unread=!(n.read??n.isRead);return (
      <div key={n._id} className={`glass flex gap-4 rounded-2xl p-4 ${unread?'border-cyan-300/50':''}`}>
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${unread?'bg-cyan-300':'bg-slate-600'}`}/>
        <div className="min-w-0"><b>{n.title||'Notification'}</b><p className="text-sm text-slate-400">{n.message}</p>
        <span className="text-xs text-slate-500">{timeAgo(n.createdAt)}</span></div>
        {unread&&<button className="btn btn-ghost ml-auto shrink-0 !px-3 !py-1.5 text-xs" onClick={()=>read.mutate(n._id)}>Mark read</button>}
      </div>)})}</div>
     :<Empty title="No notifications" text="Status changes on your reports and area alerts will land here in real time."/>}</div>
}

export function Profile(){
  const {user,setUser,logout}=useAuth();const nav=useNavigate();const [msg,setMsg]=useState('')
  const {register,handleSubmit,formState:{isSubmitting}}=useForm({values:{name:user?.name||'',phone:user?.phone||'',area:user?.area||''}})
  const submit=async(v:any)=>{setMsg('');try{const d:any=await api('/users/me',{method:'PATCH',body:v});setUser(d.user||d);setMsg('Profile updated.')}
    catch(e:any){setMsg(e.message)}}
  return <div><SectionTitle eyebrow="Profile & settings" title="Your account"/>
    <form onSubmit={handleSubmit(submit)} className="glass max-w-xl space-y-4 rounded-2xl p-6">
      <div><label className="label">Email (cannot be changed here)</label><input className="input opacity-60" value={user?.email||''} disabled/></div>
      <div><label className="label">Role (set by admins only)</label><input className="input opacity-60 capitalize" value={user?.role.replace('-',' ')||''} disabled/></div>
      <div><label className="label">Name</label><input className="input" {...register('name')}/></div>
      <div><label className="label">Phone</label><input className="input" {...register('phone')}/></div>
      <div><label className="label">Home area</label><input className="input" list="rrk-areas3" {...register('area')}/>
        <datalist id="rrk-areas3">{AREAS.map(a=><option key={a} value={a}/>)}</datalist></div>
      {msg&&<p className="rounded-xl bg-cyan-400/10 p-3 text-sm">{msg}</p>}
      <div className="flex gap-3"><button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting?'Saving…':'Save changes'}</button>
      <button type="button" className="btn btn-ghost" onClick={()=>{logout();nav('/')}}>Log out</button></div>
    </form></div>
}
