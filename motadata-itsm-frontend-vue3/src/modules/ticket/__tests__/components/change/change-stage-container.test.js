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
vi.mock('@/state/status', () => ({
  useStatusMethods: () => ({
    findStatusFromId: vi.fn((mod, id) => ({ id, stage: 'submitted', name: 'submitted' })),
  }),
}))
vi.mock('@/modules/ticket/components/helpers/change-stage-tabs', () => ({
  takeConfirmationOnStageChange: [],
}))
vi.mock('@/utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon') }))

import ChangeStageContainer from '../../../components/change-stages-container/change-stage-container.vue'

describe('change-stage-container.vue', () => {
  const defaultProps = {
    resource: { id: 1, statusId: 1 },
    moduleName: 'change',
  }

  const mount = (props = {}) =>
    shallowMount(ChangeStageContainer, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it("draws the shared stepper at the record's stage, done once closed", () => {
    const stepper = mount().findComponent({ name: 'DetailStageStepper' })
    expect(stepper.props('currentKey')).toBe('submitted')
    expect(stepper.props('finalKey')).toBe('close')
    expect(stepper.props('stages').map((s) => s.key)).toEqual([
      'submitted',
      'planning',
      'approval',
      'implementation',
      'review',
      'close',
    ])
  })

  it('lists build, testing and deployment for a release', () => {
    const keys = mount({ moduleName: 'release' })
      .findComponent({ name: 'DetailStageStepper' })
      .props('stages')
      .map((s) => s.key)
    expect(keys).toEqual(expect.arrayContaining(['build', 'testing', 'deployment']))
    expect(keys).not.toContain('implementation')
  })

  it('renders the stepper flush left for change module (no extra inset)', () => {
    const wrapper = mount({ moduleName: 'change' })
    expect(wrapper.find('.px-16').exists()).toBe(false)
  })

  it('renders the stepper flush left for release module (no extra inset)', () => {
    const wrapper = mount({ moduleName: 'release' })
    expect(wrapper.find('.px-2').exists()).toBe(false)
  })

  it('renders a pure display stepper with no confirm modal (stage changes go through the sidebar status picker instead)', () => {
    const wrapper = mount()
    expect(wrapper.find('.ant-modal').exists()).toBe(false)
    expect(wrapper.vm.showConfirmMoveStageModal).toBeUndefined()
    expect(wrapper.vm.handleConfirmAction).toBeUndefined()
  })
})
