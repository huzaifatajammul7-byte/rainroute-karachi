import {useEffect,useState} from 'react'
import {Download,Share,SquarePlus,X,Smartphone} from 'lucide-react'

type BeforeInstallPromptEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}

const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||(navigator as any).standalone===true
const isIos=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)

/** "Install App" button: native prompt on Android/Chrome, guided steps on iOS. */
export function InstallAppButton({className='btn btn-ghost !py-2'}:{className?:string}){
  const [deferred,setDeferred]=useState<BeforeInstallPromptEvent|null>(null)
  const [installed,setInstalled]=useState(false)
  const [showIos,setShowIos]=useState(false)

  useEffect(()=>{
    if(isStandalone()){setInstalled(true);return}
    const onPrompt=(e:Event)=>{e.preventDefault();setDeferred(e as BeforeInstallPromptEvent)}
    const onInstalled=()=>{setInstalled(true);setDeferred(null)}
    window.addEventListener('beforeinstallprompt',onPrompt)
    window.addEventListener('appinstalled',onInstalled)
    return ()=>{window.removeEventListener('beforeinstallprompt',onPrompt);window.removeEventListener('appinstalled',onInstalled)}
  },[])

  if(installed)return null
  // Show when the browser offers install, or on iOS where we guide manually.
  if(!deferred&&!isIos())return null

  const install=async()=>{
    if(deferred){
      await deferred.prompt()
      const choice=await deferred.userChoice
      if(choice.outcome==='accepted')setInstalled(true)
      setDeferred(null)
    }else setShowIos(true)
  }

  return <>
    <button type="button" onClick={install} className={className} aria-label="Install RainRoute app">
      <Download size={16}/>Install App
    </button>
    {showIos&&<div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Install RainRoute on iPhone">
      <div className="glass w-full max-w-sm rounded-3xl p-6">
        <div className="flex items-start justify-between">
          <span className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><Smartphone/></span>
          <button onClick={()=>setShowIos(false)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-white/10"><X size={18}/></button>
        </div>
        <h3 className="mt-4 font-display text-xl font-bold">Install RainRoute</h3>
        <ol className="mt-4 space-y-3 text-sm text-slate-300">
          <li className="flex gap-3"><Share className="mt-0.5 shrink-0 text-cyan-300" size={18}/><span>Tap the <b>Share</b> button in Safari's toolbar.</span></li>
          <li className="flex gap-3"><SquarePlus className="mt-0.5 shrink-0 text-cyan-300" size={18}/><span>Choose <b>Add to Home Screen</b>.</span></li>
          <li className="flex gap-3"><Download className="mt-0.5 shrink-0 text-cyan-300" size={18}/><span>Tap <b>Add</b> — RainRoute will sit on your home screen like a real app.</span></li>
        </ol>
        <button onClick={()=>setShowIos(false)} className="btn btn-primary mt-6 w-full justify-center">Got it</button>
      </div>
    </div>}
  </>
}
