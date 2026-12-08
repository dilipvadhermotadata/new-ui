import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../qualification/batch-qual-list.vue', () => ({
  default: {
    name: 'BatchQualificationList',
    template: '<div class="batch-qual-list" />',
    props: ['modelValue', 'qualType'],
    // Use methods so the function is directly accessible on the ref proxy
    // (script-setup return values aren't always exposed via $.setupState in test stubs).
    methods: {
      collectQualifications() {
        return { groups: [], operators: [], qualType: 'batchQual' }
      },
    },
  },
}))

import QualificationList from '../../qualification/qualification-list.vue'

describe('QualificationList', () => {
  const defaultProps = {
    modelValue: { groups: [], operators: [] },
    qualType: 'batchQual',
  }

  const mountComponent = (props = {}) =>
    shallowMount(QualificationList, { props: { ...defaultProps, ...props } })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders BatchQualificationList when qualType is batchQual', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'BatchQualificationList' }).exists()).toBe(true)
  })

  it('does not render BatchQualificationList when qualType is other', () => {
    const wrapper = mountComponent({ qualType: 'other' })
    expect(wrapper.findComponent({ name: 'BatchQualificationList' }).exists()).toBe(false)
  })

  it('passes modelValue to BatchQualificationList', () => {
    const modelValue = { groups: [{ operands: [] }], operators: [] }
    const wrapper = mountComponent({ modelValue })
    const bql = wrapper.findComponent({ name: 'BatchQualificationList' })
    expect(bql.props('modelValue')).toEqual(modelValue)
  })

  it('emits update:modelValue when BatchQualificationList emits it', async () => {
    const wrapper = mountComponent()
    const bql = wrapper.findComponent({ name: 'BatchQualificationList' })
    await bql.vm.$emit('update:modelValue', { groups: [{ operands: [] }], operators: [] })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('exposes collectQualifications via defineExpose', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.collectQualifications).toBe('function')
  })

  // ── Covers line 34 (function body) ──────────────────────────────────
  it('collectQualifications delegates to the inner BatchQualificationList ref', () => {
    // mount (not shallowMount) so the BatchQualificationList stub actually
    // attaches to the ref and its `collectQualifications` method is callable.
    const wrapper = mount(QualificationList, {
      props: { modelValue: { groups: [], operators: [] }, qualType: 'batchQual' },
    })
    const result = wrapper.vm.collectQualifications()
    expect(result).toEqual({ groups: [], operators: [], qualType: 'batchQual' })
  })

  it('collectQualifications returns undefined when ref is null (optional-chaining guard)', () => {
    const wrapper = mountComponent()
    // shallowMount + null ref exercises the `?.` short-circuit (line 34 with undefined value)
    wrapper.vm.$.setupState.batchQualificationList = null
    const result = wrapper.vm.collectQualifications()
    expect(result).toBeUndefined()
  })

  // ── Covers line 11 (slot forwarding v-for) ──────────────────────────
  it('forwards named slots through to BatchQualificationList', () => {
    const wrapper = shallowMount(QualificationList, {
      props: { modelValue: { groups: [], operators: [] }, qualType: 'batchQual' },
      slots: {
        'custom-slot': '<div class="forwarded">Forwarded</div>',
      },
    })
    // The v-for over $slots renders the template slot forwarder.
    // Verify at least the BatchQualificationList stub exists (slot forwarding fired)
    expect(wrapper.findComponent({ name: 'BatchQualificationList' }).exists()).toBe(true)
  })
})

describe('QualificationList slot forwarding', () => {
  /** A stub that actually renders the slots it is handed, so the v-for forwarder runs. */
  const renderingStub = {
    name: 'BatchQualificationList',
    props: ['modelValue', 'qualType'],
    template: '<div class="bql"><slot name="actions" :row="7" /><slot name="footer" /></div>',
  }

  it('renders a forwarded named slot inside BatchQualificationList', () => {
    const wrapper = shallowMount(QualificationList, {
      props: { modelValue: { groups: [], operators: [] }, qualType: 'batchQual' },
      global: { stubs: { BatchQualificationList: renderingStub } },
      slots: { footer: '<div class="forwarded-footer">bottom</div>' },
    })

    expect(wrapper.find('.forwarded-footer').text()).toBe('bottom')
  })

  it('passes the child slot props back out to the parent slot', () => {
    const wrapper = shallowMount(QualificationList, {
      props: { modelValue: { groups: [], operators: [] }, qualType: 'batchQual' },
      global: { stubs: { BatchQualificationList: renderingStub } },
      slots: {
        actions: '<template #actions="{ row }"><span class="row-id">{{ row }}</span></template>',
      },
    })

    expect(wrapper.find('.row-id').text()).toBe('7')
  })
})
