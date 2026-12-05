import { useCallback, useMemo, useState } from 'react'
import { Activity, AlertTriangle, Plus, RefreshCw, Search, X } from 'lucide-react'
import { createSensor, getSensors } from '../api'
import { ErrorNotice, LoadingNotice } from './DataNotice'
import usePollingData from '../hooks/usePollingData'

function sensorStatus(sensor) {
  if (sensor.leak_detected) return 'Leak Detected'
  if (sensor.status === 'warning') return 'Warning'
  return sensor.status === 'online' ? 'Online' : 'Offline'
}

function formatLastSeen(value) {
  if (!value) return 'Never connected'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString()
}

export default function SensorsPage() {
  const load = useCallback(async () => {
    const result = await getSensors()
    if (!Array.isArray(result)) throw new Error('The API returned an unexpected sensor response.')
    return result
  }, [])
  const { data: sensors, loading, error, refresh } = usePollingData(load)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ sensor_code: '', name: '', location: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [createdToken, setCreatedToken] = useState('')

  const locations = useMemo(() => [...new Set((sensors || []).map((sensor) => sensor.location).filter(Boolean))].sort(), [sensors])
  const visibleSensors = useMemo(() => (sensors || []).filter((sensor) => {
    const term = search.trim().toLocaleLowerCase()
    const matchesText = !term || `${sensor.sensor_code} ${sensor.name} ${sensor.location}`.toLocaleLowerCase().includes(term)
    const matchesStatus = statusFilter === 'all' || sensorStatus(sensor).toLowerCase() === statusFilter
    const matchesLocation = locationFilter === 'all' || sensor.location === locationFilter
    return matchesText && matchesStatus && matchesLocation
  }), [sensors, search, statusFilter, locationFilter])

  async function submitSensor(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setCreatedToken('')
    try {
      const created = await createSensor({
        sensor_code: form.sensor_code.trim(),
        name: form.name.trim(),
        location: form.location.trim(),
      })
      setCreatedToken(created.ingest_token || '')
      setForm({ sensor_code: '', name: '', location: '' })
      await refresh()
    } catch (requestError) {
      setFormError(requestError.message || 'Unable to register this sensor.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="content">
      <div className="page-header">
        <div><p>DEVICE NETWORK</p><h1>Sensors</h1></div>
        <div className="page-actions">
          <button type="button" className="secondary-button" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh</button>
          <button type="button" className="primary-button" onClick={() => { setShowForm((value) => !value); setFormError(''); setCreatedToken('') }}>
            {showForm ? <X size={16} /> : <Plus size={16} />}{showForm ? 'Close' : 'Add sensor'}
          </button>
        </div>
      </div>
      <ErrorNotice message={error} onRetry={refresh} />
      {showForm && <article className="card sensor-form-card">
        <h2>Register a sensor</h2>
        <p>Register the sensor ID and location used when sending authenticated telemetry.</p>
        <form className="sensor-form" onSubmit={submitSensor}>
          <label className="profile-input"><span>Sensor ID</span><input required minLength="2" maxLength="80" pattern="[A-Za-z0-9._-]+" value={form.sensor_code} onChange={(event) => setForm((value) => ({ ...value, sensor_code: event.target.value }))} placeholder="AS-KIT-001" /></label>
          <label className="profile-input"><span>Sensor name</span><input required minLength="2" maxLength="120" value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} placeholder="Kitchen flow sensor" /></label>
          <label className="profile-input"><span>Location</span><input required minLength="2" maxLength="160" value={form.location} onChange={(event) => setForm((value) => ({ ...value, location: event.target.value }))} placeholder="Kitchen" /></label>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Registering…' : 'Register sensor'}</button>
        </form>
        {createdToken && <div className="sensor-token-notice" role="status"><strong>Copy this sensor token now.</strong> It is shown only once and is required in the <code>X-Sensor-Token</code> header when sending telemetry.<code>{createdToken}</code></div>}
      </article>}

      <section className="sensor-filters card">
        <label className="sensor-search"><Search size={17} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, name, or location" /></label>
        <label><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option><option value="online">Online</option><option value="offline">Offline</option><option value="warning">Warning</option><option value="leak detected">Leak detected</option>
        </select></label>
        <label><span>Location</span><select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}>
          <option value="all">All locations</option>{locations.map((location) => <option key={location} value={location}>{location}</option>)}
        </select></label>
      </section>

      {loading && !sensors && <LoadingNotice>Loading registered sensors…</LoadingNotice>}
      {!loading && !error && !sensors?.length && <article className="card empty-state">
        <Activity size={30} /><h2>No sensors registered yet.</h2><p>Add a sensor to start receiving authenticated water-flow and pressure telemetry.</p>
        <button className="primary-button" type="button" onClick={() => setShowForm(true)}><Plus size={16} /> Add sensor</button>
      </article>}
      {sensors?.length > 0 && !visibleSensors.length && <article className="card empty-state"><Search size={26} /><h2>No sensors match these filters.</h2><p>Try a different search or clear the selected filters.</p></article>}
      {visibleSensors.length > 0 && <article className="card table-card">
        <div className="table-wrap"><table><thead><tr>
          <th>Sensor ID</th><th>Name</th><th>Location</th><th>Floor / type</th><th>Status</th><th>Last communication</th><th>Flow</th><th>Pressure</th><th>Leak</th><th>Details</th>
        </tr></thead><tbody>{visibleSensors.map((sensor) => {
          const status = sensorStatus(sensor)
          return <tr key={sensor.id}>
            <td>{sensor.sensor_code}</td><td>{sensor.name}</td><td>{sensor.location}</td><td>Not provided</td>
            <td><span className={`status ${status === 'Online' ? 'online' : status === 'Leak Detected' ? 'critical' : status.toLowerCase()}`}>{status}</span></td>
            <td>{formatLastSeen(sensor.last_seen_at)}</td>
            <td>{sensor.flow_lpm == null ? '—' : `${Number(sensor.flow_lpm).toFixed(1)} L/min`}</td>
            <td>{sensor.pressure_bar == null ? '—' : `${Number(sensor.pressure_bar).toFixed(1)} bar`}</td>
            <td>{sensor.leak_detected ? <AlertTriangle size={16} className="text-warning" /> : 'No'}</td>
            <td><button className="link-button" type="button" onClick={() => setSelected(selected?.id === sensor.id ? null : sensor)}>{selected?.id === sensor.id ? 'Close' : 'View'}</button></td>
          </tr>
        })}</tbody></table></div>
        {selected && <div className="sensor-detail card"><div><p>SENSOR DETAILS</p><h2>{selected.name}</h2></div>
          <dl><div><dt>Sensor ID</dt><dd>{selected.sensor_code}</dd></div><div><dt>Location</dt><dd>{selected.location}</dd></div>
            <div><dt>Floor / type</dt><dd>Not provided by the sensor API</dd></div><div><dt>Connection</dt><dd>{sensorStatus(selected)}</dd></div>
            <div><dt>Last communication</dt><dd>{formatLastSeen(selected.last_seen_at)}</dd></div>
            <div><dt>Latest flow / pressure</dt><dd>{selected.flow_lpm == null ? 'No flow reading' : `${Number(selected.flow_lpm).toFixed(1)} L/min`} / {selected.pressure_bar == null ? 'No pressure reading' : `${Number(selected.pressure_bar).toFixed(1)} bar`}</dd></div>
          </dl>
        </div>}
      </article>}
    </main>
  )
}
