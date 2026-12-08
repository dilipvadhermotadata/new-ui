export const TEST_CONNECTION_TYPES = [
  'wmi',
  'ssh',
  'snmp',
  'snmp_v3',
  'vmware',
  'aws',
  'azure',
  'nutanix',
  'oauth',
]

// Cloud/API credentials authenticate against a service endpoint, not a host.
export const TYPES_WITHOUT_IP = ['aws', 'azure', 'oauth']

// Agent-based credentials are tested from the target machine, so no poller choice.
export const TYPES_WITHOUT_POLLER = ['wmi', 'ssh']

export const CREDENTIALS_DOCS_URL =
  'https://docs.motadata.com/serviceops-docs/admin-section/discovery-and-agents/credentials'
