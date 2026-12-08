import { describe, it, expect } from 'vitest'
import { transformApiIntegration, transformApiIntegrationForServer } from '@data/api-integration'

describe('api-integration.js', () => {
  describe('transformApiIntegration', () => {
    it('maps all fields and inverts disabled to enabled', () => {
      const result = transformApiIntegration({
        id: 1,
        name: 'API Key',
        description: 'Desc',
        apiKey: 'key-123',
        disabled: false,
        userId: 10,
      })
      expect(result).toEqual({
        id: 1,
        name: 'API Key',
        description: 'Desc',
        apiKey: 'key-123',
        enabled: true,
        userId: 10,
      })
    })
  })

  describe('transformApiIntegrationForServer', () => {
    it('maps all fields and inverts enabled to disabled', () => {
      const result = transformApiIntegrationForServer({
        name: 'API Key',
        description: 'Desc',
        apiKey: 'key-123',
        enabled: true,
        userId: 10,
      })
      expect(result).toEqual({
        name: 'API Key',
        description: 'Desc',
        apiKey: 'key-123',
        disabled: false,
        userId: 10,
      })
    })
  })
})
