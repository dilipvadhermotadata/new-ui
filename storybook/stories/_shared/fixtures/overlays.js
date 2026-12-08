/**
 * Server-shaped payloads for the user and task drawers.
 *
 *  - GET  user/<encodedId>                 → SERVER_USER     (src/state/user/userStore.js → transformUser)
 *  - GET  /request/history/<encodedId>     → user's recent requests (transformTicketForList)
 *  - GET  /<module>/<refId>/task/<id>      → SERVER_TASK     (src/components/task/api.js → transformTask)
 *  - GET  <module>/ref/task/<refId>        → parent ticket   (getTaskResourceDetailApi)
 *  - GET  task/<id>/worklog/totalTime      → TASK_WORKLOG_TOTAL
 */
import { buildRequestRows } from './crud.js'

const HOUR = 3600 * 1000
const T0 = Date.UTC(2026, 10, 24, 6, 15)

export const SERVER_USER = {
  id: 102,
  name: 'Daniel Brooks',
  email: 'daniel.brooks@example.com',
  userLogOnName: 'daniel.brooks',
  userType: 'technician',
  departmentId: 1,
  locationId: 4,
  managerId: 100,
  contactNo: '+44 20 7946 0958',
  timezone: 'Europe/London',
  authenticationSource: 'local',
  vip: true,
  verified: true,
  disabled: false,
  removed: false,
  groups: [1, 2],
  fieldValueDetails: {},
}

export const SERVER_REQUESTER = {
  ...SERVER_USER,
  id: 201,
  name: 'Fatima Al-Sayed',
  email: 'fatima.alsayed@example.com',
  userLogOnName: 'fatima.alsayed',
  userType: 'requester',
  vip: false,
  departmentId: 2,
  locationId: 3,
  contactNo: '+971 4 555 0199',
  timezone: 'Asia/Dubai',
}

export const USER_RECENT_REQUESTS = buildRequestRows(6)

export const PARENT_REQUEST = buildRequestRows(4)[3]

export const SERVER_TASK = {
  id: 77,
  name: 'TASK-77',
  subject: 'Replace faulty RAM module on finance laptop',
  description: '<p>Swap the 16 GB SODIMM in slot B and run the vendor memory diagnostic before handing the laptop back.</p>',
  refModel: 'request',
  refId: PARENT_REQUEST.id,
  statusId: 2,
  priorityId: 3,
  technicianId: 101,
  groupId: 1,
  taskTypeId: 1,
  estimatedTime: 2,
  estimatedTimeUnit: 'hours',
  startTime: T0,
  endTime: T0 + 4 * HOUR,
  createdTime: T0 - 3 * HOUR,
  createdById: 100,
  removed: false,
  fieldValueDetails: {},
  fileAttachments: [],
}

export const TASK_WORKLOG_TOTAL = { worklogTotalTime: '1h 20m', estimatedTime: '2h', remainingTime: '40m' }

/** Routes the user drawer needs (one user, any encoded id). */
export const userDrawerRoutes = (user = SERVER_USER) => [
  { method: 'get', url: /(^|\/)user\/[A-Za-z0-9_-]+$/, response: user },
  {
    method: 'get',
    url: /\/request\/history\//,
    response: { objectList: USER_RECENT_REQUESTS, totalCount: USER_RECENT_REQUESTS.length },
  },
]

/** Routes the task drawer needs. */
export const taskDrawerRoutes = (task = SERVER_TASK) => [
  { method: 'get', url: /ref\/task\/\d+/, response: PARENT_REQUEST },
  { method: 'get', url: /\/task\/\d+$/, response: task },
  { method: 'get', url: /worklog\/totalTime/, response: TASK_WORKLOG_TOTAL },
  ...userDrawerRoutes(),
]
