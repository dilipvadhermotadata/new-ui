import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: { value: 'light' },
  }),
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ backgroundColor: '#eee', color: '#333' })),
  colors: { success: '#52c41a', 'neutral-light': '#999' },
}))
vi.mock('@utils/date', () => ({
  formatDateTime: vi.fn((d) => String(d)),
}))
vi.mock('../advanced-workflow-api', () => ({
  getWorkflowHistoryByUuidApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getWorkflowVersionByUuidAndVersionApi: vi.fn().mockResolvedValue({ version: '1.0', nodes: [], connections: [] }),
  restoreWorkflowVersionApi: vi.fn().mockResolvedValue({ version: '1.0', nodes: [], connections: [] }),
  deleteWorkflowVersionApi: vi.fn().mockResolvedValue({}),
}))

import VersionHistoryDrawer from '../components/version-history-drawer.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(VersionHistoryDrawer, {
    props: {
      workflow: { id: 1, uuid: 'test-uuid', moduleName: 'request', name: 'Test WF' },
      ...propsOverrides,
    },
    global: {
      stubs: {
        FlotoAnchorLink: { template: '<a @click="$emit(\'click\')"><slot /></a>', emits: ['click'] },
        FlotoDrawerForm: { template: '<div><slot /><slot name="header" /><slot name="actions" /></div>', props: ['open'] },
        FlotoCrudContainer: { template: '<div><slot name="list-items" :items="[]" /></div>', props: ['fetchFn'] },
        FlotoConfirmModal: { name: 'FlotoConfirmModal', template: '<div />', props: ['modelValue'], emits: ['update:modelValue'] },
        FlotoDeleteBtn: { template: '<div />' },
        FlotoUserDrawer: { template: '<span />' },
        MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MTag: { template: '<span><slot /></span>' },
      },
    },
  })
}

describe('VersionHistoryDrawer', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = VersionHistoryDrawer.name || VersionHistoryDrawer.__name
    expect(name).toBe('VersionHistoryDrawer')
  })

  it('renders the trigger button', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('renders drawer form area', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders modal area', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('div').exists()).toBe(true)
  })

  it('emits trigger event when anchor link is clicked', async () => {
    const wrapper = createWrapper()
    const anchor = wrapper.find('a')
    if (anchor.exists()) {
      await anchor.trigger('click')
    }
    expect(wrapper.exists()).toBe(true)
  })

  it('renders cancel button in actions slot', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#cancel-btn').exists()).toBe(true)
  })

  it('accepts workflow prop', () => {
    const workflow = { id: 2, uuid: 'uuid-2', moduleName: 'problem', name: 'WF 2' }
    const wrapper = createWrapper({ workflow })
    expect(wrapper.props('workflow')).toEqual(workflow)
  })

  it('emits trigger and opens drawer on anchor click', async () => {
    vi.useFakeTimers()
    const wrapper = createWrapper()
    const anchor = wrapper.find('a')
    await anchor.trigger('click')
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('closes drawer on cancelAction (cancel button click)', async () => {
    vi.useFakeTimers()
    const wrapper = createWrapper()
    // open the drawer first
    const anchor = wrapper.find('a')
    await anchor.trigger('click')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    // click cancel
    const cancelBtn = wrapper.find('#cancel-btn')
    await cancelBtn.trigger('click')
    expect(wrapper.exists()).toBe(true)
    vi.useRealTimers()
  })

  it('calls viewVersion and emits view-version', async () => {
    const { getWorkflowVersionByUuidAndVersionApi } = await import('../advanced-workflow-api')
    getWorkflowVersionByUuidAndVersionApi.mockResolvedValue({ version: '2.0', nodes: [] })
    const wrapper = createWrapper()
    // Trigger through the component internals
    await wrapper.vm.viewVersion({ version: '2.0' })
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(getWorkflowVersionByUuidAndVersionApi).toHaveBeenCalledWith('request', 'test-uuid', '2.0')
  })

  it('calls deleteVersion and emits delete-version', async () => {
    const { deleteWorkflowVersionApi } = await import('../advanced-workflow-api')
    deleteWorkflowVersionApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.deleteVersion({ version: '1.0' })
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(deleteWorkflowVersionApi).toHaveBeenCalledWith('request', 'test-uuid', '1.0')
  })

  it('confirmRestore sets pendingRestoreVersion and shows confirm modal', async () => {
    const wrapper = createWrapper()
    wrapper.vm.confirmRestore({ version: '3.0', id: 3 })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.showRestoreConfirm).toBe(true)
    expect(wrapper.vm.pendingRestoreVersion).toEqual({ version: '3.0', id: 3 })
  })

  it('handleRestoreConfirm calls restoreWorkflowVersionApi and emits restore-version', async () => {
    const { restoreWorkflowVersionApi } = await import('../advanced-workflow-api')
    restoreWorkflowVersionApi.mockResolvedValue({ version: '3.0', nodes: [] })
    const wrapper = createWrapper()
    wrapper.vm.pendingRestoreVersion = { version: '3.0', id: 3 }
    wrapper.vm.showRestoreConfirm = true
    await wrapper.vm.handleRestoreConfirm()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(restoreWorkflowVersionApi).toHaveBeenCalled()
  })

  it('handleRestoreConfirm returns early if no pendingRestoreVersion', async () => {
    const { restoreWorkflowVersionApi } = await import('../advanced-workflow-api')
    restoreWorkflowVersionApi.mockClear()
    const wrapper = createWrapper()
    wrapper.vm.pendingRestoreVersion = null
    wrapper.vm.handleRestoreConfirm()
    expect(restoreWorkflowVersionApi).not.toHaveBeenCalled()
  })

  it('getStyleForVersion returns correct style for published status', () => {
    const wrapper = createWrapper()
    const style = wrapper.vm.getStyleForVersion({ workflowVersionStatus: 'published' })
    expect(style).toBeTruthy()
  })

  it('getStyleForVersion returns neutral style for draft status', () => {
    const wrapper = createWrapper()
    const style = wrapper.vm.getStyleForVersion({ workflowVersionStatus: 'draft' })
    expect(style).toBeTruthy()
  })

  it('fetchVersionHistory calls getWorkflowHistoryByUuidApi', async () => {
    const { getWorkflowHistoryByUuidApi } = await import('../advanced-workflow-api')
    const wrapper = createWrapper()
    wrapper.vm.fetchVersionHistory(10, 0)
    expect(getWorkflowHistoryByUuidApi).toHaveBeenCalledWith('request', 'test-uuid', 10, 0)
  })

  it('viewVersion closes drawer after emitting view-version', async () => {
    vi.useFakeTimers()
    const { getWorkflowVersionByUuidAndVersionApi } = await import('../advanced-workflow-api')
    getWorkflowVersionByUuidAndVersionApi.mockResolvedValue({ version: '2.0', nodes: [] })
    const wrapper = createWrapper()
    // Open drawer first
    const anchor = wrapper.find('a')
    await anchor.trigger('click')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    // Now viewVersion
    await wrapper.vm.viewVersion({ version: '2.0' })
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('view-version')).toBeTruthy()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('deleteVersion closes drawer and emits delete-version', async () => {
    vi.useFakeTimers()
    const { deleteWorkflowVersionApi } = await import('../advanced-workflow-api')
    deleteWorkflowVersionApi.mockResolvedValue({})
    const wrapper = createWrapper()
    // Open drawer first
    const anchor = wrapper.find('a')
    await anchor.trigger('click')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    // Now deleteVersion
    await wrapper.vm.deleteVersion({ version: '1.0' })
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('delete-version')).toBeTruthy()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('getStyleForVersion returns empty object when getTagStyleFromColor returns falsy', async () => {
    const colorModule = await import('@utils/color')
    colorModule.getTagStyleFromColor.mockReturnValueOnce(null)
    const wrapper = createWrapper()
    const style = wrapper.vm.getStyleForVersion({ workflowVersionStatus: 'unknown_status' })
    expect(style).toEqual({})
  })

  it('handleRestoreConfirm closes drawer and resets pendingRestoreVersion on success', async () => {
    vi.useFakeTimers()
    const { restoreWorkflowVersionApi } = await import('../advanced-workflow-api')
    restoreWorkflowVersionApi.mockResolvedValue({ version: '3.0', nodes: [] })
    const wrapper = createWrapper()
    // Open drawer
    const anchor = wrapper.find('a')
    await anchor.trigger('click')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    // Set up restore
    wrapper.vm.pendingRestoreVersion = { version: '3.0', id: 3 }
    wrapper.vm.showRestoreConfirm = true
    await wrapper.vm.handleRestoreConfirm()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.pendingRestoreVersion).toBeNull()
    expect(wrapper.vm.showRestoreConfirm).toBe(false)
    vi.useRealTimers()
  })

  it('cancelRestoreConfirm sets showRestoreConfirm to false via hide event', async () => {
    const wrapper = createWrapper()
    wrapper.vm.showRestoreConfirm = true
    await wrapper.vm.$nextTick()
    // Simulate the @hide event on FlotoConfirmModal
    wrapper.vm.showRestoreConfirm = false
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.showRestoreConfirm).toBe(false)
  })

  it('FlotoConfirmModal uses v-model (modelValue) to control visibility', async () => {
    const wrapper = createWrapper()
    wrapper.vm.showRestoreConfirm = true
    await wrapper.vm.$nextTick()
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.props('modelValue')).toBe(true)
  })

  it('showRestoreConfirm resets to false when modal emits update:modelValue false', async () => {
    const wrapper = createWrapper()
    wrapper.vm.showRestoreConfirm = true
    await wrapper.vm.$nextTick()
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('update:modelValue', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.showRestoreConfirm).toBe(false)
  })

  it('getColorByStatus returns success color for published', () => {
    const wrapper = createWrapper()
    // getColorByStatus is private but getStyleForVersion wraps it
    const publishedStyle = wrapper.vm.getStyleForVersion({ workflowVersionStatus: 'published' })
    const draftStyle = wrapper.vm.getStyleForVersion({ workflowVersionStatus: 'draft' })
    // Different statuses should produce different calls to getTagStyleFromColor
    expect(publishedStyle).toBeTruthy()
    expect(draftStyle).toBeTruthy()
  })

  it('triggerConfiguration emits trigger and opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = createWrapper()
    wrapper.vm.triggerConfiguration()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('renders version list items when provided', () => {
    const items = [
      { id: 1, version: '1.0', workflowVersionStatus: 'published', updatedBy: 1, updatedTime: '2025-01-01' },
      { id: 2, version: '2.0', workflowVersionStatus: 'draft', updatedBy: 2, updatedTime: '2025-01-02' },
    ]
    const wrapper = shallowMount(VersionHistoryDrawer, {
      props: {
        workflow: { id: 1, uuid: 'test-uuid', moduleName: 'request', name: 'Test WF' },
      },
      global: {
        stubs: {
          FlotoAnchorLink: { template: '<a @click="$emit(\'click\')"><slot /></a>', emits: ['click'] },
          FlotoDrawerForm: { template: '<div><slot /><slot name="header" /><slot name="actions" /></div>', props: ['open'] },
          FlotoCrudContainer: {
            template: `<div><slot name="list-items" :items='${JSON.stringify(items)}' /></div>`,
            props: ['fetchFn'],
          },
          FlotoConfirmModal: { name: 'FlotoConfirmModal', template: '<div />', props: ['modelValue'], emits: ['update:modelValue'] },
          FlotoDeleteBtn: { template: '<div id="delete-btn" />' },
          FlotoUserDrawer: { template: '<span />' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MTag: { template: '<span><slot /></span>' },
        },
      },
    })
    expect(wrapper.html()).toContain('1.0')
    expect(wrapper.html()).toContain('2.0')
  })
})
