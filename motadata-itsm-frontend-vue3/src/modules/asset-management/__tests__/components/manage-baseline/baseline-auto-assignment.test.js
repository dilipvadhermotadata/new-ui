import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { reactive, h } from 'vue'
import { getSupportedQualApi } from '@/modules/asset-management/api/manage-baseline-api'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset' } }))
vi.mock('@/utils/table', () => ({ calculateTableHeight: vi.fn(() => 300) }))
vi.mock(
  '@/modules/asset-management/components/manage-baseline/../../api/manage-baseline-api',
  () => ({
    getSupportedQualApi: vi.fn(() => Promise.resolve({ qualifications: [] })),
  })
)

vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock(
  '@/modules/asset-management/components/manage-baseline/excluded-asset-selection-component.vue',
  () => ({
    default: {
      name: 'ExcludedAssetSelectionComponent',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      methods: { refresh: vi.fn() },
      template: '<div />',
    },
  })
)

import BaselineAutoAssignment from '@/modules/asset-management/components/manage-baseline/baseline-auto-assignment.vue'

describe('BaselineAutoAssignment', () => {
  const modelValue = {
    assetTypeId: 1,
    enableAutomation: false,
    qualifications: { groups: [], operators: [] },
    execludeAssetIds: [],
  }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(BaselineAutoAssignment, {
      props: { modelValue },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('qualificationOptions defaults to empty array', () => {
    expect(wrapper.vm.qualificationOptions).toEqual([])
  })

  it('assetTableHeight returns at least 250', () => {
    expect(wrapper.vm.assetTableHeight).toBeGreaterThanOrEqual(250)
  })

  it('emits update:modelValue when qualifications change', async () => {
    await wrapper.setProps({
      modelValue: {
        ...modelValue,
        qualifications: { groups: [{}], operators: [] },
      },
    })
    // Watch fires on change and emits
    expect(wrapper.emitted('update:modelValue')).toBeDefined()
  })
})

describe('BaselineAutoAssignment template', () => {
  const makeModel = (over = {}) =>
    reactive({
      assetTypeId: 1,
      enableAutomation: false,
      qualifications: { groups: [], operators: ['and'] },
      execludeAssetIds: [],
      ...over,
    })
  const mountIt = (model, props = {}) =>
    mount(BaselineAutoAssignment, {
      props: { modelValue: model, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFormItem: {
            render() {
              return h('div', this.$slots.default?.())
            },
          },
          FlotoContentLoader: {
            render() {
              return h('div', this.$slots.default?.())
            },
          },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders nothing without assetTypeId', () => {
    const w = mountIt(makeModel({ assetTypeId: undefined }))
    expect(w.find('.flex-col').exists()).toBe(false)
  })

  it('hides conditions and excluded assets until automation is enabled; switch toggles', async () => {
    const model = makeModel()
    const w = mountIt(model)
    expect(w.findComponent({ name: 'QualificationList' }).exists()).toBe(false)
    w.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', true)
    await w.vm.$nextTick()
    expect(model.enableAutomation).toBe(true)
    expect(w.findComponent({ name: 'QualificationList' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'ExcludedAssetSelectionComponent' }).exists()).toBe(true)
  })

  it('loads supported qualifications on mount and passes them down', async () => {
    getSupportedQualApi.mockResolvedValueOnce({ qualifications: [{ key: 'a' }] })
    const w = mountIt(makeModel({ enableAutomation: true }))
    await flushPromises()
    expect(w.vm.qualificationOptions).toEqual([{ key: 'a' }])
    expect(w.findComponent({ name: 'QualificationList' }).attributes('module-name')).toBe('asset')
  })

  it('disabled with no groups shows placeholder instead of qualification list', () => {
    const w = mountIt(makeModel({ enableAutomation: true }), { disabled: true })
    expect(w.findComponent({ name: 'QualificationList' }).exists()).toBe(false)
    expect(w.text()).toContain('---')
  })

  it('computes asset table height from excluded ids with a 250 floor', async () => {
    const { calculateTableHeight } = await import('@/utils/table')
    calculateTableHeight.mockReturnValueOnce(100)
    const w = mountIt(makeModel({ enableAutomation: true, execludeAssetIds: [1, 2] }))
    expect(w.vm.assetTableHeight).toBe(250)
    expect(w.find('div[style*="height"]').attributes('style')).toContain('250px')
  })

  it('changing qualifications clears excluded ids and refreshes the asset list', async () => {
    const model = makeModel({ enableAutomation: true, execludeAssetIds: [5] })
    const w = mountIt(model)
    const list = w.findComponent({ name: 'ExcludedAssetSelectionComponent' })
    const refresh = vi.spyOn(list.vm, 'refresh')
    model.qualifications = { groups: [{}], operators: [] }
    await w.vm.$nextTick()
    expect(w.emitted('update:modelValue')[0][0].execludeAssetIds).toEqual([])
    expect(refresh).toHaveBeenCalled()
  })
})
