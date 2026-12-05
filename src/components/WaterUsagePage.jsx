import { useCallback, useMemo, useState } from 'react'
import { ChartNoAxesCombined, Droplets, RefreshCw, Waves } from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'
import { getAllUsage } from '../api'
import { ErrorNotice, LoadingNotice } from './DataNotice'
import usePollingData from '../hooks/usePollingData'

const DAY = 24 * 60 * 60 * 1000

function dateKey(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

function numericVolume(record) {
  const value = Number(record.volume_liters)
  return Number.isFinite(value) && value >= 0 ? value : 0
}

function Metric({ icon: Icon, label, value, tone = '' }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={20} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}<span> L</span></div></article>
}

export default function WaterUsagePage() {
  const load = useCallback(async () => {
    const records = await getAllUsage()
    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at))
  }, [])
  const { data: records, loading, error, updatedAt, refresh } = usePollingData(load)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [location, setLocation] = useState('all')
  const allRecords = records || []
  const locations = useMemo(() => [...new Set(allRecords.map((record) => record.location).filter(Boolean))].sort(), [allRecords])
  const filtered = useMemo(() => allRecords.filter((record) => {
    const day = dateKey(record.recorded_at)
    if (fromDate && day < fromDate) return false
    if (toDate && day > toDate) return false
    return location === 'all' || record.location === location
  }), [allRecords, fromDate, toDate, location])

  const todayKey = dateKey(new Date())
  const weekStart = todayKey ? new Date(`${todayKey}T00:00:00Z`).getTime() - 6 * DAY : 0
  const monthStartKey = todayKey ? `${todayKey.slice(0, 7)}-01` : ''
  const total = filtered.reduce((sum, record) => sum + numericVolume(record), 0)
  const todayTotal = filtered.filter((record) => dateKey(record.recorded_at) === todayKey).reduce((sum, record) => sum + numericVolume(record), 0)
  const weekTotal = filtered.filter((record) => new Date(record.recorded_at).getTime() >= weekStart).reduce((sum, record) => sum + numericVolume(record), 0)
  const monthTotal = filtered.filter((record) => dateKey(record.recorded_at) >= monthStartKey).reduce((sum, record) => sum + numericVolume(record), 0)
  const recordedDays = new Set(filtered.map((record) => dateKey(record.recorded_at)).filter(Boolean)).size
  const average = recordedDays ? total / recordedDays : 0

  const dailyData = useMemo(() => {
    const days = new Map()
    for (const record of filtered) {
      const key = dateKey(record.recorded_at)
      if (key) days.set(key, (days.get(key) || 0) + numericVolume(record))
    }
    return [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-30).map(([date, usage]) => ({ date, usage }))
  }, [filtered])
  const weeklyData = useMemo(() => {
    const weeks = new Map()
    for (const record of filtered) {
      const timestamp = new Date(record.recorded_at).getTime()
      if (!Number.isFinite(timestamp)) continue
      const date = new Date(timestamp)
      const weekday = (date.getUTCDay() + 6) % 7
      date.setUTCHours(0, 0, 0, 0)
      date.setUTCDate(date.getUTCDate() - weekday)
      const key = date.toISOString().slice(0, 10)
      weeks.set(key, (weeks.get(key) || 0) + numericVolume(record))
    }
    return [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([week, usage]) => ({ week, usage }))
  }, [filtered])
  const monthlyData = useMemo(() => {
    const months = new Map()
    for (const record of filtered) {
      const key = dateKey(record.recorded_at).slice(0, 7)
      if (key) months.set(key, (months.get(key) || 0) + numericVolume(record))
    }
    return [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([month, usage]) => ({ month, usage }))
  }, [filtered])
  const locationData = useMemo(() => {
    const totals = new Map()
    for (const record of filtered) {
      const key = record.location || 'Unspecified'
      totals.set(key, (totals.get(key) || 0) + numericVolume(record))
    }
    return [...totals.entries()].sort(([, a], [, b]) => b - a).map(([name, usage]) => ({ name, usage }))
  }, [filtered])

  const noRecords = !loading && !error && allRecords.length === 0
  return (
    <main className="content">
      <div className="page-header">
        <div><p>RECORDED CONSUMPTION</p><h1>Water usage</h1></div>
        <button className="secondary-button" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh</button>
      </div>
      <ErrorNotice message={error} onRetry={refresh} />
      {loading && !records && <LoadingNotice>Loading water usage records…</LoadingNotice>}
      {records?.length > 0 && <section className="usage-filters card">
        <label><span>From</span><input type="date" value={fromDate} max={toDate || undefined} onChange={(event) => setFromDate(event.target.value)} /></label>
        <label><span>To</span><input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => setToDate(event.target.value)} /></label>
        <label><span>Location</span><select value={location} onChange={(event) => setLocation(event.target.value)}><option value="all">All locations</option>{locations.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        <span className="usage-updated">Updated {updatedAt ? updatedAt.toLocaleTimeString() : '—'}</span>
      </section>}
      {noRecords && <article className="card empty-state"><Droplets size={30} /><h2>No water usage records available yet.</h2><p>Stored sensor consumption readings will appear here when telemetry is received.</p></article>}
      {records?.length > 0 && !filtered.length && <article className="card empty-state"><ChartNoAxesCombined size={28} /><h2>No records match these filters.</h2><p>Adjust the selected date range or location to view usage records.</p></article>}
      {filtered.length > 0 && <>
        <section className="stats-grid">
          <Metric icon={Droplets} label="Total in selected range" value={total.toLocaleString(undefined, { maximumFractionDigits: 2 })} />
          <Metric icon={Waves} label="Today's water usage" value={todayTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} tone="green" />
          <Metric icon={Droplets} label="Last 7 days" value={weekTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} tone="blue" />
          <Metric icon={ChartNoAxesCombined} label="This month" value={monthTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} tone="green" />
          <Metric icon={Droplets} label="Average / recorded day" value={average.toLocaleString(undefined, { maximumFractionDigits: 2 })} />
        </section>
        <section className="usage-chart-grid">
          <article className="card chart-card tall"><div className="card-header"><div><p>DAILY CONSUMPTION</p><h2>Water usage by day</h2></div><span className="chart-unit">Litres</span></div>
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={dailyData}><defs><linearGradient id="usage-daily" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#20E5F2" stopOpacity={0.32} /><stop offset="100%" stopColor="#20E5F2" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" stroke="#718DA8" /><YAxis stroke="#718DA8" /><Tooltip contentStyle={{ background: '#102B46', border: '1px solid #21425E', borderRadius: 10 }} /><Area type="monotone" dataKey="usage" name="Usage (L)" stroke="#20E5F2" strokeWidth={2} fill="url(#usage-daily)" /></AreaChart></ResponsiveContainer></div>
          </article>
          <article className="card chart-card tall"><div className="card-header"><div><p>WEEKLY CONSUMPTION</p><h2>Water usage by week</h2></div><span className="chart-unit">Litres</span></div>
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={weeklyData}><CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="week" stroke="#718DA8" /><YAxis stroke="#718DA8" /><Tooltip contentStyle={{ background: '#102B46', border: '1px solid #21425E', borderRadius: 10 }} /><Bar dataKey="usage" name="Usage (L)" fill="#42E8C5" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </article>
          <article className="card chart-card tall"><div className="card-header"><div><p>MONTHLY CONSUMPTION</p><h2>Water usage by month</h2></div><span className="chart-unit">Litres</span></div>
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthlyData}><CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="month" stroke="#718DA8" /><YAxis stroke="#718DA8" /><Tooltip contentStyle={{ background: '#102B46', border: '1px solid #21425E', borderRadius: 10 }} /><Area type="monotone" dataKey="usage" name="Usage (L)" stroke="#42E8C5" strokeWidth={2} fill="#42E8C522" /></AreaChart></ResponsiveContainer></div>
          </article>
          <article className="card chart-card tall"><div className="card-header"><div><p>LOCATION BREAKDOWN</p><h2>Usage by location</h2></div><span className="chart-unit">Litres</span></div>
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={locationData} layout="vertical"><CartesianGrid stroke="#21425E" strokeDasharray="3 3" horizontal={false} /><XAxis type="number" stroke="#718DA8" /><YAxis type="category" dataKey="name" width={90} stroke="#718DA8" /><Tooltip contentStyle={{ background: '#102B46', border: '1px solid #21425E', borderRadius: 10 }} /><Bar dataKey="usage" name="Usage (L)" fill="#20E5F2" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div>
          </article>
        </section>
        <article className="card table-card usage-records"><div className="card-header"><div><p>STORED TELEMETRY</p><h2>Recent water usage records</h2></div><span className="chart-unit">{filtered.length} records</span></div>
          <div className="table-wrap"><table><thead><tr><th>Recorded at</th><th>Sensor</th><th>Location</th><th>Flow rate</th><th>Consumption</th></tr></thead><tbody>
            {filtered.slice(0, 100).map((record) => <tr key={record.id}><td>{new Date(record.recorded_at).toLocaleString()}</td><td>{record.sensor_name || record.sensor_id}</td><td>{record.location || 'Unspecified'}</td><td>{Number.isFinite(Number(record.flow_lpm)) ? `${Number(record.flow_lpm).toFixed(1)} L/min` : '—'}</td><td>{numericVolume(record).toLocaleString()} L</td></tr>)}
          </tbody></table></div>
        </article>
      </>}
    </main>
  )
}
