import { describe, it, expect } from 'vitest'
import {
  TEST_CONNECTION_TYPES,
  TYPES_WITHOUT_IP,
  TYPES_WITHOUT_POLLER,
  CREDENTIALS_DOCS_URL,
} from '../../helpers/credentials-config'

describe('credentials-config', () => {
  it('supports the 9 testable credential types', () => {
    expect(TEST_CONNECTION_TYPES).toEqual([
      'wmi',
      'ssh',
      'snmp',
      'snmp_v3',
      'vmware',
      'aws',
      'azure',
      'nutanix',
      'oauth',
    ])
  })

  it('excludes unknown credential types', () => {
    expect(TEST_CONNECTION_TYPES.includes('ldap')).toBe(false)
    expect(TEST_CONNECTION_TYPES.includes('')).toBe(false)
  })

  it('skips the ip address field for cloud/api credentials only', () => {
    expect(TYPES_WITHOUT_IP).toEqual(['aws', 'azure', 'oauth'])
    TYPES_WITHOUT_IP.forEach((type) => expect(TEST_CONNECTION_TYPES).toContain(type))
  })

  it('skips the poller field for agent-based credentials only', () => {
    expect(TYPES_WITHOUT_POLLER).toEqual(['wmi', 'ssh'])
    TYPES_WITHOUT_POLLER.forEach((type) => expect(TEST_CONNECTION_TYPES).toContain(type))
  })

  it('points at the motadata credentials guide', () => {
    expect(CREDENTIALS_DOCS_URL).toBe(
      'https://docs.motadata.com/serviceops-docs/admin-section/discovery-and-agents/credentials'
    )
  })
})
