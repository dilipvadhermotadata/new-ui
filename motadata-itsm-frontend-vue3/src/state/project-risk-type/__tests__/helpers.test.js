import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getProjectRiskTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useProjectRiskTypeComputed, useProjectRiskTypeMethods } from '../helpers.js'
import { useProjectRiskTypeStore } from '../projectRiskTypeStore.js'

describe('Project Risk Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useProjectRiskTypeComputed', () => {
    it('returns reactive projectRiskTypes ref with initial empty array', () => {
      const { projectRiskTypes } = useProjectRiskTypeComputed()
      expect(projectRiskTypes.value).toEqual([])
    })

    it('projectRiskTypes ref updates reactively when store is patched', () => {
      const store = useProjectRiskTypeStore()
      const { projectRiskTypes } = useProjectRiskTypeComputed()
      store.$patch({ projectRiskTypes: [{ id: 1, name: 'Low' }] })
      expect(projectRiskTypes.value).toHaveLength(1)
    })

    it('returns projectRiskTypeOptions getter ref with initial empty array', () => {
      const { projectRiskTypeOptions } = useProjectRiskTypeComputed()
      expect(projectRiskTypeOptions.value).toEqual([])
    })

    it('projectRiskTypeOptions ref reflects store state reactively', () => {
      const store = useProjectRiskTypeStore()
      const { projectRiskTypeOptions } = useProjectRiskTypeComputed()
      store.$patch({
        projectRiskTypes: [{ id: 1, name: 'Low', color: '#0f0', archived: false }],
      })
      expect(projectRiskTypeOptions.value).toHaveLength(1)
    })

    it('returns isProjectRiskTypeLoadedOption getter ref with initial false', () => {
      const { isProjectRiskTypeLoadedOption } = useProjectRiskTypeComputed()
      expect(isProjectRiskTypeLoadedOption.value).toBe(false)
    })

    it('isProjectRiskTypeLoadedOption updates reactively when store is patched', () => {
      const store = useProjectRiskTypeStore()
      const { isProjectRiskTypeLoadedOption } = useProjectRiskTypeComputed()
      store.$patch({ isProjectRiskTypeLoaded: true })
      expect(isProjectRiskTypeLoadedOption.value).toBe(true)
    })

    it('exposes projectRiskTypes, projectRiskTypeOptions, and isProjectRiskTypeLoadedOption', () => {
      const computed = useProjectRiskTypeComputed()
      expect(computed).toHaveProperty('projectRiskTypes')
      expect(computed).toHaveProperty('projectRiskTypeOptions')
      expect(computed).toHaveProperty('isProjectRiskTypeLoadedOption')
    })
  })

  describe('useProjectRiskTypeMethods', () => {
    it('exposes fetchProjectRiskTypes function', () => {
      const methods = useProjectRiskTypeMethods()
      expect(typeof methods.fetchProjectRiskTypes).toBe('function')
    })

    it('exposes destroyProjectRiskTypes function', () => {
      const methods = useProjectRiskTypeMethods()
      expect(typeof methods.destroyProjectRiskTypes).toBe('function')
    })

    it('destroyProjectRiskTypes clears the store state', () => {
      const store = useProjectRiskTypeStore()
      store.$patch({ projectRiskTypes: [{ id: 1 }], isProjectRiskTypeLoaded: true })
      const { destroyProjectRiskTypes } = useProjectRiskTypeMethods()
      destroyProjectRiskTypes()
      expect(store.projectRiskTypes).toEqual([])
      expect(store.isProjectRiskTypeLoaded).toBe(false)
    })

    it('fetchProjectRiskTypes updates store projectRiskTypes', async () => {
      const { getProjectRiskTypeApi } = await import('../api.js')
      getProjectRiskTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useProjectRiskTypeStore()
      const { fetchProjectRiskTypes } = useProjectRiskTypeMethods()
      await fetchProjectRiskTypes()
      expect(store.projectRiskTypes).toHaveLength(2)
    })
  })
})
