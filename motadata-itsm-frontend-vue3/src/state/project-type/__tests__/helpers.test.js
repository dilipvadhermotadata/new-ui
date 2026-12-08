import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getProjectTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useProjectTypeComputed, useProjectTypeMethods } from '../helpers.js'
import { useProjectTypeStore } from '../projectTypeStore.js'

describe('Project Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useProjectTypeComputed', () => {
    it('returns reactive projectTypes ref with initial empty array', () => {
      const { projectTypes } = useProjectTypeComputed()
      expect(projectTypes.value).toEqual([])
    })

    it('projectTypes ref updates reactively when store is patched', () => {
      const store = useProjectTypeStore()
      const { projectTypes } = useProjectTypeComputed()
      store.$patch({ projectTypes: [{ id: 1, name: 'Internal' }] })
      expect(projectTypes.value).toHaveLength(1)
    })

    it('returns projectTypeOptions getter ref with initial empty array', () => {
      const { projectTypeOptions } = useProjectTypeComputed()
      expect(projectTypeOptions.value).toEqual([])
    })

    it('projectTypeOptions ref reflects store state reactively', () => {
      const store = useProjectTypeStore()
      const { projectTypeOptions } = useProjectTypeComputed()
      store.$patch({
        projectTypes: [{ id: 1, name: 'Internal', color: '#abc', archived: false }],
      })
      expect(projectTypeOptions.value).toHaveLength(1)
    })

    it('returns isProjectTypeLoadedOption getter ref with initial false', () => {
      const { isProjectTypeLoadedOption } = useProjectTypeComputed()
      expect(isProjectTypeLoadedOption.value).toBe(false)
    })

    it('isProjectTypeLoadedOption updates reactively when store is patched', () => {
      const store = useProjectTypeStore()
      const { isProjectTypeLoadedOption } = useProjectTypeComputed()
      store.$patch({ isProjectTypeLoaded: true })
      expect(isProjectTypeLoadedOption.value).toBe(true)
    })

    it('exposes projectTypes, projectTypeOptions, and isProjectTypeLoadedOption', () => {
      const computed = useProjectTypeComputed()
      expect(computed).toHaveProperty('projectTypes')
      expect(computed).toHaveProperty('projectTypeOptions')
      expect(computed).toHaveProperty('isProjectTypeLoadedOption')
    })
  })

  describe('useProjectTypeMethods', () => {
    it('exposes fetchProjectTypes function', () => {
      const methods = useProjectTypeMethods()
      expect(typeof methods.fetchProjectTypes).toBe('function')
    })

    it('exposes destroyProjectTypes function', () => {
      const methods = useProjectTypeMethods()
      expect(typeof methods.destroyProjectTypes).toBe('function')
    })

    it('destroyProjectTypes clears the store state', () => {
      const store = useProjectTypeStore()
      store.$patch({ projectTypes: [{ id: 1 }], isProjectTypeLoaded: true })
      const { destroyProjectTypes } = useProjectTypeMethods()
      destroyProjectTypes()
      expect(store.projectTypes).toEqual([])
      expect(store.isProjectTypeLoaded).toBe(false)
    })

    it('fetchProjectTypes updates store projectTypes', async () => {
      const { getProjectTypeApi } = await import('../api.js')
      getProjectTypeApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = useProjectTypeStore()
      const { fetchProjectTypes } = useProjectTypeMethods()
      await fetchProjectTypes()
      expect(store.projectTypes).toHaveLength(2)
    })
  })
})
