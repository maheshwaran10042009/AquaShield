import { useState } from 'react'
import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import {
  Activity, AlertTriangle, Bell, ChartNoAxesCombined, ChevronRight,
  Droplets, Gauge, House, LayoutDashboard, LogOut, Menu, Settings,
  ShieldCheck, User, Waves, X, Zap,
} from 'lucide-react'
import SmartLocationSearch from './components/SmartLocationSearch'
import LocationDetails from './components/LocationDetails'
import { HomeDetailsPage, LoginPage, RegisterPage } from './components/AccountPages'
import { clearDemoSession, getDemoSession } from './data/demoAccount'
import {
  Area, AreaChart, CartesianGrid, Cell, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

const usageData = [
  { time: '00:00', usage: 18 }, { time: '04:00', usage: 12 },
  { time: '08:00', usage: 38 }, { time: '12:00', usage: 52 },
  { time: '16:00', usage: 45 }, { time: '20:00', usage: 64 },
  { time: '24:00', usage: 34 },
]
const pressureData = [
  { time: 'Mon', pressure: 4.2 }, { time: 'Tue', pressure: 4.5 },
  { time: 'Wed', pressure: 4.1 }, { time: 'Thu', pressure: 4.7 },
  { time: 'Fri', pressure: 4.4 }, { time: 'Sat', pressure: 4.8 },
  { time: 'Sun', pressure: 4.6 },
]
const sensors = [
  { name: 'Main Inlet', location: 'Building A', status: 'Online', value: '4.6 bar', battery: 92 },
  { name: 'Kitchen Line', location: 'Building A', status: 'Online', value: '3.9 bar', battery: 84 },
  { name: 'Garden Valve', location: 'Outside', status: 'Online', value: '2.8 bar', battery: 76 },
  { name: 'Tank Outlet', location: 'Roof', status: 'Warning', value: '2.1 bar', battery: 31 },
]

function Logo({ compact = false }) {
  return (
    <div className="brand">
      <div className="brand-mark"><Droplets size={compact ? 24 : 28} /></div>
      {!compact && <div><strong>AquaShield</strong><span>SMART MONITORING</span></div>}
    </div>
  )
}

function AppShell() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const session = getDemoSession()
  const nav = [
    ['/dashboard', LayoutDashboard, 'Dashboard'],
    ['/monitoring', Activity, 'Live Monitoring'],
    ['/usage', ChartNoAxesCombined, 'Water Usage'],
    ['/leaks', AlertTriangle, 'Leak Detection'],
    ['/sensors', Gauge, 'Sensors'],
    ['/reports', ShieldCheck, 'Reports'],
    ['/home-profile', House, 'Home Profile'],
  ]
  return (
    <div className="app-shell">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-head"><Logo /><button className="icon-button close-menu" onClick={() => setOpen(false)}><X /></button></div>
        <nav>
          {nav.map(([path, Icon, label]) => (
            <NavLink key={path} to={path} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <Icon size={19} /><span>{label}</span>
            </NavLink>
          ))}
          <div className="nav-divider" />
          <NavLink to="/notifications" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'} onClick={() => setOpen(false)}><Bell size={19} /><span>Notifications</span><b>3</b></NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'} onClick={() => setOpen(false)}><Settings size={19} /><span>Settings</span></NavLink>
        </nav>
        <button className="logout" onClick={() => { clearDemoSession(); navigate('/login') }}><LogOut size={19} /> Sign out</button>
      </aside>
      {open && <button className="overlay" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="main-area">
        <div className="liquid-bubbles" aria-hidden="true"><i /><i /><i /><i /></div>
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setOpen(true)}><Menu /></button>
          <SmartLocationSearch />
          <div className="top-actions"><span className="demo-badge">DEMO DATA</span><button className="icon-button" aria-label="Notifications"><Bell size={19} /><span className="notification-dot" /></button><NavLink to="/home-profile" className="avatar" aria-label={`${session?.fullName || 'Home'} profile`}><User size={18} /></NavLink></div>
        </header>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/locations/:locationId" element={<LocationDetails />} />
          <Route path="/home-profile" element={<HomeDetailsPage profile />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/usage" element={<WaterUsage />} />
          <Route path="/leaks" element={<Leaks />} />
          <Route path="/sensors" element={<Sensors />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </div>
    </div>
  )
}

function PageHeader({ eyebrow, title, action }) {
  return <div className="page-header"><div><p>{eyebrow}</p><h1>{title}</h1></div>{action}</div>
}

function StatCard({ icon: Icon, label, value, unit, trend, tone = 'cyan' }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={20} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}<span>{unit}</span></div><div className={trend?.startsWith('-') ? 'trend down' : 'trend'}>{trend}</div></article>
}

function Dashboard() {
  const session = getDemoSession()
  const firstName = session?.fullName?.trim().split(/\s+/)[0] || 'there'
  return (
    <main className="content">
      <PageHeader eyebrow="SYSTEM OVERVIEW" title={`Good morning, ${firstName}`} action={<button className="primary-button"><Zap size={17} /> Run system test</button>} />
      <section className="stats-grid">
        <StatCard icon={Droplets} label="Today's water usage" value="842" unit=" L" trend="+8.2% vs yesterday" />
        <StatCard icon={Gauge} label="System pressure" value="4.6" unit=" bar" trend="+0.3 bar today" tone="green" />
        <StatCard icon={Activity} label="Active sensors" value="24" unit="/24" trend="All systems online" tone="blue" />
        <StatCard icon={AlertTriangle} label="Leak alerts" value="0" unit="" trend="No active leaks" tone="green" />
      </section>
      <section className="dashboard-grid">
        <article className="card chart-card">
          <div className="card-header"><div><p>SAMPLE FLOW</p><h2>Water consumption</h2></div><button className="filter-button">Today <ChevronRight size={14} /></button></div>
          <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={usageData}><defs><linearGradient id="aqua" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#20E5F2" stopOpacity={0.35}/><stop offset="100%" stopColor="#20E5F2" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="time" stroke="#718DA8" tickLine={false}/><YAxis stroke="#718DA8" tickLine={false}/><Tooltip contentStyle={{background:'#102B46',border:'1px solid #21425E',borderRadius:10}}/><Area type="monotone" dataKey="usage" stroke="#20E5F2" strokeWidth={3} fill="url(#aqua)"/></AreaChart></ResponsiveContainer></div>
        </article>
        <article className="card health-card"><div className="card-header"><div><p>NETWORK</p><h2>System health</h2></div></div><div className="health-ring"><PieChart width={180} height={180}><Pie data={[{value:96},{value:4}]} dataKey="value" innerRadius={58} outerRadius={72} startAngle={90} endAngle={-270} stroke="none"><Cell fill="#20E5F2"/><Cell fill="#21425E"/></Pie></PieChart><div><strong>96%</strong><span>Healthy</span></div></div><div className="health-list"><span><i className="dot green" />Online sensors <b>24</b></span><span><i className="dot cyan" />Network status <b>Excellent</b></span></div></article>
      </section>
      <section className="card table-card"><div className="card-header"><div><p>DEVICE STATUS</p><h2>Sensor overview</h2></div><button className="secondary-button" onClick={() => location.assign('/sensors')}>View all</button></div><SensorTable compact /></section>
    </main>
  )
}

function Monitoring() {
  return <main className="content"><PageHeader eyebrow="DEMO TELEMETRY" title="Live monitoring" action={<span className="live-pill"><i /> SAMPLE</span>} /><section className="stats-grid"><StatCard icon={Waves} label="Flow rate" value="12.4" unit=" L/min" trend="Normal range" /><StatCard icon={Gauge} label="Pressure" value="4.6" unit=" bar" trend="Stable" tone="green" /><StatCard icon={Activity} label="Pump status" value="On" unit="" trend="Efficiency 94%" tone="blue" /><StatCard icon={Droplets} label="Tank level" value="78" unit="%" trend="+3% today" tone="cyan" /></section><article className="card chart-card tall"><div className="card-header"><div><p>PRESSURE TREND</p><h2>System pressure</h2></div></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={pressureData}><CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="time" stroke="#718DA8"/><YAxis stroke="#718DA8" domain={[3,5]} /><Tooltip contentStyle={{background:'#102B46',border:'1px solid #21425E',borderRadius:10}}/><Line type="monotone" dataKey="pressure" stroke="#20E5F2" strokeWidth={3} dot={{fill:'#20E5F2',r:4}} /></LineChart></ResponsiveContainer></div></article></main>
}

function WaterUsage() {
  return <main className="content"><PageHeader eyebrow="CONSUMPTION ANALYSIS" title="Water usage" action={<button className="secondary-button">This week <ChevronRight size={14} /></button>} /><section className="stats-grid"><StatCard icon={Droplets} label="This week" value="5,924" unit=" L" trend="+6.4%" /><StatCard icon={Droplets} label="Daily average" value="846" unit=" L" trend="-2.1%" tone="green" /><StatCard icon={Waves} label="Peak flow" value="68" unit=" L/min" trend="Friday 18:30" tone="blue" /><StatCard icon={ChartNoAxesCombined} label="Monthly saving" value="12" unit="%" trend="vs last month" tone="green" /></section><article className="card chart-card tall"><div className="card-header"><div><p>WEEKLY TOTAL</p><h2>Consumption trend</h2></div></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={usageData}><defs><linearGradient id="usage" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#42E8C5" stopOpacity={0.35}/><stop offset="100%" stopColor="#42E8C5" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="time" stroke="#718DA8"/><YAxis stroke="#718DA8"/><Tooltip contentStyle={{background:'#102B46',border:'1px solid #21425E',borderRadius:10}}/><Area type="monotone" dataKey="usage" stroke="#42E8C5" strokeWidth={3} fill="url(#usage)"/></AreaChart></ResponsiveContainer></div></article></main>
}

function Leaks() {
  return <main className="content"><PageHeader eyebrow="PROTECTION" title="Leak detection" action={<button className="danger-button"><AlertTriangle size={17} /> Run diagnostic</button>} /><section className="leak-status card"><div className="shield-large"><ShieldCheck size={48}/></div><div><p>PROTECTION STATUS</p><h2>No leaks detected</h2><span>Last diagnostic completed 8 minutes ago</span></div><b><i /> System protected</b></section><article className="card table-card"><div className="card-header"><div><p>EVENT HISTORY</p><h2>Recent alerts</h2></div></div><div className="event-list"><div><span className="event-icon safe"><ShieldCheck /></span><div><strong>Diagnostic completed</strong><small>No anomalies detected across 24 sensors</small></div><time>8 min ago</time></div><div><span className="event-icon warn"><AlertTriangle /></span><div><strong>Pressure fluctuation</strong><small>Tank Outlet returned to normal range</small></div><time>2 hr ago</time></div></div></article></main>
}

function SensorTable({ compact }) {
  return <div className="table-wrap"><table><thead><tr><th>Sensor</th><th>Location</th><th>Status</th>{!compact && <th>Reading</th>}<th>Battery</th></tr></thead><tbody>{sensors.map((s) => <tr key={s.name}><td><span className="sensor-name"><i />{s.name}</span></td><td>{s.location}</td><td><span className={`status ${s.status.toLowerCase()}`}>{s.status}</span></td>{!compact && <td>{s.value}</td>}<td><div className="battery"><span><i style={{width:`${s.battery}%`}} /></span>{s.battery}%</div></td></tr>)}</tbody></table></div>
}
function Sensors() { return <main className="content"><PageHeader eyebrow="DEVICE NETWORK" title="Sensors" action={<button className="primary-button">+ Add sensor</button>} /><article className="card table-card"><SensorTable /></article></main> }
function Reports() { return <main className="content"><PageHeader eyebrow="DOCUMENTS" title="Reports" action={<button className="primary-button">Generate report</button>} /><div className="report-grid">{['Daily summary','Weekly consumption','Leak diagnostics','Monthly performance'].map((r,i)=><article className="card report-card" key={r}><div className="report-icon"><ShieldCheck /></div><div><p>{['Today','7 days','Updated today','December'][i]}</p><h3>{r}</h3><button className="link-button">Download PDF <ChevronRight size={14}/></button></div></article>)}</div></main> }
function Notifications() { return <main className="content"><PageHeader eyebrow="ACTIVITY CENTER" title="Notifications" /><article className="card notification-list"><div><span className="event-icon warn"><AlertTriangle/></span><div><strong>Sensor battery below 40%</strong><small>Tank Outlet battery is at 31%</small></div><time>12 min ago</time></div><div><span className="event-icon safe"><ShieldCheck/></span><div><strong>System diagnostic complete</strong><small>All 24 sensors responded successfully</small></div><time>8 min ago</time></div><div><span className="event-icon cyan"><Droplets/></span><div><strong>Daily usage report ready</strong><small>Your water consumption summary is available</small></div><time>1 hr ago</time></div></article></main> }
function SettingsPage() { return <main className="content"><PageHeader eyebrow="SYSTEM CONFIGURATION" title="Settings" /><article className="card settings-card"><h2>Alert preferences</h2>{['Leak detection alerts','Low battery notifications','Daily usage summaries','Pressure threshold alerts'].map((x,i)=><label className="setting-row" key={x}><span><strong>{x}</strong><small>Receive notifications when this event occurs</small></span><input type="checkbox" defaultChecked={i !== 3}/></label>)}</article></main> }

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/home-details" element={<HomeDetailsPage />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/*" element={<AppShell />} />
    </Routes>
  )
}
