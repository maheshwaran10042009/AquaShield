import { Activity, AlertTriangle, Droplets, Gauge, MapPin, ShieldCheck } from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { Link, useParams } from 'react-router-dom'
import { getLocationUpdatedLabel, locations } from '../data/locationData'

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const statusClass = {
  Online: 'online',
  Warning: 'warning',
  Critical: 'critical',
  Offline: 'offline',
}

function LocationMetric({ icon: Icon, label, value, note, tone }) {
  return (
    <article className="location-metric card">
      <div className={`location-metric-icon ${tone}`}><Icon size={20} /></div>
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  )
}

export default function LocationDetails() {
  const { locationId } = useParams()
  const location = locations.find((item) => item.id === locationId)

  if (!location) {
    return (
      <main className="content">
        <section className="card location-not-found">
          <MapPin size={28} />
          <h1>Location not found</h1>
          <p>Choose a monitoring area from the search suggestions.</p>
          <Link className="secondary-button" to="/dashboard">Return to dashboard</Link>
        </section>
      </main>
    )
  }

  const chartData = location.consumption.map((usage, index) => ({
    day: dayLabels[index],
    usage,
  }))
  const updatedLabel = getLocationUpdatedLabel(location.lastUpdated)
  const leakIsClear = location.leakageStatus === 'No Leakage Detected'

  return (
    <main className="content location-page">
      <div className="location-demo-note"><span /> DEMO DATA · NOT CONNECTED TO HARDWARE</div>
      <div className="location-title-row">
        <div>
          <p>LOCATION MONITORING</p>
          <h1>{location.name}</h1>
          <span className="location-floor"><MapPin size={15} />{location.floor}</span>
        </div>
        <span className={`sensor-state ${statusClass[location.status]}`}>
          <i /> {location.status}
        </span>
      </div>

      <section className="location-metrics">
        <LocationMetric icon={Activity} label="Water flow rate" value={`${location.flowRate.toFixed(1)} L/min`} note="Demo flow reading" tone="cyan" />
        <LocationMetric icon={Gauge} label="Water pressure" value={`${location.pressure.toFixed(1)} bar`} note="Demo pressure reading" tone="blue" />
        <LocationMetric icon={Droplets} label="Water consumption" value={`${location.dailyUsage} L`} note={`${location.monthlyUsage.toLocaleString()} L this month`} tone="green" />
        <LocationMetric icon={ShieldCheck} label="Sensor health" value={location.status} note={`Sensor ${location.sensorId}`} tone={statusClass[location.status]} />
      </section>

      <section className="location-detail-grid">
        <article className="card location-chart-card">
          <div className="card-header">
            <div><p>DEMO USAGE HISTORY</p><h2>Water consumption</h2></div>
            <span className="chart-unit">Litres / day</span>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="location-aqua" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#20E5F2" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#20E5F2" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#21425E" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" stroke="#718DA8" tickLine={false} />
                <YAxis stroke="#718DA8" tickLine={false} />
                <Tooltip contentStyle={{ background: '#102B46', border: '1px solid #21425E', borderRadius: 10 }} />
                <Area type="monotone" dataKey="usage" name="Usage (L)" stroke="#20E5F2" strokeWidth={3} fill="url(#location-aqua)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="card location-info-card">
          <div className="card-header"><div><p>SENSOR INFORMATION</p><h2>Location details</h2></div></div>
          <dl>
            <div><dt>Location name</dt><dd>{location.name}</dd></div>
            <div><dt>Floor / area</dt><dd>{location.floor}</dd></div>
            <div><dt>Sensor ID</dt><dd>{location.sensorId}</dd></div>
            <div><dt>Sensor status</dt><dd><span className={`inline-state ${statusClass[location.status]}`}><i />{location.status}</span></dd></div>
            <div><dt>Leakage status</dt><dd className={leakIsClear ? 'text-green' : 'text-warning'}>{leakIsClear ? <ShieldCheck size={15} /> : <AlertTriangle size={15} />}{location.leakageStatus}</dd></div>
            <div><dt>Last updated</dt><dd>{updatedLabel}</dd></div>
          </dl>
          <div className="location-disclaimer">Illustrative frontend readings only. They do not represent connected sensors or live conditions.</div>
        </article>
      </section>
    </main>
  )
}
