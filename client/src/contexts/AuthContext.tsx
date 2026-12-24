import {createContext,useContext,useEffect,useState,ReactNode} from 'react'
import {authApi} from '../services/api'
import type {User} from '../types'
interface Ctx{user:User|null;loading:boolean;login:(e:string,p:string)=>Promise<User>;register:(b:any)=>Promise<User>;logout:()=>void;refresh:()=>Promise<void>;setUser:(u:User|null)=>void}
const C=createContext<Ctx>(null as any)
export const useAuth=()=>useContext(C)
export function AuthProvider({children}:{children:ReactNode}){
  const [user,setUser]=useState<User|null>(null);const[loading,setLoading]=useState(true)
  const refresh=async()=>{ if(!localStorage.getItem('rrk_token')){setUser(null);setLoading(false);return}
    try{setUser(await authApi.me())}catch{localStorage.removeItem('rrk_token');setUser(null)}finally{setLoading(false)} }
  useEffect(()=>{refresh()},[])
  const finish=(d:any)=>{const u=d.user||d;if(d.token)localStorage.setItem('rrk_token',d.token);setUser(u);return u}
  return <C.Provider value={{user,loading,setUser,refresh,logout:()=>{localStorage.removeItem('rrk_token');setUser(null)},
    login:async(e,p)=>finish(await authApi.login(e,p)),register:async(b)=>finish(await authApi.register(b))}}>{children}</C.Provider>
}
