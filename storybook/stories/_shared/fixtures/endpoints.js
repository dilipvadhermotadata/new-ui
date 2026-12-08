/**
 * Endpoint (patch agent) fixtures in the SERVER shape — the product's
 * src/data/computer.js `transformComputerForList` turns them into list rows.
 * Remote offices and pollers are looked up by id from the list rows.
 */

export const REMOTE_OFFICES = [
  { id: 1, name: 'Ahmedabad HQ', description: 'Primary data centre', port: 8443 },
  { id: 2, name: 'Dubai Branch', description: 'Regional office', port: 8443 },
]

export const POLLERS = [
  { id: 11, name: 'poller-ahm-01', hostName: 'poller-ahm-01', ipAddress: '10.20.0.15', osName: 'Ubuntu 22.04' },
  { id: 12, name: 'poller-dxb-01', hostName: 'poller-dxb-01', ipAddress: '10.40.0.12', osName: 'Ubuntu 22.04' },
]

const row = (id, name, hostName, ip, os, extra = {}) => ({
  id,
  name,
  agentName: `AGT-${String(id).padStart(4, '0')}`,
  hostName,
  ipAddress: ip,
  osName: os,
  agentVersion: '8.4.2',
  servicePack: os.startsWith('Windows') ? '22H2' : '',
  architecture: 'x64',
  credentialProfileName: 'Domain Admin (WinRM)',
  pollerId: 11,
  remoteOfficeId: 1,
  healthType: 'healthy',
  rebootRequired: false,
  patchEnabled: 'Enabled',
  active: true,
  ...extra,
})

export const ENDPOINTS = [
  row(1, 'EP-1001', 'FIN-LT-0231', '10.20.14.31', 'Windows 11 Enterprise'),
  row(2, 'EP-1002', 'HR-DT-0112', '10.20.15.12', 'Windows 10 Pro', { rebootRequired: true }),
  row(3, 'EP-1003', 'DXB-LT-0045', '10.40.2.45', 'Windows 11 Pro', { pollerId: 12, remoteOfficeId: 2, active: false }),
  row(4, 'EP-1004', 'web-prod-01', '10.20.30.10', 'Ubuntu 22.04 LTS', { architecture: 'x64' }),
  row(5, 'EP-1005', 'MKT-MBP-0007', '10.20.18.7', 'macOS Sonoma 14.4', { architecture: 'arm64' }),
]

export const endpointRoutes = (rows = ENDPOINTS) => [
  { url: /\/agentpreference\/setting/, response: { id: 1, refreshCycle: 30, optForMoreSecureCommunication: false } },
  { method: 'post', url: /\/endpoint\/search\/byqual/, response: { objectList: rows, totalCount: rows.length } },
  { method: 'post', url: /\/remoteoffice\/search\/byqual/, response: { objectList: REMOTE_OFFICES, totalCount: REMOTE_OFFICES.length } },
  { method: 'post', url: /\/poller\/search\/byqual/, response: { objectList: POLLERS, totalCount: POLLERS.length } },
]
