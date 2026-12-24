export const CATEGORIES=[
 {value:'waterlogging',label:'Waterlogging'},{value:'flooded-road',label:'Flooded road'},{value:'blocked-drain',label:'Blocked drain'},
 {value:'overflowing-manhole',label:'Overflowing manhole'},{value:'sewerage-overflow',label:'Sewerage overflow'},
 {value:'damaged-drainage',label:'Damaged drainage'},{value:'water-supply',label:'Water supply issue'},{value:'other',label:'Other hazard'}]
export const SEVERITIES=['low','moderate','high','critical']
export const STATUSES=['pending','verified','assigned','in-progress','resolved','rejected','duplicate','outdated']
export const AREAS=['North Nazimabad','Gulshan-e-Iqbal','Federal B Area','Saddar','Clifton','DHA','Korangi','Malir','Nazimabad','PECHS','Bahadurabad','Gulistan-e-Johar','Orangi Town','Lyari','Scheme 33']
export const PRESETS=[
 {label:'North Nazimabad',lat:24.9356,lng:67.0387},{label:'Gulshan-e-Iqbal',lat:24.918,lng:67.0971},
 {label:'Federal B Area',lat:24.935,lng:67.068},{label:'Saddar',lat:24.8608,lng:67.0104},
 {label:'Clifton',lat:24.8138,lng:67.03},{label:'DHA Phase 6',lat:24.793,lng:67.055},
 {label:'Gulistan-e-Johar',lat:24.9098,lng:67.1248},{label:'Korangi',lat:24.8369,lng:67.1212},
 {label:'Malir',lat:24.8934,lng:67.1955},{label:'PECHS',lat:24.868,lng:67.06}]
export const label=(v?:string)=> v? v.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase()):'—'
export const catLabel=(v?:string)=>CATEGORIES.find(c=>c.value===v)?.label||label(v)
export const sevColor=(s?:string)=>({low:'#22c55e',moderate:'#eab308',medium:'#eab308',high:'#f97316',critical:'#ef4444'} as any)[s||'']||'#38bdf8'
export const timeAgo=(d?:string)=>{ if(!d)return''; const s=(Date.now()-new Date(d).getTime())/1000; if(s<60)return'just now'; if(s<3600)return`${Math.floor(s/60)}m ago`; if(s<86400)return`${Math.floor(s/3600)}h ago`; return`${Math.floor(s/86400)}d ago` }
export const isOutdated=(d?:string)=> d? Date.now()-new Date(d).getTime()>48*3600*1000:false
export function haversine(lat1:number,lng1:number,lat2:number,lng2:number){const R=6371,toRad=(x:number)=>x*Math.PI/180;const dLat=toRad(lat2-lat1),dLng=toRad(lng2-lng1);const a=Math.sin(dLat/2)**2+Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLng/2)**2;return 2*R*Math.asin(Math.sqrt(a))}
