import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import {
  Activity, AlertTriangle, Bell, ChartNoAxesCombined, ChevronRight,
  Droplets, Gauge, House, LayoutDashboard, LogOut, Menu, Settings,
  ShieldCheck, User, X, Zap,
} from 'lucide-react'
import SmartLocationSearch from './components/SmartLocationSearch'
import LocationDetails from './components/LocationDetails'
import { HomeDetailsPage, LoginPage, RegisterPage } from './components/AccountPages'
import MonitoringPage from './components/MonitoringPage'
import SensorsPage from './components/SensorsPage'
import WaterUsagePage from './components/WaterUsagePage'
import { clearDemoSession, getDemoSession } from './data/demoAccount'
import { apiRequest } from './api'
import {
  Area, AreaChart, CartesianGrid, Cell,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

function useApiData(path) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    apiRequest(path)
      .then((result) => { if (active) setData(result) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [path])

  return { data, loading, error }
}

function DataState({ loading, error, empty, children }) {
  if (loading) return <p className="data-state" role="status">Loading saved data…</p>
  if (error) return <p className="data-state error" role="alert">{error}</p>
  if (empty) return <p className="data-state">{empty}</p>
  return children
}

function formatTime(value) {
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

function statusLabel(value) {
  return value ? value[0].toUpperCase() + value.slice(1) : 'Offline'
}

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
          <div className="top-actions"><span className="demo-badge">DATABASE DATA</span><button className="icon-button" aria-label="Notifications"><Bell size={19} /><span className="notification-dot" /></button><NavLink to="/home-profile" className="avatar" aria-label={`${session?.fullName || 'Home'} profile`}><User size={18} /></NavLink></div>
        </header>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/locations/:locationId" element={<LocationDetails />} />
          <Route path="/home-profile" element={<HomeDetailsPage profile />} />
          <Route path="/monitoring" element={<MonitoringPage />} />
          <Route path="/usage" element={<WaterUsagePage />} />
          <Route path="/leaks" element={<Leaks />} />
          <Route path="/sensors" element={<SensorsPage />} />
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
  const { data: dashboard, loading, error } = useApiData('/api/dashboard')
  const { data: sensors, loading: sensorsLoading, error: sensorsError } = useApiData('/api/sensors')
  const usageData = (dashboard?.recent_usage || []).map((record) => ({
    time: formatTime(record.recorded_at),
    usage: record.volume_liters,
  }))
  const sensorHealth = dashboard?.total_sensors
    ? Math.round((dashboard.active_sensors / dashboard.total_sensors) * 100)
    : 0
  const navigate = useNavigate()

  return (
    <main className="content">
      <PageHeader eyebrow="SYSTEM OVERVIEW" title={`Good morning, ${firstName}`} action={<button className="primary-button"><Zap size={17} /> Run system test</button>} />
      <DataState loading={loading} error={error} />
      <section className="stats-grid">
        <StatCard icon={Droplets} label="Today's recorded usage" value={dashboard ? dashboard.today_usage_liters.toLocaleString() : '—'} unit=" L" trend="From stored sensor readings" />
        <StatCard icon={Gauge} label="Latest system pressure" value={dashboard?.current_pressure_bar ?? '—'} unit={dashboard?.current_pressure_bar == null ? '' : ' bar'} trend="Latest recorded reading" tone="green" />
        <StatCard icon={Activity} label="Active sensors" value={dashboard?.active_sensors ?? '—'} unit={dashboard ? `/${dashboard.total_sensors}` : ''} trend="Active within 5 minutes" tone="blue" />
        <StatCard icon={AlertTriangle} label="Active leak alerts" value={dashboard?.active_leak_alerts ?? '—'} unit="" trend="Stored unresolved alerts" tone="green" />
      </section>
      <section className="dashboard-grid">
        <article className="card chart-card">
          <div className="card-header"><div><p>RECORDED FLOW</p><h2>Water consumption</h2></div><span className="chart-unit">Litres / reading</span></div>
          <DataState loading={loading} error={error} empty="No water usage records yet. Sensor readings will appear here." />
          {usageData.length > 0 && <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={usageData}><defs><linearGradient id="aqua" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#20E5F2" stopOpacity={0.35}/><stop offset="100%" stopColor="#20E5F2" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="time" stroke="#718DA8" tickLine={false}/><YAxis stroke="#718DA8" tickLine={false}/><Tooltip contentStyle={{background:'#102B46',border:'1px solid #21425E',borderRadius:10}}/><Area type="monotone" dataKey="usage" stroke="#20E5F2" strokeWidth={3} fill="url(#aqua)"/></AreaChart></ResponsiveContainer></div>}
        </article>
        <article className="card health-card"><div className="card-header"><div><p>NETWORK</p><h2>System health</h2></div></div><div className="health-ring"><PieChart width={180} height={180}><Pie data={[{value:sensorHealth || 0.01},{value:100 - sensorHealth}]} dataKey="value" innerRadius={58} outerRadius={72} startAngle={90} endAngle={-270} stroke="none"><Cell fill="#20E5F2"/><Cell fill="#21425E"/></Pie></PieChart><div><strong>{sensorHealth}%</strong><span>Online</span></div></div><div className="health-list"><span><i className="dot green" />Online sensors <b>{dashboard?.active_sensors ?? '—'}</b></span><span><i className="dot cyan" />Network status <b>{dashboard?.total_sensors ? 'Reporting' : 'No sensors'}</b></span></div></article>
      </section>
      <section className="card table-card"><div className="card-header"><div><p>DEVICE STATUS</p><h2>Sensor overview</h2></div><button className="secondary-button" onClick={() => navigate('/sensors')}>View all</button></div><DataState loading={sensorsLoading} error={sensorsError} empty={!sensors?.length && !sensorsLoading ? 'No sensors registered yet.' : null}><SensorTable compact sensors={sensors || []} /></DataState></section>
    </main>
  )
}

function Leaks() {
  return <main className="content"><PageHeader eyebrow="PROTECTION" title="Leak detection" action={<button className="danger-button"><AlertTriangle size={17} /> Run diagnostic</button>} /><section className="leak-status card"><div className="shield-large"><ShieldCheck size={48}/></div><div><p>PROTECTION STATUS</p><h2>No leaks detected</h2><span>Last diagnostic completed 8 minutes ago</span></div><b><i /> System protected</b></section><article className="card table-card"><div className="card-header"><div><p>EVENT HISTORY</p><h2>Recent alerts</h2></div></div><div className="event-list"><div><span className="event-icon safe"><ShieldCheck /></span><div><strong>Diagnostic completed</strong><small>No anomalies detected across 24 sensors</small></div><time>8 min ago</time></div><div><span className="event-icon warn"><AlertTriangle /></span><div><strong>Pressure fluctuation</strong><small>Tank Outlet returned to normal range</small></div><time>2 hr ago</time></div></div></article></main>
}

function SensorTable({ compact, sensors }) {
  return <div className="table-wrap"><table><thead><tr><th>Sensor</th><th>Location</th><th>Status</th>{!compact && <><th>Flow</th><th>Pressure</th><th>Last seen</th></>}</tr></thead><tbody>{sensors.map((sensor) => {
    const leak = Boolean(sensor.leak_detected)
    const status = leak ? 'Leak detected' : statusLabel(sensor.status)
    return <tr key={sensor.id}><td><span className="sensor-name"><i />{sensor.name}</span><small className="table-subtext">{sensor.sensor_code}</small></td><td>{sensor.location}</td><td><span className={`status ${leak ? 'critical' : sensor.status}`}>{status}</span></td>{!compact && <><td>{sensor.flow_lpm == null ? '—' : `${Number(sensor.flow_lpm).toFixed(1)} L/min`}</td><td>{sensor.pressure_bar == null ? '—' : `${Number(sensor.pressure_bar).toFixed(1)} bar`}</td><td>{sensor.last_seen_at ? new Date(sensor.last_seen_at).toLocaleString() : 'Never'}</td></>}</tr>
  })}</tbody></table></div>
}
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
