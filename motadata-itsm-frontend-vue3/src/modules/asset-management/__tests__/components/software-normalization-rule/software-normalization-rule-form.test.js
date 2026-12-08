import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { reactive, h } from 'vue'
import { getSupportDataApi } from '@/modules/asset-management/api/software-normalization-rule-api'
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
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', ASSET_SOFTWARE: 'asset_software' } }))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_software: 'software', os: 'os' },
}))
vi.mock(
  '@/modules/asset-management/components/software-normalization-rule/../../api/software-normalization-rule-api',
  () => ({
    getSupportDataApi: vi.fn(() => Promise.resolve({ qualifications: [], actions: [] })),
  })
)
vi.mock(
  '@/modules/asset-management/components/software-normalization-rule/../../helpers/option-map',
  () => ({
    normalizationRuleTypeOptions: vi.fn(() => [{ text: 'Field', key: 'field_assignment' }]),
  })
)

vi.mock('@/components/action/action-list.vue', () => ({
  default: {
    name: 'ActionList',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

import SoftwareNormalizationRuleForm from '@/modules/asset-management/components/software-normalization-rule/software-normalization-rule-form.vue'

describe('SoftwareNormalizationRuleForm', () => {
  const formData = {
    ruleType: 'field_assignment',
    qualifications: { groups: [], operators: [] },
    actions: [],
  }
  const resetForm = vi.fn()

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(SoftwareNormalizationRuleForm, {
      props: { formData, resetForm },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('qualificationOptions defaults to empty array', () => {
    expect(wrapper.vm.qualificationOptions).toEqual([])
  })

  it('actionOptions defaults to empty array', () => {
    expect(wrapper.vm.actionOptions).toEqual([])
  })

  it('loading starts false', () => {
    expect(wrapper.vm.loading).toBe(false)
  })

  it('ruleTypeOptions is defined', () => {
    expect(wrapper.vm.ruleTypeOptions.length).toBeGreaterThan(0)
  })
})

describe('SoftwareNormalizationRuleForm template and watcher', () => {
  const makeData = (over = {}) =>
    reactive({
      ruleType: 'field_assignment',
      qualifications: { groups: [], operators: ['and'] },
      actions: [],
      ...over,
    })
  const mountIt = (formData, resetForm = vi.fn(), props = {}) =>
    mount(SoftwareNormalizationRuleForm, {
      props: { formData, resetForm, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFormItem: {
            name: 'FlotoFormItem',
            props: ['modelValue', 'id'],
            emits: ['update:modelValue'],
            render() {
              return h('div', { 'data-id': this.id }, [
                this.$slots.label?.(),
                this.$slots.default?.(),
              ])
            },
          },
          MSwitch: {
            name: 'MSwitch',
            emits: ['change'],
            render() {
              return h('div', [this.$slots.checked?.(), this.$slots.unchecked?.()])
            },
          },
          MTooltip: {
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
            },
          },
          FlotoContentLoader: {
            name: 'FlotoContentLoader',
            props: ['loading'],
            render() {
              return h('div', this.$slots.default?.())
            },
          },
        },
      },
    })
  const item = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('data-id') === id)

  beforeEach(() => {
    vi.clearAllMocks()
    getSupportDataApi.mockResolvedValue({ qualifications: [{ q: 1 }], actions: [{ a: 1 }] })
  })

  it('name and description v-models write to formData', async () => {
    const data = makeData()
    const w = mountIt(data)
    item(w, 'name-input').vm.$emit('update:modelValue', 'N')
    item(w, 'description-input').vm.$emit('update:modelValue', 'D')
    expect(data.name).toBe('N')
    expect(data.description).toBe('D')
  })

  it('rule type radio writes ruleType and is disabled for saved rules', async () => {
    const data = makeData()
    const w = mountIt(data)
    expect(w.findComponent({ name: 'MRadioGroup' }).attributes('disabled')).toBe('false')
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'software_suite')
    expect(data.ruleType).toBe('software_suite')
    const saved = mountIt(makeData({ id: 4 }))
    expect(saved.findComponent({ name: 'MRadioGroup' }).attributes('disabled')).toBe('true')
  })

  it('switch change updates runOnNextJob and renders yes/no labels', () => {
    const data = makeData()
    const w = mountIt(data)
    expect(w.text()).toContain('include_in_next_run')
    expect(w.text()).toContain('yes')
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    expect(data.runOnNextJob).toBe(true)
  })

  it('loads support data and passes options and v-models down', async () => {
    const data = makeData()
    const w = mountIt(data)
    await flushPromises()
    expect(getSupportDataApi).toHaveBeenCalledWith('field_assignment')
    expect(w.vm.qualificationOptions).toEqual([{ q: 1 }])
    expect(w.vm.actionOptions).toEqual([{ a: 1 }])
    w.findComponent({ name: 'QualificationList' }).vm.$emit('update:modelValue', {
      groups: [1],
      operators: [],
    })
    w.findComponent({ name: 'ActionList' }).vm.$emit('update:modelValue', [{ x: 1 }])
    expect(data.qualifications).toEqual({ groups: [1], operators: [] })
    expect(data.actions).toEqual([{ x: 1 }])
  })

  it('software suite limits max allowed action to 1', async () => {
    const w = mountIt(makeData({ ruleType: 'software_suite' }))
    await flushPromises()
    expect(w.findComponent({ name: 'ActionList' }).attributes('max-allowed-action')).toBe('1')
  })

  it('changing rule type on a new rule resets conditions/actions and reloads support data', async () => {
    const data = makeData()
    const resetForm = vi.fn()
    mountIt(data, resetForm)
    await flushPromises()
    resetForm.mockClear()
    getSupportDataApi.mockClear()
    data.ruleType = 'software_suite'
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        ruleType: 'software_suite',
        qualifications: { groups: [], operators: [] },
        actions: [],
      })
    )
    expect(getSupportDataApi).toHaveBeenCalledWith('software_suite')
  })

  it('changing rule type on a saved rule does not reset the form', async () => {
    const data = makeData({ id: 9 })
    const resetForm = vi.fn()
    mountIt(data, resetForm)
    await flushPromises()
    data.ruleType = 'software_suite'
    await flushPromises()
    expect(resetForm).not.toHaveBeenCalled()
    expect(getSupportDataApi).toHaveBeenLastCalledWith('software_suite')
  })

  it('clears loading when support data request fails', async () => {
    getSupportDataApi.mockReturnValue({ then: () => ({ finally: (fn) => fn() }) })
    const w = mountIt(makeData())
    await flushPromises()
    expect(w.vm.loading).toBe(false)
    expect(w.vm.qualificationOptions).toEqual([])
  })
})
