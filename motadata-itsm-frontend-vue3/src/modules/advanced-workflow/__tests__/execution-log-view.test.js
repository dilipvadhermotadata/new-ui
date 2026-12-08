import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request', id: 1, logId: 10 }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, action) => ({ name: `${mod}-${action}` })),
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: { value: 'light' },
  }),
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ backgroundColor: '#eee', color: '#333' })),
  colors: {
    'neutral-lighter': '#f0f0f0',
    'warning-light': '#ffc107',
    'success-partial': '#7ec850',
    success: '#52c41a',
    primary: '#099dd9',
    error: '#f5222d',
    'neutral-light': '#999',
    'primary-alt': '#0b87c1',
    'neutral-regular': '#bbb',
  },
}))
vi.mock('@utils/date', () => ({
  formatDateTime: vi.fn((d) => String(d)),
}))
vi.mock('../components/execution-log/../../utils', () => ({
  formatDuration: vi.fn((d) => `${d}ms`),
}))
vi.mock('../components/execution-log/../../advanced-workflow-api', () => ({
  getWorkflowExecutionLogDetailApi: vi.fn(() => Promise.resolve({ items: [] })),
  getWorkflowExecutionLogById: vi.fn(() =>
    Promise.resolve({ id: 10, name: 'Log #10', status: 'completed' })
  ),
}))

import ExecutionLogView from '../components/execution-log/view.vue'

function createWrapper() {
  return shallowMount(ExecutionLogView, {
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
        FlotoBackButton: { template: '<a id="back-btn" />' },
        FlotoFormItemReadOnly: {
          template: '<div class="form-item-readonly"><slot /></div>',
          props: ['label'],
        },
        MCollapse: { template: '<div><slot /></div>' },
        MCollapsePanel: { template: '<div><slot /><slot name="header" /></div>' },
        MTag: { template: '<span><slot /></span>' },
        MIcon: { template: '<i />' },
        ExecutionLogViewInputOutputData: { template: '<div />' },
        ExecutionLogRecursive: { template: '<div />' },
      },
    },
  })
}

describe('ExecutionLogView', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = ExecutionLogView.name || ExecutionLogView.__name
    expect(name).toBe('ExecutionLogView')
  })

  it('renders content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders back button', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#back-btn').exists()).toBe(true)
  })

  it('renders form item labels', () => {
    const wrapper = createWrapper()
    const items = wrapper.findAll('.form-item-readonly')
    expect(items.length).toBeGreaterThanOrEqual(1)
  })

  it('mounts without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })
})
