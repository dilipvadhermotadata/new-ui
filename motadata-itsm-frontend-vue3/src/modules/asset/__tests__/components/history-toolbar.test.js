import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

import HistoryToolbar, {
  getDefaultHistoryDateRange,
} from '../../components/history/history-toolbar.vue'

describe('HistoryToolbar', () => {
  const defaultProps = {
    type: 'audit_trail',
    tabOptions: [{ text: 'Audit', key: 'audit_trail' }],
    startDate: 100,
    endDate: 200,
  }

  const wrap = (overrides = {}) =>
    shallowMount(HistoryToolbar, {
      props: { ...defaultProps, ...overrides },
      global: {
        stubs: {
          MPopover: {
            template: '<div><slot name="trigger" /><slot name="content" :hide="() => {}" /></div>',
          },
          FlotoForm: { template: '<form><slot /></form>', methods: { submit: vi.fn() } },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('has correct component name', () => {
    expect(HistoryToolbar.name).toBe('HistoryToolbar')
  })

  it('forwards a type change', () => {
    const wrapper = wrap()
    wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'wol')
    expect(wrapper.emitted('update:type')).toEqual([['wol']])
  })

  it('applyFilter hides the popover and emits apply', () => {
    const wrapper = wrap()
    const hide = vi.fn()
    wrapper.vm.$.setupState.applyFilter(hide)
    expect(hide).toHaveBeenCalled()
    expect(wrapper.emitted('apply')).toHaveLength(1)
  })

  it('clearFilter resets the dates to the type default, emits clear, then applies', () => {
    const wrapper = wrap()
    const expected = getDefaultHistoryDateRange('audit_trail')
    wrapper.vm.$.setupState.clearFilter(vi.fn())
    expect(wrapper.emitted('update:startDate')).toEqual([[expected.startDate]])
    expect(wrapper.emitted('update:endDate')).toEqual([[expected.endDate]])
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('apply')).toHaveLength(1)
  })

  it('submitForm is a no-op while loading', () => {
    const wrapper = wrap({ loading: true })
    const submit = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit }
    wrapper.vm.$.setupState.submitForm()
    expect(submit).not.toHaveBeenCalled()
  })

  it('submitForm submits the form when idle', () => {
    const wrapper = wrap()
    const submit = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit }
    wrapper.vm.$.setupState.submitForm()
    expect(submit).toHaveBeenCalled()
  })
})

describe('getDefaultHistoryDateRange', () => {
  it('looks ahead for movement and repair history', () => {
    const now = Date.now()
    expect(getDefaultHistoryDateRange('movement_history').endDate).toBeGreaterThan(now)
    expect(getDefaultHistoryDateRange('repair_history').endDate).toBeGreaterThan(now)
  })

  it('ends today for every other type', () => {
    const { startDate, endDate } = getDefaultHistoryDateRange('variance_history')
    expect(endDate).toBeGreaterThanOrEqual(Date.now())
    expect(endDate - Date.now()).toBeLessThan(24 * 60 * 60 * 1000)
    expect(startDate).toBeLessThan(endDate)
  })
})
