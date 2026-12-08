import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const { getPrintTemplateApi, updatePrintTemplateApi, getModuleRoute, routerPush } = vi.hoisted(() => ({
  getPrintTemplateApi: vi.fn().mockResolvedValue({
    id: 7,
    name: 'Existing Template',
    moduleName: 'request',
    content: '<p>body</p>',
    enabled: true,
  }),
  updatePrintTemplateApi: vi.fn().mockResolvedValue({ id: 7 }),
  getModuleRoute: vi.fn((mod, route, args) => ({
    name: route ? `${mod}.${route}` : mod,
    ...(args || {}),
  })),
  routerPush: vi.fn(),
}))

vi.mock('../../print-template-api', () => ({
  getPrintTemplateApi,
  updatePrintTemplateApi,
}))

const routeRef = ref({ query: { type: 'request' }, params: { id: 7, moduleName: 'request' } })

vi.mock('vue-router', () => ({
  useRoute: () => routeRef.value,
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  assetMovementTypeOptions: vi.fn(() => [
    { value: 'send_to_repair' },
    { value: 'return_from_repair' },
    { value: 'asset_transfer' },
  ]),
}))

vi.mock('../../components/print-template-form.vue', () => ({
  default: {
    name: 'PrintTemplateForm',
    props: ['defaultValue', 'moduleName', 'parentId', 'assetMovementModel'],
    emits: ['save'],
    template: '<div class="stub-PrintTemplateForm" />',
    methods: { submit() {} },
  },
}))

import EditView from '../edit.vue'

let originalHistoryState

const mountEdit = () => shallowMount(EditView)

describe('views/edit.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    routeRef.value = { query: { type: 'request' }, params: { id: 7, moduleName: 'request' } }
    originalHistoryState = window.history.state
    Object.defineProperty(window.history, 'state', { value: {}, configurable: true })
  })

  afterEach(() => {
    Object.defineProperty(window.history, 'state', {
      value: originalHistoryState,
      configurable: true,
    })
  })

  it('renders without errors', () => {
    expect(mountEdit().exists()).toBe(true)
  })

  it('fetches the template by route.params.id on mount', async () => {
    mountEdit()
    await flushPromises()
    expect(getPrintTemplateApi).toHaveBeenCalledWith(7)
  })

  it('seeds defaultTemplate from API response', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.defaultTemplate.id).toBe(7)
    expect(wrapper.vm.$.setupState.defaultTemplate.name).toBe('Existing Template')
  })

  it('clears loading after fetch resolves', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('moduleNameVal is taken from route.query.type', () => {
    const wrapper = mountEdit()
    expect(wrapper.vm.$.setupState.moduleNameVal).toBe('request')
  })

  it('assetMovementModel is false for request moduleName', () => {
    const wrapper = mountEdit()
    expect(wrapper.vm.$.setupState.assetMovementModel).toBe(false)
  })

  it('backRoute points to print-template list for non-service_catalog module', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    const route = wrapper.vm.$.setupState.backRoute
    expect(route.name).toBe('print-template')
  })

  it('backRoute query.type is "asset" when moduleName is an asset subtype', async () => {
    routeRef.value = {
      query: { type: 'asset_hardware' },
      params: { id: 7, moduleName: 'asset_hardware' },
    }
    const wrapper = mountEdit()
    await flushPromises()
    const route = wrapper.vm.$.setupState.backRoute
    expect(route.query.type).toBe('asset')
  })

  it('backRoute query.type is "asset_movement" when moduleName is a movement type', async () => {
    routeRef.value = {
      query: { type: 'send_to_repair' },
      params: { id: 7, moduleName: 'send_to_repair' },
    }
    const wrapper = mountEdit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.backRoute.query.type).toBe('asset_movement')
  })

  it('handleSavePrintTemplate calls updatePrintTemplateApi and navigates', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    await wrapper.vm.$.setupState.handleSavePrintTemplate({ id: 7, name: 'Updated' })
    await flushPromises()
    expect(updatePrintTemplateApi).toHaveBeenCalledWith({ id: 7, name: 'Updated' })
    expect(routerPush).toHaveBeenCalled()
  })

  it('handleSavePrintTemplate clears processing on rejection', async () => {
    updatePrintTemplateApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mountEdit()
    await flushPromises()
    wrapper.vm.$.setupState.handleSavePrintTemplate({ id: 7 })
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('processing starts as false', () => {
    const wrapper = mountEdit()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  describe('backRoute state.moduleName', () => {
    it('uses historyState.moduleName when present (portal tab)', async () => {
      Object.defineProperty(window.history, 'state', {
        value: { moduleName: 'support' },
        configurable: true,
      })
      const wrapper = mountEdit()
      await flushPromises()
      expect(wrapper.vm.$.setupState.backRoute.state.moduleName).toBe('support')
    })

    it('falls back to moduleNameVal when historyState.moduleName is absent', async () => {
      const wrapper = mountEdit()
      await flushPromises()
      expect(wrapper.vm.$.setupState.backRoute.state.moduleName).toBe('request')
    })
  })
})
