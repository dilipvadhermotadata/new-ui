/**
 * Fixtures for Components/Data Display stories.
 * Avatar images are inline SVG data URIs so stories never hit the network.
 */

const PALETTE = ['#2b7de9', '#14a37f', '#e8833a', '#8e5ad6', '#d64550', '#3a9fbf']

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

/** A coloured circle-friendly square portrait with the person's initials. */
export function avatarSrc(name, i = 0) {
  const bg = PALETTE[i % PALETTE.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="${bg}"/><circle cx="48" cy="38" r="18" fill="rgba(255,255,255,.85)"/><path d="M14 96c4-22 18-32 34-32s30 10 34 32z" fill="rgba(255,255,255,.85)"/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const AGENTS = [
  { id: 101, name: 'Priya Sharma', role: 'Service Desk Analyst', group: 'Service Desk' },
  { id: 102, name: 'Rahul Mehta', role: 'Network Engineer', group: 'Network Team' },
  { id: 103, name: 'Anita Desai', role: 'Database Administrator', group: 'Database Team' },
  { id: 104, name: 'James Carter', role: 'Field Technician', group: 'Field Support' },
  { id: 105, name: 'Fatima Al-Sayed', role: 'Change Manager', group: 'Service Desk' },
  { id: 106, name: 'Kenji Watanabe', role: 'Problem Manager', group: 'Service Desk' },
].map((a, i) => ({ ...a, avatar: avatarSrc(a.name, i), initials: initials(a.name), color: PALETTE[i % PALETTE.length] }))

export const TICKETS = [
  { id: 1042, displayName: 'INC-1042', subject: 'VPN disconnects every 10 minutes on Windows 11', priority: 'High', status: 'Open', requester: 'Meera Iyer', group: 'Network Team', createdAt: '2 hours ago' },
  { id: 1043, displayName: 'INC-1043', subject: 'Outlook not syncing shared mailbox for Finance', priority: 'Medium', status: 'In Progress', requester: 'David Brown', group: 'Service Desk', createdAt: '3 hours ago' },
  { id: 1044, displayName: 'SR-1044', subject: 'New laptop request for joiner — Sales, London', priority: 'Low', status: 'Pending', requester: 'Sara Khan', group: 'Field Support', createdAt: 'Yesterday' },
  { id: 1045, displayName: 'INC-1045', subject: 'Payroll database running slow during month-end batch', priority: 'Urgent', status: 'Open', requester: 'Thomas Muller', group: 'Database Team', createdAt: 'Yesterday' },
  { id: 1046, displayName: 'INC-1046', subject: 'Printer on 3rd floor shows paper jam error', priority: 'Low', status: 'Resolved', requester: 'Leila Haddad', group: 'Field Support', createdAt: '2 days ago' },
  { id: 1047, displayName: 'CHG-1047', subject: 'Upgrade core switch firmware in Bengaluru DC', priority: 'High', status: 'Closed', requester: 'Rahul Mehta', group: 'Network Team', createdAt: '3 days ago' },
  { id: 1048, displayName: 'INC-1048', subject: 'Password reset link expired before user could use it', priority: 'Medium', status: 'Resolved', requester: 'Olivia Wilson', group: 'Service Desk', createdAt: '4 days ago' },
]

/** Tag variants used for ticket status chips in the product. */
export const STATUS_TAG = {
  Open: 'primary',
  'In Progress': 'warning',
  Pending: 'neutral-lighter',
  Resolved: 'success',
  Closed: 'default',
  Overdue: 'error',
}
