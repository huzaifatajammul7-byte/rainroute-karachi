import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query'
import {Shield,Droplets,AlertTriangle,ShieldCheck,CheckCircle2,Sparkles,Megaphone,ScrollText,Settings,Users,ClipboardList,Map as MapIcon,BarChart3,UserCheck,Camera} from 'lucide-react'
import {ResponsiveContainer,BarChart,Bar,LineChart,Line,XAxis,YAxis,Tooltip,CartesianGrid,PieChart,Pie,Cell,Legend} from 'recharts'
import {api,normalizeList,API_URL,SOCKET_URL} from '../services/api'
import type {Report,Analytics,User,AlertItem} from '../types'
import {Page,Stat,SectionTitle,ErrorState,Empty,Skeleton,Badge,ReportBadges} from '../components/ui'
import {ReportsMap} from '../components/Map'
import {useAnalytics,useReports} from './Public'
import {STATUSES,AREAS,SEVERITIES,label,catLabel,timeAgo} from '../utils/format'
import {useAuth} from '../contexts/AuthContext'

const TABS=[['overview','Overview',BarChart3],['map','Live Map',MapIcon],['reports','Reports',ClipboardList],
 ['verification','Verification',ShieldCheck],['officers','Assignments & Officers',UserCheck],['users','Users',Users],
 ['ai','AI Intelligence',Sparkles],['analytics','Analytics',BarChart3],['alerts','Alerts',Megaphone],
 ['audit','Audit Logs',ScrollText],['settings','Settings',Settings]] as const
const chartTip={contentStyle:{background:'#081426',border:'1px solid #22d3ee55',borderRadius:12}}
const COLORS=['#22d3ee','#2563eb','#a78bfa','#f59e0b','#34d399','#f87171','#facc15','#94a3b8']

function Charts({a}:{a:Analytics}){
  return <div className="grid gap-5 xl:grid-cols-2">
    <div className="glass rounded-2xl p-5"><h3 className="mb-4 font-display font-bold">Reports by category</h3>
      <ResponsiveContainer width="100%" height={260}><BarChart data={a.byCategory||[]}><CartesianGrid stroke="#ffffff14"/>
      <XAxis dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} interval={0} angle={-18} textAnchor="end" height={60}/>
      <YAxis allowDecimals={false} tick={{fill:'#94a3b8'}}/><Tooltip {...chartTip}/><Bar dataKey="value" fill="#22d3ee" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div>
    <div className="glass rounded-2xl p-5"><h3 className="mb-4 font-display font-bold">Severity mix</h3>
      <ResponsiveContainer width="100%" height={260}><PieChart><Pie data={a.bySeverity||[]} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} label>
      {(a.bySeverity||[]).map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip {...chartTip}/><Legend/></PieChart></ResponsiveContainer></div>
    <div className="glass rounded-2xl p-5"><h3 className="mb-4 font-display font-bold">Daily trend</h3>
      <ResponsiveContainer width="100%" height={260}><LineChart data={a.trend||[]}><CartesianGrid stroke="#ffffff14"/>
      <XAxis dataKey="date" tick={{fill:'#94a3b8',fontSize:11}}/><YAxis allowDecimals={false} tick={{fill:'#94a3b8'}}/><Tooltip {...chartTip}/>
      <Legend/><Line type="monotone" dataKey="reports" stroke="#22d3ee" strokeWidth={2.5}/><Line type="monotone" dataKey="resolved" stroke="#34d399" strokeWidth={2.5}/></LineChart></ResponsiveContainer></div>
    <div className="glass rounded-2xl p-5"><h3 className="mb-4 font-display font-bold">Reports by area</h3>
      <ResponsiveContainer width="100%" height={260}><BarChart data={a.byArea||[]} layout="vertical"><CartesianGrid stroke="#ffffff14"/>
      <XAxis type="number" allowDecimals={false} tick={{fill:'#94a3b8'}}/><YAxis type="category" dataKey="name" width={120} tick={{fill:'#cbd5e1',fontSize:11}}/>
      <Tooltip {...chartTip}/><Bar dataKey="value" fill="#2563eb" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer></div>
  </div>}

export function AdminPage(){
  const [tab,setTab]=useState<string>('overview');const qc=useQueryClient();const {user}=useAuth()
  const [msg,setMsg]=useState('')
  const analytics=useQuery({queryKey:['admin-analytics'],queryFn:async()=>{try{return await api<Analytics>('/admin/analytics')}catch{return api<Analytics>('/analytics/overview')}}})
  const reports=useQuery({queryKey:['admin-reports'],queryFn:async()=>normalizeList<Report>(await api('/admin/reports?limit=200')).items})
  const officers=useQuery({queryKey:['admin-officers'],queryFn:async()=>normalizeList<User>(await api('/admin/officers')).items,enabled:tab==='reports'||tab==='officers'||tab==='verification'})
  const users=useQuery({queryKey:['admin-users'],queryFn:async()=>normalizeList<User>(await api('/admin/users?limit=200')).items,enabled:tab==='users'})
  const audit=useQuery({queryKey:['audit'],queryFn:async()=>normalizeList<any>(await api('/admin/audit-logs?limit=100')).items,enabled:tab==='audit'})
  const alerts=useQuery({queryKey:['alerts'],queryFn:async()=>normalizeList<AlertItem>(await api('/alerts')).items,enabled:tab==='alerts'})
  const summary=useMutation({mutationFn:()=>api('/ai/daily-summary')})
  const [alertForm,setAlertForm]=useState({title:'',message:'',area:'',severity:'high'})
  const invalidate=()=>qc.invalidateQueries()
  const statusMut=useMutation({mutationFn:({id,status}:{id:string;status:string})=>api(`/admin/reports/${id}/status`,{method:'PATCH',body:{status} as any}),
    onSuccess:()=>{setMsg('Report status updated.');invalidate()},onError:(e:any)=>setMsg(e.message)})
  const assignMut=useMutation({mutationFn:({id,officerId}:{id:string;officerId:string})=>api(`/admin/reports/${id}/assign`,{method:'POST',body:{officerId} as any}),
    onSuccess:()=>{setMsg('Field officer assigned.');invalidate()},onError:(e:any)=>setMsg(e.message)})
  const roleMut=useMutation({mutationFn:({id,role}:{id:string;role:string})=>api(`/admin/users/${id}/role`,{method:'PATCH',body:{role} as any}),
    onSuccess:()=>{setMsg('User role updated.');invalidate()},onError:(e:any)=>setMsg(e.message)})
  const alertMut=useMutation({mutationFn:()=>api('/alerts',{method:'POST',body:alertForm as any}),
    onSuccess:()=>{setMsg('Area alert published.');setAlertForm({title:'',message:'',area:'',severity:'high'});invalidate()},onError:(e:any)=>setMsg(e.message)})
  const a=analytics.data;const reps=reports.data||[]
  const pending=reps.filter(r=>r.status==='pending')

  const ReportTable=({rows}:{rows:Report[]})=>
    <div className="glass overflow-x-auto rounded-2xl"><table className="w-full min-w-[820px] text-left text-sm">
      <thead><tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
        <th className="p-4">Report</th><th className="p-4">Area</th><th className="p-4">Votes</th><th className="p-4">Status</th><th className="p-4">Assign officer</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r._id} className="border-b border-white/5 align-top">
        <td className="p-4"><Link className="font-bold hover:text-cyan-300" to={`/reports/${r._id}`}>{r.title}</Link>
          <div className="mt-1.5"><ReportBadges r={r}/></div>
          <span className="mt-1 block text-xs text-slate-500">{catLabel(r.category)} · {timeAgo(r.createdAt)} · {r.trackingId||''}</span></td>
        <td className="p-4">{r.area||'—'}</td>
        <td className="p-4 text-xs">✓ {r.verificationCount||0}<br/>gone {r.goneCount||0} · flag {r.flagCount||0}</td>
        <td className="p-4"><select className="input !w-40 !py-2" value={r.status} disabled={statusMut.isPending}
          onChange={e=>statusMut.mutate({id:r._id,status:e.target.value})}>
          {STATUSES.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></td>
        <td className="p-4"><select className="input !w-48 !py-2" defaultValue="" disabled={assignMut.isPending}
          onChange={e=>{if(e.target.value)assignMut.mutate({id:r._id,officerId:e.target.value})}}>
          <option value="">Assign officer…</option>{(officers.data||[]).map(o=><option key={o._id} value={o._id}>{o.name} ({o.area||'Karachi'})</option>)}</select>
          {r.assignedTo&&<span className="mt-1 block text-xs text-cyan-300">Assigned: {typeof r.assignedTo==='object'?r.assignedTo.name:r.assignedTo}</span>}</td>
      </tr>)}</tbody></table>{!rows.length&&<div className="p-6"><Empty/></div>}</div>

  return <Page><SectionTitle eyebrow="Admin operations" title="RainRoute control room"
    text="Every action below calls the real backend API with your admin token."/>
    <div className="mb-6 flex gap-1.5 overflow-x-auto pb-1">{TABS.map(([id,l,Icon])=>
      <button key={id} onClick={()=>setTab(id)} className={`btn shrink-0 !py-2.5 text-sm ${tab===id?'btn-primary':'btn-ghost'}`}><Icon size={15}/>{l}
      {id==='verification'&&pending.length>0&&<span className="rounded-full bg-amber-400 px-2 text-xs font-extrabold text-black">{pending.length}</span>}</button>)}</div>
    {msg&&<p className="mb-5 rounded-xl bg-cyan-400/10 p-3 text-sm">{msg}</p>}

    {tab==='overview'&&<>{analytics.isError?<ErrorState error={analytics.error} retry={()=>analytics.refetch()}/>:<>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total reports" value={a?a.totalReports:'…'} icon={Droplets}/>
        <Stat label="Active hazards" value={a?a.activeHazards:'…'} icon={AlertTriangle}/>
        <Stat label="Verified" value={a?a.verifiedIncidents:'…'} icon={ShieldCheck}/>
        <Stat label="Resolved" value={a?a.resolvedIncidents:'…'} icon={CheckCircle2} sub={a?.avgResolutionHours!=null?`Avg resolution ${a.avgResolutionHours}h`:undefined}/></div>
      <div className="mt-6">{a?<Charts a={a}/>:<Skeleton className="h-80"/>}</div></>}</>}

    {tab==='map'&&(reports.isLoading?<Skeleton className="h-[560px]"/>:reports.isError?<ErrorState error={reports.error} retry={()=>reports.refetch()}/>:
      <ReportsMap reports={reps} height="560px" density/>)}

    {tab==='reports'&&(reports.isLoading?<Skeleton className="h-80"/>:reports.isError?<ErrorState error={reports.error} retry={()=>reports.refetch()}/>:<ReportTable rows={reps}/>)}

    {tab==='verification'&&<><p className="mb-4 text-sm text-slate-400">Pending reports awaiting review. Verify, reject or mark duplicate — AI suggestions never decide this for you.</p>
      {reports.isLoading?<Skeleton className="h-64"/>:<ReportTable rows={pending}/>}</>}

    {tab==='officers'&&(officers.isLoading?<Skeleton className="h-64"/>:officers.isError?<ErrorState error={officers.error} retry={()=>officers.refetch()}/>:
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{(officers.data||[]).map(o=>{
        const mine=reps.filter(r=>(typeof r.assignedTo==='object'?r.assignedTo?._id:r.assignedTo)===o._id)
        return <div key={o._id} className="glass rounded-2xl p-5"><b className="font-display">{o.name}</b>
          <p className="text-sm text-slate-400">{o.email} · {o.area||'Karachi'}</p>
          <p className="mt-3 text-sm"><Badge>{mine.length} assigned reports</Badge></p>
          <ul className="mt-3 space-y-1.5 text-sm">{mine.slice(0,4).map(r=><li key={r._id}><Link className="hover:text-cyan-300" to={`/reports/${r._id}`}>• {r.title}</Link> <span className="text-xs text-slate-500">({label(r.status)})</span></li>)}</ul></div>})}
        {!(officers.data||[]).length&&<Empty title="No field officers" text="Promote a user to field-officer from the Users tab (super-admin)."/>}</div>)}

    {tab==='users'&&(users.isLoading?<Skeleton className="h-64"/>:users.isError?<ErrorState error={users.error} retry={()=>users.refetch()}/>:
      <div className="glass overflow-x-auto rounded-2xl"><table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500"><th className="p-4">User</th><th className="p-4">Area</th><th className="p-4">Role</th></tr></thead>
        <tbody>{(users.data||[]).map(u=><tr key={u._id} className="border-b border-white/5">
          <td className="p-4"><b>{u.name}</b><span className="block text-xs text-slate-500">{u.email}</span></td>
          <td className="p-4">{u.area||'—'}</td>
          <td className="p-4">{user?.role==='super-admin'
            ?<select className="input !w-44 !py-2" value={u.role} disabled={roleMut.isPending} onChange={e=>roleMut.mutate({id:u._id,role:e.target.value})}>
              {['citizen','volunteer','field-officer','admin','super-admin'].map(r=><option key={r} value={r}>{label(r)}</option>)}</select>
            :<Badge>{label(u.role)}</Badge>}</td></tr>)}</tbody></table>
        {user?.role!=='super-admin'&&<p className="p-4 text-xs text-slate-500">Role changes require super-admin (enforced by the backend too).</p>}</div>)}

    {tab==='ai'&&<div className="glass max-w-3xl rounded-2xl p-6"><Sparkles className="text-violet-300"/>
      <h3 className="mt-3 font-display text-xl font-bold">Daily AI operations summary</h3>
      <p className="mt-2 text-sm text-slate-400">Generated by Gemini on the backend from real report data. Review before acting — AI never verifies incidents.</p>
      <button className="btn btn-primary mt-5" disabled={summary.isPending} onClick={()=>summary.mutate()}>
        {summary.isPending?'Generating…':'Generate today\'s summary'}</button>
      {summary.isError&&<div className="mt-5"><ErrorState error={summary.error} retry={()=>summary.mutate()}/></div>}
      {summary.data&&<div className="mt-5 whitespace-pre-wrap rounded-xl bg-black/30 p-5 text-sm leading-relaxed">
        {typeof summary.data==='string'?summary.data:(summary.data.summary||JSON.stringify(summary.data,null,2))}</div>}
      <h4 className="mb-3 mt-8 font-display font-bold">Reports with AI analysis</h4>
      <div className="space-y-2">{reps.filter(r=>r.aiAnalysis).slice(0,8).map(r=>
        <Link key={r._id} to={`/reports/${r._id}`} className="block rounded-xl bg-white/5 p-3 text-sm hover:bg-white/10">
          <b>{r.title}</b><span className="block text-slate-400">{r.aiAnalysis.summary||`${catLabel(r.aiAnalysis.category)} · ${label(r.aiAnalysis.severity)}`}</span></Link>)}
        {!reps.some(r=>r.aiAnalysis)&&<p className="text-sm text-slate-500">No AI-analyzed reports yet.</p>}</div></div>}

    {tab==='analytics'&&(a?<Charts a={a}/>:analytics.isError?<ErrorState error={analytics.error} retry={()=>analytics.refetch()}/>:<Skeleton className="h-80"/>)}

    {tab==='alerts'&&<div className="grid gap-6 lg:grid-cols-2">
      <form className="glass h-fit space-y-4 rounded-2xl p-6" onSubmit={e=>{e.preventDefault();alertMut.mutate()}}>
        <h3 className="font-display font-bold">Publish area alert</h3>
        <div><label className="label">Title</label><input required className="input" value={alertForm.title} onChange={e=>setAlertForm({...alertForm,title:e.target.value})} placeholder="Severe waterlogging — North Nazimabad"/></div>
        <div><label className="label">Message</label><textarea required rows={3} className="input" value={alertForm.message} onChange={e=>setAlertForm({...alertForm,message:e.target.value})}/></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Area</label><input className="input" list="rrk-admin-areas" value={alertForm.area} onChange={e=>setAlertForm({...alertForm,area:e.target.value})}/>
            <datalist id="rrk-admin-areas">{AREAS.map(x=><option key={x} value={x}/>)}</datalist></div>
          <div><label className="label">Severity</label><select className="input" value={alertForm.severity} onChange={e=>setAlertForm({...alertForm,severity:e.target.value})}>
            {SEVERITIES.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></div></div>
        <button className="btn btn-primary w-full" disabled={alertMut.isPending}><Megaphone size={16}/>{alertMut.isPending?'Publishing…':'Publish alert (live via Socket.IO)'}</button></form>
      <div className="space-y-3">{alerts.isLoading?<Skeleton/>:alerts.isError?<ErrorState error={alerts.error} retry={()=>alerts.refetch()}/>:
        (alerts.data||[]).map(al=><div key={al._id} className="glass rounded-2xl p-4"><b>{al.title}</b>
          <p className="text-sm text-slate-400">{al.message||al.description}</p>
          <span className="text-xs text-slate-500">{al.area||'Karachi'} · {timeAgo(al.createdAt)}</span></div>)}
        {alerts.data&&!alerts.data.length&&<Empty title="No alerts published"/>}</div></div>}

    {tab==='audit'&&(audit.isLoading?<Skeleton className="h-64"/>:audit.isError?<ErrorState error={audit.error} retry={()=>audit.refetch()}/>:
      <div className="glass overflow-x-auto rounded-2xl"><table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500"><th className="p-4">Action</th><th className="p-4">Actor</th><th className="p-4">Details</th><th className="p-4">When</th></tr></thead>
        <tbody>{(audit.data||[]).map((l:any,i:number)=><tr key={l._id||i} className="border-b border-white/5">
          <td className="p-4 font-semibold">{label(l.action||l.type||'event')}</td>
          <td className="p-4">{typeof l.actor==='object'?l.actor?.name||l.actor?.email:(l.actor||l.user?.name||'—')}</td>
          <td className="max-w-sm truncate p-4 text-slate-400">{l.details||l.message||l.entity||JSON.stringify(l.metadata||'')}</td>
          <td className="p-4 text-slate-400">{l.createdAt?new Date(l.createdAt).toLocaleString():'—'}</td></tr>)}</tbody></table>
        {!(audit.data||[]).length&&<div className="p-6"><Empty title="No audit entries"/></div>}</div>)}

    {tab==='settings'&&<SettingsPanel/>}
  </Page>
}
function SettingsPanel(){
  const health=useQuery({queryKey:['api-health'],queryFn:async()=>{const t=Date.now();await api('/analytics/overview');return Date.now()-t}})
  return <div className="glass max-w-2xl rounded-2xl p-6"><Shield className="text-cyan-300"/>
    <h3 className="mt-3 font-display text-xl font-bold">Platform configuration</h3>
    <dl className="mt-5 space-y-3 text-sm">
      {[['API base (VITE_API_URL)',API_URL],['Socket origin',SOCKET_URL],
        ['API health',health.isLoading?'Checking…':health.isError?'Unreachable — see banner':`Reachable · analytics responded in ${health.data}ms`],
        ['Auth','Bearer JWT in localStorage (rrk_token)'],['Map','Leaflet + OpenStreetMap tiles'],
        ['AI','Google Gemini via backend only (key never in frontend)']].map(([k,v])=>
        <div key={k} className="flex flex-wrap justify-between gap-2 rounded-xl bg-black/30 p-3"><dt className="text-slate-400">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
    </dl>
    <button className="btn btn-ghost mt-5" onClick={()=>health.refetch()}>Re-check API health</button>
    <p className="mt-3 text-xs text-slate-500">Server secrets, Gemini/Cloudinary keys and database settings live only in backend environment variables.</p></div>
}

export function OfficerPage(){
  const qc=useQueryClient();const [msg,setMsg]=useState('');const [notes,setNotes]=useState<Record<string,string>>({})
  const [evidence,setEvidence]=useState<Record<string,string>>({});const [showHistory,setShowHistory]=useState(false)
  const q=useQuery({queryKey:['officer-assignments'],queryFn:async()=>normalizeList<any>(await api('/officer/assignments')).items})
  const act=useMutation({mutationFn:({id,action}:{id:string;action:string})=>
      api(`/officer/assignments/${id}`,{method:'PATCH',body:{action,notes:notes[id]||'',evidenceUrl:evidence[id]||undefined} as any}),
    onSuccess:(_,v)=>{setMsg(`Assignment ${v.action} recorded. Completion still needs admin verification.`);qc.invalidateQueries()},
    onError:(e:any)=>setMsg(e.message)})
  const upload=async(id:string,file:File)=>{const fd=new FormData();fd.append('image',file)
    try{const d:any=await api('/uploads',{method:'POST',body:fd});setEvidence({...evidence,[id]:d.url});setMsg('Evidence photo uploaded — now submit your action.')}
    catch(e:any){setMsg(e.message)}}
  const items=q.data||[]
  const reportOf=(a:any):Report=>a.report&&typeof a.report==='object'?a.report:a
  const active=items.filter(a=>!['completed','done','resolved'].includes(a.status||reportOf(a).status))
  const history=items.filter(a=>['completed','done','resolved'].includes(a.status||reportOf(a).status))
  const rows=showHistory?history:active
  return <Page><SectionTitle eyebrow="Field officer" title="Your assignments"
    text="Accept, inspect with photo evidence, and mark work complete for admin verification."/>
    <div className="mb-6 flex gap-2">
      <button className={`btn ${!showHistory?'btn-primary':'btn-ghost'}`} onClick={()=>setShowHistory(false)}>Active ({active.length})</button>
      <button className={`btn ${showHistory?'btn-primary':'btn-ghost'}`} onClick={()=>setShowHistory(true)}>History ({history.length})</button></div>
    {msg&&<p className="mb-5 rounded-xl bg-cyan-400/10 p-3 text-sm">{msg}</p>}
    {q.isLoading?<Skeleton className="h-80"/>:q.isError?<ErrorState error={q.error} retry={()=>q.refetch()}/>:
     rows.length?<div className="space-y-5">{rows.map((a:any)=>{const r=reportOf(a);const id=a._id;return (
      <article key={id} className="glass grid gap-5 rounded-2xl p-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          {r.imageUrl&&<img src={r.imageUrl} alt={r.title} className="mb-4 max-h-52 w-full rounded-xl object-cover"/>}
          <ReportBadges r={r}/>
          <Link to={`/reports/${r._id}`} className="mt-2 block font-display text-xl font-bold hover:text-cyan-300">{r.title}</Link>
          <p className="mt-1 text-sm text-slate-400">{r.address||r.area||'Karachi'} · {catLabel(r.category)} · assigned {timeAgo(a.createdAt||r.createdAt)}</p>
          <p className="mt-3 text-sm text-slate-300">{r.description}</p>
          <p className="mt-2 text-sm">Assignment status: <Badge>{label(a.status||r.status)}</Badge></p>
          {!showHistory&&<><textarea className="input mt-4" rows={2} placeholder="Inspection notes…" value={notes[id]||''}
            onChange={e=>setNotes({...notes,[id]:e.target.value})}/>
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="btn btn-ghost cursor-pointer"><Camera size={15}/>{evidence[id]?'Evidence attached ✓':'Upload evidence photo'}
              <input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(f)upload(id,f)}}/></label>
            <button className="btn bg-blue-600 text-white" disabled={act.isPending} onClick={()=>act.mutate({id,action:'accept'})}>Accept</button>
            <button className="btn bg-cyan-600 text-white" disabled={act.isPending} onClick={()=>act.mutate({id,action:'start'})}>Start inspection</button>
            <button className="btn bg-emerald-600 text-white" disabled={act.isPending} onClick={()=>act.mutate({id,action:'complete'})}>Mark completed</button>
          </div></>}
        </div>
        <div className="lg:col-span-2"><ReportsMap reports={[r]} height="260px"/></div>
      </article>)})}</div>
     :<Empty title={showHistory?'No completed assignments yet':'No active assignments'} text="When an admin assigns you a report it will appear here in real time."/>}
  </Page>
}
