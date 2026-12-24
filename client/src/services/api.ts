export const API_URL=(import.meta.env.VITE_API_URL||'http://localhost:5000/api/v1').replace(/\/$/,'')
export const SOCKET_URL=API_URL.replace(/\/api\/v1$/,'')
export const getToken=()=>localStorage.getItem('rrk_token')
export class ApiError extends Error{status:number;constructor(m:string,s:number){super(m);this.status=s}}
export async function api<T=any>(path:string,opts:RequestInit={}):Promise<T>{
  const headers:Record<string,string>={...(opts.headers as any||{})}
  const token=getToken(); if(token)headers.Authorization=`Bearer ${token}`
  let body=opts.body
  if(body && !(body instanceof FormData) && typeof body!=='string'){headers['Content-Type']='application/json';body=JSON.stringify(body)}
  else if(typeof body==='string' && !headers['Content-Type'])headers['Content-Type']='application/json'
  let res:Response
  try{ res=await fetch(`${API_URL}${path}`,{...opts,headers,body}) }
  catch{ throw new ApiError(`Cannot reach the RainRoute API at ${API_URL}. Is the backend running? Nothing was submitted or faked.`,0) }
  const json=await res.json().catch(()=>({}))
  if(!res.ok)throw new ApiError(json.message||json.error||`Request failed (${res.status})`,res.status)
  return (json.data!==undefined?json.data:json) as T
}
export const qs=(o:Record<string,any>)=>{const p=new URLSearchParams();Object.entries(o).forEach(([k,v])=>{if(v!==''&&v!=null)p.set(k,String(v))});const s=p.toString();return s?`?${s}`:''}
export function normalizeList<T>(data:any):{items:T[];total:number;page:number;pages:number}{
  if(Array.isArray(data))return{items:data,total:data.length,page:1,pages:1}
  const items=data?.items||data?.reports||data?.users||data?.assignments||data?.officers||data?.alerts||data?.notifications||data?.auditLogs||data?.logs||data?.areas||data?.savedRoutes||data?.results||data?.data||Object.values(data||{}).find(Array.isArray)||[]
  return{items:Array.isArray(items)?items:[],total:data?.total??items.length,page:data?.page??1,pages:data?.pages??data?.totalPages??1}
}
export const authApi={
  login:(email:string,password:string)=>api('/auth/login',{method:'POST',body:{email,password} as any}),
  register:(body:any)=>api('/auth/register',{method:'POST',body}),
  me:async()=>{const d:any=await api('/auth/me');return d.user||d},
}
