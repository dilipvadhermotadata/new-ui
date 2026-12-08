import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request', id: '5' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))
vi.mock('../../workflow-definition-api', () => ({
  getWorkflowDefinitionApi: vi.fn().mockResolvedValue({ id: 5, name: 'Test Pattern', canEdit: true }),
  updateWorkflowDefinitionApi: vi.fn().mockResolvedValue({}),
}))

import EditWorkflow from '../edit.vue'

function createWrapper() {
  return shallowMount(EditWorkflow, {
    global: {
      stubs: {
        FlotoContentLoader: {
          template: '<div class="mock-loader"><slot /></div>',
          props: ['loading'],
        },
        WorkflowDefinitionForm: {
          template: '<div class="mock-form" />',
          props: ['defaultValue', 'processing', 'backRoute', 'disabled', 'parentId'],
        },
      },
    },
  })
}

describe('EditWorkflow (edit.vue)', () => {
  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-loader').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(EditWorkflow.name || EditWorkflow.__name).toMatch(/EditWorkflow/i)
  })

  it('renders FlotoContentLoader with loading state', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getWorkflowDefinitionApi on mount', async () => {
    const { getWorkflowDefinitionApi } = await import('../../workflow-definition-api')
    createWrapper()
    expect(getWorkflowDefinitionApi).toHaveBeenCalledWith('5')
  })

  it('handleSave calls updateWorkflowDefinitionApi', async () => {
    const { updateWorkflowDefinitionApi } = await import('../../workflow-definition-api')
    updateWorkflowDefinitionApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSave({ id: 5, name: 'Updated Pattern' })
    expect(updateWorkflowDefinitionApi).toHaveBeenCalledWith({ id: 5, name: 'Updated Pattern' })
  })

  it('handleSave sets processing false on error', async () => {
    const { updateWorkflowDefinitionApi } = await import('../../workflow-definition-api')
    updateWorkflowDefinitionApi.mockRejectedValue(new Error('fail'))
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSave({ id: 5, name: 'fail' })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('backRoute computed returns route object', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.backRoute).toBeTruthy()
  })

  it('processing defaults to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('loading starts as true', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.loading).toBe(true)
  })
})
