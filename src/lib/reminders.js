// Browser-notification reminders. Only works while a tab of this app is open —
// the code never claims otherwise. Permission is requested only from a user click.
export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function notificationPermission() {
  return notificationsSupported() ? Notification.permission : 'unsupported'
}

export async function requestPermission() {
  if (!notificationsSupported()) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

export function showNotification(title, body) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  try {
    new Notification(title, { body, icon: '/favicon.svg' })
  } catch {
    // Some environments disallow construction; fail silently.
  }
}

function scheduleAt(onFire, hour, minute, fireRef, timerRef) {
  if (timerRef.current) clearInterval(timerRef.current)
  const check = () => {
    const now = new Date()
    if (now.getHours() === hour && now.getMinutes() === minute && now.getDate() !== fireRef.current) {
      fireRef.current = now.getDate()
      onFire()
    }
  }
  timerRef.current = setInterval(check, 30000)
}

export function useReminders({ enabled, time, onFire }, timerRef, fireRef) {
  if (!enabled || !time) return
  const [h, m] = (time || '18:00').split(':').map(Number)
  scheduleAt(onFire, h, m || 0, fireRef, timerRef)
}

// Imperative variant for use inside effects without hook-order issues.
export function startDailyReminder({ enabled, time, onFire }) {
  if (!enabled || !time) return () => {}
  const [h, m] = time.split(':').map(Number)
  const fireRef = { current: null }
  const timer = setInterval(() => {
    const now = new Date()
    if (now.getHours() === h && now.getMinutes() >= (m || 0) && now.getMinutes() < (m || 0) + 2 && fireRef.current !== now.toDateString()) {
      fireRef.current = now.toDateString()
      onFire()
    }
  }, 30000)
  return () => clearInterval(timer)
}
