import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, arr) => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn((mod, q) => q),
}))

vi.mock('../../../../ticket-api', () => ({
  searchTicketsApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'REQ-001', subject: 'Test' }], total: 1 })
  ),
  mergeRequestApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => []),
    getQualifiedFields: vi.fn(() => ({})),
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    getSingleTenantPrefrence: vi.fn(() => null),
  }),
}))

vi.mock('../../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))

// Stub TicketSelectionList to pass slot scope with empty selectedItemIds
vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  default: {
    name: 'TicketSelectionList',
    template: '<div><slot :selectedItemIds="[]" :reset="() => {}" /></div>',
    methods: { refresh: vi.fn() },
  },
}))

vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    template: '<div/>',
    methods: {
      openForm() {},
      closeForm() {},
    },
  },
}))

import Merge from '../merge.vue'
import { searchTicketsApi, mergeRequestApi } from '../../../../ticket-api'

describe('Merge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultProps = {
    selectedItemIds: [1, 2],
    moduleName: 'request',
    defautlPrimary: undefined,
  }

  const mountComponent = (props = {}) =>
    shallowMount(Merge, {
      props: { ...defaultProps, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          TicketSelectionList: {
            name: 'TicketSelectionList',
            template: '<div><slot :selectedItemIds="[]" :reset="() => {}" /></div>',
            methods: { refresh: vi.fn() },
          },
          NoteRules: {
            name: 'NoteRules',
            template: '<div/>',
            methods: {
              openForm() {},
              closeForm() {},
            },
          },
        },
      },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts selectedItemIds prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('selectedItemIds')).toEqual([1, 2])
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('showDrawer is initially false', () => {
    expect(mountComponent().vm.$.setupState.showDrawer).toBe(false)
  })

  it('processing is initially false', () => {
    expect(mountComponent().vm.$.setupState.processing).toBe(false)
  })

  it('primary is initially empty object', () => {
    expect(mountComponent().vm.$.setupState.primary).toEqual({})
  })

  it('secondary is initially empty array', () => {
    expect(mountComponent().vm.$.setupState.secondary).toEqual([])
  })

  it('primaryNote is initially empty string', () => {
    expect(mountComponent().vm.$.setupState.primaryNote).toBe('')
  })

  it('secondaryNote is initially empty string', () => {
    expect(mountComponent().vm.$.setupState.secondaryNote).toBe('')
  })

  it('open() is exposed and calls getSelectedItems', async () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.open).toBe('function')
    wrapper.vm.open()
    await new Promise((r) => setTimeout(r, 0))
    expect(searchTicketsApi).toHaveBeenCalled()
  })

  it('triggerAction emits trigger and calls getSelectedItems', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(searchTicketsApi).toHaveBeenCalled()
  })

  it('getSelectedItems opens drawer on success', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.getSelectedItems()
    expect(state.showDrawer).toBe(true)
  })

  it('getSelectedItems sets selectedItems from API response', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.getSelectedItems()
    expect(state.selectedItems).toHaveLength(1)
  })

  it('resetToDefault sets primary from selectedItems[0]', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.getSelectedItems()
    expect(state.primary).toEqual({ id: 1, name: 'REQ-001', subject: 'Test' })
  })

  it('excludeItemsById includes primary id and secondary ids', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1 }
    state.secondary = Object.freeze([{ id: 2 }, { id: 3 }])
    expect(state.excludeItemsById).toContain(1)
    expect(state.excludeItemsById).toContain(2)
    expect(state.excludeItemsById).toContain(3)
  })

  it('hide resets state and closes drawer', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    // Populate selectedItems so resetToDefault doesn't crash accessing [0]
    await state.getSelectedItems()
    state.showDrawer = true
    state.hide()
    expect(state.showDrawer).toBe(false)
  })

  it('makePrimary swaps primary and secondary items', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1, name: 'REQ-001' }
    state.secondary = Object.freeze([{ id: 2, name: 'REQ-002' }])
    state.makePrimary({ id: 2, name: 'REQ-002' })
    expect(state.primary.id).toBe(2)
    expect(state.secondary.some((s) => s.id === 1)).toBe(true)
  })

  it('removeSecondary removes item from secondary', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1 }
    state.secondary = Object.freeze([{ id: 2 }, { id: 3 }])
    state.allRequestsList = null
    state.removeSecondary({ id: 2 })
    expect(state.secondary.some((s) => s.id === 2)).toBe(false)
  })

  it('addItemsToSecondary appends items to secondary', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1, name: 'REQ-001' }
    state.secondary = Object.freeze([])
    state.selectedTicketsToMarkAsSecondary = [{ id: 4, name: 'REQ-004' }]
    const reset = vi.fn()
    state.addItemsToSecondary(reset)
    expect(state.secondary.some((s) => s.id === 4)).toBe(true)
  })

  it('handleMergeRequests calls executeMerge when note not required', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1 }
    state.secondary = Object.freeze([{ id: 2 }])
    await state.handleMergeRequests()
    expect(mergeRequestApi).toHaveBeenCalled()
  })

  it('executeMerge calls mergeRequestApi with primary id', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1 }
    state.secondary = Object.freeze([{ id: 2 }])
    // noteDrawer.value?.closeForm() — stub has closeForm method so no error
    await state.executeMerge()
    expect(mergeRequestApi).toHaveBeenCalledWith(
      1,
      [2],
      expect.any(String),
      expect.any(String),
      null
    )
  })

  it('executeMerge emits done on success', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1 }
    state.secondary = Object.freeze([{ id: 2 }])
    await state.executeMerge()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('executeMerge emits bulk-update-error when failed items exist', async () => {
    mergeRequestApi.mockResolvedValueOnce({
      failed: [{ id: 2, message: 'Already merged' }],
    })
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.primary = { id: 1, name: 'REQ-001', subject: 'Primary' }
    state.secondary = Object.freeze([{ id: 2, name: 'REQ-002', subject: 'Secondary' }])
    await state.executeMerge()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('shouldRequireNote is false when secondary is empty', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.secondary = Object.freeze([])
    expect(state.shouldRequireNote).toBe(false)
  })
})
