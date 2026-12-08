import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@modules/users/users-api', () => ({
  getRequestersApi: vi.fn().mockResolvedValue({ items: [] }),
  searchUserByEmailApi: vi.fn().mockResolvedValue({ items: [], responseSearchTerm: '' }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    loggedIn: { value: true },
    isPortalLogin: { value: false },
    isRtl: { value: false },
  })),
}))

vi.mock('@/components/item-selection-list/user-selection-drawer.vue', () => ({
  default: {
    name: 'UserSelectionDrawer',
    template: '<div class="stub-UserSelectionDrawer" />',
    props: ['type', 'multiple', 'hiddenOptionsKeys'],
    emits: ['trigger', 'submit'],
  },
}))

import RequesterPicker from '../_base-requester-picker.vue'

describe('FlotoRequesterPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(RequesterPicker, {
      props,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template:
              '<div class="stub-FlotoDropdownPicker"><slot /><slot name="trigger" /><slot name="no-data" /><slot name="menu-item" :item="{ key: 1, label: \'test\', avatar: \'a\' }" :selectItem="() => {}" /><slot name="advanced-search" :selectItem="() => {}" :resetSearchQuery="() => {}" /></div>',
          },
          FlotoAvatarName: {
            name: 'FlotoAvatarName',
            template: '<div class="stub-FlotoAvatarName" />',
            props: ['avatar', 'name', 'size', 'useIcon', 'showTooltip'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('passes disabled prop', () => {
    const wrapper = factory({ disabled: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('disabled')).toBe('true')
  })

  it('passes multiple prop', () => {
    const wrapper = factory({ multiple: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('multiple')).toBe('true')
  })

  it('passes asInput prop', () => {
    const wrapper = factory({ asInput: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('as-input')).toBe('true')
  })

  it('passes keepUnassigned option', () => {
    const wrapper = factory({ keepUnassigned: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('keep-unassigned')).toBe('true')
  })

  it('emits update:model-value on dropdown change', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:modelValue', 5)
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
  })

  it('emits selected on selection', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const selectedData = { id: 1, name: 'Test User' }
    await picker.vm.$emit('selected', selectedData)
    expect(wrapper.emitted('selected')).toBeTruthy()
  })

  // ── handleSelected ──
  it('handleSelected emits both selected and requesterIdSelected', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.handleSelected({ id: 1 })
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('requesterIdSelected')).toBeTruthy()
  })

  // ── transformRequesters ──
  it('transformRequesters maps API items to options', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    const result = state.transformRequesters({
      items: [{ id: 1, text: 'A', name: 'A', avatar: 'av', archived: false }],
    })
    expect(result).toHaveLength(1)
    expect(result[0].key).toBe(1)
    expect(result[0].label).toBe('A')
  })

  it('transformRequesters prepends unassigned when keepUnassigned', () => {
    const wrapper = factory({ keepUnassigned: true })
    const state = wrapper.vm.$.setupState
    const result = state.transformRequesters({
      items: [{ id: 1, text: 'A' }],
    })
    expect(result[0].id).toBe(0)
    expect(result).toHaveLength(2)
  })

  it('transformRequesters marks archived items as disabled', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    const result = state.transformRequesters({ items: [{ id: 1, text: 'A', archived: true }] })
    expect(result[0].disabled).toBe(true)
  })

  // ── options computed ──
  it('options computed returns empty when keepUnassigned is false', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.options).toEqual([])
  })

  it('options computed returns one unassigned when keepUnassigned is true', () => {
    const wrapper = factory({ keepUnassigned: true })
    const options = wrapper.vm.$.setupState.options
    expect(options).toHaveLength(1)
    expect(options[0].id).toBe(0)
  })

  // ── searchRequesters basic ──
  it('searchRequesters returns when called with no missing ids', async () => {
    const { searchUserByEmailApi } = await import('@modules/users/users-api')
    searchUserByEmailApi.mockResolvedValue({
      items: [{ id: 2, text: 'B' }],
      responseSearchTerm: '',
    })
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.searchTerm = ''
    const res = await state.searchRequesters('')
    expect(searchUserByEmailApi).toHaveBeenCalled()
    expect(res).toBeDefined()
  })

  it('searchRequesters fetches missing ids when modelValue contains them', async () => {
    const { getRequestersApi } = await import('@modules/users/users-api')
    getRequestersApi.mockResolvedValue({ items: [{ id: 5, name: 'M' }] })
    const wrapper = factory({ modelValue: 5 })
    const state = wrapper.vm.$.setupState
    const res = await state.searchRequesters('')
    expect(getRequestersApi).toHaveBeenCalled()
    expect(res.items).toEqual([{ id: 5, name: 'M' }])
  })

  // ── whitespace guard ──
  it.each([' ', '  ', '   ', '\t', ' \t '])(
    'searchRequesters does not hit the backend for whitespace-only term %j',
    async (term) => {
      const { searchUserByEmailApi, getRequestersApi } = await import('@modules/users/users-api')
      const wrapper = factory({ modelValue: 5 })
      const state = wrapper.vm.$.setupState
      vi.clearAllMocks()

      const res = await state.searchRequesters(term)

      expect(searchUserByEmailApi).not.toHaveBeenCalled()
      expect(getRequestersApi).not.toHaveBeenCalled()
      // undefined leaves the currently displayed options untouched
      expect(res).toBeUndefined()
    }
  )

  it('searchRequesters still hits the backend for a real term', async () => {
    const { searchUserByEmailApi } = await import('@modules/users/users-api')
    searchUserByEmailApi.mockResolvedValue({ items: [], responseSearchTerm: 'ab' })
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'ab'

    await state.searchRequesters('ab')

    expect(searchUserByEmailApi).toHaveBeenCalledTimes(1)
    expect(searchUserByEmailApi.mock.calls[0][2]).toBe('ab')
  })

  it('always batches the id lookup so a picker per list row is one request, not one per row', async () => {
    const { getRequestersApi } = await import('@modules/users/users-api')
    getRequestersApi.mockResolvedValue({ items: [{ id: 5, name: 'M' }] })
    const wrapper = factory({ modelValue: 5 })
    const state = wrapper.vm.$.setupState
    await state.searchRequesters('')
    expect(getRequestersApi.mock.calls[0][5]).toBe(true)
  })

  it('merges parent-provided hidden-options-keys (e.g. form-rule driven) with already-selected ids instead of one clobbering the other (regression)', () => {
    const wrapper = factory({ multiple: true, modelValue: [5], hiddenOptionsKeys: [9] })
    const drawer = wrapper.findComponent({ name: 'UserSelectionDrawer' })
    expect(drawer.props('hiddenOptionsKeys')).toEqual(expect.arrayContaining([5, 9]))
    expect(drawer.props('hiddenOptionsKeys')).toHaveLength(2)
  })

  it('searchRequesters accumulates selectedValueOptions across calls instead of overwriting (regression)', async () => {
    const { getRequestersApi } = await import('@modules/users/users-api')
    getRequestersApi
      .mockResolvedValueOnce({ items: [{ id: 5, name: 'M' }] })
      .mockResolvedValueOnce({ items: [{ id: 6, name: 'N' }] })
    const wrapper = factory({ multiple: true, modelValue: [5] })
    const state = wrapper.vm.$.setupState
    await state.searchRequesters('')
    await wrapper.setProps({ modelValue: [5, 6] })
    await state.searchRequesters('')
    const ids = state.selectedValueOptions.map((i) => i.id)
    expect(ids).toEqual(expect.arrayContaining([5, 6]))
    expect(ids).toHaveLength(2)
  })

  it('searchRequesters returns the full accumulated set (not just the newly-fetched slice) so the dropdown can still display previously resolved users (regression)', async () => {
    const { getRequestersApi } = await import('@modules/users/users-api')
    getRequestersApi
      .mockResolvedValueOnce({ items: [{ id: 5, name: 'M' }] })
      .mockResolvedValueOnce({ items: [{ id: 6, name: 'N' }] })
    const wrapper = factory({ multiple: true, modelValue: [5] })
    const state = wrapper.vm.$.setupState
    await state.searchRequesters('')
    await wrapper.setProps({ modelValue: [5, 6] })
    const secondResult = await state.searchRequesters('')
    const returnedIds = secondResult.items.map((i) => i.id)
    expect(returnedIds).toEqual(expect.arrayContaining([5, 6]))
    expect(returnedIds).toHaveLength(2)
  })

  // ── handleAddSelectedItem ──
  it('handleAddSelectedItem emits update:model-value with single value', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    const selectItem = vi.fn()
    state.handleAddSelectedItem(7, [{ id: 7, name: 'X' }], selectItem)
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual([7])
  })

  it('handleAddSelectedItem merges ids in multiple mode', () => {
    const wrapper = factory({ multiple: true, modelValue: [1] })
    const state = wrapper.vm.$.setupState
    state.handleAddSelectedItem(undefined, [{ id: 2 }, { id: 3 }], vi.fn())
    expect(wrapper.emitted('update:model-value')[0]).toEqual([[1, 2, 3]])
  })

  // ── onAdvancedTrigger ──
  it('onAdvancedTrigger calls dropdownRef.hide when available', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    const hideMock = vi.fn()
    state.dropdownRef = { hide: hideMock }
    state.onAdvancedTrigger()
    expect(hideMock).toHaveBeenCalled()
  })

  it('onAdvancedTrigger no-op when dropdownRef is null', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.dropdownRef = null
    expect(() => state.onAdvancedTrigger()).not.toThrow()
  })

  // ── mergedAttrs ──
  it('mergedAttrs includes group-id when groupId prop is provided', () => {
    const wrapper = factory({ groupId: 9 })
    expect(wrapper.vm.$.setupState.mergedAttrs['group-id']).toBe(9)
  })

  it('mergedAttrs omits group-id when no groupId', () => {
    const wrapper = factory()
    expect('group-id' in wrapper.vm.$.setupState.mergedAttrs).toBe(false)
  })
})
