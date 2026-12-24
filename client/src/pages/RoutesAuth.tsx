import {useState} from 'react'
import {Link,useNavigate,useLocation} from 'react-router-dom'
import {useMutation,useQueryClient} from '@tanstack/react-query'
import {useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {z} from 'zod'
import {Route,LocateFixed,AlertTriangle,Bookmark,Car,Bike,Footprints,Bus,Clock,Ruler,ShieldAlert,Eye,EyeOff,Map,Camera,CheckCircle2,MessageCircle,Lock} from 'lucide-react'
import {Logo,CONTACT} from '../components/Layout'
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


function PasswordField({label,autoComplete,register,error,hint}:{label:string;autoComplete:string;register:any;error?:any;hint?:string}){
  const [show,setShow]=useState(false)
  return <div><label className="label">{label}</label>
    <div className="relative"><input className="input pr-11" type={show?'text':'password'} autoComplete={autoComplete} {...register}/>
      <button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white">
        {show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
    {hint&&!error&&<p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    {error&&<p className="mt-1 text-xs text-red-300">{String(error.message)}</p>}</div>
}
function AuthShell({eyebrow,title,text,children}:{eyebrow:string;title:string;text:string;children:any}){
  return <Page><div className="mx-auto grid max-w-5xl items-stretch gap-6 py-4 lg:grid-cols-2">
    <div className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-600 p-9 lg:flex lg:flex-col">
      <div className="pointer-events-none absolute inset-0 opacity-50" style={{background:'radial-gradient(420px 220px at 85% 10%,rgba(255,255,255,.35),transparent),radial-gradient(360px 200px at 10% 90%,rgba(2,20,50,.45),transparent)'}}/>
      <div className="relative"><Logo/>
        <h2 className="mt-10 font-display text-4xl font-extrabold leading-tight">Know the danger before you reach it.</h2>
        <p className="mt-3 max-w-sm text-blue-100">The live hazard map, reports and route planner open inside your account.</p>
        <ul className="mt-8 space-y-3.5 text-sm font-medium">{[
          [Map,'Live map of waterlogged roads & blocked drains'],
          [Camera,'Report hazards with photo + AI analysis'],
          [Route,'Hazard-aware route comparisons before you travel'],
          [CheckCircle2,'Community verification you can trust'],
        ].map(([Icon,t]:any)=><li key={t} className="flex items-center gap-3">
          <span className="inline-flex rounded-xl bg-white/15 p-2.5"><Icon size={17}/></span>{t}</li>)}</ul></div>
      <p className="relative mt-auto flex items-center gap-2 pt-10 text-xs text-blue-100/80"><Lock size={14}/>Your account is protected with encrypted passwords and role-based access.</p>
    </div>
    <div className="mx-auto w-full max-w-md lg:max-w-none">
      <div className="mb-5 flex justify-center lg:hidden"><Logo/></div>
      <SectionTitle eyebrow={eyebrow} title={title} text={text}/>
      {children}
      <p className="mt-5 text-center text-sm text-slate-400">Need help?{' '}
        <a className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:underline" href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={15}/>WhatsApp {CONTACT.phoneDisplay}</a>{' '}or email{' '}
        <a className="font-bold text-cyan-300 hover:underline" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
    </div>
  </div></Page>
}

const loginSchema=z.object({email:z.string().email('Enter a valid email'),password:z.string().min(6,'At least 6 characters')})
const DEMO=[['Citizen','citizen@rainroute.pk'],['Field officer','officer@rainroute.pk'],['Admin','admin@rainroute.pk']]
export function Login(){
  const {login}=useAuth();const nav=useNavigate();const loc=useLocation();const [err,setErr]=useState('')
  const {register,handleSubmit,setValue,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(loginSchema)})
  const submit=async(v:any)=>{setErr('');try{const u=await login(v.email,v.password)
    nav((loc.state as any)?.from||(u.role==='field-officer'?'/officer':(u.role==='admin'||u.role==='super-admin')?'/admin':'/dashboard'))}
    catch(e:any){setErr(e.message)}}
  return <AuthShell eyebrow="Welcome back" title="Log in to RainRoute" text="Open the live map, your reports and safer routes.">
    <form onSubmit={handleSubmit(submit)} className="glass space-y-4 rounded-3xl p-6 shadow-glow" noValidate>
      <div><label className="label">Email</label><input className="input" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')}/>
        {errors.email&&<p className="mt-1 text-xs text-red-300">{String(errors.email.message)}</p>}</div>
      <PasswordField label="Password" autoComplete="current-password" register={register('password')} error={errors.password}/>
      {err&&<p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}
      <button className="btn btn-primary w-full !py-3.5 text-base" disabled={isSubmitting}>{isSubmitting?'Logging in…':'Log in'}</button>
      <p className="text-center text-sm text-slate-400">New here? <Link className="font-bold text-cyan-300 hover:underline" to="/register">Create a free account</Link></p>
    </form>
    <div className="glass mt-4 rounded-2xl p-5"><h3 className="text-sm font-bold">Demo accounts <span className="font-normal text-slate-400">(after running the backend seed)</span></h3>
      <div className="mt-3 flex flex-wrap gap-2">{DEMO.map(([l,email])=>
        <button key={email} className="btn btn-ghost !py-2 text-sm" onClick={()=>{setValue('email',email);setValue('password','RainRoute123!')}}>{l}</button>)}</div>
      <p className="mt-2 text-xs text-slate-500">Quick-fill sets the email + password <code>RainRoute123!</code> — then press Log in.</p></div>
  </AuthShell>
}

const regSchema=z.object({name:z.string().min(2,'Enter your name'),email:z.string().email('Enter a valid email'),
  password:z.string().min(8,'At least 8 characters').regex(/[A-Za-z]/,'Include at least one letter').regex(/[0-9]/,'Include at least one number'),phone:z.string().optional(),area:z.string().optional()})
export function Register(){
  const {register:doRegister}=useAuth();const nav=useNavigate();const [err,setErr]=useState('')
  const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(regSchema)})
  const submit=async(v:any)=>{setErr('');try{await doRegister(v);nav('/dashboard')}catch(e:any){setErr(e.message)}}
  const field=(name:string,lbl:string,type='text',auto='')=><div><label className="label">{lbl}</label>
    <input className="input" type={type} autoComplete={auto} {...register(name as any)}/>
    {(errors as any)[name]&&<p className="mt-1 text-xs text-red-300">{String((errors as any)[name].message)}</p>}</div>
  return <AuthShell eyebrow="Join the community" title="Create your account"
    text="Report hazards, verify neighbors' reports and save safer routes — free forever.">
    <form onSubmit={handleSubmit(submit)} className="glass space-y-4 rounded-3xl p-6 shadow-glow" noValidate>
      {field('name','Full name','text','name')}{field('email','Email','email','email')}
      <PasswordField label="Password" autoComplete="new-password" register={register('password')} error={errors.password}
        hint="At least 8 characters with a letter and a number."/>
      <div className="grid grid-cols-2 gap-3">{field('phone','Phone (optional)','tel','tel')}{field('area','Your area (optional)')}</div>
      {err&&<p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}
      <button className="btn btn-primary w-full !py-3.5 text-base" disabled={isSubmitting}>{isSubmitting?'Creating account…':'Create free account'}</button>
      <p className="text-center text-sm text-slate-400">Already registered? <Link className="font-bold text-cyan-300 hover:underline" to="/login">Log in</Link></p>
    </form></AuthShell>
}
