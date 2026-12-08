import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/patch-management/api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import { useDeploymentPolicyStore } from '../deploymentPolicyStore'

describe('useDeploymentPolicyStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useDeploymentPolicyStore()
  })

  describe('initial state', () => {
    it('has empty policies array', () => {
      expect(store.policies).toEqual([])
    })

    it('is not loaded initially', () => {
      expect(store.loaded).toBe(false)
    })

    it('is not loading initially', () => {
      expect(store.loading).toBe(false)
    })
  })

  describe('getters', () => {
    it('options returns empty array when no policies', () => {
      expect(store.options).toEqual([])
    })

    it('options formats policies as key/text/value objects', () => {
      store.$patch({
        policies: [
          { id: 1, name: 'Policy A' },
          { id: 2, name: 'Policy B' },
        ],
      })
      expect(store.options).toEqual([
        { key: 1, text: 'Policy A', value: 1 },
        { key: 2, text: 'Policy B', value: 2 },
      ])
    })

    it('isLoaded returns false initially', () => {
      expect(store.isLoaded).toBe(false)
    })

    it('isLoaded returns true after loading', () => {
      store.$patch({ loaded: true })
      expect(store.isLoaded).toBe(true)
    })
  })

  describe('actions', () => {
    it('fetch calls API and updates policies', async () => {
      const { getDeploymentPoliciesApi } = await import(
        '@/modules/patch-management/api/deployment-policy-api'
      )
      getDeploymentPoliciesApi.mockResolvedValueOnce({
        items: [{ id: 1, name: 'Policy A' }],
      })

      await store.fetch()

      expect(getDeploymentPoliciesApi).toHaveBeenCalled()
      expect(store.policies).toHaveLength(1)
      expect(store.loaded).toBe(true)
    })

    it('fetch skips API call when already loaded', async () => {
      store.$patch({ loaded: true })
      const { getDeploymentPoliciesApi } = await import(
        '@/modules/patch-management/api/deployment-policy-api'
      )

      await store.fetch()

      expect(getDeploymentPoliciesApi).not.toHaveBeenCalled()
    })

    it('fetch forces API call when force=true', async () => {
      store.$patch({ loaded: true })
      const { getDeploymentPoliciesApi } = await import(
        '@/modules/patch-management/api/deployment-policy-api'
      )
      getDeploymentPoliciesApi.mockResolvedValueOnce({ items: [{ id: 2 }] })

      await store.fetch(true)

      expect(getDeploymentPoliciesApi).toHaveBeenCalled()
      expect(store.policies).toHaveLength(1)
    })

    it('fetch handles missing items gracefully', async () => {
      const { getDeploymentPoliciesApi } = await import(
        '@/modules/patch-management/api/deployment-policy-api'
      )
      getDeploymentPoliciesApi.mockResolvedValueOnce({})

      await store.fetch()

      expect(store.policies).toEqual([])
    })

    it('fetch sets loading=false even if already loading', async () => {
      // Simulate concurrent fetch guard
      store.$patch({ loading: true })
      const { getDeploymentPoliciesApi } = await import(
        '@/modules/patch-management/api/deployment-policy-api'
      )

      await store.fetch()

      // Should have returned early due to loading guard
      expect(getDeploymentPoliciesApi).not.toHaveBeenCalled()
    })

    it('destroy clears state', () => {
      store.$patch({
        policies: [{ id: 1 }],
        loaded: true,
      })
      store.destroy()
      expect(store.policies).toEqual([])
      expect(store.loaded).toBe(false)
    })
  })
})
