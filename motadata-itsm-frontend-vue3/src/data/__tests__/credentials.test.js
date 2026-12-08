import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/modules/asset-management/config', () => ({
  default: { translationKey: 'asset' },
}))
vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))
vi.mock('@data/api-credential', () => ({
  transformOauth: vi.fn((c) => ({ oauthField: 'transformed' })),
  transformOauthForServer: vi.fn((c) => ({ oauthServerField: 'transformed' })),
}))

import {
  credentialTypeRestMap,
  transformCredentials,
  transformCredentialsForServer,
  transformWmi,
  transformWmiForServer,
  transformSsh,
  transformSshForServer,
  transformSnmp,
  transformSnmpForServer,
  transformSnmpV3,
  transformSnmpV3ForServer,
  transformVmWare,
  transformVmWareForServer,
  transformAws,
  transformAwsForServer,
  transformAzure,
  transformAzureForServer,
  transformNutanix,
  transformNutanixForServer,
} from '@data/credentials'

describe('credentials.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('credentialTypeRestMap', () => {
    it('maps types correctly', () => {
      expect(credentialTypeRestMap.wmi).toBe('WmiCredentialRest')
      expect(credentialTypeRestMap.ssh).toBe('SshCredentialRest')
      expect(credentialTypeRestMap.snmp).toBe('SnmpCredentialRest')
      expect(credentialTypeRestMap.aws).toBe('AwsCredentialRest')
    })
  })

  describe('transformWmi / transformWmiForServer', () => {
    it('transforms wmi credentials', () => {
      const result = transformWmi({ userName: 'admin', password: 'pass' })
      expect(result.userName).toBe('admin')
    })

    it('transforms wmi for server with type', () => {
      const result = transformWmiForServer({ userName: 'admin', password: 'pass' })
      expect(result.type).toBe('WmiCredentialRest')
    })
  })

  describe('transformSsh / transformSshForServer', () => {
    it('decrypts sshKey on transform', () => {
      const result = transformSsh({
        userName: 'admin',
        password: 'pass',
        port: 22,
        authType: 'key',
        sshKey: 'enc_mykey',
        sshPassphrase: 'phrase',
      })
      expect(result.sshKey).toBe('mykey')
    })

    it('encrypts sshKey for server', () => {
      const result = transformSshForServer({
        userName: 'admin',
        password: 'pass',
        port: 22,
        authType: 'key',
        sshKey: 'mykey',
      })
      expect(result.sshKey).toBe('enc_mykey')
      expect(result.type).toBe('SshCredentialRest')
    })
  })

  describe('transformSnmp / transformSnmpForServer', () => {
    it('transforms snmp', () => {
      const result = transformSnmp({ communityString: 'public', port: 161 })
      expect(result.communityString).toBe('public')
    })

    it('transforms snmp for server', () => {
      const result = transformSnmpForServer({ communityString: 'public', port: 161 })
      expect(result.type).toBe('SnmpCredentialRest')
    })
  })

  describe('transformSnmpV3 / transformSnmpV3ForServer', () => {
    it('transforms snmpv3', () => {
      const result = transformSnmpV3({
        securityLevel: 'authPriv',
        authenticationProtocol: 'MD5',
        userName: 'admin',
        port: 161,
      })
      expect(result.securityLevel).toBe('authPriv')
    })

    it('transforms snmpv3 for server', () => {
      const result = transformSnmpV3ForServer({ userName: 'admin', port: 161 })
      expect(result.type).toBe('SnmpCredentialRest')
    })
  })

  describe('transformVmWare / transformVmWareForServer', () => {
    it('transforms vmware', () => {
      const result = transformVmWare({ userName: 'admin', password: 'pass', port: 443, timeout: 30 })
      expect(result.timeout).toBe(30)
    })

    it('transforms vmware for server', () => {
      const result = transformVmWareForServer({ userName: 'admin', port: 443 })
      expect(result.type).toBe('VmWareCredentialRest')
    })
  })

  describe('transformAws / transformAwsForServer', () => {
    it('decrypts aws keys', () => {
      const result = transformAws({
        accessKeyID: 'enc_akid',
        secretKeyID: 'enc_skid',
        regions: ['us-east-1'],
      })
      expect(result.accessKeyID).toBe('akid')
      expect(result.secretKeyID).toBe('skid')
    })

    it('encrypts aws keys for server', () => {
      const result = transformAwsForServer({
        accessKeyID: 'akid',
        secretKeyID: 'skid',
        regions: ['us-east-1'],
      })
      expect(result.accessKeyID).toBe('enc_akid')
      expect(result.type).toBe('AwsCredentialRest')
    })
  })

  describe('transformAzure / transformAzureForServer', () => {
    it('decrypts azure credentials', () => {
      const result = transformAzure({
        subscriptionId: 'enc_sub',
        clientId: 'enc_cid',
        clientSecret: 'enc_cs',
        tenantId: 'enc_tid',
        regions: ['eastus'],
      })
      expect(result.subscriptionId).toBe('sub')
      expect(result.clientId).toBe('cid')
    })

    it('encrypts azure credentials for server', () => {
      const result = transformAzureForServer({
        subscriptionId: 'sub',
        clientId: 'cid',
        clientSecret: 'cs',
        tenantId: 'tid',
        regions: ['eastus'],
      })
      expect(result.subscriptionId).toBe('enc_sub')
      expect(result.type).toBe('AzureCredentialRest')
    })
  })

  describe('transformNutanix / transformNutanixForServer', () => {
    it('transforms nutanix', () => {
      const result = transformNutanix({ userName: 'admin', password: 'pass' })
      expect(result.userName).toBe('admin')
    })

    it('transforms nutanix for server', () => {
      const result = transformNutanixForServer({ userName: 'admin', password: 'pass' })
      expect(result.type).toBe('NutanixCredentialRest')
    })
  })

  describe('transformCredentials', () => {
    it('dispatches to wmi transform', () => {
      const result = transformCredentials({
        id: 1,
        name: 'WMI Cred',
        discoveryType: 'wmi',
        deleteableOob: true,
        updatebleOob: false,
        userName: 'admin',
        password: 'pass',
      })
      expect(result.id).toBe(1)
      expect(result.canDelete).toBe(true)
      expect(result.userName).toBe('admin')
    })

    it('dispatches to ssh transform', () => {
      const result = transformCredentials({
        id: 1,
        name: 'SSH',
        discoveryType: 'ssh',
        userName: 'root',
        port: 22,
      })
      expect(result.userName).toBe('root')
    })

    it('dispatches to oauth transform', () => {
      const result = transformCredentials({
        id: 1,
        name: 'OAuth',
        discoveryType: 'oauth',
        proxyConfigId: 5,
      })
      expect(result.proxyConfigId).toBe(5)
      expect(result.discoveryType).toBe('oauth')
    })
  })

  describe('transformCredentialsForServer', () => {
    it('dispatches to wmi server transform', () => {
      const result = transformCredentialsForServer({
        name: 'WMI',
        discoveryType: 'wmi',
        userName: 'admin',
        password: 'pass',
      })
      expect(result.type).toBe('WmiCredentialRest')
    })

    it('dispatches to oauth server transform', () => {
      const result = transformCredentialsForServer({
        name: 'OAuth',
        discoveryType: 'oauth',
        proxyConfigId: 5,
      })
      expect(result.type).toBe('ChromeOsCredentialRest')
      expect(result.proxyConfigId).toBe(5)
    })
  })
})
