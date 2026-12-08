/**
 * Test type: Component
 * Covers: components/allocated-user-tab.vue — user allocation flows
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/components/item-selection-list/user-list.vue', () => ({
  default: {
    name: 'UserSelectionList',
    template:
      '<div class="usl"><slot name="no-data" /><slot name="action" :item="{ id: 100 }" :stick-action="() => {}" :unstick-action="() => {}" /></div>',
  },
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, valueType, source) => ({
    field,
    op,
    value,
    valueType,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

vi.mock('@/components/export/detail-tab-download-button.vue', () => ({
  default: {
    name: 'DetailTabDownloadButton',
    props: ['parentModel', 'detailTab', 'resource', 'tabLabel'],
    template: '<div />',
  },
}))

import AllocatedUserTab from '../allocated-user-tab.vue'
import { getUsersApi } from '@/modules/users/users-api'

describe('AllocatedUserTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(AllocatedUserTab, {
      props: {
        resource: { id: 1, userIds: [100, 200] },
        updateApi: vi.fn().mockResolvedValue({}),
        resourceId: 1,
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('isAddDrawerOpen defaults to false', () => {
    expect(createWrapper().vm.isAddDrawerOpen).toBe(false)
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = createWrapper()
    wrapper.vm.selectionChange([{ id: 1 }])
    expect(wrapper.vm.selectedItems).toEqual([{ id: 1 }])
  })

  it('handleDeallocate calls updateApi with userId removed', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.handleDeallocate({ id: 100 })
    expect(updateApi).toHaveBeenCalledWith({ userIds: [200] })
  })

  it('handleAddAction calls updateApi with merged userIds', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.selectedItems = [{ id: 300 }]
    await wrapper.vm.handleAddAction()
    expect(updateApi).toHaveBeenCalledWith({ userIds: [100, 200, 300] })
  })

  it('handleAddAction returns early when already processing', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.processing = true
    await wrapper.vm.handleAddAction()
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('handleAddDrawerHide clears selection so cancelled picks are not re-submitted', () => {
    vi.useFakeTimers()
    const wrapper = createWrapper()
    wrapper.vm.isAddDrawerOpen = true
    wrapper.vm.selectionChange([{ id: 300 }])
    wrapper.vm.handleAddDrawerHide()
    expect(wrapper.vm.selectedItems).toEqual([])
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('openAddDrawer resets selection and remounts the picker', () => {
    const wrapper = createWrapper()
    wrapper.vm.selectionChange([{ id: 300 }])
    const prevKey = wrapper.vm.addListKey
    wrapper.vm.openAddDrawer()
    expect(wrapper.vm.selectedItems).toEqual([])
    expect(wrapper.vm.addListKey).toBe(prevKey + 1)
    expect(wrapper.vm.isAddDrawerOpen).toBe(true)
  })

  it('handleAddAction clears selection after a successful add', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.selectionChange([{ id: 300 }])
    await wrapper.vm.handleAddAction()
    expect(updateApi).toHaveBeenCalledWith({ userIds: [100, 200, 300] })
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('fetchAllocatedUserFn pushes a flat qualification and calls getUsersApi with archived', async () => {
    const { buildRelationalQualificationStructure, buildFlatQualificationStructure } =
      await import('@/data/qualification')
    const wrapper = createWrapper()
    const criterias = { quals: [] }
    await wrapper.vm.fetchAllocatedUserFn('requester', criterias, 10, 0)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'user.id',
      'in',
      [100, 200],
      'long'
    )
    expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
      { field: 'user.id', op: 'in', value: [100, 200], valueType: 'long', source: undefined },
      { field: 'cxoUser', op: 'equal', value: true, valueType: 'boolean', source: 'db' },
      { field: 'cxoUser', op: 'equal', value: false, valueType: 'boolean', source: 'db' },
    ])
    expect(criterias.quals.length).toBe(1)
    expect(criterias.quals[0]).toHaveProperty('flat')
    expect(getUsersApi).toHaveBeenCalledWith('requester', {}, criterias, 10, 0, { archived: true })
  })

  it('fetchDeallocatedUserFn wraps not_in plus cxoUser filters in a flat qualification', async () => {
    const { buildRelationalQualificationStructure, buildFlatQualificationStructure } =
      await import('@/data/qualification')
    const wrapper = createWrapper()
    const criterias = { quals: [] }
    await wrapper.vm.fetchDeallocatedUserFn('requester', criterias, 10, 0)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'user.id',
      'not_in',
      [100, 200],
      'long'
    )
    expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
      { field: 'user.id', op: 'not_in', value: [100, 200], valueType: 'long', source: undefined },
      { field: 'cxoUser', op: 'equal', value: true, valueType: 'boolean', source: 'db' },
      { field: 'cxoUser', op: 'equal', value: false, valueType: 'boolean', source: 'db' },
    ])
    expect(criterias.quals[0]).toHaveProperty('flat')
    expect(getUsersApi).toHaveBeenCalledWith('requester', {}, criterias, 10, 0)
  })

  it('fetch fns fall back to empty userIds when resource has none', async () => {
    const { buildRelationalQualificationStructure } = await import('@/data/qualification')
    const wrapper = createWrapper({ resource: { id: 1 } })
    await wrapper.vm.fetchAllocatedUserFn('requester', { quals: [] }, 10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith('user.id', 'in', [], 'long')
  })

  it('hands the shared empty state to the user list', () => {
    const list = createWrapper().findComponent({ name: 'UserSelectionList' })
    expect(list.exists()).toBe(true)
    // The stub renders no slots; the tab must at least register the no-data one.
    expect(Object.keys(list.vm.$slots)).toContain('no-data')
  })
  describe('detail-tab download button', () => {
    const downloadBtn = (wrapper) => wrapper.findComponent({ name: 'DetailTabDownloadButton' })

    it('is shown with the user-allocation tab key while users are allocated', () => {
      const btn = downloadBtn(createWrapper())
      expect(btn.exists()).toBe(true)
      expect(btn.props('parentModel')).toBe('software_license')
      expect(btn.props('detailTab')).toBe('license_user_allocation')
      expect(btn.props('tabLabel')).toBe('user_allocation')
      expect(btn.props('resource')).toEqual({ id: 1, userIds: [100, 200] })
    })

    it('is hidden when nothing is allocated', () => {
      expect(downloadBtn(createWrapper({ resource: { id: 1, userIds: [] } })).exists()).toBe(false)
      expect(downloadBtn(createWrapper({ resource: { id: 1 } })).exists()).toBe(false)
    })

    it('stays visible when an in-tab search matches nothing', async () => {
      const wrapper = createWrapper()
      getUsersApi.mockResolvedValue({ items: [], total: 0 })
      await wrapper.vm.fetchAllocatedUserFn('requester', { quals: [{ paramName: 'name' }] }, 10, 0)
      await wrapper.vm.$nextTick()
      expect(downloadBtn(wrapper).exists()).toBe(true)
    })

    it('disappears once the last user is deallocated', async () => {
      const wrapper = createWrapper({ resource: { id: 1, userIds: [100] } })
      expect(downloadBtn(wrapper).exists()).toBe(true)
      await wrapper.setProps({ resource: { id: 1, userIds: [] } })
      expect(downloadBtn(wrapper).exists()).toBe(false)
    })

    it('returns the list payload unchanged', async () => {
      const wrapper = createWrapper()
      getUsersApi.mockResolvedValue({ items: [{ id: 101 }], total: 1 })
      const result = await wrapper.vm.fetchAllocatedUserFn('requester', { quals: [] }, 10, 0)
      expect(result).toEqual({ items: [{ id: 101 }], total: 1 })
    })

    it('keeps the allocate control rendered', () => {
      expect(createWrapper().html()).toContain('allocate_license_user')
    })
  })

  describe('full render', () => {
    const stubs = {
      FlotoDrawer: {
        name: 'FlotoDrawer',
        template:
          '<div class="drawer"><slot name="title" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
      },
      MAffix: { name: 'MAffix', template: '<div class="affix"><slot /></div>' },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    }
    const mountFull = (props = {}) =>
      mount(AllocatedUserTab, {
        props: {
          resource: { id: 1, userIds: [100, 200] },
          updateApi: vi.fn().mockResolvedValue({}),
          resourceId: 1,
          ...props,
        },
        global: { stubs },
      })

    it('renders the empty state and a deallocate action per row', () => {
      const wrapper = mountFull()
      expect(wrapper.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(true)
      expect(wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })).toHaveLength(1)
    })

    it('omits the deallocate action when disabled', () => {
      expect(mountFull({ disabled: true }).findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(
        false
      )
    })

    it('uses an affix wrapper only for sticky search', () => {
      expect(mountFull().find('.affix').exists()).toBe(false)
      const sticky = mountFull({ stickySearch: true, offsetTop: 10 })
      expect(sticky.find('.affix').exists()).toBe(true)
      sticky.findComponent({ name: 'MAffix' }).vm.$emit('change', true)
      return sticky.vm.$nextTick().then(() => {
        expect(sticky.vm.searchAffixed).toBe(true)
        expect(sticky.find('.pt-2').exists()).toBe(true)
      })
    })

    it('deallocates through the confirm event and remounts the list', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountFull({ updateApi })
      const before = wrapper.vm.rendorCount
      wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith({ userIds: [200] })
      expect(wrapper.vm.rendorCount).toBe(before + 1)
    })

    it('opens the drawer from the allocate button and the exposed method', async () => {
      const wrapper = mountFull()
      await wrapper.findAllComponents({ name: 'MButton' })[0].trigger('click')
      expect(wrapper.vm.isAddDrawerOpen).toBe(true)
      wrapper.vm.isAddDrawerOpen = false
      wrapper.vm.openAllocate()
      expect(wrapper.vm.isAddDrawerOpen).toBe(true)
    })

    it('submits the drawer selection and bumps the list key', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountFull({ updateApi })
      wrapper
        .findAllComponents({ name: 'UserSelectionList' })[1]
        .vm.$emit('selection-change', [{ id: 300 }])
      await flushPromises()
      const before = wrapper.vm.rendorCount
      await wrapper.vm.handleAddAction()
      expect(updateApi).toHaveBeenCalledWith({ userIds: [100, 200, 300] })
      expect(wrapper.vm.rendorCount).toBe(before + 1)
    })

    it('closes the drawer after the hide delay', () => {
      vi.useFakeTimers()
      const wrapper = mountFull()
      wrapper.vm.isAddDrawerOpen = true
      wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      vi.advanceTimersByTime(500)
      vi.useRealTimers()
      expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    })
  })
})
