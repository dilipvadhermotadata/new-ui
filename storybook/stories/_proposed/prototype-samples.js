// Sample data from the approved ticket prototype (https://zenichakalasiya.github.io/serviceops-ticket-detail, 2026-12-11).
// Shared by the spec pages that show its components (Menu, Select, Button, DataTable, StatCard …).

/** Technicians with availability (people picker) */
export const TECHNICIANS = [
  ['Amou Desai', 'online'], ['Keetion Dale', 'online'], ['Shreyak Dalal', 'away'], ['Kaison Potai', 'offline'],
  ['Novak Potai', 'online'], ['Sarah Johnson', 'online'], ['Rahul Shukla', 'away'], ['Pratik Patial', 'online'],
].map(([label, presence]) => ({ value: label, label, avatar: true, role: 'technician', presence }))

/** Status → tone, one map for every screen */
export const STATUS = [
  ['Open', 'info'], ['In Progress', 'info'], ['Pending', 'warning'], ['On Hold', 'warning'],
  ['Resolved', 'success'], ['Completed', 'success'], ['Closed', 'neutral'], ['Cancelled', 'danger'],
].map(([label, tone]) => ({ value: label, label, tone }))
export const PRIORITY = [['Low', 'success'], ['Medium', 'warning'], ['High', 'danger'], ['Urgent', 'danger']].map(([label, tone]) => ({ value: label, label, tone }))
export const toneOfStatus = (v) => (STATUS.find((s) => s.value === v) || PRIORITY.find((s) => s.value === v) || {}).tone || 'neutral'

/** ⋯ menu on a request: grouped, with a "new" dot */
export const MORE_MENU = [
  { group: 'Actions' }, { key: 'approval', label: 'Ask for Approval', icon: 'lucide-user-check' }, { key: 'merge', label: 'Merge', icon: 'lucide-git-merge' }, { key: 'split', label: 'Split Request', icon: 'lucide-split' },
  { divider: true }, { group: 'Collaboration' }, { key: 'spam', label: 'Mark as Spam', icon: 'lucide-ban' }, { key: 'watcher', label: 'Add Watcher', icon: 'lucide-user-plus' }, { key: 'feedback', label: 'Ask for Feedback', icon: 'lucide-message-square' },
  { divider: true }, { group: 'Workflow' }, { key: 'scenario', label: 'Scenario', icon: 'lucide-pencil' }, { key: 'transition', label: 'Request Transition', icon: 'lucide-refresh-cw' },
  { divider: true }, { group: 'Record' }, { key: 'convert', label: 'Convert to Service Request', icon: 'lucide-file-plus' }, { key: 'archive', label: 'Archive', icon: 'lucide-archive' }, { key: 'print', label: 'Print', icon: 'lucide-printer' },
  { divider: true }, { group: 'Help' }, { key: 'guide', label: 'In-App User Guide', icon: 'lucide-book-open', badge: 'dot' },
]

/** View settings on the request list: layout tiles + value rows that open a second menu */
export const viewMenu = ({ layout = 'List + KPI', group = 'None', cols = 8 } = {}) => [
  { group: 'Layout' },
  { type: 'tiles', key: 'layout', label: 'Layout', value: layout, options: [{ key: 'List + KPI', label: 'List + KPI', icon: 'lucide-layout-dashboard' }, { key: 'List', label: 'List', icon: 'lucide-list' }, { key: 'Kanban', label: 'Kanban', icon: 'lucide-kanban' }] },
  { divider: true },
  { key: 'group', label: 'Group by', icon: 'lucide-columns-3', value: group, children: ['None', 'Status', 'Priority', 'Assignee'].map((g) => ({ key: g, label: g, checked: g === group })) },
  { key: 'columns', label: 'Columns', icon: 'lucide-sliders-horizontal', value: `${cols} selected`, children: ATTRIBUTES.slice(0, 10).map((a, i) => ({ key: a, label: a, checked: i < cols })) },
  { divider: true },
  { key: 'reset', label: 'Reset columns to default' },
]

/** Filter attributes (searchable menu) */
export const ATTRIBUTES = ['ID', 'Subject', 'Requester', 'Assigned to', 'SLA Status', 'Status', 'Priority', 'Created Date', 'Category', 'Technician Group', 'Urgency', 'Impact']
export const attributeMenu = () => [{ group: 'Request attributes' }, ...ATTRIBUTES.map((a) => ({ key: a, label: a }))]

/** Request list rows */
export const REQUESTS = [
  { id: 'INC-30', subject: 'Outlook keeps crashing when opening attachments', requester: 'Jainam Shah', assignee: 'Amou Desai', sla: ['danger', '18h 1m'], status: 'Open', priority: 'Low', created: '19 Apr 2022, 03:30 AM', unread: 'new', tone: 'attention' },
  { id: 'INC-31', subject: 'Employee Onboarding', requester: 'Nandini Patel', assignee: 'Keetion Dale', sla: ['success', '5d 6h'], status: 'In Progress', priority: 'Medium', created: '19 Apr 2022, 04:30 AM' },
  { id: 'INC-32', subject: 'My Internet Down', requester: 'Darshak Modi', assignee: 'Shreyak Dalal', sla: ['warning', '4h'], status: 'Open', priority: 'High', created: '19 Apr 2022, 05:30 AM' },
  { id: 'INC-33', subject: 'WiFi is not working', requester: 'Meera Iyer', assignee: 'Kaison Potai', sla: ['danger', '1d 4h'], status: 'Pending', priority: 'Urgent', created: '19 Apr 2022, 06:30 AM' },
  { id: 'INC-34', subject: 'Employee Onboarding', requester: 'Samuel Githugu', assignee: 'Novak Potai', sla: ['neutral', 'Met'], status: 'Closed', priority: 'Low', created: '19 Apr 2022, 07:30 AM' },
  { id: 'INC-35', subject: 'Request for Apple MacBook Pro Allocation', requester: 'Kavit Gohel', assignee: 'Rahul Shukla', sla: ['danger', '3d 2h'], status: 'Open', priority: 'Medium', created: '19 Apr 2022, 08:30 AM' },
  { id: 'INC-36', subject: 'Employee Onboarding', requester: 'Hetal Mori', assignee: 'Sarah Johnson', sla: ['warning', '4h'], status: 'In Progress', priority: 'High', created: '19 Apr 2022, 09:30 AM' },
  { id: 'INC-37', subject: 'Unable to log in to the HR portal', requester: 'Rohit Kulkarni', assignee: null, sla: ['neutral', 'Met'], status: 'Completed', priority: 'Urgent', created: '19 Apr 2022, 10:30 AM', unread: 'updated' },
]

/** KPI strip above the list */
export const STATS = [
  { label: 'Open requests', value: 18, note: '52 unresolved · 84 total' },
  { label: 'SLA breached', value: 26, note: 'of 52 unresolved' },
  { label: 'Due today', value: 14, note: 'resolution due < 24h', noteTone: 'warning' },
  { label: 'Urgent priority', value: 13, note: 'of 52 unresolved' },
  { label: 'Pending approval', value: 5, note: 'awaiting approvers' },
  { label: 'Waiting on requester', value: 17, note: 'no reply yet' },
  { label: 'Unread updates', value: 30, note: 'across 12 requests' },
]

/** "Reply with AI" menu: coloured icons */
export const AI_REPLY_MENU = [
  { key: 'ack', label: 'Acknowledge', icon: 'lucide-circle-check' },
  { key: 'details', label: 'Request Additional Details', icon: 'lucide-file-text' },
  { key: 'follow', label: 'Follow up', icon: 'lucide-mail' },
  { key: 'closure', label: 'Request Closure Confirmation', icon: 'lucide-circle-x' },
]
