import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { ticketType: 'change' },
    query: { startDate: '1700000000000', endDate: '1700100000000' },
    meta: {},
  }),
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
vi.mock('@/modules', () => ({
  default: { getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })) },
}))

import ChangeListPage from '../../../components/change-schedule-conflict/change-list-page.vue'

describe('change-list-page.vue', () => {
  const mount = () => shallowMount(ChangeListPage)

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoFixedView', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoFixedView').exists()).toBe(true)
  })

  it('renders FlotoPageHeader', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoPageHeader').exists()).toBe(true)
  })

  it('computes changeDates from route query', () => {
    const wrapper = mount()
    expect(wrapper.vm.changeDates.startDate).toBe(1700000000000)
    expect(wrapper.vm.changeDates.endDate).toBe(1700100000000)
  })

  it('computes hasChangeScheduleConflict correctly', () => {
    const wrapper = mount()
    expect(wrapper.vm.hasChangeScheduleConflict).toBe(true)
  })
})
