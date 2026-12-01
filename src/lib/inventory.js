export const PAGE_SIZE = 10
export const pesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 })
export const dateFromSerial = value => typeof value === 'number' ? new Date(Date.UTC(1899, 11, 30) + value * 86400000) : null
export const serialFromDate = value => value ? new Date(`${value}T00:00:00Z`).getTime() / 86400000 + 25569 : null
export const money = value => typeof value === 'number' ? pesos.format(value) : '—'
export const statusFor = item => {
  if (item.sourceStatus === 'Expired') return 'Expired'
  if (!item.available) return 'Fully Claimed'
  const days = item.expiry ? Math.ceil((dateFromSerial(item.expiry) - new Date()) / 86400000) : null
  if (days !== null && days >= 0 && days <= 30) return 'Expiring soon'
  return item.available <= 5 ? 'Low stock' : item.claimed ? 'Partially Claimed' : 'Available'
}
export const activityDate = activity => activity.timestamp ? new Date(activity.timestamp) : new Date()
