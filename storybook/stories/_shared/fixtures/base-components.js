/**
 * Fixtures + helpers for the top-level product base components
 * (page header, paginated list, module tabs, nav list, user avatar …).
 *
 * Server-shaped where a component fetches through the product's API client,
 * so the product's own transforms run exactly as in the app.
 */
import { onBeforeUnmount } from 'vue'
import { useLicenseStore } from '@state/license/licenseStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { i18n } from '@/i18n'
import { lucideRegistry } from '@ui/components/Icon'

// ---------------------------------------------------------------------------
// i18n — a few keys whose humanized fallback reads badly ("Last7days").
// Merged once; additive only.
// ---------------------------------------------------------------------------
let messagesMerged = false
export function ensureBaseComponentMessages() {
  if (messagesMerged || !i18n.global?.mergeLocaleMessage) return
  messagesMerged = true
  i18n.global.mergeLocaleMessage('en', {
    last7days: 'Last 7 Days',
    last15days: 'Last 15 Days',
    last30days: 'Last 30 Days',
    thisweek: 'This Week',
    thismonth: 'This Month',
    error_loading_message: 'Something went wrong while loading this data.',
    authorization_error: 'You are not authorised to view this information.',
    no_data_message: 'No data available',
    dynamic_value: '{value}',
    license_expired_contact_us: 'Your {type} has expired. Please contact us to renew.',
    sales_phone: '+1 (408) 418-5229',
    confirm_reset_form: 'Changing the module will reset the form. Do you want to continue?',
  })
}

// ---------------------------------------------------------------------------
// Icons — src/assets/icons/index.js registers lucide.js last, at the end of a
// promise chain the global preview loader does not await. Stories whose first
// render shows a lucide-only glyph wait for it with this loader.
// ---------------------------------------------------------------------------
export const waitForLucide = (name = 'lucide-chevron-up', timeout = 5000) => async () => {
  const start = Date.now()
  while (!lucideRegistry[name] && Date.now() - start < timeout) {
    await new Promise((r) => setTimeout(r, 25))
  }
  return {}
}

// ---------------------------------------------------------------------------
// License — module tabs / module selector / shortcut handler filter by the
// licensed modules. Decorator patches the shared Pinia store and restores it.
// ---------------------------------------------------------------------------
const DAY = 24 * 60 * 60 * 1000

export const LICENSED_MODULES = [
  'request',
  'service_catalog',
  'problem',
  'change',
  'release',
  'asset',
  'product',
  'vendor',
  'cmdb',
  'contract',
  'purchase',
  'project',
  'patch',
  'task',
]

export const ACTIVE_LICENSE = {
  availableModules: LICENSED_MODULES,
  status: 'active',
  trial: false,
  plan: 'Enterprise',
  expiresAt: Date.now() + 365 * DAY,
}

/** Server shape of `/tenant/licenseCode` (see src/state/license/api.js). */
export const licenseCodeResponse = ({ trial = false, expiresInDays = 365 } = {}) => ({
  codes: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1200],
  status: 'active',
  licenseType: trial ? 'trial' : 'subscription',
  expiryDate: Date.now() + expiresInDays * DAY,
  planName: 'Enterprise',
  technicianCount: 50,
})

/** Story decorator: sets the license store for the story, restores it after. */
export const withLicense = (license = ACTIVE_LICENSE) => (story) => ({
  components: { story },
  setup() {
    const store = useLicenseStore()
    const previous = store.license
    store.updateLicense(license)
    onBeforeUnmount(() => store.updateLicense(previous))
    return {}
  },
  template: '<story />',
})

/** Story decorator: patches the preference store (e.g. shortcutEnabled), restores it after. */
export const withPreference = (patch) => (story) => ({
  components: { story },
  setup() {
    const store = usePreferenceStore()
    const previous = store.preference
    store.$patch({ preference: { ...(store.preference || {}), ...patch } })
    onBeforeUnmount(() => store.$patch({ preference: previous }))
    return {}
  },
  template: '<story />',
})

// ---------------------------------------------------------------------------
// Tickets — rows for the paginated list.
// ---------------------------------------------------------------------------
const SUBJECTS = [
  'Unable to connect to VPN from home office',
  'Outlook keeps asking for password',
  'Request new laptop for onboarding — Finance',
  'Printer on 3rd floor shows paper jam',
  'Access to SAP production for quarter close',
  'Teams calls dropping every 10 minutes',
  'Reset MFA device after phone replacement',
  'Install Adobe Acrobat Pro on design workstation',
  'Shared drive \\\\fs01\\hr is read-only',
  'Wi-Fi slow in Bengaluru conference room B',
  'New joiner account for Sofia Rossi',
  'Laptop battery swelling — needs replacement',
  'Jira license request for contractor',
  'Email bounce-back from external vendor domain',
  'Monitor flickering after Windows update',
  'Grant Power BI Pro license',
  'Phishing email reported by Finance',
  'Database backup job failed overnight',
  'Desk phone not registering with PBX',
  'Software install: Python 3.12 for data team',
  'Badge access to server room',
  'Zoom room display not detected',
  'Password expired — locked out of domain',
  'Request second monitor for remote work',
  'Slack integration with ServiceOps not posting',
  'ERP report export times out',
  'VPN certificate expires next week',
  'Upgrade RAM on CAD workstation',
  'CRM login loop after SSO change',
  'Recover deleted file from OneDrive',
  'Configure out-of-office auto reply for leaver',
  'Projector in boardroom has no signal',
]
const STATUS = ['Open', 'In Progress', 'Pending', 'Resolved', 'Closed']
const PRIORITY = ['Low', 'Medium', 'High', 'Urgent']
const TECHS = ['Aarav Shah', 'Priya Nair', 'Daniel Brooks', 'Fatima Al-Sayed', 'Kenji Tanaka']

export const TICKETS = SUBJECTS.map((subject, i) => ({
  id: 1001 + i,
  name: `INC-${1001 + i}`,
  subject,
  status: STATUS[i % STATUS.length],
  priority: PRIORITY[(i * 3) % PRIORITY.length],
  technician: TECHS[i % TECHS.length],
}))

/** A `fetchFn(limit, offset, sort)` for FlotoPaginatedList over an array. */
export const arrayFetchFn = (rows = TICKETS, { delay = 150 } = {}) => (limit, offset, sort) =>
  new Promise((resolve) =>
    setTimeout(() => {
      let list = [...rows]
      if (sort) {
        const desc = sort.startsWith('-')
        const key = sort.replace(/^-/, '')
        list.sort((a, b) => String(a[key]).localeCompare(String(b[key])) * (desc ? -1 : 1))
      }
      resolve({ items: list.slice(offset, offset + limit), total: list.length })
    }, delay)
  )

// ---------------------------------------------------------------------------
// Languages — `/enabled/languages` (support-console language preference API).
// ---------------------------------------------------------------------------
export const ENABLED_LANGUAGES = [
  { key: 'en', value: 'English' },
  { key: 'ar', value: 'العربية (Arabic)' },
  { key: 'de', value: 'Deutsch (German)' },
  { key: 'fr', value: 'Français (French)' },
  { key: 'ja', value: '日本語 (Japanese)' },
  { key: 'es', value: 'Español (Spanish)' },
]

// ---------------------------------------------------------------------------
// Nav list — dashboard sidebar groups.
// ---------------------------------------------------------------------------
const dash = (group, names) =>
  names.map((name, i) => ({ navKey: `${group}-${i}`, id: `${group}-${i}`, name }))

export const NAV_GROUPS = [
  {
    key: 'favourites',
    name: 'Favourites',
    icon: 'star',
    items: dash('fav', ['Service Desk Overview', 'SLA Compliance']),
  },
  {
    key: 'mine',
    name: 'My Dashboards',
    icon: 'user',
    items: dash('mine', ['My Open Tickets', 'Team Workload', 'Weekly Resolution Trend']),
  },
  {
    key: 'shared',
    name: 'Shared With Me',
    icon: 'users',
    items: dash('shared', [
      'Change Calendar',
      'Asset Health — Bengaluru',
      'Problem Management KPIs',
      'Major Incident Review',
      'CSAT by Department',
    ]),
  },
]

/** Many rows, to show the windowed rendering. */
export const NAV_GROUPS_LARGE = [
  {
    key: 'all',
    name: 'All Dashboards',
    icon: 'th',
    items: Array.from({ length: 400 }, (_, i) => ({
      navKey: `all-${i}`,
      id: `all-${i}`,
      name: `Department dashboard #${i + 1}`,
    })),
  },
]

// ---------------------------------------------------------------------------
// Avatars — inline SVG initials (no network).
// ---------------------------------------------------------------------------
export const avatarSvg = (initials, bg = '#3279be') =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${bg}"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Arial" font-size="26" fill="#fff">${initials}</text></svg>`
  )}`

export const LONG_DESCRIPTION = [
  'Since this morning, users on the 3rd floor of Ahmedabad HQ have been unable to connect to the corporate VPN when working from the guest Wi-Fi. The client shows "Authentication failed (error 691)" right after the MFA prompt is approved.',
  'Steps already tried by the Service Desk: re-installed the GlobalProtect client, cleared cached credentials, verified the user is in the VPN-Users AD group, and confirmed the MFA device is registered.',
  'The issue does not reproduce on the wired network or from home connections. Network Team suspects the captive portal on the guest SSID is intercepting the RADIUS round-trip.',
  'Business impact: 14 people from Finance cannot reach SAP for the quarter-close run due tomorrow at 10:00. Please treat as High priority and loop in the Network Team on-call engineer.',
].join('\n\n')
