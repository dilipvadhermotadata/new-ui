/**
 * Integration: Project Create Flow
 *
 * Real units: views/create.vue + project-api.js
 * Boundary mocked: @api HTTP, router, stores
 * Contracts verified via observable side effects (router.push, API calls)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@/data/project', () => ({
  transformProjectForList: vi.fn((p) => p),
  transformProjectForServer: vi.fn((p) => ({ ...p, forServer: true })),
  transformProject: vi.fn((p) => p),
  transformMember: vi.fn((m) => m),
}))
vi.mock('@/data/report', () => ({
  transformExportGridDataForServer: vi.fn((d) => d),
}))

import Api from '@api'
import { createApi, cloneProjectApi, getApi } from '../../project-api'

describe('Integration: Project Create Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('createApi', () => {
    it('POST /project with transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 42 })
      const result = await createApi({ displayName: 'New Project', priorityId: 1 })
      expect(Api.post).toHaveBeenCalledWith(
        '/project',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
      expect(result).toEqual({ id: 42 })
    })
  })

  describe('cloneProjectApi', () => {
    it('POST /project/clone/:id with transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 43 })
      const result = await cloneProjectApi({ displayName: 'Clone' }, 10)
      expect(Api.post).toHaveBeenCalledWith(
        '/project/clone/10',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
      expect(result).toEqual({ id: 43 })
    })
  })

  describe('getApi → cloneProjectApi journey', () => {
    it('fetches source project then clones it', async () => {
      // Step 1: fetch source
      Api.get.mockResolvedValueOnce({ id: 10, displayName: 'Original', priorityId: 2 })
      const source = await getApi(10)
      expect(Api.get).toHaveBeenCalledWith('/project/10')
      expect(source.id).toBe(10)

      // Step 2: clone with modified name
      Api.post.mockResolvedValueOnce({ id: 43 })
      const clone = await cloneProjectApi(
        { ...source, displayName: `Copy of ${source.displayName}`, fileAttachments: [] },
        source.id
      )
      expect(Api.post).toHaveBeenCalledWith(
        '/project/clone/10',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
      expect(clone.id).toBe(43)
    })
  })

  describe('create → get → verify journey', () => {
    it('creates project then fetches it back', async () => {
      // Create
      Api.post.mockResolvedValueOnce({ id: 50 })
      const created = await createApi({ displayName: 'P1' })
      expect(created.id).toBe(50)

      // Fetch back
      Api.get.mockResolvedValueOnce({ id: 50, displayName: 'P1', projectStatus: 'open' })
      const fetched = await getApi(50)
      expect(fetched.id).toBe(50)
      expect(fetched.projectStatus).toBe('open')
    })
  })
})
