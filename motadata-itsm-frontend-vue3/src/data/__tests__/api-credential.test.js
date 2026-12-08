import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))

import {
  credentialTypeRestMap,
  transformApiCredential,
  transformBasicAuth,
  transformBasicAuthForServer,
  transformOauth,
  transformOauthForServer,
  transformApiKey,
  transformApiKeyForServer,
  transformApiCredentialForServer,
} from '@data/api-credential'

describe('api-credential.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('credentialTypeRestMap', () => {
    it('maps auth types to REST types', () => {
      expect(credentialTypeRestMap.no_auth).toBeUndefined()
      expect(credentialTypeRestMap.basic_auth).toBe('ApiBasicCredentialRest')
      expect(credentialTypeRestMap.oauth).toBe('ApiOauthCredentialRest')
      expect(credentialTypeRestMap.api_key).toBe('ApiKeyCredentialRest')
    })
  })

  describe('transformApiCredential', () => {
    it('transforms basic_auth credential', () => {
      const result = transformApiCredential({
        id: 1,
        name: 'Basic Cred',
        apiAuthType: 'basic_auth',
        description: 'desc',
        deleteableOob: true,
        updatebleOob: false,
        proxyConfigId: 10,
        userName: 'admin',
        password: 'pass',
      })
      expect(result.id).toBe(1)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.userName).toBe('admin')
      expect(result.password).toBe('pass')
    })

    it('transforms oauth credential with decrypted values', () => {
      const result = transformApiCredential({
        id: 2,
        apiAuthType: 'oauth',
        clientId: 'enc_client123',
        clientSecret: 'enc_secret456',
        authUrl: 'https://auth.test',
        tokenUrl: 'https://token.test',
        scope: 'read',
      })
      expect(result.clientId).toBe('client123')
      expect(result.clientSecret).toBe('secret456')
    })

    it('transforms api_key credential', () => {
      const result = transformApiCredential({
        id: 3,
        apiAuthType: 'api_key',
        apiKeyValueMap: { 'X-API-Key': 'key123' },
      })
      expect(result.apiKeyValueMap).toEqual({ 'X-API-Key': 'key123' })
    })
  })

  describe('transformBasicAuthForServer', () => {
    it('includes type', () => {
      const result = transformBasicAuthForServer({ userName: 'u', password: 'p' })
      expect(result.type).toBe('ApiBasicCredentialRest')
    })
  })

  describe('transformOauthForServer', () => {
    it('encrypts clientId and clientSecret', () => {
      const result = transformOauthForServer({
        clientId: 'client123',
        clientSecret: 'secret456',
        authUrl: 'https://auth.test',
        tokenUrl: 'https://token.test',
        scope: 'read',
        code: 'auth_code',
      })
      expect(result.clientId).toBe('enc_client123')
      expect(result.clientSecret).toBe('enc_secret456')
      expect(result.type).toBe('ApiOauthCredentialRest')
    })
  })

  describe('transformApiKeyForServer', () => {
    it('includes type', () => {
      const result = transformApiKeyForServer({ apiKeyValueMap: { key: 'val' } })
      expect(result.type).toBe('ApiKeyCredentialRest')
    })
  })

  describe('transformApiCredentialForServer', () => {
    it('transforms basic_auth for server', () => {
      const result = transformApiCredentialForServer({
        name: 'Cred',
        apiAuthType: 'basic_auth',
        userName: 'admin',
        password: 'pass',
      })
      expect(result.name).toBe('Cred')
      expect(result.userName).toBe('admin')
    })

    it('transforms oauth for server', () => {
      const result = transformApiCredentialForServer({
        name: 'OAuth',
        apiAuthType: 'oauth',
        clientId: 'c1',
        clientSecret: 's1',
      })
      expect(result.clientId).toBe('enc_c1')
    })

    it('transforms api_key for server', () => {
      const result = transformApiCredentialForServer({
        name: 'API Key',
        apiAuthType: 'api_key',
        apiKeyValueMap: { key: 'val' },
      })
      expect(result.apiKeyValueMap).toEqual({ key: 'val' })
    })

    it('transforms no_auth type for server (no extra fields)', () => {
      const result = transformApiCredentialForServer({
        name: 'No Auth',
        apiAuthType: 'no_auth',
        description: 'desc',
        proxyConfigId: 1,
      })
      expect(result.name).toBe('No Auth')
      expect(result.apiAuthType).toBe('no_auth')
      expect(result).not.toHaveProperty('userName')
      expect(result).not.toHaveProperty('clientId')
      expect(result).not.toHaveProperty('apiKeyValueMap')
    })
  })

  describe('transformApiCredential - no_auth type', () => {
    it('transforms no_auth credential without extra auth fields', () => {
      const result = transformApiCredential({
        id: 4,
        name: 'No Auth',
        apiAuthType: 'no_auth',
        description: 'public',
        deleteableOob: true,
        updatebleOob: true,
        proxyConfigId: null,
      })
      expect(result.id).toBe(4)
      expect(result.apiAuthType).toBe('no_auth')
      expect(result).not.toHaveProperty('userName')
      expect(result).not.toHaveProperty('clientId')
      expect(result).not.toHaveProperty('apiKeyValueMap')
    })
  })

  describe('transformOauth - undefined clientId/clientSecret', () => {
    it('returns undefined for clientId when falsy', () => {
      const result = transformOauth({ clientId: null, clientSecret: null })
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })
  })

  describe('transformOauthForServer - undefined clientId/clientSecret', () => {
    it('returns undefined for clientId when falsy', () => {
      const result = transformOauthForServer({ clientId: null, clientSecret: null })
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })
  })
})
