export const DEMO_REMEMBERED_EMAIL_KEY = 'aquashield.rememberedEmail'
const SESSION_KEY = 'aquashield.auth.session'

export function getDemoSession() {
  const saved = localStorage.getItem(SESSION_KEY)
  return saved ? JSON.parse(saved) : null
}

export function saveDemoSession(user, accessToken) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    accessToken,
    userId: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
  }))
}

export function clearDemoSession() {
  localStorage.removeItem(SESSION_KEY)
}

export function getRememberedEmail() {
  return localStorage.getItem(DEMO_REMEMBERED_EMAIL_KEY) || ''
}
