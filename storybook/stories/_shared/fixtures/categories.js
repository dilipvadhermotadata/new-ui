/**
 * Request category tree in the UI shape tree pickers consume
 * ({ id, name, children?, color? } — what src/data/category.js produces from
 * `/category/search`), plus a large generated tree for the virtualised path.
 */
export const CATEGORY_TREE = [
  {
    id: 1,
    name: 'Hardware',
    children: [
      { id: 11, name: 'Laptop', children: [{ id: 111, name: 'Battery' }, { id: 112, name: 'Display' }, { id: 113, name: 'Keyboard' }] },
      { id: 12, name: 'Desktop' },
      { id: 13, name: 'Printer' },
      { id: 14, name: 'Monitor' },
    ],
  },
  {
    id: 2,
    name: 'Software',
    children: [
      { id: 21, name: 'Microsoft 365', children: [{ id: 211, name: 'Outlook' }, { id: 212, name: 'Teams' }] },
      { id: 22, name: 'ERP (SAP)' },
      { id: 23, name: 'Licence Request' },
    ],
  },
  {
    id: 3,
    name: 'Network',
    children: [
      { id: 31, name: 'VPN' },
      { id: 32, name: 'Wi-Fi' },
      { id: 33, name: 'Firewall' },
    ],
  },
  { id: 4, name: 'Access Management', children: [{ id: 41, name: 'Password Reset' }, { id: 42, name: 'New Account' }] },
  { id: 5, name: 'Facilities' },
]

/** Status-like flat list with colours (FlotoDot before the label). */
export const COLOURED_OPTIONS = [
  { id: 1, name: 'Open', color: '#1E88E5' },
  { id: 2, name: 'In Progress', color: '#8E44AD' },
  { id: 3, name: 'Pending', color: '#F5A623', children: [{ id: 31, name: 'Pending — Vendor', color: '#F5A623' }, { id: 32, name: 'Pending — Requester', color: '#F5A623' }] },
  { id: 4, name: 'Resolved', color: '#3BB273' },
  { id: 5, name: 'Closed', color: '#8A94A6' },
]

/** ~600 nodes: 20 locations × 5 buildings × 5 floors. */
export const LARGE_LOCATION_TREE = Array.from({ length: 20 }, (_, r) => ({
  id: 1000 + r,
  name: `Region ${r + 1}`,
  children: Array.from({ length: 5 }, (_, b) => ({
    id: 10000 + r * 100 + b * 10,
    name: `Region ${r + 1} · Building ${String.fromCharCode(65 + b)}`,
    children: Array.from({ length: 5 }, (_, f) => ({
      id: 100000 + r * 1000 + b * 10 + f,
      name: `Building ${String.fromCharCode(65 + b)} · Floor ${f + 1}`,
    })),
  })),
}))
