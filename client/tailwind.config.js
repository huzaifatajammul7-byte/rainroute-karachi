/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html','./src/**/*.{ts,tsx}'],
  theme:{extend:{
    colors:{ink:'#050b18',navy:'#081426',panel:'#0b1b33',electric:'#2563eb',cyanx:'#22d3ee'},
    fontFamily:{sans:['Inter','system-ui','sans-serif'],display:['Sora','Inter','sans-serif']},
    boxShadow:{glow:'0 0 40px rgba(34,211,238,.18)',card:'0 20px 50px rgba(0,0,0,.35)'}
  }},
  plugins:[]
}
