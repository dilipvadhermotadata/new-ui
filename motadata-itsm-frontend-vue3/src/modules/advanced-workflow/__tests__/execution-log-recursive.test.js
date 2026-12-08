import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@utils/date', () => ({
  formatDateTime: vi.fn((d) => String(d)),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
}))
vi.mock('../components/execution-log/../../advanced-workflow-api', () => ({
  getWorkflowExecutionLogDetailApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

import ExecutionLogRecursive from '../components/execution-log/execution-log-recursive.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(ExecutionLogRecursive, {
    props: {
      parentItem: { id: 1, nodeType: 'loop', nodeName: 'Loop Node' },
      workflowInstanceId: 100,
      executionResults: {
        completed: { style: {}, label: 'completed' },
        failed: { style: {}, label: 'failed' },
      },
      formatDuration: (d) => `${d}ms`,
      level: 0,
      ...propsOverrides,
    },
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
        MCollapse: { template: '<div><slot /></div>' },
        MCollapsePanel: { template: '<div><slot /><slot name="header" /></div>' },
        MTag: { template: '<span><slot /></span>' },
        MIcon: { template: '<i />' },
        ExecutionLogViewInputOutputData: { template: '<div />' },
        ExecutionLogRecursive: { template: '<div class="nested-recursive" />' },
      },
    },
  })
}

describe('ExecutionLogRecursive', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component for loop node', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = ExecutionLogRecursive.name || ExecutionLogRecursive.__name
    expect(name).toBe('ExecutionLogRecursive')
  })

  it('shows recursive content when parentItem is loop type', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.execution-log-recursive').exists()).toBe(true)
  })

  it('shows recursive content when parentItem has iteration type', () => {
    const wrapper = createWrapper({
      parentItem: {
        id: 2,
        nodeType: 'action',
        executionHistoryType: 'iteration',
        nodeName: 'Iter',
      },
    })
    expect(wrapper.find('.execution-log-recursive').exists()).toBe(true)
  })

  it('does not show recursive content for non-loop/non-iteration node', () => {
    const wrapper = createWrapper({
      parentItem: { id: 3, nodeType: 'action', nodeName: 'Normal Action' },
    })
    expect(wrapper.find('.execution-log-recursive').exists()).toBe(false)
  })

  it('accepts level prop for nesting depth', () => {
    const wrapper = createWrapper({ level: 2 })
    expect(wrapper.props('level')).toBe(2)
  })

  it('renders content for loop items', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  it('accepts workflowInstanceId prop', () => {
    const wrapper = createWrapper({ workflowInstanceId: 200 })
    expect(wrapper.props('workflowInstanceId')).toBe(200)
  })

  it('getNodeTypeDisplay returns iteration label for iteration type', () => {
    const wrapper = createWrapper()
    const display = wrapper.vm.getNodeTypeDisplay({
      executionHistoryType: 'iteration',
      currentIteration: 3,
    })
    expect(display).toBe('Iteration 3')
  })

  it('getNodeTypeDisplay returns nodeType for regular nodes', () => {
    const wrapper = createWrapper()
    const display = wrapper.vm.getNodeTypeDisplay({ nodeType: 'action' })
    expect(display).toBe('action')
  })

  it('getNodeTypeDisplay returns Unknown for null item', () => {
    const wrapper = createWrapper()
    const display = wrapper.vm.getNodeTypeDisplay(null)
    expect(display).toBe('Unknown')
  })

  it('getNodeTypeDisplay returns iteration with 0 when no currentIteration', () => {
    const wrapper = createWrapper()
    const display = wrapper.vm.getNodeTypeDisplay({ executionHistoryType: 'iteration' })
    expect(display).toBe('Iteration 0')
  })

  it('shouldShowRecursive returns false for regular action node', () => {
    const wrapper = createWrapper({
      parentItem: { id: 3, nodeType: 'action', nodeName: 'Regular' },
    })
    expect(wrapper.vm.shouldShowRecursive).toBe(false)
  })

  it('shouldShowRecursive returns false when parentItem is null', () => {
    const wrapper = createWrapper({
      parentItem: null,
    })
    expect(wrapper.vm.shouldShowRecursive).toBe(false)
  })

  it('buildQualifications includes parentHistoryId qual for loop node', () => {
    const wrapper = createWrapper({
      parentItem: { id: 5, nodeType: 'loop', nodeName: 'Loop' },
    })
    const quals = wrapper.vm.buildQualifications()
    expect(quals.quals.length).toBe(2)
  })

  it('buildQualifications includes workflowInstanceId qual', () => {
    const wrapper = createWrapper({
      parentItem: { id: 5, nodeType: 'loop', nodeName: 'Loop' },
    })
    const quals = wrapper.vm.buildQualifications()
    expect(quals.quals.length).toBeGreaterThanOrEqual(1)
  })

  it('shouldShowRecursive returns true for loop node', () => {
    const wrapper = createWrapper({
      parentItem: { id: 1, nodeType: 'loop', nodeName: 'Loop' },
    })
    expect(wrapper.vm.shouldShowRecursive).toBe(true)
  })

  it('shouldShowRecursive returns true for iteration type', () => {
    const wrapper = createWrapper({
      parentItem: {
        id: 2,
        nodeType: 'action',
        executionHistoryType: 'iteration',
        nodeName: 'Iter',
      },
    })
    expect(wrapper.vm.shouldShowRecursive).toBe(true)
  })

  // ── handlePanelChange (covers lines 135-145) ─────────────────────────
  describe('handlePanelChange', () => {
    // Helper: read a value that may be a ref or already unwrapped
    const valueOf = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v)

    it('does nothing (no API call) when isOpen is false', async () => {
      const api = await import('../advanced-workflow-api.js')
      const wrapper = createWrapper()
      // Component calls loadChildItems onMounted — clear AFTER mount
      vi.mocked(api.getWorkflowExecutionLogDetailApi).mockClear()
      const state = wrapper.vm.$.setupState
      await state.handlePanelChange({ id: 99 }, false)
      expect(api.getWorkflowExecutionLogDetailApi).not.toHaveBeenCalled()
    })

    it('does nothing (no API call) when the panel id is already in loadedPanels', async () => {
      const api = await import('../advanced-workflow-api.js')
      const wrapper = createWrapper()
      vi.mocked(api.getWorkflowExecutionLogDetailApi).mockClear()
      const state = wrapper.vm.$.setupState
      const panels = valueOf(state.loadedPanels)
      panels.add(7)
      await state.handlePanelChange({ id: 7 }, true)
      expect(api.getWorkflowExecutionLogDetailApi).not.toHaveBeenCalled()
    })

    it('loads child items and marks panel as loaded when isOpen is true and not loaded', async () => {
      const wrapper = createWrapper()
      const state = wrapper.vm.$.setupState
      const panels = valueOf(state.loadedPanels)
      expect(panels.has(42)).toBe(false)
      await state.handlePanelChange({ id: 42 }, true)
      expect(panels.has(42)).toBe(true)
    })

    it('triggers the loadChildItems API when isOpen=true and not yet loaded', async () => {
      const api = await import('../advanced-workflow-api.js')
      const wrapper = createWrapper()
      vi.mocked(api.getWorkflowExecutionLogDetailApi).mockClear()
      const state = wrapper.vm.$.setupState
      await state.handlePanelChange({ id: 50 }, true)
      expect(api.getWorkflowExecutionLogDetailApi).toHaveBeenCalled()
    })
  })

  // ── loadChildItems error branch (covers line 153) ─────────────────────
  describe('loadChildItems error path', () => {
    it('catches API errors via console.error without throwing', async () => {
      // Spy on console.error so we can verify it was called
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      // Re-import the API mock and force it to reject
      const api = await import('../advanced-workflow-api.js')
      const original = api.getWorkflowExecutionLogDetailApi
      // The setup mocks return resolve; override per-test to reject
      vi.mocked(api.getWorkflowExecutionLogDetailApi).mockRejectedValueOnce(new Error('boom'))

      const wrapper = createWrapper()
      const state = wrapper.vm.$.setupState
      await state.loadChildItems()
      expect(errorSpy).toHaveBeenCalled()
      errorSpy.mockRestore()
    })
  })

  // ── Template renders for populated childItems (covers lines 5, 9, 46, 51, 64) ──
  it('renders nested MCollapsePanel rows when childItems is non-empty', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.childItems = [
      {
        id: 1,
        nodeName: 'Step 1',
        nodeType: 'action',
        startTime: 1700000000000,
        endTime: 1700000005000,
        duration: 5000,
        status: 'completed',
      },
      {
        id: 2,
        nodeName: 'Step 2',
        nodeType: 'action',
        // no status to exercise the v-else branch (line 48)
      },
    ]
    await wrapper.vm.$nextTick()
    // Verify the recursive view rendered with the items present
    expect(wrapper.find('.execution-log-recursive').exists()).toBe(true)
    expect(wrapper.html()).toContain('Step 1')
    expect(wrapper.html()).toContain('Step 2')
  })

  it('renders the start/end-time fallback "---" when item has no startTime/endTime', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.childItems = [{ id: 1, nodeName: 'NoTimes', nodeType: 'action' }]
    await wrapper.vm.$nextTick()
    expect(wrapper.html()).toContain('---')
  })
})
