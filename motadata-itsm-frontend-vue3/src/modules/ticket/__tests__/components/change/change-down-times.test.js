import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'change', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    FEEDBACK: 'feedback',
    SERVICE_CATALOG: 'servicecatalog',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'mock-guid-1') }))

import ChangeDownTimes from '../../../components/change-down-times/change-down-times.vue'

describe('change-down-times.vue', () => {
  const defaultProps = {
    disabled: false,
    downTimeSchedule: [],
    resource: { id: 1, rollOutDateStartTime: 1700020000000, rollOutDateEndTime: 1700080000000 },
  }

  const mount = (props = {}) =>
    shallowMount(ChangeDownTimes, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows add down time button when not disabled and not adding', () => {
    const wrapper = mount()
    expect(wrapper.text()).toContain('add_down_time')
  })

  it('hides add button when disabled', () => {
    const wrapper = mount({ disabled: true })
    expect(wrapper.text()).not.toContain('add_down_time')
  })

  it('enters adding mode when handleAdd is called', async () => {
    const wrapper = mount()
    wrapper.vm.handleAdd()
    expect(wrapper.vm.isAddingMode).toBe(true)
  })

  it('emits change when handleSubmit is called with new schedule', () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit({ startDate: 123, endDate: 456 })
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('emits change when handleRemove is called', () => {
    const wrapper = mount({
      downTimeSchedule: [{ startDate: 123, endDate: 456 }],
    })
    const schedule = wrapper.vm.schedules[0]
    wrapper.vm.handleRemove(schedule)
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('change')[0][0]).toHaveLength(0)
  })
})
