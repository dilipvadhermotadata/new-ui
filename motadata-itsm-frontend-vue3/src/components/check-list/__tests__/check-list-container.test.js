import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetCheckListApi = vi.fn().mockResolvedValue([])
const mockCreateCheckListApi = vi.fn().mockResolvedValue({ id: 1, name: 'Item' })
const mockUpdateCheckListApi = vi.fn().mockResolvedValue({ id: 1, name: 'Updated' })
const mockRemoveCheckListApi = vi.fn().mockResolvedValue({})

vi.mock('../check-list-api', () => ({
  getCheckListApi: (...args) => mockGetCheckListApi(...args),
  createCheckListApi: (...args) => mockCreateCheckListApi(...args),
  updateCheckListApi: (...args) => mockUpdateCheckListApi(...args),
  removeCheckListApi: (...args) => mockRemoveCheckListApi(...args),
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canUpdateTask: vi.fn(() => true),
    canArchiveTask: vi.fn(() => true),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, o) => (o ? `${k}:${JSON.stringify(o)}` : k), tc: (k) => k }),
}))

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['modelValue', 'itemStyle'],
    emits: ['update:modelValue'],
    template: `<div class="stub-inline-edit"><slot name="item-renderer" :edit="() => {}" /></div>`,
  },
}))

vi.mock('@/components/hoverable-action.vue', () => ({
  default: {
    name: 'HoverableAction',
    template: `<div class="stub-hoverable-action"><slot :stickAction="() => {}" :unstickAction="() => {}" /></div>`,
  },
}))

import CheckListContainer from '../check-list-container.vue'
import CheckListForm from '../check-list-form.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  template:
    '<div class="floto-crud-container-stub"><slot name="form" :submit="() => {}" /><slot name="list-items" :items="[]" :update="() => {}" :remove="() => {}" :submit="() => {}" /><slot name="no-data" /></div>',
  props: [
    'fetchFn',
    'perPage',
    'scrollable',
    'updateFn',
    'deleteFn',
    'createFn',
    'asTable',
    'usePadding',
  ],
}

const DetailEmptyStateStub = {
  name: 'DetailEmptyState',
  props: ['icon', 'title', 'subtitle', 'size'],
  template: '<div class="detail-empty-state" />',
}

const defaultProps = {
  moduleName: 'request',
  resource: { moduleName: 'request', id: 1 },
  resourceId: 1,
}

describe('CheckListContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  // --- scroll ownership (drawer hosts) ---
  describe('scrollable', () => {
    const crud = (props = {}) =>
      mount(CheckListContainer, {
        props: { ...defaultProps, ...props },
        global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
      }).findComponent({ name: 'FlotoCrudContainer' })

    it('is off by default so existing hosts keep the page scroll', () => {
      expect(crud().props('scrollable')).toBe(false)
    })

    it('hands the scroll to the crud container when a drawer asks', () => {
      expect(crud({ scrollable: true }).props('scrollable')).toBe(true)
    })

    it('never lets the crud container add its own gutter', () => {
      expect(crud().props('usePadding')).toBe(false)
    })
  })

  it('fills the crud no-data slot with the shared detail empty state', () => {
    const wrapper = mount(CheckListContainer, {
      props: defaultProps,
      global: {
        stubs: {
          FlotoCrudContainer: FlotoCrudContainerStub,
          DetailEmptyState: DetailEmptyStateStub,
        },
      },
    })
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('title')).toBe('no_check_list_yet')
    expect(empty.props('subtitle')).toBe('no_check_list_yet_subtitle')
  })

  // --- props ---
  it('accepts disabled prop defaulting to false', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts required moduleName prop', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('accepts required resource prop', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    expect(wrapper.props('resource')).toEqual({ moduleName: 'request', id: 1 })
  })

  it('accepts required resourceId prop', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    expect(wrapper.props('resourceId')).toBe(1)
  })

  // --- FlotoCrudContainer ---
  it('renders FlotoCrudContainer', () => {
    const wrapper = mount(CheckListContainer, {
      props: defaultProps,
      global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
    })
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('passes as-table false to FlotoCrudContainer', () => {
    const wrapper = mount(CheckListContainer, {
      props: defaultProps,
      global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
    })
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('asTable')).toBe(false)
  })

  // --- getCheckLists ---
  it('getCheckLists calls getCheckListApi with moduleName, resourceId, and limit', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.getCheckLists(50)
    expect(mockGetCheckListApi).toHaveBeenCalledWith('request', 1, { limit: 50 })
  })

  it('getCheckLists wraps response in items object', async () => {
    mockGetCheckListApi.mockResolvedValueOnce([{ id: 1, name: 'A' }])
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const result = await state.getCheckLists(10)
    expect(result).toEqual({ items: [{ id: 1, name: 'A' }] })
  })

  // --- createFn ---
  it('createFn calls createCheckListApi with correct args', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const data = { name: 'New item' }
    state.createFn(data)
    expect(mockCreateCheckListApi).toHaveBeenCalledWith('request', 1, data)
  })

  // --- updateFn ---
  it('updateFn calls updateCheckListApi with correct args', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const data = { id: 5, name: 'Updated' }
    state.updateFn(data)
    expect(mockUpdateCheckListApi).toHaveBeenCalledWith('request', 1, data)
  })

  it('updateFn returns data when default is not true', async () => {
    mockUpdateCheckListApi.mockResolvedValueOnce({ id: 5, name: 'Updated' })
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const result = await state.updateFn({ id: 5, name: 'Updated' })
    expect(result).toEqual({ id: 5, name: 'Updated' })
  })

  // --- removeFn ---
  it('removeFn calls removeCheckListApi with correct args', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const status = { id: 3 }
    state.removeFn(status)
    expect(mockRemoveCheckListApi).toHaveBeenCalledWith('request', 1, status)
  })

  // --- handleRemoveCheckList ---
  it('handleRemoveCheckList calls the provided removeFn with item', () => {
    const wrapper = mount(CheckListContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const mockRemoveFn = vi.fn()
    const item = { id: 10, name: 'To remove' }
    state.handleRemoveCheckList(item, mockRemoveFn)
    expect(mockRemoveFn).toHaveBeenCalledWith(item)
  })

  // --- CheckListForm visibility ---
  it('renders CheckListForm when not disabled', () => {
    const wrapper = mount(CheckListContainer, {
      props: { ...defaultProps, disabled: false },
      global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
    })
    expect(wrapper.findComponent(CheckListForm).exists()).toBe(true)
  })

  it('does not render CheckListForm when disabled', () => {
    const wrapper = mount(CheckListContainer, {
      props: { ...defaultProps, disabled: true },
      global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
    })
    expect(wrapper.findComponent(CheckListForm).exists()).toBe(false)
  })

  // --- showProgress (opt-in header, added for the my-tasks New Detail UI port) ---
  describe('showProgress', () => {
    const ProgressViewerStub = {
      name: 'ProgressViewer',
      props: ['modelValue', 'type', 'size', 'strokeColor'],
      template: '<div class="stub-ProgressViewer" />',
    }
    const mountWithProgress = (props = {}) =>
      mount(CheckListContainer, {
        props: { ...defaultProps, ...props },
        global: {
          stubs: { FlotoCrudContainer: FlotoCrudContainerStub, ProgressViewer: ProgressViewerStub },
        },
      })

    it('draws the bar with the shared ProgressViewer as a 6px green line with no label', () => {
      const bar = mountWithProgress({ showProgress: true }).findComponent({
        name: 'ProgressViewer',
      })
      expect(bar.exists()).toBe(true)
      expect(bar.props('type')).toBe('line')
      expect(bar.props('size')).toBe(6)
      expect(bar.props('strokeColor')).toBe('var(--secondary-green)')
      expect(bar.attributes('trail-color')).toBe('var(--code-tag-background-color)')
      expect(bar.attributes('show-info')).toBe('false')
      expect(bar.classes()).toEqual(expect.arrayContaining(['checklist-progress', 'flex']))
    })

    it('feeds the bar the done percentage', async () => {
      const wrapper = mountWithProgress({ showProgress: true })
      wrapper.vm.$.setupState.items = [
        { id: 1, checked: true },
        { id: 2, checked: false },
        { id: 3, checked: false },
        { id: 4, checked: true },
      ]
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'ProgressViewer' }).props('modelValue')).toBe(50)
    })

    it('has no progress bar without showProgress', () => {
      expect(mountWithProgress().findComponent({ name: 'ProgressViewer' }).exists()).toBe(false)
    })

    it('is off by default — no other existing consumer changes look', () => {
      const wrapper = mount(CheckListContainer, {
        props: defaultProps,
        global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
      })
      expect(wrapper.find('.border-line').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('percent_done')
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).attributes('show-no-data')).toBe(
        'true'
      )
    })

    it('wraps the header AND the item list/add-item area in one bordered card, matching the prototype', () => {
      const wrapper = mount(CheckListContainer, {
        props: { ...defaultProps, showProgress: true },
        global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
      })
      const card = wrapper.find('.border-line')
      expect(card.exists()).toBe(true)
      expect(card.text()).toContain('check_list')
      expect(card.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
    })

    it('shows the card+header even with zero items (0/0), so the card border is never absent', async () => {
      mockGetCheckListApi.mockResolvedValueOnce([])
      const wrapper = mount(CheckListContainer, {
        props: { ...defaultProps, showProgress: true },
        global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
      })
      await wrapper.vm.$.setupState.getCheckLists(10)
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.border-line').text()).toContain('0/0')
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).attributes('show-no-data')).toBe(
        'false'
      )
    })

    it('shows N/M done count and percentage once items are fetched', async () => {
      const wrapper = mount(CheckListContainer, {
        props: { ...defaultProps, showProgress: true },
        global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
      })
      const state = wrapper.vm.$.setupState
      state.items = [
        { id: 1, checked: true },
        { id: 2, checked: false },
        { id: 3, checked: true },
      ]
      await wrapper.vm.$nextTick()
      expect(state.total).toBe(3)
      expect(state.doneCount).toBe(2)
      expect(state.percentDone).toBe(67)
      expect(wrapper.find('.border-line').text()).toContain('2/3')
      expect(wrapper.find('.border-line').text()).toContain('percent_done:{"percent":67}')
    })

    it('createFn appends the created item to the local mirror', async () => {
      mockCreateCheckListApi.mockResolvedValueOnce({ id: 9, name: 'New', checked: false })
      const wrapper = mount(CheckListContainer, { props: { ...defaultProps, showProgress: true } })
      const state = wrapper.vm.$.setupState
      state.items = [{ id: 1, checked: true }]
      await state.createFn({ name: 'New' })
      expect(state.items).toEqual([
        { id: 1, checked: true },
        { id: 9, name: 'New', checked: false },
      ])
    })

    it('updateFn replaces the matching item in the local mirror (checkbox toggle, no refetch)', async () => {
      mockUpdateCheckListApi.mockResolvedValueOnce({ id: 1, checked: true })
      const wrapper = mount(CheckListContainer, { props: { ...defaultProps, showProgress: true } })
      const state = wrapper.vm.$.setupState
      state.items = [{ id: 1, checked: false }]
      await state.updateFn({ id: 1, checked: true })
      expect(state.items).toEqual([{ id: 1, checked: true }])
      // A plain toggle must not trigger the crud container's full refresh.
      expect(mockGetCheckListApi).not.toHaveBeenCalled()
    })

    it('updateFn still refreshes the list when the server marks a new default', async () => {
      mockUpdateCheckListApi.mockResolvedValueOnce({ id: 1, checked: false, default: true })
      const wrapper = mount(CheckListContainer, {
        props: { ...defaultProps, showProgress: true },
        global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
      })
      const state = wrapper.vm.$.setupState
      state.crudContainer = { refresh: vi.fn() }
      await state.updateFn({ id: 1, checked: false })
      expect(state.crudContainer.refresh).toHaveBeenCalled()
    })

    it('removeFn drops the item from the local mirror', async () => {
      mockRemoveCheckListApi.mockResolvedValueOnce({})
      const wrapper = mount(CheckListContainer, { props: { ...defaultProps, showProgress: true } })
      const state = wrapper.vm.$.setupState
      state.items = [
        { id: 1, checked: false },
        { id: 2, checked: true },
      ]
      await state.removeFn({ id: 1 })
      expect(state.items).toEqual([{ id: 2, checked: true }])
    })
  })

  describe('showProgress add link', () => {
    it('is a keyboard-reachable FlotoAnchorLink that opens the inline add row', async () => {
      const wrapper = mount(CheckListContainer, {
        props: { ...defaultProps, showProgress: true },
        global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
      })
      await wrapper.vm.$nextTick()
      const link = wrapper.findComponent({ name: 'FlotoAnchorLink' })
      expect(link.exists()).toBe(true)
      expect(link.text()).toContain('add_check_list')
      link.vm.$emit('click')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.adding).toBe(true)
    })
  })
})
