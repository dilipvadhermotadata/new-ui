/**
 * Integration test — folder-selector.vue ↔ folder-api.js
 *
 * Real units exercised: folder-selector.vue + folder-api.js
 * Boundary mocked: @/api HTTP client only (already mocked globally in setup.js)
 *
 * Verifies the wiring between folder-selector's handlers and the API
 * module's transformers / endpoints — mock @/api at the outermost edge,
 * let folder-api.js do the real transformation work.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import api from '@api'

vi.mock('@ant-design/icons-vue', () => ({
  SearchOutlined: { name: 'SearchOutlined', template: '<span />' },
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false) }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: { name: 'SortableList', template: '<div />' },
}))
vi.mock('../../folder-item.vue', () => ({
  default: { name: 'FolderItem', template: '<div />' },
}))
vi.mock('../../folder-form.vue', () => ({
  default: { name: 'FolderForm', template: '<div />' },
}))
vi.mock('@/constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))
vi.mock('@utils/keyevents', () => ({
  keyEvents: { ENTER: 'Enter' },
}))

// Mock data layer transformers (folder-api uses them, but the contract is
// "selector calls api.post with the right URL"; the transformer identity
// doesn't matter to that contract)
vi.mock('@data/knowledge', () => ({
  transformFolder: vi.fn((d) => ({ folder: true, ...d })),
  transformFolderForServer: vi.fn((d) => ({ server: true, ...d })),
}))
vi.mock('@data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name, op = 'eq') => ({ name, op })),
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((p, op, v, t) => ({ p, op, v, t })),
}))
vi.mock('@utils/portal-path', async (importOriginal) => ({
  ...(await importOriginal()),
  portalPublicOrAdminPrefix: () => '',
}))
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))
// folder-api reaches @utils/auth via portal-path; mocking it keeps the real auth store (and auth-api) out.
vi.mock('@utils/auth', () => ({
  isLoggedIn: () => true,
  isPortalLogin: () => false,
}))

import FolderSelector from '../../folder-selector.vue'

beforeEach(() => {
  vi.clearAllMocks()
  api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
  api.patch.mockResolvedValue({})
  api.delete.mockResolvedValue({})
})

describe('folder-selector ↔ folder-api integration', () => {
  it('getFolders calls the real folder-api which POSTs to /knowledge/objectGroup/search/byqual', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [{ id: 1, objOrder: 1 }],
      totalCount: 1,
    })
    const wrapper = mount(FolderSelector)
    await wrapper.vm.getFolders(20, 0)

    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/objectGroup/search/byqual',
      expect.any(Object),
      expect.objectContaining({ params: expect.objectContaining({ size: 20, offset: 0 }) })
    )
  })

  it('getFolders forwards the search query string into the request body', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const wrapper = mount(FolderSelector)
    wrapper.vm.query = 'foo'
    await wrapper.vm.getFolders(10, 0)

    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toEqual({ name: 'foo', op: 'eq' })
  })

  it('getFolders emits folders-loaded with the transformed result', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, objOrder: 2 },
        { id: 2, objOrder: 1 },
      ],
      totalCount: 2,
    })
    const wrapper = mount(FolderSelector)
    const result = await wrapper.vm.getFolders(10, 0)
    expect(result.items).toHaveLength(2)
    // Sorted by objOrder ascending → id 2 first
    expect(result.items[0].id).toBe(2)
    expect(wrapper.emitted('folders-loaded')[0][0].items[0].id).toBe(2)
  })

  it('createFn POSTs to /knowledge/objectGroup with prepared (transformed) payload', async () => {
    api.post.mockResolvedValueOnce({ id: 99 })
    const wrapper = mount(FolderSelector)
    await wrapper.vm.createFn({
      name: 'New',
      writePermission: 'all_technician',
      writeUsers: [1, 2], // should be cleared
      techReadPermission: 'all_technician',
      readPermissionTechnicianIds: [9],
    })
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/objectGroup',
      expect.objectContaining({
        server: true,
        writeUsers: [],
        readPermissionTechnicianIds: [],
      }),
      expect.objectContaining({ message: expect.any(String) })
    )
  })

  it('updateFn PATCHes /knowledge/objectGroup/:id', async () => {
    api.patch.mockResolvedValueOnce({ id: 5 })
    const wrapper = mount(FolderSelector)
    await wrapper.vm.updateFn({
      id: 5,
      writePermission: 'all_technician',
      techReadPermission: 'all_technician',
    })
    expect(api.patch).toHaveBeenCalledWith(
      '/knowledge/objectGroup/5',
      expect.objectContaining({ server: true, id: 5 }),
      expect.any(Object)
    )
  })

  it('removeFn DELETEs /knowledge/objectGroup/:id and emits change(null)', async () => {
    const wrapper = mount(FolderSelector)
    await wrapper.vm.removeFn({ id: 7 })
    expect(api.delete).toHaveBeenCalledWith(
      '/knowledge/objectGroup/7',
      expect.objectContaining({ message: expect.any(String) })
    )
    expect(wrapper.emitted('change')[0]).toEqual([null])
  })

  it('handleBulkUpdate PATCHes /knowledge/objectGroup/bulk/update with id-keyed objOrder map', async () => {
    const wrapper = mount(FolderSelector)
    const replaceAllItems = vi.fn()
    await wrapper.vm.handleBulkUpdate(
      {
        items: [{ id: 1 }, { id: 2 }],
        updatedItems: [{ id: 2 }],
        oldData: [{ id: 2 }, { id: 1 }],
      },
      replaceAllItems
    )
    expect(api.patch).toHaveBeenCalledWith(
      '/knowledge/objectGroup/bulk/update',
      { 2: { objOrder: 2 } },
      expect.any(Object)
    )
  })
})
