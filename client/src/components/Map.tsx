import {useEffect,useRef} from 'react'
import L from 'leaflet'
import {useNavigate} from 'react-router-dom'
import type {Report} from '../types'
import {sevColor,catLabel,label,timeAgo} from '../utils/format'

export const KARACHI:[number,number]=[24.8608,67.0011]
function icon(r:Report){
  const c=sevColor(r.severity)
  return L.divIcon({className:'',html:`<div class="rrk-pin" style="background:${c}"><span>!</span></div>`,iconSize:[34,34],iconAnchor:[17,32],popupAnchor:[0,-30]})
}
export function ReportsMap({reports,height='520px',density=false,routes=[],onPick,pick}:{
  reports:Report[];height?:string;density?:boolean;
  routes?:{geometry:[number,number][];color:string;label:string}[];
  onPick?:(lat:number,lng:number)=>void;pick?:{lat:number;lng:number}|null}){
  const ref=useRef<HTMLDivElement>(null);const mapRef=useRef<L.Map|null>(null);const navigate=useNavigate()
  const pickRef=useRef(onPick);pickRef.current=onPick
  useEffect(()=>{
    if(!ref.current||mapRef.current)return
    const map=L.map(ref.current,{scrollWheelZoom:true}).setView(KARACHI,11)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap contributors',maxZoom:19}).addTo(map)
    map.on('click',(e:any)=>pickRef.current?.(e.latlng.lat,e.latlng.lng))
    mapRef.current=map
    return ()=>{map.remove();mapRef.current=null}
  },[])
  useEffect(()=>{
    const map=mapRef.current;if(!map)return
    const layer=L.layerGroup().addTo(map)
    const bounds:L.LatLngExpression[]=[]
    reports.forEach(r=>{
      const c=r.location?.coordinates;if(!c||c.length<2)return
      const latlng:[number,number]=[c[1],c[0]];bounds.push(latlng)
      const m=L.marker(latlng,{icon:icon(r)}).addTo(layer)
      const el=document.createElement('div')
      el.innerHTML=`<div style="min-width:210px;font-family:Inter"><b style="font-size:15px"></b><div style="color:#475569;font-size:12px;margin:4px 0"></div><div style="font-size:12px"></div></div>`
      ;(el.querySelector('b') as HTMLElement).textContent=r.title
      ;(el.querySelectorAll('div')[1] as HTMLElement).textContent=`${catLabel(r.category)} · ${label(r.severity)} · ${label(r.status)}${r.simulated?' · Simulated demo':''}`
      ;(el.querySelectorAll('div')[2] as HTMLElement).textContent=`${r.area||r.address||'Karachi'} · ${timeAgo(r.createdAt)} · ✓ ${r.verificationCount||0}`
      const btn=document.createElement('button');btn.textContent='View report details →'
      btn.style.cssText='margin-top:8px;background:#2563eb;color:#fff;border:0;border-radius:8px;padding:7px 10px;font-weight:700;cursor:pointer'
      btn.onclick=()=>navigate(`/reports/${r._id}`);el.appendChild(btn)
      m.bindPopup(el)
      if(density)L.circle(latlng,{radius:700,color:sevColor(r.severity),weight:1,fillColor:sevColor(r.severity),fillOpacity:.16}).addTo(layer)
    })
    routes.forEach(rt=>{
      if(!rt.geometry?.length)return
      const pts=rt.geometry.map(([lng,lat])=>[lat,lng] as [number,number])
      L.polyline(pts,{color:rt.color,weight:6,opacity:.9}).addTo(layer).bindTooltip(rt.label)
      bounds.push(...pts)
    })
    if(pick){L.marker([pick.lat,pick.lng],{icon:L.divIcon({className:'',html:'<div class="rrk-pin" style="background:#2563eb"><span>◎</span></div>',iconSize:[34,34],iconAnchor:[17,32]})}).addTo(layer);bounds.push([pick.lat,pick.lng])}
    if(bounds.length>1)map.fitBounds(L.latLngBounds(bounds as any).pad(0.12))
    else if(bounds.length===1)map.setView(bounds[0] as any,14)
    setTimeout(()=>map.invalidateSize(),80)
    return ()=>{layer.remove()}
  },[reports,density,routes,pick,navigate])
  return <div ref={ref} style={{height}} className="w-full overflow-hidden rounded-2xl border border-cyan-300/20 shadow-card"/>
}
