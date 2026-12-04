export const DEMO_USERS_KEY = 'aquashield.demo.users'
export const DEMO_SESSION_KEY = 'aquashield.demo.session'
export const DEMO_HOME_PROFILES_KEY = 'aquashield.demo.homeProfiles'
export const DEMO_REMEMBERED_EMAIL_KEY = 'aquashield.demo.rememberedEmail'

export function getDemoUsers() {
  const saved = localStorage.getItem(DEMO_USERS_KEY)
  return saved ? JSON.parse(saved) : []
}

export function saveDemoUsers(users) {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users))
}

export function getDemoSession() {
  const saved = localStorage.getItem(DEMO_SESSION_KEY)
  return saved ? JSON.parse(saved) : null
}

export function saveDemoSession(user) {
  localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user))
}

export function clearDemoSession() {
  localStorage.removeItem(DEMO_SESSION_KEY)
}

export function getDemoHomeProfiles() {
  const saved = localStorage.getItem(DEMO_HOME_PROFILES_KEY)
  return saved ? JSON.parse(saved) : {}
}

export function getDemoHomeProfile(email) {
  if (!email) return null
  return getDemoHomeProfiles()[email.trim().toLowerCase()] || null
}

export function saveDemoHomeProfile(email, profile) {
  const profiles = getDemoHomeProfiles()
  profiles[email.trim().toLowerCase()] = profile
  localStorage.setItem(DEMO_HOME_PROFILES_KEY, JSON.stringify(profiles))
}

export function getRememberedEmail() {
  return localStorage.getItem(DEMO_REMEMBERED_EMAIL_KEY) || ''
}
