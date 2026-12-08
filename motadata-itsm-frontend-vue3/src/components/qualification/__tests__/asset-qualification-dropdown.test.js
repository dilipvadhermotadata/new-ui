import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const isRtl = vi.hoisted(() => ({ value: false }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl }) }))
vi.mock('@components/DropdownTrigger.vue', () => ({
  default: {
    name: 'DropdownTrigger',
    props: [
      'title',
      'toggle',
      'selectedItem',
      'allowClear',
      'textOnly',
      'disabled',
      'asInput',
      'size',
      'inputClasses',
      'placeholder',
    ],
    emits: ['reset'],
    template: '<div class="dropdown-trigger" />',
  },
}))
vi.mock('@components/tree-picker/multiple-trigger.vue', () => ({
  default: {
    name: 'MultipleTrigger',
    props: ['allowClear', 'selectedItems', 'disabled', 'placeholder', 'options'],
    template: '<div class="multiple-trigger" />',
  },
}))

import AssetQualificationDropdown from '../asset-qualification-dropdown.vue'

// MPopover is not in the global stub set, and both the trigger and the panel live in its
// named slots — without a local stub neither half of this component renders.
const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['placement', 'disabled', 'open'],
    template:
      '<div class="popover"><slot name="trigger" :show="() => {}" /><slot name="content" /></div>',
    methods: { show() {}, hide() {}, toggle() {} },
  },
  // The global MInput stub has no focus(); the open handler calls it on a real timer.
  MInput: {
    name: 'MInput',
    template: '<input class="search-box" />',
    methods: { focus() {} },
  },
  MCheckableTag: {
    name: 'MCheckableTag',
    props: { checked: { type: Boolean, default: false } },
    emits: ['change'],
    template:
      '<button class="tag" :class="{ checked }" @click="$emit(\'change\')"><slot /></button>',
  },
}

const options = [
  { key: 1, id: 1, value: 1, label: 'Option A', groupName: 'property' },
  { key: 2, id: 2, value: 2, label: 'Option B', groupName: 'component' },
]

const mountComp = (props = {}, extra = {}) =>
  mount(AssetQualificationDropdown, {
    props: { options, ...props },
    global: { stubs },
    ...extra,
  })

describe('asset-qualification-dropdown.vue', () => {
  beforeEach(() => {
    isRtl.value = false
  })

  describe('where the panel opens', () => {
    it('drops from the left in a left-to-right layout', () => {
      expect(mountComp().vm.$.setupState.popoverPlacment).toBe('bottomLeft')
    })

    it('mirrors to the right in a right-to-left layout', () => {
      isRtl.value = true
      expect(mountComp().vm.$.setupState.popoverPlacment).toBe('bottomRight')
    })
  })

  describe('the asset type filter tabs', () => {
    it('offers all, property and component for a normal asset', () => {
      expect(mountComp().vm.$.setupState.assetTypeFilters.map((f) => f.value)).toEqual([
        'all',
        'property',
        'component',
      ])
    })

    it('swaps in quantity and allocation for a consumable', () => {
      const wrapper = mountComp({}, { attrs: { 'asset-module-name': 'asset_consumable' } })
      expect(wrapper.vm.$.setupState.assetTypeFilters.map((f) => f.value)).toEqual([
        'all',
        'quantity_details',
        'allocation_detail',
      ])
    })

    it('renders a tag per filter, with all selected to begin with', () => {
      const wrapper = mountComp()
      const tags = wrapper.findAllComponents({ name: 'MCheckableTag' })
      expect(tags).toHaveLength(3)
      expect(tags.map((t) => t.props('checked'))).toEqual([true, false, false])
    })

    it('switches the active filter when a tag is picked', async () => {
      const wrapper = mountComp()
      await wrapper.findAllComponents({ name: 'MCheckableTag' })[1].trigger('click')
      expect(wrapper.vm.$.setupState.currentType.value).toBe('property')
    })

    it('greys out options outside the chosen filter rather than hiding them', async () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.currentType = { name: 'property', value: 'property' }
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.filteredOptions.map((o) => o.disabled)).toEqual([false, true])
    })

    it('disables nothing while the all filter is active', () => {
      expect(
        mountComp().vm.$.setupState.filteredOptions.every((o) => o.disabled === undefined)
      ).toBe(true)
    })

    it('preselects the filter matching the current selection', () => {
      expect(mountComp({ modelValue: 2 }).vm.$.setupState.currentType.value).toBe('component')
    })

    it('stays on all when the selection belongs to no filter', () => {
      const wrapper = mountComp({
        modelValue: 1,
        options: [{ key: 1, id: 1, value: 1, label: 'Option A', groupName: 'other' }],
      })
      expect(wrapper.vm.$.setupState.currentType.value).toBe('all')
    })
  })

  describe('the current selection', () => {
    it.each([
      ['key', { key: 5, label: 'By key' }],
      ['id', { id: 5, label: 'By id' }],
      ['value', { value: 5, label: 'By value' }],
    ])('resolves the selected option by %s', (_field, option) => {
      const wrapper = mountComp({ options: [option], modelValue: 5 })
      expect(wrapper.vm.$.setupState.selectedItem.label).toBe(option.label)
    })

    it('resolves nothing when there is no selection', () => {
      expect(mountComp({ modelValue: undefined }).vm.$.setupState.selectedItem).toBeUndefined()
    })

    it('resolves nothing when the selection is not among the options', () => {
      expect(mountComp({ modelValue: 99 }).vm.$.setupState.selectedItem).toBeUndefined()
    })

    it('titles the trigger with the selected label', () => {
      const wrapper = mountComp({ modelValue: 1 })
      expect(wrapper.findComponent({ name: 'DropdownTrigger' }).props('title')).toBe('Option A')
    })
  })

  describe('choosing an option', () => {
    it('emits the chosen value for v-model', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleChange(2)
      expect(wrapper.emitted('update:model-value')[0]).toEqual([2])
    })

    it('emits the whole option alongside it, so callers can clear dependent state', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleChange(2)
      expect(wrapper.emitted('select')[0][0]).toMatchObject({ id: 2, label: 'Option B' })
    })

    it('emits an undefined option when the value matches nothing', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleChange(99)
      expect(wrapper.emitted('select')[0]).toEqual([undefined])
    })

    it('closes the panel once a choice is made', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleChange(2)
      expect(wrapper.vm.$.setupState.isOpen).toBe(false)
    })

    it('clears the selection when the trigger is reset', () => {
      const wrapper = mountComp({ modelValue: 1, allowClear: true })
      wrapper.findComponent({ name: 'DropdownTrigger' }).vm.$emit('reset')
      expect(wrapper.emitted('update:model-value')[0]).toEqual([undefined])
    })
  })

  describe('searching', () => {
    it('narrows the options to a case-insensitive label match', async () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.searchTerm = 'option a'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.filteredOptions.map((o) => o.label)).toEqual(['Option A'])
    })

    it('restores the full list when the search is cleared', async () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.searchTerm = 'Option A'
      await wrapper.vm.$nextTick()
      state.searchTerm = ''
      await wrapper.vm.$nextTick()
      expect(state.filteredOptions).toHaveLength(2)
    })

    it('narrows to nothing when nothing matches', async () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.searchTerm = 'zzz'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.filteredOptions).toEqual([])
    })

    it('survives options that carry no label', async () => {
      const wrapper = mountComp({ options: [{ id: 1 }] })
      wrapper.vm.$.setupState.searchTerm = 'a'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.filteredOptions).toEqual([])
    })

    it('offers the search box by default and hides it on request', () => {
      expect(mountComp().findComponent({ name: 'MInput' }).exists()).toBe(true)
      expect(mountComp({ searchable: false }).findComponent({ name: 'MInput' }).exists()).toBe(
        false
      )
    })
  })

  describe('the option list', () => {
    it('hands only the enabled options to the list', async () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.currentType = { name: 'property', value: 'property' }
      await wrapper.vm.$nextTick()
      const list = wrapper.findComponent({ name: 'DropdownItemList' })
      expect(list.props('options').map((o) => o.label)).toEqual(['Option A'])
    })

    it('passes the current selection down so the list can tick it', () => {
      expect(
        mountComp({ modelValue: 1 }).findComponent({ name: 'DropdownItemList' }).props('modelValue')
      ).toBe(1)
    })

    it('replaces the options when the caller supplies a new set', async () => {
      const wrapper = mountComp()
      await wrapper.setProps({ options: [{ id: 9, label: 'Fresh' }] })
      expect(wrapper.vm.$.setupState.filteredOptions.map((o) => o.label)).toEqual(['Fresh'])
    })
  })

  // `multiple` is a local ref that nothing ever sets, and handleChange branches on
  // `props.multiple`, which is not a declared prop at all - so the multi-select trigger
  // and the array branch are both unreachable. Pinned as-is.
  it('always renders the single-select trigger, never the multiple one', () => {
    const wrapper = mountComp({ multiple: true })
    expect(wrapper.findComponent({ name: 'DropdownTrigger' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MultipleTrigger' }).exists()).toBe(false)
  })

  describe('imperative control', () => {
    it('exposes show, hide and toggle for parents that drive it', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.show).toBeTypeOf('function')
      expect(wrapper.vm.hide).toBeTypeOf('function')
      expect(wrapper.vm.toggle).toBeTypeOf('function')
    })

    it('opens on show and closes on hide', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.handleShow()
      expect(state.isOpen).toBe(true)
      state.handleHide()
      expect(state.isOpen).toBe(false)
    })

    it('routes the popover open state through the same handlers', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.handleVisibilityChange(true)
      expect(state.isOpen).toBe(true)
      state.handleVisibilityChange(false)
      expect(state.isOpen).toBe(false)
    })

    it('clears any stale search term when it opens', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.searchTerm = 'stale'
      state.handleShow()
      expect(state.searchTerm).toBe('')
    })

    it('leaves a disabled dropdown alone', () => {
      const wrapper = mountComp({ disabled: true })
      const state = wrapper.vm.$.setupState
      state.searchTerm = 'stale'
      state.handleShow()
      expect(state.searchTerm).toBe('stale')
    })
  })

  it('forwards stray listeners on, but keeps change and selected to itself', () => {
    const onFocus = vi.fn()
    const wrapper = mountComp({}, { attrs: { onFocus, change: 'x', selected: 'y' } })
    const listeners = wrapper.vm.$.setupState.listeners
    expect(listeners.onFocus).toBe(onFocus)
    expect('change' in listeners).toBe(false)
    expect('selected' in listeners).toBe(false)
  })
})
