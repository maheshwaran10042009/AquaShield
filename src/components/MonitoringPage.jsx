import { useCallback } from 'react'
import {
  Activity, AlertTriangle, Droplets, Gauge, RefreshCw, ShieldCheck, Waves,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'
import { getAlerts, getDashboard, getHistory, getSensors } from '../api'
import { ErrorNotice, LoadingNotice } from './DataNotice'
import usePollingData from '../hooks/usePollingData'

function Metric({ icon: Icon, label, value, unit = '', tone = '' }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={20} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}<span>{unit}</span></div>
    </article>
  )
}

function formatTimestamp(value) {
  if (!value) return 'No readings received'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString()
}

function displayNumber(value, digits = 1) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : '—'
}

export default function MonitoringPage() {
  const load = useCallback(async () => {
    const [dashboard, sensors, history, alerts] = await Promise.all([
      getDashboard(), getSensors(), getHistory(), getAlerts(),
    ])
    if (!Array.isArray(sensors) || !Array.isArray(history) || !Array.isArray(alerts)) {
      throw new Error('The API returned an unexpected monitoring response.')
    }
    return { dashboard, sensors, history, alerts }
  }, [])
  const { data, loading, error, updatedAt, refresh } = usePollingData(load)

  const history = data?.history || []
  const sensors = data?.sensors || []
  const alerts = data?.alerts || []
  const latest = history[0]
  const onlineCount = sensors.filter((sensor) => sensor.status === 'online').length
  const leakCount = alerts.filter((alert) => !alert.resolved_at).length
  const chartData = [...history].reverse().map((record) => ({
    time: formatTimestamp(record.recorded_at),
    flow: Number(record.flow_lpm) || 0,
    pressure: record.pressure_bar == null ? null : Number(record.pressure_bar),
  }))
  const pressureAvailable = chartData.some((record) => record.pressure !== null && Number.isFinite(record.pressure))
  const recentAlerts = alerts.slice(0, 5)

  return (
    <main className="content">
      <div className="page-header">
        <div><p>RECORDED SENSOR TELEMETRY</p><h1>Live monitoring</h1></div>
        <button className="secondary-button" type="button" onClick={refresh} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>
      <ErrorNotice message={error} onRetry={refresh} />
      {loading && !data && <LoadingNotice>Loading sensor monitoring data…</LoadingNotice>}

      <section className="stats-grid">
        <Metric icon={Waves} label="Current water flow" value={displayNumber(latest?.flow_lpm)} unit={latest ? ' L/min' : ''} />
        <Metric icon={Gauge} label="Current water pressure" value={displayNumber(latest?.pressure_bar)} unit={latest?.pressure_bar == null ? '' : ' bar'} tone="green" />
        <Metric icon={Droplets} label="Today's recorded consumption" value={data ? Number(data.dashboard.today_usage_liters).toLocaleString() : '—'} unit={data ? ' L' : ''} />
        <Metric icon={Activity} label="Active sensors" value={data ? `${onlineCount}/${sensors.length}` : '—'} tone="blue" />
        <Metric icon={ShieldCheck} label="Normal sensors" value={data ? sensors.filter((sensor) => sensor.status === 'online' && !sensor.leak_detected).length : '—'} tone="green" />
        <Metric icon={AlertTriangle} label="Active leak alerts" value={data ? leakCount : '—'} tone={leakCount ? '' : 'green'} />
      </section>

      <div className="monitoring-meta">
        <span className={`live-pill${latest ? '' : ' unavailable'}`}><i />{latest ? 'RECEIVING STORED READINGS' : 'READINGS UNAVAILABLE'}</span>
        <span>Last reading: {formatTimestamp(latest?.recorded_at)}</span>
        <span>Last refreshed: {updatedAt ? updatedAt.toLocaleTimeString() : '—'} · auto refresh 30 sec</span>
      </div>

      <section className="dashboard-grid monitoring-charts">
        <article className="card chart-card">
          <div className="card-header"><div><p>WATER FLOW HISTORY</p><h2>Recorded flow rate</h2></div><span className="chart-unit">L/min</span></div>
          {chartData.length ? (
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs><linearGradient id="monitoring-flow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#20E5F2" stopOpacity={0.3} /><stop offset="100%" stopColor="#20E5F2" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" stroke="#718DA8" tickLine={false} hide={chartData.length > 12} />
                <YAxis stroke="#718DA8" tickLine={false} />
                <Tooltip contentStyle={{ background: '#102B46', border: '1px solid #21425E', borderRadius: 10 }} />
                <Area type="monotone" dataKey="flow" name="Flow (L/min)" stroke="#20E5F2" strokeWidth={2} fill="url(#monitoring-flow)" />
              </AreaChart>
            </ResponsiveContainer></div>
          ) : <DataNotice>No sensor flow readings have been recorded yet.</DataNotice>}
        </article>

        <article className="card chart-card">
          <div className="card-header"><div><p>PRESSURE HISTORY</p><h2>Recorded water pressure</h2></div><span className="chart-unit">bar</span></div>
          {pressureAvailable ? (
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData.filter((record) => record.pressure !== null)}>
                <CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" stroke="#718DA8" tickLine={false} hide={chartData.length > 12} />
                <YAxis stroke="#718DA8" tickLine={false} />
                <Tooltip contentStyle={{ background: '#102B46', border: '1px solid #21425E', borderRadius: 10 }} />
                <Line type="monotone" dataKey="pressure" name="Pressure (bar)" stroke="#42E8C5" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer></div>
          ) : <DataNotice>Pressure readings are unavailable for this sensor history.</DataNotice>}
        </article>
      </section>

      <section className="dashboard-grid monitoring-lists">
        <article className="card table-card">
          <div className="card-header"><div><p>RECENT DEVICE ACTIVITY</p><h2>Latest sensor readings</h2></div></div>
          {history.length ? <div className="table-wrap"><table>
            <thead><tr><th>Sensor</th><th>Location</th><th>Flow</th><th>Pressure</th><th>Leak</th><th>Recorded</th></tr></thead>
            <tbody>{history.slice(0, 8).map((record) => <tr key={record.id}>
              <td>{record.sensor_name || record.sensor_id}</td><td>{record.location}</td>
              <td>{displayNumber(record.flow_lpm)} L/min</td>
              <td>{record.pressure_bar == null ? '—' : `${displayNumber(record.pressure_bar)} bar`}</td>
              <td><span className={`status ${record.leak_detected ? 'critical' : 'online'}`}>{record.leak_detected ? 'Leak detected' : 'Clear'}</span></td>
              <td>{formatTimestamp(record.recorded_at)}</td>
            </tr>)}</tbody>
          </table></div> : <DataNotice>No sensor activity has been recorded yet.</DataNotice>}
        </article>
        <article className="card table-card">
          <div className="card-header"><div><p>ALERT HISTORY</p><h2>Recent leak alerts</h2></div></div>
          {recentAlerts.length ? <div className="event-list">{recentAlerts.map((alert) => (
            <div key={alert.id}>
              <span className={`event-icon ${alert.resolved_at ? 'safe' : 'warn'}`}><AlertTriangle /></span>
              <div><strong>{alert.message}</strong><small>{alert.sensor_name} · {alert.location} · {alert.severity}</small></div>
              <time>{formatTimestamp(alert.created_at)}</time>
            </div>
          ))}</div> : <DataNotice>No leak alerts have been recorded.</DataNotice>}
        </article>
      </section>
    </main>
  )
}

function DataNotice({ children }) {
  return <p className="data-notice">{children}</p>
}
