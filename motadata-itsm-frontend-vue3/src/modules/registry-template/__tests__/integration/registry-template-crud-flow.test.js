/**
 * Test type: Integration (CRUD lifecycle)
 * Covers: multi-step CRUD flow — List fetch/delete wiring, Create → API → navigate,
 * Edit load → update → navigate, Edit error → 404 redirect.
 * Mocks only the API layer; vue-router push/replace verified via mocks.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── 1. Router mock ──
const mockPush = vi.fn()
const mockReplace = vi.fn()
const mockRouteParams = { id: '7' }
const mockRouteQuery = {}

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: vi.fn(),
    currentRoute: { value: { params: mockRouteParams, query: mockRouteQuery, meta: {} } },
  }),
  useRoute: () => ({ params: mockRouteParams, query: mockRouteQuery, meta: {}, name: '' }),
}))

// ── 2. Composable mocks ──
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (module, name, opts = {}) => ({
      name: name ? `${module}.${name}` : module,
      ...opts,
    }),
  }),
}))

// ── 3. API mocks (only boundary mocked) ──
const mockSearchApi = vi.fn().mockResolvedValue({ items: [{ id: 1, name: 'tpl-a' }], total: 1 })
const mockCreateApi = vi.fn().mockResolvedValue({ id: 99, name: 'new-tpl' })
const mockGetApi = vi.fn().mockResolvedValue({ id: 7, name: 'existing-tpl', registryItems: [] })
const mockUpdateApi = vi.fn().mockResolvedValue({ id: 7, name: 'updated-tpl' })
const mockDeleteApi = vi.fn().mockResolvedValue({})

vi.mock('../../registry-template-api', () => ({
  registryTemplateSearchByApi: (...args) => mockSearchApi(...args),
  createRegistryTemplateApi: (...args) => mockCreateApi(...args),
  getRegistryTemplateApi: (...args) => mockGetApi(...args),
  updateRegistryTemplateApi: (...args) => mockUpdateApi(...args),
  deleteRegistryTemplateApi: (...args) => mockDeleteApi(...args),
}))

// ── 4. RegistryTemplateForm stub with expose ──
const formSubmitSpy = vi.fn()
vi.mock('../../components/form-components/registry-template-form.vue', () => ({
  default: {
    name: 'RegistryTemplateForm',
    props: ['defaultValue', 'disabled'],
    emits: ['submit'],
    setup(_props, { expose }) {
      expose({ submit: formSubmitSpy })
    },
    template: '<div class="stub-form" />',
  },
}))

import ListView from '../../views/list.vue'
import CreateView from '../../views/create.vue'
import EditView from '../../views/edit.vue'

// Stubs for globally-registered Floto/M components used in each view
const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'columns'],
  template: '<div class="stub-crud"><slot name="add-controls" :create="() => {}" :refreshList="() => {}" /></div>',
}
const adminPageStub = { name: 'AdminPage', template: '<div><slot /></div>' }
const pageHeaderStub = {
  name: 'FlotoPageHeader',
  template: '<div><slot /><slot name="after-title" /></div>',
}

const mountList = () =>
  mount(ListView, {
    global: { stubs: { FlotoCrudContainer: crudStub, AdminPage: adminPageStub } },
  })

const mountCreate = () =>
  mount(CreateView, {
    global: { stubs: { FlotoPageHeader: pageHeaderStub } },
  })

const mountEdit = () =>
  mount(EditView, {
    global: { stubs: { FlotoPageHeader: pageHeaderStub } },
  })

describe('Integration: Registry Template CRUD Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchApi.mockResolvedValue({ items: [{ id: 1, name: 'tpl-a' }], total: 1 })
    mockCreateApi.mockResolvedValue({ id: 99, name: 'new-tpl' })
    mockGetApi.mockResolvedValue({ id: 7, name: 'existing-tpl', registryItems: [] })
    mockUpdateApi.mockResolvedValue({ id: 7 })
    formSubmitSpy.mockReset()
    mockRouteParams.id = '7'
    mockRouteQuery.disabled = undefined
  })

  // ── List page ──
  describe('List page', () => {
    it('exposes fetchFn and deleteFn to FlotoCrudContainer', () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(typeof crud.props('fetchFn')).toBe('function')
      expect(typeof crud.props('deleteFn')).toBe('function')
    })

    it('fetchFn calls searchApi with searchTerm and pagination args', async () => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(10, 0)
      expect(mockSearchApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
    })

    it('deleteFn calls deleteApi with item id', async () => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')({ id: 42 })
      expect(mockDeleteApi).toHaveBeenCalledWith(42)
    })

    it('table has name, description, and actions columns', () => {
      const wrapper = mountList()
      const keys = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns').map((c) => c.key)
      expect(keys).toEqual(['name', 'description', 'actions'])
    })
  })

  // ── Create flow ──
  describe('Create flow', () => {
    it('mounts with empty registryItems default', () => {
      const wrapper = mountCreate()
      expect(wrapper.findComponent({ name: 'RegistryTemplateForm' }).props('defaultValue')).toEqual({
        registryItems: [],
      })
    })

    it('form submit → createApi called → navigates back to list', async () => {
      const wrapper = mountCreate()
      await wrapper.findComponent({ name: 'RegistryTemplateForm' }).vm.$emit('submit', {
        name: 'new-tpl',
        registryItems: [],
      })
      await new Promise((r) => setTimeout(r, 0))

      expect(mockCreateApi).toHaveBeenCalledWith({ name: 'new-tpl', registryItems: [] })
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'registry-template' }))
    })

    it('does not navigate while createApi is pending', async () => {
      let resolve
      mockCreateApi.mockReturnValueOnce(new Promise((r) => (resolve = r)))
      const wrapper = mountCreate()
      await wrapper.findComponent({ name: 'RegistryTemplateForm' }).vm.$emit('submit', { name: 'x' })
      await nextTick()

      expect(mockCreateApi).toHaveBeenCalled()
      expect(mockPush).not.toHaveBeenCalled()
      resolve({ id: 1 })
    })
  })

  // ── Edit flow ──
  describe('Edit flow', () => {
    it('calls getRegistryTemplateApi with route.params.id on setup', () => {
      mountEdit()
      expect(mockGetApi).toHaveBeenCalledWith('7')
    })

    it('populates defaultData after getApi resolves', async () => {
      const wrapper = mountEdit()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.findComponent({ name: 'RegistryTemplateForm' }).props('defaultValue')).toMatchObject({
        id: 7,
        name: 'existing-tpl',
      })
    })

    it('form submit → updateApi called → navigates back to list', async () => {
      const wrapper = mountEdit()
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.findComponent({ name: 'RegistryTemplateForm' }).vm.$emit('submit', {
        id: 7,
        name: 'updated',
        registryItems: [],
      })
      await new Promise((r) => setTimeout(r, 0))

      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 7, name: 'updated', registryItems: [] })
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'registry-template' }))
    })

    it('sets isDisabled from route.query.disabled', () => {
      mockRouteQuery.disabled = true
      const wrapper = mountEdit()
      expect(wrapper.findComponent({ name: 'RegistryTemplateForm' }).props('disabled')).toBe(true)
    })
  })

  // ── Edit error flow ──
  describe('Edit — load error', () => {
    it('redirects to 404 when getRegistryTemplateApi rejects', async () => {
      mockGetApi.mockRejectedValueOnce(new Error('not found'))
      mountEdit()
      await new Promise((r) => setTimeout(r, 0))

      expect(mockReplace).toHaveBeenCalledWith(expect.objectContaining({ name: '404' }))
    })
  })

  // ── Full CRUD chain ──
  describe('End-to-end sequence', () => {
    it('create then edit uses both createApi and updateApi independently', async () => {
      // Create
      const createWrapper = mountCreate()
      await createWrapper.findComponent({ name: 'RegistryTemplateForm' }).vm.$emit('submit', {
        name: 'chain-tpl',
        registryItems: [],
      })
      await new Promise((r) => setTimeout(r, 0))
      expect(mockCreateApi).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'registry-template' }))

      vi.clearAllMocks()
      mockGetApi.mockResolvedValue({ id: 99, name: 'chain-tpl', registryItems: [] })
      mockUpdateApi.mockResolvedValue({ id: 99 })

      // Edit
      mockRouteParams.id = '99'
      const editWrapper = mountEdit()
      await new Promise((r) => setTimeout(r, 0))
      expect(mockGetApi).toHaveBeenCalledWith('99')

      await editWrapper.findComponent({ name: 'RegistryTemplateForm' }).vm.$emit('submit', {
        id: 99,
        name: 'chain-tpl-updated',
        registryItems: [],
      })
      await new Promise((r) => setTimeout(r, 0))
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 99, name: 'chain-tpl-updated', registryItems: [] })
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'registry-template' }))
    })
  })
})
