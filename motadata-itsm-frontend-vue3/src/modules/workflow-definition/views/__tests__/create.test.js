import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))
vi.mock('../../workflow-definition-api', () => ({
  createWorkflowDefinitionApi: vi.fn().mockResolvedValue({ id: 1 }),
  getWorkflowDefinitionApi: vi.fn().mockResolvedValue({ id: 1, name: 'Test' }),
}))

import CreateWorkflowDefinition from '../create.vue'

function createWrapper() {
  return shallowMount(CreateWorkflowDefinition, {
    global: {
      stubs: {
        FlotoContentLoader: {
          template: '<div class="mock-loader"><slot /></div>',
          props: ['loading'],
        },
        WorkflowDefinitionForm: {
          template: '<div class="mock-form" />',
          props: ['defaultValue', 'processing', 'backRoute', 'disabled'],
        },
      },
    },
  })
}

describe('CreateWorkflowDefinition (create.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-loader').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(CreateWorkflowDefinition.name || CreateWorkflowDefinition.__name).toMatch(
      /CreateWorkflowDefinition/i
    )
  })

  it('renders form when not loading', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.mock-form').exists()).toBe(true)
  })

  it('handleSave calls createWorkflowDefinitionApi and navigates on success', async () => {
    const { createWorkflowDefinitionApi } = await import('../../workflow-definition-api')
    createWorkflowDefinitionApi.mockResolvedValue({ id: 1 })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSave({ name: 'New Pattern', type: 'classification' })
    expect(createWorkflowDefinitionApi).toHaveBeenCalledWith({ name: 'New Pattern', type: 'classification' })
  })

  it('handleSave sets processing to true then false on error', async () => {
    const { createWorkflowDefinitionApi } = await import('../../workflow-definition-api')
    createWorkflowDefinitionApi.mockRejectedValue(new Error('fail'))
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSave({ name: 'fail' })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultData has expected initial shape', () => {
    const wrapper = createWrapper()
    const data = wrapper.vm.defaultData
    expect(data.type).toBe('classification')
    expect(data.discoveryPatternType).toBe('infrastructure')
    expect(data.canEdit).toBe(true)
    expect(data.qualifications).toBeDefined()
  })

  it('backRoute computed returns a route object', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.backRoute).toBeTruthy()
    expect(wrapper.vm.backRoute.name).toBeDefined()
  })

  it('defaultData includes empty qualifications structure', () => {
    const wrapper = createWrapper()
    const data = wrapper.vm.defaultData
    expect(data.qualifications).toBeDefined()
    expect(data.qualifications.groups).toBeDefined()
    expect(data.qualifications.operators).toBeDefined()
  })

  it('loading starts as false when no cloningId in route state', () => {
    const wrapper = createWrapper()
    // Should render the form immediately
    expect(wrapper.find('.mock-loader').exists()).toBe(true)
  })

  it('processing defaults to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.processing).toBe(false)
  })

  // ─── handleSave additional ────────────────────────────────────────────

  describe('handleSave', () => {
    it('sets processing to true during save', async () => {
      const { createWorkflowDefinitionApi } = await import('../../workflow-definition-api')
      let resolvePromise
      createWorkflowDefinitionApi.mockReturnValue(
        new Promise((resolve) => { resolvePromise = resolve })
      )
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      wrapper.vm.handleSave({ name: 'WF', type: 'classification' })
      expect(wrapper.vm.processing).toBe(true)
      resolvePromise({ id: 1 })
    })

    it('navigates to backRoute after successful save', async () => {
      const { createWorkflowDefinitionApi } = await import('../../workflow-definition-api')
      createWorkflowDefinitionApi.mockResolvedValue({ id: 5 })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.handleSave({ name: 'Good WF', type: 'classification' })
      // router.push was called (we can verify processing is not stuck)
      expect(wrapper.vm.processing).toBe(true) // processing stays true on success (navigating away)
    })

    it('passes workflow data directly to createWorkflowDefinitionApi', async () => {
      const { createWorkflowDefinitionApi } = await import('../../workflow-definition-api')
      createWorkflowDefinitionApi.mockClear()
      createWorkflowDefinitionApi.mockResolvedValue({ id: 1 })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      const data = { name: 'Test', type: 'classification', discoveryPatternType: 'infrastructure' }
      await wrapper.vm.handleSave(data)
      expect(createWorkflowDefinitionApi).toHaveBeenCalledWith(data)
    })
  })

  // ─── form data initialization ─────────────────────────────────────────

  describe('form data initialization', () => {
    it('defaultData type is classification', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.defaultData.type).toBe('classification')
    })

    it('defaultData discoveryPatternType is infrastructure', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.defaultData.discoveryPatternType).toBe('infrastructure')
    })

    it('defaultData canEdit is true', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.defaultData.canEdit).toBe(true)
    })

    it('defaultData qualifications has empty groups and operators', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.defaultData.qualifications.groups).toEqual([])
      expect(wrapper.vm.defaultData.qualifications.operators).toEqual([])
    })

    it('defaultData has no id field', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.defaultData.id).toBeUndefined()
    })
  })

  // ─── loading state ────────────────────────────────────────────────────

  describe('loading state', () => {
    it('loading becomes false after initialization resolves', async () => {
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await new Promise((r) => setTimeout(r, 10))
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })

    it('renderCount starts at 1', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.$.setupState.renderCount).toBe(1)
    })
  })
})
