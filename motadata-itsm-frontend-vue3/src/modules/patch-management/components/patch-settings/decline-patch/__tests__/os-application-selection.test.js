/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/decline-patch/os-application-selection.vue
 * @description Tests OS application search, severity filtering, selection/deselection behavior, and emit events for the OsApplicationSelection component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))
vi.mock('@components/item-selection-list/os-application-list.vue', () => ({
  default: {
    name: 'OsApplicationList',
    template: '<div />',
    props: ['selectable', 'searchable', 'platformName', 'scrollable', 'excludedIds'],
  },
}))
vi.mock('@modules/patch/patch-api', () => ({
  searchOsApplicationApi: vi.fn().mockResolvedValue({ items: [{ id: 1, name: 'App1' }] }),
}))
vi.mock('../selected-os-application-with-severity.vue', () => ({
  default: {
    name: 'SelectedOsApplicationWithSeverity',
    template: '<div />',
    props: ['items', 'osApplications'],
  },
}))
vi.mock('@modules/patch/helpers/options-map', () => ({
  patchSeverityOptions: () => [{ key: 'critical' }, { key: 'important' }],
}))

import OsApplicationSelection from '../os-application-selection.vue'
import { searchOsApplicationApi } from '@modules/patch/patch-api'

describe('OsApplicationSelection Component', () => {
  const defaultProps = {
    modelValue: [],
    platformName: 'windows',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(OsApplicationSelection, { props: defaultProps }).exists()).toBe(true)
  })

  it('initializes with empty pendingSelection', () => {
    const wrapper = shallowMount(OsApplicationSelection, { props: defaultProps })
    expect(wrapper.vm.pendingSelection).toEqual([])
  })

  it('isAddDrawerOpen is initially false', () => {
    const wrapper = shallowMount(OsApplicationSelection, { props: defaultProps })
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('fetches OS applications when modelValue has items', async () => {
    const wrapper = shallowMount(OsApplicationSelection, {
      props: { ...defaultProps, modelValue: [{ productId: 1, severitySet: ['critical'] }] },
    })
    await flushPromises()
    expect(searchOsApplicationApi).toHaveBeenCalledWith({ ids: [1] })
    expect(wrapper.vm.osApplications).toEqual([{ id: 1, name: 'App1' }])
  })

  it('does not fetch when modelValue is empty', () => {
    shallowMount(OsApplicationSelection, { props: defaultProps })
    expect(searchOsApplicationApi).not.toHaveBeenCalled()
  })

  it('handleItemChange emits change with updated item at correct index', () => {
    const wrapper = shallowMount(OsApplicationSelection, {
      props: {
        ...defaultProps,
        modelValue: [
          { productId: 1, severitySet: ['critical'] },
          { productId: 2, severitySet: ['important'] },
        ],
      },
    })
    wrapper.vm.handleItemChange({ productId: 2, severitySet: ['critical', 'important'] })
    expect(wrapper.emitted('change')[0][0]).toEqual([
      { productId: 1, severitySet: ['critical'] },
      { productId: 2, severitySet: ['critical', 'important'] },
    ])
  })

  it('handleDelete emits change without deleted item', () => {
    const wrapper = shallowMount(OsApplicationSelection, {
      props: {
        ...defaultProps,
        modelValue: [
          { productId: 1, severitySet: ['critical'] },
          { productId: 2, severitySet: ['important'] },
        ],
      },
    })
    wrapper.vm.handleDelete({ productId: 1 })
    expect(wrapper.emitted('change')[0][0]).toEqual([{ productId: 2, severitySet: ['important'] }])
  })

  it('selectionChange maps items with severity sets', () => {
    const wrapper = shallowMount(OsApplicationSelection, { props: defaultProps })
    wrapper.vm.selectionChange([{ id: 10 }, { id: 20 }])
    expect(wrapper.vm.pendingSelection).toEqual([
      { productId: 10, severitySet: ['critical', 'important'] },
      { productId: 20, severitySet: ['critical', 'important'] },
    ])
  })

  it('handelAddSelectedItems emits change with merged items', () => {
    const wrapper = shallowMount(OsApplicationSelection, {
      props: { ...defaultProps, modelValue: [{ productId: 1, severitySet: ['critical'] }] },
    })
    wrapper.vm.selectionChange([{ id: 2 }])
    wrapper.vm.handelAddSelectedItems()
    expect(wrapper.emitted('change')[0][0]).toEqual([
      { productId: 1, severitySet: ['critical'] },
      { productId: 2, severitySet: ['critical', 'important'] },
    ])
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    expect(wrapper.vm.pendingSelection).toEqual([])
  })

  describe('Bug 49299: cancelled drawer selection must not leak into the saved list', () => {
    const existing = [
      { productId: 1, severitySet: ['critical'] },
      { productId: 2, severitySet: ['important'] },
    ]

    function selectThenCancel(wrapper) {
      wrapper.vm.openAddDrawer()
      wrapper.vm.selectionChange([{ id: 99 }])
      wrapper.vm.handleDrawerHide()
    }

    it('delete after cancel removes only the target row from the saved list', () => {
      const wrapper = shallowMount(OsApplicationSelection, {
        props: { ...defaultProps, modelValue: existing },
      })
      selectThenCancel(wrapper)
      wrapper.vm.handleDelete({ productId: 1 })
      expect(wrapper.emitted('change')[0][0]).toEqual([
        { productId: 2, severitySet: ['important'] },
      ])
    })

    it('severity change after cancel updates only the target row', () => {
      const wrapper = shallowMount(OsApplicationSelection, {
        props: { ...defaultProps, modelValue: existing },
      })
      selectThenCancel(wrapper)
      wrapper.vm.handleItemChange({ productId: 1, severitySet: ['critical', 'important'] })
      expect(wrapper.emitted('change')[0][0]).toEqual([
        { productId: 1, severitySet: ['critical', 'important'] },
        { productId: 2, severitySet: ['important'] },
      ])
    })

    it('cancel emits no change', () => {
      const wrapper = shallowMount(OsApplicationSelection, {
        props: { ...defaultProps, modelValue: existing },
      })
      selectThenCancel(wrapper)
      expect(wrapper.emitted('change')).toBeUndefined()
    })

    it('reopening the drawer clears the previous selection and remounts the list', async () => {
      const wrapper = shallowMount(OsApplicationSelection, {
        props: { ...defaultProps, modelValue: existing },
      })
      selectThenCancel(wrapper)
      const keyBefore = wrapper.vm.drawerRenderKey
      wrapper.vm.openAddDrawer()
      expect(wrapper.vm.pendingSelection).toEqual([])
      expect(wrapper.vm.drawerRenderKey).toBe(keyBefore + 1)
      expect(wrapper.vm.isAddDrawerOpen).toBe(true)
    })

    it('excludes saved products (not the drawer selection) from the picker', async () => {
      const wrapper = shallowMount(OsApplicationSelection, {
        props: { ...defaultProps, modelValue: existing },
        global: {
          stubs: {
            FlotoDrawer: {
              template: '<div><slot /><slot name="actions" :hide="() => {}" /></div>',
            },
          },
        },
      })
      wrapper.vm.selectionChange([{ id: 99 }])
      await wrapper.vm.$nextTick()
      const list = wrapper.findComponent({ name: 'OsApplicationList' })
      expect(list.props('excludedIds')).toEqual([1, 2])
    })
  })
})
