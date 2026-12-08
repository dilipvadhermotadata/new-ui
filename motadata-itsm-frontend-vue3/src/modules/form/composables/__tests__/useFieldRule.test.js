import { vi, describe, it, expect, beforeEach } from 'vitest'

// Mocks before imports
vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

import { ref, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import Bus from '@utils/emitter'
import { useFieldRule } from '../useFieldRule'

// Helper: mount a wrapper component that uses useFieldRule
function mountWithFieldRule(field, applyFormRules, fieldRulesState) {
  const { defineComponent } = require('vue')
  const Wrapper = defineComponent({
    setup() {
      return useFieldRule(field, applyFormRules, fieldRulesState)
    },
    template: '<div />',
  })
  return mount(Wrapper)
}

describe('useFieldRule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('isHide returns true when field.markAsHidden is true', () => {
    const field = ref({ markAsHidden: true, title: 'test' })
    const applyFormRules = ref(false)
    const fieldRulesState = ref({})
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)
    expect(wrapper.vm.isHide).toBe(true)
  })

  it('isHide returns false when applyFormRules is false and no markAsHidden', () => {
    const field = ref({ markAsHidden: false, title: 'test' })
    const applyFormRules = ref(false)
    const fieldRulesState = ref({})
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)
    expect(wrapper.vm.isHide).toBe(false)
  })

  it('isHide returns fieldRulesState[fieldKey].hide when applyFormRules is true (by id)', () => {
    const field = ref({ markAsHidden: false, id: 42, title: 'myfield' })
    const applyFormRules = ref(true)
    const fieldRulesState = ref({ 42: { hide: true } })
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)
    expect(wrapper.vm.isHide).toBe(true)
  })

  it('isHide returns false when applyFormRules is true but state.hide is false', () => {
    const field = ref({ markAsHidden: false, id: 42, title: 'myfield' })
    const applyFormRules = ref(true)
    const fieldRulesState = ref({ 42: { hide: false } })
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)
    expect(wrapper.vm.isHide).toBe(false)
  })

  it('isHide uses paramName as key for system fields', () => {
    const field = ref({
      markAsHidden: false,
      isSystemField: true,
      paramName: 'priority',
      title: 'priority',
    })
    const applyFormRules = ref(true)
    const fieldRulesState = ref({ priority: { hide: true } })
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)
    expect(wrapper.vm.isHide).toBe(true)
  })

  it('registers Bus.on listener on setup', () => {
    const field = ref({ markAsHidden: false, title: 'test' })
    const applyFormRules = ref(false)
    const fieldRulesState = ref({})
    mountWithFieldRule(field, applyFormRules, fieldRulesState)
    expect(Bus.on).toHaveBeenCalledWith('form:helper:set:hide', expect.any(Function))
  })

  it('registers Bus.off listener on unmount', () => {
    const field = ref({ markAsHidden: false, title: 'test' })
    const applyFormRules = ref(false)
    const fieldRulesState = ref({})
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)
    wrapper.unmount()
    expect(Bus.off).toHaveBeenCalledWith('form:helper:set:hide', expect.any(Function))
  })

  it('Bus event "form:helper:set:hide" updates hiddenOverride when fieldName matches title', async () => {
    const field = ref({ markAsHidden: false, title: 'Subject', id: 1 })
    const applyFormRules = ref(false)
    const fieldRulesState = ref({})
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)

    // Get the handler that was registered
    const handler = Bus.on.mock.calls[0][1]
    handler({ field: 'subject', value: true })
    await nextTick()

    expect(wrapper.vm.isHide).toBe(true)
  })

  it('Bus event does not update hiddenOverride when fieldName does not match', async () => {
    const field = ref({ markAsHidden: false, title: 'Subject', id: 1 })
    const applyFormRules = ref(false)
    const fieldRulesState = ref({})
    const wrapper = mountWithFieldRule(field, applyFormRules, fieldRulesState)

    const handler = Bus.on.mock.calls[0][1]
    handler({ field: 'otherf', value: true })
    await nextTick()

    // should remain false
    expect(wrapper.vm.isHide).toBe(false)
  })
})
