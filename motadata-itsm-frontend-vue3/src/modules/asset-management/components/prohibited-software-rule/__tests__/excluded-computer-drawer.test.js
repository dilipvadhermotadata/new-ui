import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const { refreshSpy, stick, unstick } = vi.hoisted(() => ({
  refreshSpy: vi.fn(),
  stick: vi.fn(),
  unstick: vi.fn(),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
  },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchComputerAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_hardware: 'hardware' },
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((mod, q) => q),
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: ['fetchFn', 'moduleName'],
    emits: ['selection-change'],
    setup(_, { slots, expose }) {
      expose({ refresh: refreshSpy })
      return () =>
        h('div', { class: 'asset-list' }, [
          slots.action?.({ item: { id: 42 }, stickAction: stick, unstickAction: unstick }),
        ])
    },
  },
}))

vi.mock('@/modules/asset/components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', props: ['errors'], template: '<div><slot /></div>' },
}))

import ExcludedComputerDrawer from '../excluded-computer-drawer.vue'
import { searchAssetsApi, searchComputerAssetsApi, bulkUpdateApi } from '@/modules/asset/asset-api'

describe('ExcludedComputerDrawer (prohibited-software-rule)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () =>
    shallowMount(ExcludedComputerDrawer, {
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen is initially false', () => {
    expect(mountComponent().vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('isAddDrawerOpen is initially false', () => {
    expect(mountComponent().vm.$.setupState.isAddDrawerOpen).toBe(false)
  })

  it('selectedItems is initially empty', () => {
    expect(mountComponent().vm.$.setupState.selectedItems).toEqual([])
  })

  it('bulkUpdateErrors is initially null', () => {
    expect(mountComponent().vm.$.setupState.bulkUpdateErrors).toBeNull()
  })

  it('triggerDrawer sets isDrawerOpen to true after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.triggerDrawer()
    vi.advanceTimersByTime(300)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleHide closes drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.handleHide()
    vi.advanceTimersByTime(500)
    expect(state.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('handleAddDrawerHide resets add drawer and selection', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isAddDrawerOpen = true
    state.selectedItems = [{ id: 1 }]
    state.handleAddDrawerHide()
    vi.advanceTimersByTime(500)
    expect(state.isAddDrawerOpen).toBe(false)
    expect(state.selectedItems).toEqual([])
    vi.useRealTimers()
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 3 }])
    expect(state.selectedItems).toEqual([{ id: 3 }])
  })

  it('fetchExcludedHardwareAssetFn calls searchAssetsApi', async () => {
    const wrapper = mountComponent()
    const criterias = { quals: [] }
    await wrapper.vm.$.setupState.fetchExcludedHardwareAssetFn(null, criterias, 10, 0)
    expect(searchAssetsApi).toHaveBeenCalled()
  })

  it('fetchNotExcludedHardwareAssetFn calls searchComputerAssetsApi', async () => {
    const wrapper = mountComponent()
    const criterias = { quals: [] }
    await wrapper.vm.$.setupState.fetchNotExcludedHardwareAssetFn(null, criterias, 10, 0)
    expect(searchComputerAssetsApi).toHaveBeenCalled()
  })

  it('handleRemove calls bulkUpdateApi with exemptSwProhibit false', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.excludedListRef = { refresh: vi.fn() }
    await state.handleRemove({ id: 99 })
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'asset_hardware',
      [99],
      expect.objectContaining({ exemptSwProhibit: false })
    )
  })

  it('handleAddAction calls bulkUpdateApi with exemptSwProhibit true', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 5 }, { id: 6 }]
    state.excludedListRef = { refresh: vi.fn() }
    await state.handleAddAction()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'asset_hardware',
      [5, 6],
      expect.objectContaining({ exemptSwProhibit: true })
    )
  })

  it('handleAddAction closes add drawer on success', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 5 }]
    state.isAddDrawerOpen = true
    state.excludedListRef = { refresh: vi.fn() }
    await state.handleAddAction()
    expect(state.isAddDrawerOpen).toBe(false)
  })

  it('handleFailedResponse populates bulkUpdateErrors', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 10, displayName: 'Test PC', name: 'PC-001' }]
    state.handleFailedResponse([{ id: 10, message: 'Error' }])
    expect(state.bulkUpdateErrors).toHaveLength(1)
    expect(state.bulkUpdateErrors[0]).toMatchObject({
      id: 10,
      message: 'Error',
      subject: 'Test PC',
      name: 'PC-001',
    })
  })

  describe('rendered drawers', () => {
    const hide = vi.fn()
    const stubs = {
      FlotoDrawer: {
        name: 'FlotoDrawer',
        props: ['open'],
        emits: ['hide'],
        setup(_, { slots, attrs }) {
          return () =>
            h('div', { class: `drawer-${attrs.width}` }, [
              slots.title?.(),
              slots.default?.(),
              slots.actions?.({ hide }),
            ])
        },
      },
      MButton: {
        name: 'MButton',
        emits: ['click'],
        setup(_, { slots, attrs, emit }) {
          return () =>
            h(
              'button',
              { id: attrs.id, disabled: attrs.disabled, onClick: () => emit('click') },
              slots.default?.()
            )
        },
      },
      MAlert: {
        name: 'MAlert',
        setup(_, { slots }) {
          return () => h('div', { class: 'alert' }, [slots.default?.(), slots['close-btn']?.()])
        },
      },
      MIcon: {
        name: 'MIcon',
        props: ['name'],
        emits: ['click'],
        setup(props, { emit }) {
          return () => h('i', { 'data-icon': props.name, onClick: () => emit('click') })
        },
      },
      FlotoDeleteBtn: {
        name: 'FlotoDeleteBtn',
        emits: ['trigger', 'cancel', 'confirm'],
        template: '<div />',
      },
    }
    const mountIt = () => mount(ExcludedComputerDrawer, { global: { stubs } })
    const drawers = (w) => w.findAllComponents({ name: 'FlotoDrawer' })

    it('opens the main drawer from the trigger button after a delay', async () => {
      vi.useFakeTimers()
      const w = mountIt()
      await w.find('a').trigger('click')
      vi.advanceTimersByTime(200)
      await w.vm.$nextTick()
      vi.useRealTimers()
      expect(drawers(w)[0].props('open')).toBe(true)
    })

    it('closes drawers through their hide events', async () => {
      vi.useFakeTimers()
      const w = mountIt()
      w.vm.$.setupState.isDrawerOpen = true
      w.vm.$.setupState.isAddDrawerOpen = true
      drawers(w)[0].vm.$emit('hide')
      drawers(w)[1].vm.$emit('hide')
      vi.advanceTimersByTime(400)
      await w.vm.$nextTick()
      vi.useRealTimers()
      expect(drawers(w)[0].props('open')).toBe(false)
      expect(drawers(w)[1].props('open')).toBe(false)
    })

    it('opens the add drawer from the add-to-exclusion button', async () => {
      const w = mountIt()
      const btn = w.findAll('button').find((b) => b.text() === 'add_to_exclusion_list')
      await btn.trigger('click')
      expect(drawers(w)[1].props('open')).toBe(true)
    })

    it('disables the add button until something is selected and then adds', async () => {
      bulkUpdateApi.mockClear()
      const w = mountIt()
      expect(w.find('#add-btn').attributes('disabled')).toBeDefined()
      const lists = w.findAllComponents({ name: 'AssetSelectionList' })
      lists[1].vm.$emit('selection-change', [{ id: 8 }])
      await w.vm.$nextTick()
      expect(w.find('#add-btn').attributes('disabled')).toBeUndefined()
      w.vm.$.setupState.isAddDrawerOpen = true
      await w.find('#add-btn').trigger('click')
      await flushPromises()
      expect(bulkUpdateApi).toHaveBeenCalledWith('asset_hardware', [8], {
        type: 'hardware',
        exemptSwProhibit: true,
      })
      expect(refreshSpy).toHaveBeenCalled()
      expect(drawers(w)[1].props('open')).toBe(false)
    })

    it('cancel and done buttons call hide', async () => {
      const w = mountIt()
      await w.find('#cancel-btn').trigger('click')
      await w.find('#done-btn').trigger('click')
      expect(hide).toHaveBeenCalledTimes(2)
    })

    it('removes an excluded computer through the row delete button', async () => {
      bulkUpdateApi.mockClear()
      const w = mountIt()
      const del = w.findComponent({ name: 'FlotoDeleteBtn' })
      del.vm.$emit('trigger')
      del.vm.$emit('cancel')
      expect(stick).toHaveBeenCalled()
      expect(unstick).toHaveBeenCalled()
      del.vm.$emit('confirm')
      await flushPromises()
      expect(bulkUpdateApi).toHaveBeenCalledWith('asset_hardware', [42], {
        type: 'hardware',
        exemptSwProhibit: false,
      })
      expect(refreshSpy).toHaveBeenCalled()
    })

    it('shows the bulk error banner for failures and clears it on close', async () => {
      const w = mountIt()
      expect(w.find('.alert').exists()).toBe(false)
      w.vm.$.setupState.selectedItems = [{ id: 1, displayName: 'PC', name: 'pc-1' }]
      bulkUpdateApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'bad' }] })
      await w.vm.$.setupState.handleAddAction()
      await flushPromises()
      expect(w.find('.alert').exists()).toBe(true)
      expect(w.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toEqual([
        { id: 1, message: 'bad', subject: 'PC', name: 'pc-1' },
      ])
      await w.find('[data-icon="times"]').trigger('click')
      expect(w.find('.alert').exists()).toBe(false)
    })

    it('adds the exemptSwProhibit qualification to the list fetchers', async () => {
      const w = mountIt()
      const [excluded, notExcluded] = w.findAllComponents({ name: 'AssetSelectionList' })
      const q1 = { quals: [] }
      await excluded.props('fetchFn')(null, q1, 5, 0)
      expect(q1.quals[0]).toMatchObject({ paramName: 'exemptSwProhibit', value: true })
      const q2 = { quals: [] }
      await notExcluded.props('fetchFn')(null, q2, 5, 0)
      expect(q2.quals[0]).toMatchObject({ paramName: 'exemptSwProhibit', value: false })
    })
  })
})
