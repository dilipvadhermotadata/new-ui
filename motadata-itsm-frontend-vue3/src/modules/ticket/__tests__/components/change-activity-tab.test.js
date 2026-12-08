import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ resolve: vi.fn(() => ({ href: '/conflict' })) }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({})) }),
}))

vi.mock('@/components/conversation/api', () => ({
  getWorkApi: vi.fn().mockResolvedValue({}),
}))

import ChangeActivityTab from '../../components/change-activity-tab.vue'

// FlotoDatePicker is globally stubbed without declared props; redeclare it so
// the disabled-time closure is readable via .props() instead of falling to attrs.
const DatePickerStub = {
  name: 'FlotoDatePicker',
  props: ['disabledTime', 'minDate', 'maxDate', 'modelValue'],
  template: '<div />',
}

const wrap = (resource = {}) =>
  shallowMount(ChangeActivityTab, {
    props: {
      moduleName: 'change',
      updateApi: vi.fn(),
      resource: { id: 1, ...resource },
    },
    global: { stubs: { FlotoDatePicker: DatePickerStub } },
  })

// Picker index 2 is rollout-start (disabledRolloutTime); index 3 is rollout-end
// (disabledRolloutEndTime, which also clamps to rollOutDateStartTime).
const rolloutDisabledTime = (wrapper) =>
  wrapper.findAllComponents(DatePickerStub)[2].props('disabledTime')

const rolloutEndDisabledTime = (wrapper) =>
  wrapper.findAllComponents(DatePickerStub)[3].props('disabledTime')

describe('change-activity-tab disabledRolloutTime', () => {
  beforeEach(() => vi.clearAllMocks())

  it('wires disabledRolloutTime onto both rollout pickers', () => {
    const w = wrap({ startDate: 100, endDate: 200 })
    const pickers = w.findAllComponents(DatePickerStub)
    expect(pickers.length).toBe(4)
    expect(typeof pickers[2].props('disabledTime')).toBe('function')
    expect(typeof pickers[3].props('disabledTime')).toBe('function')
  })

  it('disables times before the schedule start', () => {
    const fn = rolloutDisabledTime(wrap({ startDate: 100, endDate: 200 }))
    expect(fn(99)).toBe(true)
  })

  it('disables times after the schedule end', () => {
    const fn = rolloutDisabledTime(wrap({ startDate: 100, endDate: 200 }))
    expect(fn(201)).toBe(true)
  })

  it('allows times on the window boundaries and inside', () => {
    const fn = rolloutDisabledTime(wrap({ startDate: 100, endDate: 200 }))
    expect(fn(100)).toBe(false)
    expect(fn(150)).toBe(false)
    expect(fn(200)).toBe(false)
  })

  it('does not disable anything when the window is unset', () => {
    const fn = rolloutDisabledTime(wrap({ startDate: 0, endDate: 0 }))
    expect(fn(-999)).toBe(false)
    expect(fn(999999)).toBe(false)
  })
})

describe('change-activity-tab disabledRolloutEndTime', () => {
  beforeEach(() => vi.clearAllMocks())

  it('disables times before the rollout start, even when after schedule start', () => {
    const fn = rolloutEndDisabledTime(
      wrap({ startDate: 100, endDate: 200, rollOutDateStartTime: 150 })
    )
    expect(fn(149)).toBe(true)
    expect(fn(150)).toBe(false)
  })

  it('falls back to schedule start when rollout start is unset', () => {
    const fn = rolloutEndDisabledTime(wrap({ startDate: 100, endDate: 200 }))
    expect(fn(99)).toBe(true)
    expect(fn(100)).toBe(false)
  })

  it('disables times after the schedule end', () => {
    const fn = rolloutEndDisabledTime(
      wrap({ startDate: 100, endDate: 200, rollOutDateStartTime: 150 })
    )
    expect(fn(201)).toBe(true)
    expect(fn(200)).toBe(false)
  })

  it('does not disable anything when start and end bounds are unset', () => {
    const fn = rolloutEndDisabledTime(wrap({ startDate: 0, endDate: 0 }))
    expect(fn(-999)).toBe(false)
    expect(fn(999999)).toBe(false)
  })
})
