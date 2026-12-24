import {useState} from 'react'
import {Link,useNavigate,useLocation} from 'react-router-dom'
import {useMutation,useQueryClient} from '@tanstack/react-query'
import {useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {z} from 'zod'
import {Route,LocateFixed,AlertTriangle,Bookmark,Car,Bike,Footprints,Bus,Clock,Ruler,ShieldAlert} from 'lucide-react'
import {api} from '../services/api'
import {Page,SectionTitle,ErrorState,Badge} from '../components/ui'
import {ReportsMap} from '../components/Map'
import {PRESETS,label} from '../utils/format'
import {useAuth} from '../contexts/AuthContext'

interface Pt{lat:number;lng:number;label:string}
function PointPicker({title,value,onChange,allowGps}:{title:string;value:Pt;onChange:(p:Pt)=>void;allowGps?:boolean}){
  const [err,setErr]=useState('')
  const gps=()=>{if(!navigator.geolocation){setErr('GPS is not available in this browser.');return}
    navigator.geolocation.getCurrentPosition(p=>onChange({lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6),label:'My GPS location'}),
    ()=>setErr('Location permission denied — pick a preset or enter coordinates.'),{timeout:10000})}
  return <div className="glass rounded-2xl p-5"><h3 className="font-display font-bold">{title}</h3>
    <label className="label mt-3">Preset Karachi location</label>
    <select className="input" value={PRESETS.find(p=>p.label===value.label)?.label||''}
      onChange={e=>{const p=PRESETS.find(x=>x.label===e.target.value);if(p)onChange(p)}}>
      <option value="">Custom coordinates…</option>{PRESETS.map(p=><option key={p.label}>{p.label}</option>)}</select>
    <label className="label mt-3">Label</label><input className="input" value={value.label} onChange={e=>onChange({...value,label:e.target.value})}/>
    <div className="mt-3 grid grid-cols-2 gap-3">
      <div><label className="label">Latitude</label><input className="input" type="number" step="any" value={value.lat} onChange={e=>onChange({...value,lat:+e.target.value})}/></div>
      <div><label className="label">Longitude</label><input className="input" type="number" step="any" value={value.lng} onChange={e=>onChange({...value,lng:+e.target.value})}/></div></div>
    {allowGps&&<button type="button" className="btn btn-ghost mt-4 w-full" onClick={gps}><LocateFixed size={16}/>Use my GPS location</button>}
    {err&&<p className="mt-2 text-xs text-amber-300">{err}</p>}</div>}

const ROUTE_COLORS=['#22d3ee','#a78bfa','#f59e0b','#34d399']
export function RoutesPage(){
  const [start,setStart]=useState<Pt>(PRESETS[0]);const [dest,setDest]=useState<Pt>(PRESETS[3]);const [mode,setMode]=useState('driving')
  const [result,setResult]=useState<any>(null);const [saveMsg,setSaveMsg]=useState('')
  const {user}=useAuth();const qc=useQueryClient()
  const plan=useMutation({mutationFn:()=>api('/routes/plan',{method:'POST',body:{start,destination:dest,mode} as any}),
    onSuccess:d=>setResult(d),onError:()=>setResult(null)})
  const save=useMutation({mutationFn:(r:any)=>api('/users/me/saved-routes',{method:'POST',body:{name:`${start.label} → ${dest.label}`,start,destination:dest,mode,riskScore:r.riskScore,riskLevel:r.riskLevel,distanceKm:r.distanceKm,durationMin:r.durationMin} as any}),
    onSuccess:()=>{setSaveMsg('Route saved to your dashboard.');qc.invalidateQueries({queryKey:['saved-routes']})},
    onError:(e:any)=>setSaveMsg(e.message)})
  const routes=result?.routes||[]
  const hazards=routes.flatMap((r:any)=>r.hazards||[]).filter((h:any)=>h.location?.coordinates)
  return <Page><SectionTitle eyebrow="Safe route intelligence" title="Compare routes by reported hazard risk"
    text="We check community-reported hazards along real routing-provider alternatives. A low score means few reports — never a guarantee of safety."/>
    <div className="grid gap-5 lg:grid-cols-3">
      <PointPicker title="Starting location" value={start} onChange={setStart} allowGps/>
      <PointPicker title="Destination" value={dest} onChange={setDest}/>
      <div className="glass rounded-2xl p-5"><h3 className="font-display font-bold">Travel mode</h3>
        <div className="mt-3 grid grid-cols-2 gap-2">{[['driving',Car,'Driving'],['motorcycle',Bike,'Motorcycle'],['walking',Footprints,'Walking'],['transit',Bus,'Transit']].map(([v,Icon,l]:any)=>
          <button key={v} onClick={()=>setMode(v)} className={`btn ${mode===v?'btn-primary':'btn-ghost'}`}><Icon size={16}/>{l}</button>)}</div>
        <button className="btn btn-primary mt-5 w-full !py-3.5" disabled={plan.isPending} onClick={()=>plan.mutate()}>
          <Route size={18}/>{plan.isPending?'Checking hazards along routes…':'Plan hazard-aware routes'}</button>
        <p className="mt-3 flex gap-2 text-xs text-amber-200"><ShieldAlert className="shrink-0" size={15}/>
          Never drive through flooded water of unknown depth, whatever any score says.</p></div>
    </div>
    {plan.isError&&<div className="mt-6"><ErrorState error={plan.error} retry={()=>plan.mutate()}/>
      <p className="mt-3 text-center text-sm text-slate-400">Honest fallback: no route was invented. Check the <Link className="text-cyan-300 underline" to="/map">live map</Link> for reported hazards near your journey instead.</p></div>}
    {result&&<div className="mt-8">
      <ReportsMap reports={hazards} height="440px" routes={routes.map((r:any,i:number)=>({geometry:r.geometry||[],color:ROUTE_COLORS[i%4],label:`Route ${i+1} · risk ${r.riskScore}`}))}/>
      {result.disclaimer&&<p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">{result.disclaimer}</p>}
      {saveMsg&&<p className="mt-3 rounded-xl bg-cyan-400/10 p-3 text-sm">{saveMsg}</p>}
      <div className="mt-6 grid gap-5 lg:grid-cols-3">{routes.map((r:any,i:number)=>
        <article key={r.id||i} className="glass rounded-2xl p-5" style={{borderTop:`4px solid ${ROUTE_COLORS[i%4]}`}}>
          <div className="flex items-center justify-between"><h3 className="font-display text-lg font-bold">Route {i+1}</h3>
            <Badge color={r.riskScore>=70?'#ef4444':r.riskScore>=40?'#f97316':r.riskScore>=15?'#eab308':'#22c55e'}>{label(r.riskLevel)||'Risk'} · {r.riskScore}/100</Badge></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{width:`${Math.min(100,r.riskScore||0)}%`,background:ROUTE_COLORS[i%4]}}/></div>
          <div className="mt-4 flex gap-5 text-sm"><span className="flex items-center gap-1.5"><Ruler size={15} className="text-cyan-300"/>{r.distanceKm} km</span>
            <span className="flex items-center gap-1.5"><Clock size={15} className="text-cyan-300"/>~{r.durationMin} min</span>
            <span className="flex items-center gap-1.5"><AlertTriangle size={15} className="text-amber-300"/>{r.hazards?.length||0} hazards</span></div>
          <p className="mt-3 text-sm text-slate-300">{r.explanation||'Risk based on reported hazards near this route.'}</p>
          {r.hazards?.length>0&&<ul className="mt-3 space-y-2">{r.hazards.slice(0,5).map((h:any,j:number)=>
            <li key={h._id||j} className="rounded-lg bg-black/30 p-2.5 text-xs">
              {h._id?<Link className="font-bold text-cyan-200 hover:underline" to={`/reports/${h._id}`}>{h.title}</Link>:<b>{h.title}</b>}
              <span className="block text-slate-400">{h.area||''} · {label(h.severity)} · {label(h.status)}{h.simulated?' · Simulated demo':''}</span></li>)}</ul>}
          {user?<button className="btn btn-ghost mt-4 w-full" disabled={save.isPending} onClick={()=>save.mutate(r)}><Bookmark size={15}/>Save this route</button>
            :<Link to="/login" className="btn btn-ghost mt-4 w-full">Log in to save route</Link>}
        </article>)}</div>
      {!routes.length&&<p className="mt-6 text-center text-slate-400">The routing provider returned no alternatives for these points.</p>}
    </div>}
  </Page>
}

const loginSchema=z.object({email:z.string().email('Enter a valid email'),password:z.string().min(6,'At least 6 characters')})
const DEMO=[['Citizen','citizen@rainroute.pk'],['Field officer','officer@rainroute.pk'],['Admin','admin@rainroute.pk']]
export function Login(){
  const {login}=useAuth();const nav=useNavigate();const loc=useLocation();const [err,setErr]=useState('')
  const {register,handleSubmit,setValue,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(loginSchema)})
  const submit=async(v:any)=>{setErr('');try{const u=await login(v.email,v.password)
    nav((loc.state as any)?.from||(u.role==='field-officer'?'/officer':(u.role==='admin'||u.role==='super-admin')?'/admin':'/dashboard'))}
    catch(e:any){setErr(e.message)}}
  return <Page><div className="mx-auto max-w-md">
    <SectionTitle eyebrow="Welcome back" title="Log in to RainRoute"/>
    <form onSubmit={handleSubmit(submit)} className="glass space-y-4 rounded-3xl p-6" noValidate>
      <div><label className="label">Email</label><input className="input" type="email" autoComplete="email" {...register('email')}/>
        {errors.email&&<p className="mt-1 text-xs text-red-300">{String(errors.email.message)}</p>}</div>
      <div><label className="label">Password</label><input className="input" type="password" autoComplete="current-password" {...register('password')}/>
        {errors.password&&<p className="mt-1 text-xs text-red-300">{String(errors.password.message)}</p>}</div>
      {err&&<p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}
      <button className="btn btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting?'Logging in…':'Log in'}</button>
      <p className="text-center text-sm text-slate-400">New here? <Link className="font-bold text-cyan-300" to="/register">Create an account</Link></p>
    </form>
    <div className="glass mt-4 rounded-2xl p-5"><h3 className="text-sm font-bold">Demo accounts <span className="font-normal text-slate-400">(after running the backend seed)</span></h3>
      <div className="mt-3 flex flex-wrap gap-2">{DEMO.map(([l,email])=>
        <button key={email} className="btn btn-ghost !py-2 text-sm" onClick={()=>{setValue('email',email);setValue('password','RainRoute123!')}}>{l}</button>)}</div>
      <p className="mt-2 text-xs text-slate-500">Quick-fill sets the email + password <code>RainRoute123!</code> — then press Log in.</p></div>
  </div></Page>
}

const regSchema=z.object({name:z.string().min(2,'Enter your name'),email:z.string().email('Enter a valid email'),
  password:z.string().min(8,'At least 8 characters'),phone:z.string().optional(),area:z.string().optional()})
export function Register(){
  const {register:doRegister}=useAuth();const nav=useNavigate();const [err,setErr]=useState('')
  const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(regSchema)})
  const submit=async(v:any)=>{setErr('');try{await doRegister(v);nav('/dashboard')}catch(e:any){setErr(e.message)}}
  const field=(name:string,lbl:string,type='text',auto='')=><div><label className="label">{lbl}</label>
    <input className="input" type={type} autoComplete={auto} {...register(name as any)}/>
    {(errors as any)[name]&&<p className="mt-1 text-xs text-red-300">{String((errors as any)[name].message)}</p>}</div>
  return <Page><div className="mx-auto max-w-md"><SectionTitle eyebrow="Join the community" title="Create your account"
    text="Report hazards, verify neighbors' reports and save safer routes."/>
    <form onSubmit={handleSubmit(submit)} className="glass space-y-4 rounded-3xl p-6" noValidate>
      {field('name','Full name','text','name')}{field('email','Email','email','email')}
      {field('password','Password','password','new-password')}
      <div className="grid grid-cols-2 gap-3">{field('phone','Phone (optional)','tel','tel')}{field('area','Your area (optional)')}</div>
      {err&&<p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}
      <button className="btn btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting?'Creating account…':'Create account'}</button>
      <p className="text-center text-sm text-slate-400">Already registered? <Link className="font-bold text-cyan-300" to="/login">Log in</Link></p>
    </form></div></Page>
}
