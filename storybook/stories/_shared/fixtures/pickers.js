/**
 * Server-shaped fixtures for the data pickers (src/components/data-picker).
 * Each list is what the backend returns; the product's own api.js + src/data
 * transforms turn it into picker options, exactly as in the app.
 *
 * PICKER_ROUTES covers every picker endpoint that DEFAULT_ROUTES does not.
 */

import { USERS } from '../fixtures.js'

const lookup = (names, extra = () => ({})) =>
  names.map((name, i) => ({
    id: i + 1,
    name,
    systemName: name,
    objOrder: i + 1,
    isDefault: i === 0,
    inActive: false,
    removed: false,
    oob: true,
    ...extra(name, i),
  }))

const list = (objectList) => ({ objectList, totalCount: objectList.length })

/**
 * Tree endpoints return `[{ node, childrens }]` (see src/data/recursive.js).
 * Ids are assigned depth-first from 1001 in declaration order, e.g. category
 * Hardware = 1001, Laptop = 1002; department IT = 1016, Finance = 1019.
 */
let treeId = 1000
const tree = (spec) =>
  Object.entries(spec).map(([name, children], i) => ({
    node: {
      id: ++treeId,
      name,
      systemName: name,
      objOrder: i + 1,
      removed: false,
      disabled: false,
    },
    childrens: children ? tree(children) : [],
  }))

export const CHANGE_TYPES = lookup(['Standard', 'Normal', 'Emergency', 'Major'])
export const REASON_TYPES = lookup(['Bug Fix', 'New Feature', 'Security Patch', 'Compliance'])
export const RISK_TYPES = lookup(['Low', 'Medium', 'High', 'Critical'], (_, i) => ({
  colourCode: ['#3BB273', '#F5A623', '#F26B3A', '#E5484D'][i],
}))
export const TARGET_ENVIRONMENTS = lookup(['Development', 'QA', 'Staging', 'Production'])
export const PROJECT_TYPES = lookup([
  'Infrastructure',
  'Software Rollout',
  'Migration',
  'Office Move',
])
export const TASK_TYPES = lookup(['Implementation', 'Review', 'Testing', 'Deployment'])
export const SOURCES = lookup(['Email', 'Support Portal', 'Phone', 'Chat', 'Walk-in'])
export const BUSINESS_SERVICES = lookup([
  'Email Service',
  'VPN Access',
  'Payroll',
  'CRM',
  'Website',
])
export const ROLES = lookup(
  ['Super Admin', 'Service Desk Agent', 'Change Manager', 'Report Viewer'],
  (_, i) => ({
    roleType: i === 0 ? 'super_admin' : 'custom',
    description: '',
  })
)
export const BUSINESS_HOURS = lookup(
  ['24 x 7 Support', 'India Office Hours', 'UK Office Hours', 'US Office Hours'],
  () => ({
    whType: 'custom',
    disabled: false,
    timeZone: 'Asia/Kolkata',
  })
)
export const ANNOUNCEMENTS = lookup([
  'Scheduled maintenance — Saturday 02:00',
  'New VPN client rollout',
  'Office closed for public holiday',
  'Password policy update',
])
export const TEMPLATES = lookup(
  ['Laptop Request', 'Password Reset', 'New Joiner Onboarding', 'Software Install'],
  () => ({
    enabled: true,
  })
)
export const TRANSITION_MODELS = lookup([
  'Standard Change Model',
  'Emergency Change Model',
  'Release Model',
])
export const REQUESTER_GROUPS = lookup(['All Employees', 'Finance Users', 'VIP Users'])
export const USER_GROUPS = lookup([
  'Service Desk',
  'Network Team',
  'Database Team',
  'Finance Users',
])
export const REQUESTERS = [
  ['Rahul Mehta', 'rahul.mehta'],
  ['Emma Wilson', 'emma.wilson'],
  ['Omar Haddad', 'omar.haddad'],
  ['Lucia Gomez', 'lucia.gomez'],
].map(([name, login], i) => ({
  id: 300 + i,
  name,
  userLogOnName: login,
  email: `${login}@example.com`,
  userType: 'requester',
  archived: false,
  blocked: false,
}))

export const TIMEZONES = {
  'Asia/Kolkata': '(GMT+05:30) India Standard Time',
  'Asia/Dubai': '(GMT+04:00) Gulf Standard Time',
  'Europe/London': '(GMT+00:00) Greenwich Mean Time',
  'America/New_York': '(GMT-05:00) Eastern Time',
  'Asia/Tokyo': '(GMT+09:00) Japan Standard Time',
}

export const CATEGORY_TREE = tree({
  Hardware: { Laptop: null, Desktop: null, Printer: null },
  Software: { 'Office Suite': null, 'Operating System': null },
  Network: { VPN: null, 'Wi-Fi': null },
  'Access Management': null,
})
export const SERVICE_CATEGORY_TREE = tree({
  'IT Services': null,
  'HR Services': null,
  Facilities: null,
  'Finance Services': null,
})
export const DEPARTMENT_TREE = tree({
  IT: { 'Service Desk': null, Infrastructure: null },
  Finance: null,
  'Human Resources': null,
  Sales: null,
})
export const LOCATION_TREE = tree({
  India: { 'Ahmedabad HQ': null, Bengaluru: null },
  'United Kingdom': { London: null },
  'United States': { 'New York': null },
  UAE: { Dubai: null },
})
export const ASSET_TYPE_TREE = tree({
  Hardware: { Computer: { Laptop: null, Desktop: null }, Printer: null, Router: null },
  Software: null,
  Consumable: null,
})
export const CI_TYPE_TREE = tree({
  'Base CI': { Server: null, Database: null, Application: null, 'Network Device': null },
})

export const TAGS = [
  'vpn',
  'laptop',
  'outlook',
  'printer',
  'password-reset',
  'onboarding',
  'network',
  'finance',
]

const queryParam = (config, name) =>
  decodeURIComponent(
    (String(config.url).match(new RegExp(`[?&]${name}=([^&]*)`)) || [])[1] || ''
  ).toLowerCase()

export const PICKER_ROUTES = [
  {
    // Returns a bare array (src/modules/users/users-api.js searchUserByEmailApi).
    url: /requester\/search\/email/,
    response: (config) => {
      const q = queryParam(config, 'query')
      return [...REQUESTERS, ...USERS].filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.includes(q)
      )
    },
  },
  {
    url: /\/searchTags/,
    response: (config) => TAGS.filter((t) => t.includes(queryParam(config, 'tag'))),
  },
  { method: 'get', url: /\/technician\/list/, response: list(USERS) },
  { url: /\/change\/changetype\/search/, response: list(CHANGE_TYPES) },
  { url: /\/change\/reasontype\/search/, response: list(REASON_TYPES) },
  { url: /\/change\/risktype\/search/, response: list(RISK_TYPES) },
  { url: /\/change\/targetenvironment\/search/, response: list(TARGET_ENVIRONMENTS) },
  { url: /\/project\/projecttype\/search/, response: list(PROJECT_TYPES) },
  { url: /\/tasktype\/search/, response: list(TASK_TYPES) },
  { url: /\/source\/search/, response: list(SOURCES) },
  { url: /\/businessservice\/search/, response: list(BUSINESS_SERVICES) },
  { url: /role\/(.*\/)?search/, response: list(ROLES) },
  { url: /\/bizHour/, response: list(BUSINESS_HOURS) },
  { url: /\/announcement\/info\/search/, response: list(ANNOUNCEMENTS) },
  { url: /\/template\/search/, response: list(TEMPLATES) },
  { url: /\/transitionModel\/search/, response: list(TRANSITION_MODELS) },
  { url: /\/requester\/group\//, response: list(REQUESTER_GROUPS) },
  { url: /requester\/(search|byemail)/, response: list(REQUESTERS) },
  { method: 'get', url: /\/source\/list/, response: list(SOURCES) },
  { url: /\/supported\/timezones/, response: TIMEZONES },
  { method: 'get', url: /\/service_catalog\/category$/, response: SERVICE_CATEGORY_TREE },
  { method: 'get', url: /\/category$/, response: CATEGORY_TREE },
  { method: 'get', url: /\/department$/, response: DEPARTMENT_TREE },
  { method: 'get', url: /\/location$/, response: LOCATION_TREE },
  { method: 'get', url: /\/asset\/assettype$/, response: ASSET_TYPE_TREE },
  { method: 'get', url: /\/citype$/, response: CI_TYPE_TREE },
  { url: /\/group\/list/, response: list(USER_GROUPS) },
]
