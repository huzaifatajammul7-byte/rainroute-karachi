import {Routes,Route,Navigate,useLocation,Link} from 'react-router-dom'
import {ShieldAlert} from 'lucide-react'
import {Layout} from './components/Layout'
import {Home,HowItWorks,About,Contact} from './pages/Public'
import {MapPage,ReportsPage,ReportDetail} from './pages/Explore'
import {RoutesPage,Login,Register} from './pages/RoutesAuth'
import {DashboardLayout,DashOverview,MyReports,CreateReport,Nearby,SavedRoutes,Notifications,Profile} from './pages/Dashboard'
import {AdminPage,OfficerPage} from './pages/Admin'
import {useAuth} from './contexts/AuthContext'
import {Page,Skeleton} from './components/ui'

function Guard({children,roles}:{children:any;roles?:string[]}){
  const {user,loading}=useAuth();const loc=useLocation()
  if(loading)return <Page><Skeleton className="h-72"/></Page>
  if(!user)return <Navigate to="/login" state={{from:loc.pathname}} replace/>
  if(roles&&!roles.includes(user.role))return <Page><div className="glass mx-auto max-w-lg rounded-3xl p-8 text-center">
    <ShieldAlert className="mx-auto text-amber-300" size={42}/>
    <h2 className="mt-4 font-display text-2xl font-bold">Not authorized</h2>
    <p className="mt-2 text-sm text-slate-400">Your role ({user.role}) cannot access this area. The backend enforces this too — this screen is just the friendly version.</p>
    <Link className="btn btn-primary mt-6" to="/dashboard">Go to my dashboard</Link></div></Page>
  return children
}
export default function App(){
  return <Routes><Route element={<Layout/>}>
    <Route path="/" element={<Home/>}/>
    <Route path="/map" element={<Guard><MapPage/></Guard>}/>
    <Route path="/reports" element={<Guard><ReportsPage/></Guard>}/>
    <Route path="/reports/:id" element={<Guard><ReportDetail/></Guard>}/>
    <Route path="/routes" element={<Guard><RoutesPage/></Guard>}/>
    <Route path="/how-it-works" element={<HowItWorks/>}/>
    <Route path="/about" element={<About/>}/>
    <Route path="/contact" element={<Contact/>}/>
    <Route path="/login" element={<Login/>}/>
    <Route path="/register" element={<Register/>}/>
    <Route path="/dashboard" element={<Guard><DashboardLayout/></Guard>}>
      <Route index element={<DashOverview/>}/>
      <Route path="my-reports" element={<MyReports/>}/>
      <Route path="create-report" element={<CreateReport/>}/>
      <Route path="nearby" element={<Nearby/>}/>
      <Route path="saved-routes" element={<SavedRoutes/>}/>
      <Route path="notifications" element={<Notifications/>}/>
      <Route path="profile" element={<Profile/>}/>
    </Route>
    <Route path="/admin" element={<Guard roles={['admin','super-admin']}><AdminPage/></Guard>}/>
    <Route path="/officer" element={<Guard roles={['field-officer','admin','super-admin']}><OfficerPage/></Guard>}/>
    <Route path="*" element={<Page><div className="py-20 text-center">
      <h1 className="font-display text-6xl font-extrabold text-cyan-300">404</h1>
      <p className="mt-3 text-slate-400">This road doesn't exist — unlike Karachi's flooded ones.</p>
      <Link className="btn btn-primary mt-6" to="/">Back home</Link></div></Page>}/>
  </Route></Routes>
}
