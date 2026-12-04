import { useEffect, useRef, useState } from 'react'
import {
  Activity, ArrowLeft, ArrowRight, Check, Eye, EyeOff, House,
  KeyRound, MapPin, ShieldCheck, UserRound, Waves,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  DEMO_REMEMBERED_EMAIL_KEY,
  getDemoHomeProfile,
  getDemoHomeProfiles,
  getDemoSession,
  getDemoUsers,
  getRememberedEmail,
  saveDemoHomeProfile,
  saveDemoSession,
  saveDemoUsers,
} from '../data/demoAccount'

function AccountBrand() {
  return (
    <Link className="account-brand" to="/login" aria-label="AquaShield home">
      <span className="account-brand-mark"><Waves size={25} /></span>
      <span><strong>AquaShield</strong><small>SMART WATER MONITORING</small></span>
    </Link>
  )
}

function AccountField({ label, name, value, onChange, type = 'text', placeholder, required = true, autoComplete, readOnly = false }) {
  return (
    <label className="account-field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        readOnly={readOnly}
        onChange={(event) => onChange(name, event.target.value)}
      />
    </label>
  )
}

function PasswordField({ label, name, value, onChange, visible, onToggle, autoComplete }) {
  return (
    <label className="account-field">
      <span>{label}</span>
      <span className="password-input-wrap">
        <input
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          required
          minLength={8}
          autoComplete={autoComplete}
          placeholder="At least 8 characters"
        />
        <button type="button" className="password-toggle" aria-label={visible ? 'Hide password' : 'Show password'} onClick={onToggle}>
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </span>
    </label>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const routeLocation = useLocation()
  const [values, setValues] = useState({ email: routeLocation.state?.email || getRememberedEmail(), password: '' })
  const [remember, setRemember] = useState(Boolean(getRememberedEmail()))
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const email = values.email.trim().toLowerCase()

    try {
      const user = getDemoUsers().find((entry) => entry.email === email && entry.password === values.password)
      if (!user) {
        setError('We could not find a matching demo account. Check your details or create an account.')
        return
      }

      if (remember) localStorage.setItem(DEMO_REMEMBERED_EMAIL_KEY, email)
      else localStorage.removeItem(DEMO_REMEMBERED_EMAIL_KEY)

      saveDemoSession({ email, fullName: user.fullName, phone: user.phone })
      navigate(getDemoHomeProfile(email) ? '/dashboard' : '/home-details', { replace: true })
    } catch {
      setError('Browser storage is unavailable. Enable local storage to use the AquaShield demo.')
    }
  }

  return (
    <main className="account-page">
      <div className="account-liquid account-liquid-one" />
      <div className="account-liquid account-liquid-two" />
      <section className="account-card login-card">
        <AccountBrand />
        <div className="account-intro">
          <span className="account-eyebrow">YOUR WATER, PROTECTED</span>
          <h1>Welcome back</h1>
          <p>Sign in to review your home water system.</p>
        </div>
        {routeLocation.state?.registered && <div className="form-notice success"><Check size={17} /> Account created. Sign in to continue.</div>}
        <form className="account-form" onSubmit={handleSubmit}>
          <AccountField label="Email address" name="email" type="email" value={values.email} onChange={update} placeholder="you@example.com" autoComplete="email" />
          <PasswordField label="Password" name="password" value={values.password} onChange={update} visible={showPassword} onToggle={() => setShowPassword((value) => !value)} autoComplete="current-password" />
          <div className="account-options">
            <label className="remember-option"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember me</label>
            <span className="demo-only">Frontend demo account</span>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button account-submit" type="submit">Sign in <ArrowRight size={17} /></button>
        </form>
        <p className="account-switch">New to AquaShield? <Link to="/register">Create an account</Link></p>
        <p className="storage-disclaimer"><KeyRound size={13} /> Demo credentials and profile are stored in this browser only.</p>
      </section>
    </main>
  )
}

export function RegisterPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (values.password !== values.confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    const email = values.email.trim().toLowerCase()
    try {
      const users = getDemoUsers()
      if (users.some((user) => user.email === email)) {
        setError('An account already exists for this email. Please sign in instead.')
        return
      }
      users.push({
        id: email,
        fullName: values.fullName.trim(),
        email,
        phone: values.phone.trim(),
        password: values.password,
        createdAt: new Date().toISOString(),
      })
      saveDemoUsers(users)
      navigate('/login', { replace: true, state: { registered: true, email } })
    } catch {
      setError('Browser storage is unavailable. Enable local storage to create a demo account.')
    }
  }

  return (
    <main className="account-page">
      <div className="account-liquid account-liquid-one" />
      <div className="account-liquid account-liquid-two" />
      <section className="account-card register-card">
        <AccountBrand />
        <div className="account-intro">
          <span className="account-eyebrow">GET STARTED</span>
          <h1>Create your account</h1>
          <p>Set up your AquaShield demo profile in a few steps.</p>
        </div>
        <form className="account-form" onSubmit={handleSubmit}>
          <AccountField label="Full name" name="fullName" value={values.fullName} onChange={update} placeholder="Alex Morgan" autoComplete="name" />
          <AccountField label="Email address" name="email" type="email" value={values.email} onChange={update} placeholder="you@example.com" autoComplete="email" />
          <AccountField label="Phone number" name="phone" type="tel" value={values.phone} onChange={update} placeholder="+1 (555) 000-0000" autoComplete="tel" />
          <PasswordField label="Password" name="password" value={values.password} onChange={update} visible={showPassword} onToggle={() => setShowPassword((value) => !value)} autoComplete="new-password" />
          <PasswordField label="Confirm password" name="confirmPassword" value={values.confirmPassword} onChange={update} visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((value) => !value)} autoComplete="new-password" />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button account-submit" type="submit">Create account <ArrowRight size={17} /></button>
        </form>
        <p className="account-switch">Already registered? <Link to="/login">Sign in</Link></p>
        <p className="storage-disclaimer"><KeyRound size={13} /> Use demo credentials only. Data stays in this browser.</p>
      </section>
    </main>
  )
}

const steps = [
  { title: 'Your details', subtitle: 'A little about you', icon: UserRound },
  { title: 'Your property', subtitle: 'Where we will monitor', icon: House },
  { title: 'Water system', subtitle: 'Your home water setup', icon: Waves },
  { title: 'Monitoring', subtitle: 'Choose your preferences', icon: Activity },
]
const monitoredAreaOptions = [
  'Kitchen', 'Bathroom', 'Living Room', 'Bedroom',
  'Garden', 'Laundry Room', 'Main Water Tank', 'Underground Tank',
]

function defaultHomeDetails(session, profile) {
  return {
    fullName: profile?.fullName || session?.fullName || '',
    email: profile?.email || session?.email || '',
    phone: profile?.phone || session?.phone || '',
    propertyName: profile?.propertyName || '',
    propertyType: profile?.propertyType || '',
    streetAddress: profile?.streetAddress || '',
    city: profile?.city || '',
    postalCode: profile?.postalCode || '',
    floorCount: profile?.floorCount || '1',
    residents: profile?.residents || '1',
    waterSource: profile?.waterSource || '',
    tankCapacity: profile?.tankCapacity || '',
    pipeMaterial: profile?.pipeMaterial || '',
    hasPump: profile?.hasPump ?? false,
    monitoredAreas: profile?.monitoredAreas || [],
    dailyUsageGoal: profile?.dailyUsageGoal || '850',
    minimumPressure: profile?.minimumPressure || '1.0',
    maximumPressure: profile?.maximumPressure || '5.0',
    leakAlerts: profile?.leakAlerts ?? true,
    emailAlerts: profile?.emailAlerts ?? true,
  }
}

function ProfileInput({ label, name, value, onChange, ...inputProps }) {
  return (
    <label className="profile-input">
      <span>{label}</span>
      <input name={name} value={value} onChange={(event) => onChange(name, event.target.value)} {...inputProps} />
    </label>
  )
}

function ProfileSelect({ label, name, value, onChange, children, required = true }) {
  return (
    <label className="profile-input">
      <span>{label}</span>
      <select name={name} value={value} onChange={(event) => onChange(name, event.target.value)} required={required}>
        {children}
      </select>
    </label>
  )
}

export function HomeDetailsPage({ profile = false }) {
  const navigate = useNavigate()
  const routeLocation = useLocation()
  const formRef = useRef(null)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [saveError, setSaveError] = useState('')
  const session = getDemoSession()
  const savedProfile = getDemoHomeProfile(session?.email)
  const hasSession = Boolean(session)
  const hasSavedProfile = Boolean(savedProfile)
  const [values, setValues] = useState(() => defaultHomeDetails(session, savedProfile))

  useEffect(() => {
    if (!hasSession) navigate('/login', { replace: true })
    else if (profile && !hasSavedProfile) navigate('/home-details', { replace: true })
  }, [navigate, profile, hasSavedProfile, hasSession])

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setError('')
    setSaveError('')
  }

  function handleNext(event) {
    event.preventDefault()
    if (!formRef.current?.reportValidity()) return
    if (step === steps.length - 1 && values.monitoredAreas.length === 0) {
      setError('Choose at least one area to monitor.')
      return
    }
    setStep((current) => Math.min(current + 1, steps.length - 1))
  }

  function handleSave(event) {
    event.preventDefault()
    if (!formRef.current?.reportValidity()) return
    if (values.monitoredAreas.length === 0) {
      setError('Choose at least one area to monitor.')
      return
    }

    const email = session.email.trim().toLowerCase()
    const updatedProfile = { ...values, email, savedAt: new Date().toISOString() }
    try {
      saveDemoHomeProfile(email, updatedProfile)
      const users = getDemoUsers()
      const updatedUsers = users.map((user) => user.email === email ? { ...user, fullName: values.fullName.trim(), phone: values.phone.trim() } : user)
      saveDemoUsers(updatedUsers)
      saveDemoSession({ ...session, fullName: values.fullName.trim(), phone: values.phone.trim() })
      navigate(profile ? '/home-profile' : '/dashboard', profile ? { state: { saved: true } } : { replace: true })
    } catch {
      setSaveError('Unable to save your profile in browser storage. Check your browser storage settings and try again.')
    }
  }

  if (!session || (profile && !savedProfile)) return null

  const CurrentStepIcon = steps[step].icon
  const formContent = (
    <>
      <div className="wizard-progress" aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((item, index) => (
          <div className={`wizard-step${index === step ? ' current' : ''}${index < step ? ' complete' : ''}`} key={item.title}>
            <span>{index < step ? <Check size={15} /> : index + 1}</span>
            <div><strong>{item.title}</strong><small>{item.subtitle}</small></div>
          </div>
        ))}
      </div>
      <form className="home-form" ref={formRef} onSubmit={step === steps.length - 1 ? handleSave : handleNext}>
        {step === 0 && (
          <div className="profile-form-grid">
            <ProfileInput label="Full name" name="fullName" value={values.fullName} onChange={update} autoComplete="name" placeholder="Your name" required />
            <ProfileInput label="Account email" name="email" type="email" value={values.email} onChange={update} autoComplete="email" readOnly required />
            <ProfileInput label="Phone number" name="phone" type="tel" value={values.phone} onChange={update} autoComplete="tel" placeholder="+1 (555) 000-0000" required />
          </div>
        )}
        {step === 1 && (
          <div className="profile-form-grid">
            <ProfileInput label="Home or property name" name="propertyName" value={values.propertyName} onChange={update} placeholder="e.g. Morgan Residence" required />
            <ProfileSelect label="Property type" name="propertyType" value={values.propertyType} onChange={update}>
              <option value="">Select a property type</option><option>House</option><option>Apartment</option><option>Townhouse</option><option>Commercial</option><option>Other</option>
            </ProfileSelect>
            <ProfileInput label="Street address" name="streetAddress" value={values.streetAddress} onChange={update} placeholder="Street address" required />
            <ProfileInput label="City" name="city" value={values.city} onChange={update} placeholder="City" required />
            <ProfileInput label="Postal / ZIP code" name="postalCode" value={values.postalCode} onChange={update} placeholder="Postal code" required />
            <ProfileInput label="Number of floors" name="floorCount" type="number" min="1" max="100" value={values.floorCount} onChange={update} required />
            <ProfileInput label="Number of residents" name="residents" type="number" min="1" max="1000" value={values.residents} onChange={update} required />
          </div>
        )}
        {step === 2 && (
          <div className="profile-form-grid">
            <ProfileSelect label="Primary water source" name="waterSource" value={values.waterSource} onChange={update}>
              <option value="">Choose water source</option><option>Municipal supply</option><option>Well</option><option>Rainwater collection</option><option>Water delivery</option><option>Other</option>
            </ProfileSelect>
            <ProfileInput label="Storage tank capacity (litres)" name="tankCapacity" type="number" min="0" value={values.tankCapacity} onChange={update} placeholder="e.g. 2000" required />
            <ProfileSelect label="Primary pipe material" name="pipeMaterial" value={values.pipeMaterial} onChange={update}>
              <option value="">Choose pipe material</option><option>PVC</option><option>Copper</option><option>PEX</option><option>Galvanized steel</option><option>Mixed / not sure</option>
            </ProfileSelect>
            <label className="toggle-setting"><span><strong>Booster or pressure pump</strong><small>Is a pump installed in the water system?</small></span><input type="checkbox" checked={values.hasPump} onChange={(event) => update('hasPump', event.target.checked)} /></label>
          </div>
        )}
        {step === 3 && (
          <div className="monitoring-setup">
            <fieldset className="area-picker">
              <legend>Areas to monitor <small>Select one or more</small></legend>
              <div>{monitoredAreaOptions.map((area) => (
                <label className={`area-choice${values.monitoredAreas.includes(area) ? ' selected' : ''}`} key={area}>
                  <input type="checkbox" checked={values.monitoredAreas.includes(area)} onChange={(event) => {
                    const selected = event.target.checked
                      ? [...values.monitoredAreas, area]
                      : values.monitoredAreas.filter((item) => item !== area)
                    update('monitoredAreas', selected)
                  }} />
                  <MapPin size={15} /> {area}
                </label>
              ))}</div>
            </fieldset>
            <div className="profile-form-grid monitoring-thresholds">
              <ProfileInput label="Daily water usage goal (litres)" name="dailyUsageGoal" type="number" min="1" value={values.dailyUsageGoal} onChange={update} required />
              <ProfileInput label="Minimum pressure alert (bar)" name="minimumPressure" type="number" min="0" step="0.1" value={values.minimumPressure} onChange={update} required />
              <ProfileInput label="Maximum pressure alert (bar)" name="maximumPressure" type="number" min="0.1" step="0.1" value={values.maximumPressure} onChange={update} required />
            </div>
            <label className="toggle-setting"><span><strong>Leak alert preferences</strong><small>Show a demo alert when a leak is detected</small></span><input type="checkbox" checked={values.leakAlerts} onChange={(event) => update('leakAlerts', event.target.checked)} /></label>
            <label className="toggle-setting"><span><strong>Email notifications</strong><small>Save this preference for your demo profile</small></span><input type="checkbox" checked={values.emailAlerts} onChange={(event) => update('emailAlerts', event.target.checked)} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>
        )}
        {saveError && <p className="form-error" role="alert">{saveError}</p>}
        <div className="wizard-actions">
          <button type="button" className="secondary-button" onClick={() => step === 0 ? navigate(profile ? '/dashboard' : '/login') : setStep((current) => current - 1)}>
            <ArrowLeft size={16} /> {step === 0 ? 'Back' : 'Previous'}
          </button>
          {step < steps.length - 1
            ? <button className="primary-button" type="submit">Continue <ArrowRight size={16} /></button>
            : <button className="primary-button" type="submit"><ShieldCheck size={16} /> {profile ? 'Save changes' : 'Save home details'}</button>}
        </div>
      </form>
    </>
  )

  if (profile) {
    return (
      <main className="content home-profile-page">
        <div className="profile-page-heading"><div><p>HOME PROFILE</p><h1>Edit your home details</h1><span>Update your property, water system, and monitoring preferences.</span></div><span className="profile-saved-badge"><House size={16} /> Saved locally</span></div>
        {routeLocation.state?.saved && <div className="form-notice success"><Check size={17} /> Your home profile was updated.</div>}
        <section className="card home-wizard-card">{formContent}</section>
      </main>
    )
  }

  return (
    <main className="home-onboarding">
      <div className="onboarding-top"><AccountBrand /><span>STEP {step + 1} OF {steps.length}</span></div>
      <section className="home-wizard-card card">
        <div className="wizard-intro">
          <span className="wizard-icon"><CurrentStepIcon size={22} /></span>
          <div><p>LET'S SET UP YOUR HOME</p><h1>{steps[step].title}</h1><span>{steps[step].subtitle}</span></div>
        </div>
        {formContent}
        <p className="storage-disclaimer"><ShieldCheck size={13} /> Saved in this browser for your AquaShield demo.</p>
      </section>
    </main>
  )
}
