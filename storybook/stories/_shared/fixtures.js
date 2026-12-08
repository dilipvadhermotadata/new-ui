/**
 * Shared fixtures — realistic ServiceOps data in the SERVER shape (the product's
 * src/data/*.js transforms turn them into UI objects, exactly as in the app).
 *
 * DEFAULT_ROUTES answer the common lookup endpoints in every story, so
 * pickers (priority, urgency, impact, status, department, location,
 * technician …) are populated without any per-story setup.
 */

const lookup = (names, colours = []) =>
  names.map((name, i) => ({
    id: i + 1,
    name,
    systemName: name,
    colourCode: colours[i],
    objOrder: i + 1,
    isDefault: i === 0,
    inActive: false,
    oob: true,
  }))

export const PRIORITIES = lookup(
  ['Low', 'Medium', 'High', 'Urgent'],
  ['#3BB273', '#F5A623', '#F26B3A', '#E5484D']
)
export const URGENCIES = lookup(['Low', 'Medium', 'High', 'Urgent'])
export const IMPACTS = lookup(['Low', 'On Users', 'On Department', 'On Business'])
export const STATUSES = lookup(
  ['Open', 'In Progress', 'Pending', 'Resolved', 'Closed'],
  ['#1E88E5', '#8E44AD', '#F5A623', '#3BB273', '#8A94A6']
)
export const DEPARTMENTS = lookup(['IT', 'Finance', 'Human Resources', 'Sales', 'Operations'])
export const LOCATIONS = lookup(['Ahmedabad HQ', 'Bengaluru', 'Dubai', 'London', 'New York'])

const people = [
  ['Aarav Shah', 'aarav.shah'],
  ['Priya Nair', 'priya.nair'],
  ['Daniel Brooks', 'daniel.brooks'],
  ['Fatima Al-Sayed', 'fatima.alsayed'],
  ['Kenji Tanaka', 'kenji.tanaka'],
  ['Sofia Rossi', 'sofia.rossi'],
]
export const USERS = people.map(([name, login], i) => ({
  id: 100 + i,
  name,
  userLogOnName: login,
  email: `${login}@example.com`,
  avatar: null,
  loadIndicator: ['low', 'medium', 'high'][i % 3],
  groups: [1],
  archived: false,
  blocked: false,
  userType: 'technician',
}))

export const TECHNICIAN_GROUPS = lookup(['Service Desk', 'Network Team', 'Database Team', 'Field Support'])

const list = (objectList) => ({ objectList, totalCount: objectList.length })

export const DEFAULT_ROUTES = [
  { url: /\/priority\/(list|search)/, response: list(PRIORITIES) },
  { url: /\/urgency\/(list|search)/, response: list(URGENCIES) },
  { url: /\/impact\/(list|search)/, response: list(IMPACTS) },
  { url: /\/status\/(list|search)/, response: list(STATUSES) },
  { url: /\/department\/search/, response: list(DEPARTMENTS) },
  { url: /\/location\/search/, response: list(LOCATIONS) },
  { url: /\/(technician|user)\/search/, response: list(USERS) },
  { url: /\/(technician_group|group)\/search/, response: list(TECHNICIAN_GROUPS) },
]
