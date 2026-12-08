/**
 * Server-shaped request (ticket) rows for list / CRUD stories.
 *
 * Shape follows what `/request/search/byqual` returns — the product's
 * `transformTicketForDetail` (src/data/ticket.js) turns each row into the UI
 * object, exactly as on the Requests list page.
 */
import { USERS, PRIORITIES, STATUSES, TECHNICIAN_GROUPS } from '../fixtures'

const SUBJECTS = [
  'VPN disconnects every 10 minutes from home office',
  'Outlook not syncing shared calendar',
  'Request new laptop for onboarding — Finance',
  'Printer on 3rd floor shows paper jam error',
  'Password reset for SAP ERP account',
  'Unable to access SharePoint project site',
  'Wi-Fi slow in conference room B2',
  'Install Adobe Acrobat Pro on workstation',
  'Email bouncing for external domain partners',
  'Teams calls dropping audio after 5 minutes',
  'MFA token not received on new phone',
  'Access request: Jira project "Payments"',
  'Monitor flickering after Windows update',
  'Shared drive quota exceeded for HR',
  'Database backup job failed overnight',
  'Badge reader at Dubai office not working',
  'Request software licence for Visio',
  'Laptop battery drains within an hour',
  'Unable to print payslips from HRMS',
  'New hire account setup — Kenji Tanaka',
  'CRM dashboard shows stale data',
  'Phishing email reported by Sales team',
  'Docking station not detecting second display',
  'Firewall rule change for vendor SFTP',
  'Expense portal throws 500 on submit',
]

const BASE_TIME = Date.UTC(2026, 10, 20, 9, 30)
const HOUR = 3600 * 1000

/** Build `count` server-shaped request rows (deterministic). */
export function buildRequestRows(count = 42) {
  return Array.from({ length: count }, (_, i) => {
    const requester = USERS[(i + 1) % USERS.length]
    const technician = USERS[i % USERS.length]
    const createdTime = BASE_TIME - i * 7 * HOUR
    return {
      id: 1000 + i,
      name: `INC-${1000 + i}`,
      subject: SUBJECTS[i % SUBJECTS.length],
      description: 'Reported by the user via the service portal.',
      requesterId: requester.id,
      requesterName: requester.name,
      requesterEmail: requester.email,
      technicianId: technician.id,
      groupId: TECHNICIAN_GROUPS[i % TECHNICIAN_GROUPS.length].id,
      priorityId: PRIORITIES[i % PRIORITIES.length].id,
      urgencyId: (i % 4) + 1,
      impactId: ((i + 2) % 4) + 1,
      statusId: STATUSES[i % STATUSES.length].id,
      createdTime,
      updatedTime: createdTime + 2 * HOUR,
      dueBy: createdTime + 24 * HOUR,
      tags: i % 3 === 0 ? ['network'] : [],
      vipRequest: i % 7 === 0,
    }
  })
}

export const REQUEST_ROWS = buildRequestRows(42)

const SORT_KEYS = { createdAt: 'createdTime', subject: 'subject', name: 'id', priorityId: 'priorityId' }

/**
 * A `mockApi` response function for `POST /request/search/byqual` that pages
 * (offset/size), sorts (sort_by, "-" prefix = descending) and keyword-filters
 * like the server does.
 */
export const searchRequestsResponse =
  (rows = REQUEST_ROWS) =>
  (config) => {
    const { offset = 0, size = 25, sort_by: sortBy } = config.params || {}
    let list = [...rows]
    const body = typeof config.data === 'string' ? config.data : JSON.stringify(config.data || {})
    // keyword qualifications arrive as { type: 'KeywordQualificationRest', keywordSet: [...] }
    const set = body.match(/"keywordSet":\[([^\]]*)\]/)
    const keywords = set ? [...set[1].matchAll(/"([^"]+)"/g)].map((m) => m[1].toLowerCase()) : []
    if (keywords.length) {
      list = list.filter((r) =>
        keywords.every((k) => `${r.name} ${r.subject} ${r.requesterName}`.toLowerCase().includes(k))
      )
    }
    if (sortBy) {
      const desc = sortBy.startsWith('-')
      const key = SORT_KEYS[sortBy.replace('-', '')] || sortBy.replace('-', '')
      list.sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * (desc ? -1 : 1))
    }
    return { objectList: list.slice(+offset, +offset + +size), totalCount: list.length }
  }
