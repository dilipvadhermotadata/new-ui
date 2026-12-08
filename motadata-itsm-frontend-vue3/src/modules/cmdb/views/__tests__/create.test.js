/**
 * Test type: Component (shallow)
 * Covers: views/create.vue — CreateCi
 *  - renders
 *  - backLink computed returns correct route
 *  - submitForm calls formRef.submit()
 *  - handleFormSubmitted calls createApi, then redirects on success
 *  - processing state during form submission
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ---- hoisted mocks to avoid top-level variable reference errors ----
const { mockPush, mockBack, mockGetModuleRoute, mockCmdbPageReset, mockCreateApi } = vi.hoisted(
  () => ({
    mockPush: vi.fn(),
    mockBack: vi.fn(),
    mockGetModuleRoute: vi.fn((mod, route, args) => ({
      name: route ? `${mod}.${route}` : mod,
      ...(args || {}),
    })),
    mockCmdbPageReset: vi.fn(),
    mockCreateApi: vi.fn(),
  })
)

// ---- mocks ----
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb', ASSET: 'asset' },
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ push: mockPush, back: mockBack })),
  useRoute: vi.fn(() => ({ params: {}, query: {} })),
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: vi.fn(() => ({ cmdbPageReset: mockCmdbPageReset })),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({})),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: mockGetModuleRoute })),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  createApi: mockCreateApi,
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  assetTypeRest: { CMDB: 'CmdbAssetRest' },
}))

vi.mock('@/modules/asset/components/asset-form.vue', () => ({
  default: {
    name: 'AssetForm',
    template: '<div />',
    methods: { submit: vi.fn() },
  },
}))

import CreateCi from '../create.vue'

describe('CreateCi (create.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCreateApi.mockResolvedValue({ id: 42 })
    mockGetModuleRoute.mockImplementation((mod, route, args) => ({
      name: route ? `${mod}.${route}` : mod,
      ...(args || {}),
    }))
  })

  function createWrapper() {
    return shallowMount(CreateCi)
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('backLink calls getModuleRoute with cmdb and empty route + ciType param', () => {
    const wrapper = createWrapper()
    const backLink = wrapper.vm.$.setupState.backLink
    expect(mockGetModuleRoute).toHaveBeenCalledWith('cmdb', '', {
      params: { ciType: 'cmdb' },
    })
    expect(backLink).toBeDefined()
  })

  it('submitForm calls formRef.submit() when formRef is set', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const mockSubmit = vi.fn()
    state.formRef = { submit: mockSubmit }
    state.submitForm()
    expect(mockSubmit).toHaveBeenCalledTimes(1)
  })

  it('handleFormSubmitted calls createApi with CMDB module and type', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted({ name: 'TestCI', model: 'A100' })
    expect(mockCreateApi).toHaveBeenCalledWith('cmdb', {
      name: 'TestCI',
      model: 'A100',
      type: 'CmdbAssetRest',
    })
  })

  it('handleFormSubmitted calls cmdbPageReset on success', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted({ name: 'TestCI' })
    await flushPromises()
    expect(mockCmdbPageReset).toHaveBeenCalledTimes(1)
  })

  it('handleFormSubmitted redirects to view route on success', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted({ name: 'TestCI' })
    await flushPromises()
    expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'cmdb.view' }))
  })

  it('handleFormSubmitted sets processing = false on completion (success)', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted({ name: 'TestCI' })
    await flushPromises()
    expect(state.processing).toBe(false)
  })

  it('handleFormSubmitted sets processing = false on API failure', async () => {
    mockCreateApi.mockRejectedValueOnce(new Error('API error'))
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    try {
      await state.handleFormSubmitted({ name: 'TestCI' })
      await flushPromises()
    } catch {
      // expected
    }
    expect(state.processing).toBe(false)
  })
})
