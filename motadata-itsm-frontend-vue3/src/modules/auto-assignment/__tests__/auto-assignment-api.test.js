import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) => (args ? `${key}:${JSON.stringify(args)}` : key)),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/auto-assignment', () => ({
  transformAutoAssignemnt: vi.fn((d) => ({ ...d, transformedClient: true })),
  transformAutoAssignemntForServer: vi.fn((d) => ({ ...d, transformedServer: true })),
}))

import { getAutoAssignmentApi, updateAutoAssignmentApi } from '../auto-assignment-api'

describe('auto-assignment API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAutoAssignmentApi', () => {
    it('GETs `${moduleName}/autoAssignment` for the supplied module', async () => {
      api.get.mockResolvedValueOnce({ strategy: 'manual' })

      await getAutoAssignmentApi('request')

      expect(api.get).toHaveBeenCalledWith('request/autoAssignment')
    })

    it('runs the response through transformAutoAssignemnt', async () => {
      api.get.mockResolvedValueOnce({ strategy: 'manual' })
      const { transformAutoAssignemnt } = await import('@data/auto-assignment')

      const result = await getAutoAssignmentApi('problem')

      expect(transformAutoAssignemnt).toHaveBeenCalledWith({ strategy: 'manual' })
      expect(result.transformedClient).toBe(true)
    })

    it('uses the supplied moduleName verbatim in the URL', async () => {
      api.get.mockResolvedValueOnce({})
      await getAutoAssignmentApi('change')
      expect(api.get).toHaveBeenCalledWith('change/autoAssignment')
    })
  })

  describe('updateAutoAssignmentApi', () => {
    it('PATCHes `${moduleName}/autoAssignment` with server-shaped payload', async () => {
      api.patch.mockResolvedValueOnce({ strategy: 'roundrobin' })

      await updateAutoAssignmentApi('request', { strategy: 'roundrobin' })

      expect(api.patch).toHaveBeenCalledWith(
        'request/autoAssignment',
        expect.objectContaining({ strategy: 'roundrobin', transformedServer: true }),
        expect.any(Object)
      )
    })

    it('passes assignment through transformAutoAssignemntForServer before PATCH', async () => {
      api.patch.mockResolvedValueOnce({})
      const { transformAutoAssignemntForServer } = await import('@data/auto-assignment')

      const payload = { strategy: 'smartbalance' }
      await updateAutoAssignmentApi('request', payload)

      expect(transformAutoAssignemntForServer).toHaveBeenCalledWith(payload)
    })

    it('runs the response through transformAutoAssignemnt', async () => {
      api.patch.mockResolvedValueOnce({ strategy: 'manual' })
      const { transformAutoAssignemnt } = await import('@data/auto-assignment')

      const result = await updateAutoAssignmentApi('request', {})

      expect(transformAutoAssignemnt).toHaveBeenCalledWith({ strategy: 'manual' })
      expect(result.transformedClient).toBe(true)
    })

    it('passes a "saved_successfully" message in the request options', async () => {
      api.patch.mockResolvedValueOnce({})

      await updateAutoAssignmentApi('request', {})

      const opts = api.patch.mock.calls[0][2]
      expect(opts).toHaveProperty('message')
      expect(typeof opts.message).toBe('string')
      expect(opts.message).toContain('saved_successfully')
    })
  })
})
