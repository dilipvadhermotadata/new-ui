import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/ai-management', () => ({
  transformAiTextIntelligenceConfig: vi.fn((data) => data),
  transformAiTextIntelligenceConfigForServer: vi.fn((data) => data),
  transformAiTextIntelligenceAppConfig: vi.fn((data) => data),
  STORE_TO_API_KEYS: {
    summarize: 'summarize_ticket',
    suggest: 'suggest_response',
  },
}))

import api from '@/api'
import {
  transformAiTextIntelligenceConfig,
  transformAiTextIntelligenceAppConfig,
} from '@/data/ai-management'

describe('ai-text-intelligence/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
  })

  describe('getAiTextIntelligenceAppConfigApi', () => {
    it('calls GET /text_intelligence/config endpoint', async () => {
      api.get.mockResolvedValueOnce({})
      const { getAiTextIntelligenceAppConfigApi } = await import('../api.js')
      await getAiTextIntelligenceAppConfigApi()
      expect(api.get).toHaveBeenCalledWith(
        '/text_intelligence/config',
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms response using transformAiTextIntelligenceAppConfig', async () => {
      const rawData = { summarize_ticket: true }
      api.get.mockResolvedValueOnce(rawData)
      transformAiTextIntelligenceAppConfig.mockReturnValueOnce({ summarize: { enabled: true } })
      const { getAiTextIntelligenceAppConfigApi } = await import('../api.js')
      const result = await getAiTextIntelligenceAppConfigApi()
      expect(transformAiTextIntelligenceAppConfig).toHaveBeenCalledWith(rawData)
      expect(result).toEqual({ summarize: { enabled: true } })
    })
  })

  describe('getAiTextIntelligenceConfigApi', () => {
    it('calls GET /text_intelligence/config endpoint', async () => {
      api.get.mockResolvedValueOnce({})
      const { getAiTextIntelligenceConfigApi } = await import('../api.js')
      await getAiTextIntelligenceConfigApi('summarize')
      expect(api.get).toHaveBeenCalledWith(
        '/text_intelligence/config',
        expect.objectContaining({ notify: false })
      )
    })

    it('returns { enabled: false } when feature key is not in response', async () => {
      api.get.mockResolvedValueOnce({ other_feature: true })
      const { getAiTextIntelligenceConfigApi } = await import('../api.js')
      const result = await getAiTextIntelligenceConfigApi('unknown_feature')
      expect(result).toEqual({ enabled: false })
    })

    it('transforms the specific feature config when key is present', async () => {
      api.get.mockResolvedValueOnce({ summarize_ticket: true })
      transformAiTextIntelligenceConfig.mockReturnValueOnce({ enabled: true })
      const { getAiTextIntelligenceConfigApi } = await import('../api.js')
      const result = await getAiTextIntelligenceConfigApi('summarize')
      expect(transformAiTextIntelligenceConfig).toHaveBeenCalledWith(true)
      expect(result).toEqual({ enabled: true })
    })

    it('returns { enabled: false } on 404 error', async () => {
      const error = { response: { status: 404 } }
      api.get.mockRejectedValueOnce(error)
      const { getAiTextIntelligenceConfigApi } = await import('../api.js')
      const result = await getAiTextIntelligenceConfigApi('summarize')
      expect(result).toEqual({ enabled: false })
    })

    it('rethrows non-404 errors', async () => {
      const error = { response: { status: 500 } }
      api.get.mockRejectedValueOnce(error)
      const { getAiTextIntelligenceConfigApi } = await import('../api.js')
      await expect(getAiTextIntelligenceConfigApi('summarize')).rejects.toEqual(error)
    })
  })

  describe('updateAiTextIntelligenceConfigApi', () => {
    it('calls PATCH /text_intelligence/config endpoint', async () => {
      api.patch.mockResolvedValueOnce({ summarize_ticket: true })
      const { updateAiTextIntelligenceConfigApi } = await import('../api.js')
      await updateAiTextIntelligenceConfigApi('summarize', { enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/text_intelligence/config',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('maps store key to API key in the payload', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updateAiTextIntelligenceConfigApi } = await import('../api.js')
      await updateAiTextIntelligenceConfigApi('summarize', { enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ summarize_ticket: true }),
        expect.any(Object)
      )
    })

    it('sends enabled=false when config.enabled is falsy', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updateAiTextIntelligenceConfigApi } = await import('../api.js')
      await updateAiTextIntelligenceConfigApi('summarize', { enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ summarize_ticket: false }),
        expect.any(Object)
      )
    })

    it('includes success message in PATCH options', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updateAiTextIntelligenceConfigApi } = await import('../api.js')
      await updateAiTextIntelligenceConfigApi('summarize', { enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response feature config when key present in response', async () => {
      api.patch.mockResolvedValueOnce({ summarize_ticket: true })
      transformAiTextIntelligenceConfig.mockReturnValueOnce({ enabled: true })
      const { updateAiTextIntelligenceConfigApi } = await import('../api.js')
      const result = await updateAiTextIntelligenceConfigApi('summarize', { enabled: true })
      expect(result).toEqual({ enabled: true })
    })

    it('falls back to { enabled: !!config.enabled } when key not in response', async () => {
      api.patch.mockResolvedValueOnce({ other: true })
      const { updateAiTextIntelligenceConfigApi } = await import('../api.js')
      const result = await updateAiTextIntelligenceConfigApi('summarize', { enabled: true })
      expect(result).toEqual({ enabled: true })
    })

    it('uses featureName directly as API key when no mapping exists', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updateAiTextIntelligenceConfigApi } = await import('../api.js')
      await updateAiTextIntelligenceConfigApi('unmapped_feature', { enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ unmapped_feature: true }),
        expect.any(Object)
      )
    })
  })
})
