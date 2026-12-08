import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    resolve: vi.fn(() => ({ href: '/conflict' })),
  }),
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
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: vi
    .fn()
    .mockResolvedValue({ rootCause: {}, symptomps: {}, impact: {}, workaround: {} }),
}))
vi.mock('@/utils/status', () => ({
  stageConstants: { TESTING: 'testing', BUILD: 'build', DEPLOYMENT: 'deployment' },
}))

import ChangeActivityTab from '../../../components/change-activity-tab.vue'
import { clearTicketWorkCache } from '../../../composables/useTicketWork'
import { getWorkApi } from '@/components/conversation/api'

describe('change-activity-tab.vue', () => {
  const defaultProps = {
    resource: {
      id: 1,
      startDate: 1700000000000,
      endDate: 1700100000000,
      rollOutDateStartTime: 1700020000000,
      rollOutDateEndTime: 1700080000000,
      changeScheduleDetected: false,
    },
    disabled: false,
    moduleName: 'change',
  }

  const mount = (props = {}) =>
    shallowMount(ChangeActivityTab, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    // Work entries are ref-counted, and shallowMount never unmounts — drop them
    // so each test starts from a cold fetch.
    clearTicketWorkCache()
  })

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders schedule and planning sections', () => {
    const wrapper = mount()
    expect(wrapper.findAllComponents({ name: 'DetailSection' })).toHaveLength(2)
  })

  it('initializes loading as true', () => {
    const wrapper = mount()
    expect(wrapper.vm.loading).toBe(true)
  })

  it('stops the planning loader when the work request fails', async () => {
    getWorkApi.mockRejectedValueOnce(new Error('403'))
    const wrapper = mount({ moduleName: 'release' })
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('computes scheduleConflictHref', () => {
    const wrapper = mount()
    expect(wrapper.vm.scheduleConflictHref).toBeDefined()
  })

  it('updateResource calls updateApi with resource id', () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mount({ updateApi })
    wrapper.vm.updateResource({ startDate: 123 })
    expect(updateApi).toHaveBeenCalledWith({ id: 1, startDate: 123 })
  })

  // Imp 50943 — Hide Tab via form rule, planning sub-sections.
  describe('hide planning sections via form rules (Imp 50943)', () => {
    const rulesFn = (state) => (key) => state[key] || {}

    it('hiddenWork reflects the form-rule hide flag', () => {
      const wrapper = mount({ singleFieldRulesStateFn: rulesFn({ rolloutPlan: { hide: true } }) })
      expect(wrapper.vm.hiddenWork('rolloutPlan')).toBe(true)
      expect(wrapper.vm.hiddenWork('impact')).toBe(false)
    })

    it('does not render a planning section hidden by a form rule', async () => {
      const wrapper = mount({
        singleFieldRulesStateFn: rulesFn({ backoutPlan: { hide: true } }),
      })
      await flushPromises()
      const keys = wrapper
        .findAllComponents({ name: 'WorkDetail' })
        .map((c) => c.props('propKey') ?? c.attributes('prop-key'))
      expect(keys).toContain('impact')
      expect(keys).toContain('rolloutPlan')
      expect(keys).not.toContain('backoutPlan')
    })
  })
})
