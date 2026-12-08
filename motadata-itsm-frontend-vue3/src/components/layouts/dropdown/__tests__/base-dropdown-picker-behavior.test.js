import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

vi.mock('mousetrap', () => ({ default: { bind: vi.fn(), unbind: vi.fn(), reset: vi.fn() } }))
vi.mock('@/utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))
vi.mock('@/state/auth', () => ({ useAuthComputed: () => ({ isRtl: { value: false } }) }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import emitter from '@/utils/emitter'
import DropdownPicker from '../_base-dropdown_picker.vue'

const Popover = defineComponent({
  name: 'MPopover',
  props: ['open', 'placement', 'disabled'],
  setup(_, { slots }) {
    return () => h('div', { class: 'popover' }, [slots.trigger?.(), slots.content?.()])
  },
})
const Input = defineComponent({
  name: 'MInput',
  props: ['modelValue'],
  emits: ['update:modelValue', 'update'],
  setup(props, { emit, slots }) {
    return () =>
      h('div', [
        h('input', {
          class: 'search',
          value: props.modelValue,
          onInput: (e) => emit('update:modelValue', e.target.value),
        }),
        slots.suffix?.(),
        slots.addonAfter?.(),
      ])
  },
})
const Trigger = defineComponent({
  name: 'DropdownTrigger',
  props: ['selectedItem', 'disabled', 'toggle', 'placeholder'],
  emits: ['reset'],
  setup: () => () => h('div', { class: 'single-trigger' }),
})
const MultiTrigger = defineComponent({
  name: 'MultipleTrigger',
  props: ['selectedItems', 'disabled', 'toggle', 'placeholder'],
  emits: ['change'],
  setup: () => () => h('div', { class: 'multi-trigger' }),
})
const Checkbox = defineComponent({
  name: 'MCheckbox',
  props: ['checked'],
  emits: ['change'],
  setup:
    (props, { slots }) =>
    () =>
      h('label', { class: 'checkbox' }, slots.default?.()),
})
const Pass = (name) =>
  defineComponent({
    name,
    setup:
      (_, { slots }) =>
      () =>
        h('div', { class: name }, slots.default?.()),
  })

const stubs = {
  MPopover: Popover,
  MInput: Input,
  DropdownTrigger: Trigger,
  MultipleTrigger: MultiTrigger,
  MCheckbox: Checkbox,
  MMenu: Pass('MMenu'),
  MMenuItem: Pass('MMenuItem'),
  FlotoScrollView: Pass('FlotoScrollView'),
  FlotoNoData: { name: 'FlotoNoData', template: '<div class="no-data" />' },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i class="icon" :data-name="name" />' },
  MTooltip: Pass('MTooltip'),
  MDivider: true,
  FlotoDot: true,
  DynamicScroller: defineComponent({
    name: 'DynamicScroller',
    props: ['items'],
    setup:
      (props, { slots }) =>
      () =>
        h(
          'div',
          { class: 'DynamicScroller' },
          props.items.map((item, index) => slots.default({ item, index, active: true }))
        ),
  }),
  DynamicScrollerItem: Pass('DynamicScrollerItem'),
}

const opts = [
  { key: 1, text: 'Alpha' },
  { key: 2, text: 'Beta' },
  { key: 3, text: 'Gamma' },
]

const mountPicker = (props = {}, attrs = {}, slots = {}) =>
  shallowMount(DropdownPicker, {
    props: { options: opts, ...props },
    attrs,
    slots,
    global: { stubs },
    attachTo: document.body,
  })

const labels = (w) => w.findAll('.dropdown-item').map((n) => n.text())
const last = (w, ev) => w.emitted(ev)?.at(-1)

describe('_base-dropdown_picker behavior', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('requestAnimationFrame', (cb) => cb())
  })
  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe('option list', () => {
    it.each([
      ['hiddenOptionsKeys', { hiddenOptionsKeys: [2] }, ['Alpha', 'Gamma']],
      ['visibleOptionsKeys', { visibleOptionsKeys: [2, 3] }, ['Beta', 'Gamma']],
      ['filterData', { filterData: { key: 'group', value: 'a' } }, ['Alpha']],
      ['mandatorySelection drops 0', { mandatorySelection: true }, ['Alpha', 'Beta', 'Gamma']],
    ])('%s', (_n, props, expected) => {
      const options = [
        { key: 0, text: 'None' },
        { key: 1, text: 'Alpha', group: 'a' },
        { key: 2, text: 'Beta', group: 'b' },
        { key: 3, text: 'Gamma', group: 'b' },
      ]
      const all = props.mandatorySelection ? options : options.slice(1)
      wrapper = mountPicker({ ...props, options: all })
      expect(labels(wrapper)).toEqual(expected)
    })

    it('omits archived options and shows no-data when none remain', () => {
      wrapper = mountPicker({ options: [{ key: 1, text: 'Old', archived: true }] })
      expect(labels(wrapper)).toEqual([])
      expect(wrapper.find('.no-data').exists()).toBe(true)
    })

    it('hides the no-data placeholder when showNoData is false', () => {
      wrapper = mountPicker({ options: [], showNoData: false })
      expect(wrapper.find('.no-data').exists()).toBe(false)
    })

    it('prefixes additional-options attr', () => {
      wrapper = mountPicker({}, { 'additional-options': [{ key: 0, text: 'Unassigned' }] })
      expect(labels(wrapper)[0]).toBe('Unassigned')
    })

    it.each([[false], [true]])('multiple with keepUnassigned=%s', (keep) => {
      wrapper = mountPicker({
        multiple: true,
        keepUnassigned: keep,
        options: [
          { key: 1, text: 'Alpha' },
          { key: 0, text: 'Zero' },
          { key: 3, text: 'Gamma' },
        ],
      })
      expect(labels(wrapper).includes('Zero')).toBe(keep)
    })

    it('multiple hides already-selected options from the menu list', () => {
      wrapper = mountPicker({ multiple: true, modelValue: [1] })
      expect(labels(wrapper)).toEqual(['Beta', 'Gamma'])
    })

    it('showCheckbox keeps selected options visible and offers select all', () => {
      wrapper = mountPicker({ multiple: true, showCheckbox: true, modelValue: [1] })
      expect(labels(wrapper)).toEqual(['Alpha', 'Beta', 'Gamma'])
      expect(wrapper.text()).toContain('select_all')
    })
  })

  describe('selection', () => {
    it('single select emits value, selected item and blur, then hides', async () => {
      wrapper = mountPicker()
      wrapper.vm.$.exposed.show()
      await nextTick()
      await wrapper.findAll('.dropdown-item')[1].trigger('click')
      expect(last(wrapper, 'update:modelValue')).toEqual([2])
      expect(last(wrapper, 'selected')[0]).toMatchObject({ text: 'Beta' })
      expect(wrapper.emitted('blur')).toBeTruthy()
      expect(wrapper.emitted('hide')).toBeTruthy()
    })

    it('multiple select toggles values on and off', async () => {
      wrapper = mountPicker({ multiple: true, modelValue: [1] })
      await wrapper.findAll('.dropdown-item')[0].trigger('click')
      expect(last(wrapper, 'update:modelValue')).toEqual([[1, 2]])
      await wrapper.setProps({ modelValue: [1, 2] })
      wrapper.findComponent({ name: 'MultipleTrigger' }).vm.$emit('change', [1])
      expect(last(wrapper, 'update:modelValue')).toEqual([[1]])
    })

    it('toggling an already selected value removes it (checkbox mode)', async () => {
      wrapper = mountPicker({ multiple: true, showCheckbox: true, modelValue: [1, 2] })
      await wrapper.findAll('.dropdown-item')[0].trigger('click')
      expect(last(wrapper, 'update:modelValue')).toEqual([[2]])
    })

    it.each([['none'], [-1], [undefined]])(
      'trigger reset emits unassignedValue %s',
      (unassigned) => {
        wrapper = mountPicker({ unassignedValue: unassigned, modelValue: 1 })
        wrapper.findComponent({ name: 'DropdownTrigger' }).vm.$emit('reset')
        expect(last(wrapper, 'update:modelValue')).toEqual([unassigned])
      }
    )

    it('select all selects every visible option, and clears when all selected', async () => {
      wrapper = mountPicker({ multiple: true, showCheckbox: true, modelValue: [] })
      wrapper.findAllComponents({ name: 'MCheckbox' })[0].vm.$emit('change')
      expect(last(wrapper, 'update:modelValue')).toEqual([[1, 2, 3]])
      await wrapper.setProps({ modelValue: [1, 2, 3] })
      wrapper.findAllComponents({ name: 'MCheckbox' })[0].vm.$emit('change')
      expect(last(wrapper, 'update:modelValue')).toEqual([[]])
    })

    it('multiple mode shows a selected-items strip only without checkboxes', () => {
      wrapper = mountPicker({ multiple: true, modelValue: [1] })
      expect(wrapper.text()).toContain('selected_item')
      wrapper.unmount()
      wrapper = mountPicker({ multiple: true, modelValue: [1], showCheckbox: true })
      expect(wrapper.text()).not.toContain('selected_item')
    })

    it('passes the selected option to the single trigger', () => {
      wrapper = mountPicker({ modelValue: 2 })
      expect(
        wrapper.findComponent({ name: 'DropdownTrigger' }).props('selectedItem')
      ).toMatchObject({
        text: 'Beta',
      })
    })
  })

  describe('local search', () => {
    it('filters case-insensitively and emits search-term', async () => {
      wrapper = mountPicker({ searchable: true })
      await wrapper.find('input.search').setValue('GAM')
      expect(labels(wrapper)).toEqual(['Gamma'])
      expect(last(wrapper, 'search-term')).toEqual(['GAM'])
    })

    it('shows no-data when nothing matches', async () => {
      wrapper = mountPicker({ searchable: true })
      await wrapper.find('input.search').setValue('zzz')
      expect(wrapper.find('.no-data').exists()).toBe(true)
    })

    it('clears the query after a single selection', async () => {
      wrapper = mountPicker({ searchable: true })
      await wrapper.find('input.search').setValue('bet')
      await wrapper.find('.dropdown-item').trigger('click')
      await nextTick()
      expect(last(wrapper, 'search-term')).toEqual([''])
    })

    it('renders no search box when not searchable', () => {
      wrapper = mountPicker()
      expect(wrapper.find('input.search').exists()).toBe(false)
    })

    it('shows the advanced-search slot only when advancedSearchable', () => {
      wrapper = mountPicker(
        { searchable: true, advancedSearchable: true },
        {},
        { 'advanced-search': '<b class="adv">adv</b>' }
      )
      expect(wrapper.find('.adv').exists()).toBe(true)
      wrapper.unmount()
      wrapper = mountPicker(
        { searchable: true },
        {},
        { 'advanced-search': '<b class="adv">adv</b>' }
      )
      expect(wrapper.find('.adv').exists()).toBe(false)
    })
  })

  describe('remote search (searchFn)', () => {
    beforeEach(() => vi.useFakeTimers())

    it('calls searchFn with the query and current selection, shows results with transform', async () => {
      const searchFn = vi.fn().mockResolvedValue([
        { id: 2, name: 'Beta' },
        { id: 9, name: 'Remote' },
      ])
      const transformOptionsFn = vi.fn((d) => d.map((x) => ({ ...x, name: x.name + '!' })))
      wrapper = mountPicker({ searchFn, transformOptionsFn, modelValue: 2 })
      await flushPromises()
      searchFn.mockClear()
      await wrapper.find('input.search').setValue('rem')
      vi.advanceTimersByTime(800)
      await flushPromises()
      expect(searchFn).toHaveBeenLastCalledWith('rem', [expect.objectContaining({ name: 'Beta!' })])
      expect(labels(wrapper)).toEqual(['Remote!'])
    })

    it('prefixes additional-options to remote results', async () => {
      const searchFn = vi.fn().mockResolvedValue([{ id: 9, name: 'Remote' }])
      wrapper = mountPicker(
        { searchFn, immediateSearch: true },
        { 'additional-options': [{ key: 0, name: 'Unassigned' }] }
      )
      await flushPromises()
      expect(labels(wrapper)).toEqual(['Unassigned', 'Remote'])
    })

    it('skips the request while the query is shorter than searchTermMinLength', async () => {
      const searchFn = vi.fn().mockResolvedValue([])
      wrapper = mountPicker({ searchFn, searchTermMinLength: 3 })
      await wrapper.find('input.search').setValue('ab')
      await flushPromises()
      expect(searchFn).not.toHaveBeenCalled()
    })

    it('searches on mount with immediateSearch and keeps old options when result is empty', async () => {
      const searchFn = vi.fn().mockResolvedValue(undefined)
      wrapper = mountPicker({ searchFn, immediateSearch: true })
      await flushPromises()
      expect(searchFn).toHaveBeenCalledWith('', [])
      expect(labels(wrapper)).toEqual(['Alpha', 'Beta', 'Gamma'])
    })

    it('resolves the selected item on mount and emits selected', async () => {
      const searchFn = vi.fn().mockResolvedValue([{ id: 7, name: 'Seven' }])
      wrapper = mountPicker({ searchFn, modelValue: 7 })
      await flushPromises()
      expect(last(wrapper, 'selected')[0]).toMatchObject({ name: 'Seven' })
    })

    it('emits selected for every id in multiple mode on mount', async () => {
      const searchFn = vi.fn().mockResolvedValue([
        { id: 7, name: 'Seven' },
        { id: 8, name: 'Eight' },
      ])
      wrapper = mountPicker({ searchFn, multiple: true, modelValue: [7, 8] })
      await flushPromises()
      expect(last(wrapper, 'selected')[0].map((o) => o.name)).toEqual(['Seven', 'Eight'])
    })

    it('hides local options that do not match but keeps server-only results', async () => {
      const searchFn = vi.fn().mockResolvedValue([
        { key: 1, text: 'Alpha' },
        { key: 2, text: 'Beta' },
        { key: 50, text: 'Server hit' },
      ])
      wrapper = mountPicker({ searchFn, immediateSearch: true })
      await flushPromises()
      await wrapper.find('input.search').setValue('alp')
      await flushPromises()
      expect(labels(wrapper)).toEqual(['Alpha', 'Server hit'])
    })

    it('re-searches when modelValue changes to a resolvable value, not when cleared', async () => {
      const searchFn = vi.fn().mockResolvedValue([])
      wrapper = mountPicker({ searchFn })
      await flushPromises()
      searchFn.mockClear()
      await wrapper.setProps({ modelValue: [] })
      vi.advanceTimersByTime(1000)
      expect(searchFn).not.toHaveBeenCalled()
      await wrapper.setProps({ modelValue: 3 })
      vi.advanceTimersByTime(1000)
      expect(searchFn).toHaveBeenCalled()
    })

    it('shows a spinner while loading and a search icon afterwards', async () => {
      let resolve
      const searchFn = vi.fn(() => new Promise((r) => (resolve = r)))
      wrapper = mountPicker({ searchFn, immediateSearch: true })
      await nextTick()
      expect(wrapper.find('i[data-name="spinner-third"]').exists()).toBe(true)
      resolve([])
      await flushPromises()
      expect(wrapper.find('i[data-name="search"]').exists()).toBe(true)
    })
  })

  describe('open/close', () => {
    it('show emits show and exposes the open state to the trigger slot', async () => {
      const trigger = vi.fn(() => 'x')
      wrapper = mountPicker({}, {}, { trigger })
      wrapper.vm.$.exposed.show()
      await nextTick()
      expect(wrapper.emitted('show')).toBeTruthy()
      expect(trigger.mock.calls.at(-1)[0].isOpen).toBe(true)
    })

    it('does not open when disabled', async () => {
      wrapper = mountPicker({ disabled: true })
      wrapper.vm.$.exposed.show()
      expect(wrapper.emitted('show')).toBeFalsy()
    })

    it('trigger toggle opens then closes', async () => {
      let toggle
      wrapper = mountPicker({}, {}, { trigger: (p) => ((toggle = p.toggle), 'x') })
      toggle()
      toggle()
      expect(wrapper.emitted('show')).toHaveLength(1)
      expect(wrapper.emitted('hide')).toHaveLength(1)
    })

    it('popover visibility drives show and hide', async () => {
      wrapper = mountPicker()
      const pop = wrapper.findComponent({ name: 'MPopover' })
      pop.vm.$emit('update:open', true)
      await nextTick()
      expect(pop.props('open')).toBe(true)
      pop.vm.$emit('update:open', false)
      await nextTick()
      expect(pop.props('open')).toBe(false)
    })

    it('restores focus to the previously focused element on hide', async () => {
      const btn = document.createElement('button')
      document.body.appendChild(btn)
      btn.focus()
      wrapper = mountPicker()
      wrapper.vm.$.exposed.show()
      const other = document.createElement('button')
      document.body.appendChild(other)
      other.focus()
      wrapper.vm.$.exposed.hide()
      expect(document.activeElement).toBe(btn)
      btn.remove()
      other.remove()
    })

    it('does not restore focus when focusEventBrodcast is set', () => {
      const btn = document.createElement('button')
      document.body.appendChild(btn)
      btn.focus()
      wrapper = mountPicker({ focusEventBrodcast: true })
      wrapper.vm.$.exposed.show()
      const other = document.createElement('button')
      document.body.appendChild(other)
      other.focus()
      wrapper.vm.$.exposed.hide()
      expect(document.activeElement).toBe(other)
      btn.remove()
      other.remove()
    })
  })

  describe('focus broadcast', () => {
    it('announces open and close with the element id', () => {
      wrapper = mountPicker({ focusEventBrodcast: true }, { id: 'pick' })
      wrapper.vm.$.exposed.show()
      wrapper.vm.$.exposed.hide()
      expect(emitter.emit).toHaveBeenCalledWith('app:single:dropdown:open', 'pick')
      expect(emitter.emit).toHaveBeenCalledWith('app:single:dropdown:close', 'pick')
    })

    it('does not announce without an id', () => {
      wrapper = mountPicker({ focusEventBrodcast: true })
      wrapper.vm.$.exposed.show()
      expect(emitter.emit).not.toHaveBeenCalled()
    })

    it('opens on its own id and closes on others via the broadcast channel', async () => {
      wrapper = mountPicker({ focusEventBrodcast: true }, { id: 'pick' })
      const open = emitter.on.mock.calls.find((c) => c[0] === 'app:popover:broadcast:open')[1]
      const close = emitter.on.mock.calls.find((c) => c[0] === 'app:popover:broadcast:close')[1]
      open('pick')
      expect(wrapper.emitted('show')).toHaveLength(1)
      open('other')
      expect(wrapper.emitted('hide')).toHaveLength(1)
      close('other')
      expect(wrapper.emitted('hide')).toHaveLength(1)
      close('pick')
      expect(wrapper.emitted('hide')).toHaveLength(2)
    })

    it('unsubscribes on unmount', () => {
      wrapper = mountPicker({ focusEventBrodcast: true }, { id: 'pick' })
      wrapper.unmount()
      wrapper = null
      expect(emitter.off).toHaveBeenCalledWith('app:popover:broadcast:open', expect.any(Function))
      expect(emitter.off).toHaveBeenCalledWith('app:popover:broadcast:close', expect.any(Function))
    })
  })

  describe('keyboard navigation', () => {
    const press = (key) =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

    it('ArrowDown/ArrowUp move the active index with wraparound and emit it', async () => {
      wrapper = mountPicker()
      wrapper.vm.$.exposed.show()
      await nextTick()
      press('ArrowDown')
      expect(last(wrapper, 'active-item-index-change')).toEqual([1])
      press('ArrowUp')
      press('ArrowUp')
      expect(last(wrapper, 'active-item-index-change')).toEqual([2])
    })

    it('starts on the currently selected option', async () => {
      wrapper = mountPicker({ modelValue: 3 })
      wrapper.vm.$.exposed.show()
      await nextTick()
      expect(last(wrapper, 'active-item-index-change')).toEqual([2])
    })

    it('Enter selects the active option', async () => {
      wrapper = mountPicker()
      wrapper.vm.$.exposed.show()
      await nextTick()
      press('ArrowDown')
      press('Enter')
      expect(last(wrapper, 'update:modelValue')).toEqual([2])
    })

    it('Enter ignores a disabled active option', async () => {
      wrapper = mountPicker({
        options: [
          { key: 1, text: 'Locked', disabled: true },
          { key: 2, text: 'Open' },
        ],
      })
      wrapper.vm.$.exposed.show()
      await nextTick()
      press('Enter')
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('ignores other keys', async () => {
      wrapper = mountPicker()
      wrapper.vm.$.exposed.show()
      await nextTick()
      const before = wrapper.emitted('active-item-index-change').length
      press('a')
      expect(wrapper.emitted('active-item-index-change')).toHaveLength(before)
    })

    it('stops listening after hide', async () => {
      wrapper = mountPicker()
      wrapper.vm.$.exposed.show()
      await nextTick()
      wrapper.vm.$.exposed.hide()
      press('Enter')
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('avoidKeyboardNavigation never binds keys', async () => {
      wrapper = mountPicker({ avoidKeyboardNavigation: true })
      wrapper.vm.$.exposed.show()
      await nextTick()
      press('Enter')
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
      expect(wrapper.emitted('active-item-index-change')).toBeFalsy()
    })
  })

  describe('validateArchivedValue', () => {
    it('falls back to the default option when the stored value is archived/missing', async () => {
      wrapper = mountPicker({
        validateArchivedValue: true,
        modelValue: 99,
        options: [
          { key: 1, text: 'A' },
          { key: 2, text: 'B', default: true },
        ],
      })
      await flushPromises()
      expect(last(wrapper, 'update:modelValue')).toEqual([2])
      expect(wrapper.emitted('blur')).toBeTruthy()
    })

    it('falls back to unassignedValue when no default exists', async () => {
      wrapper = mountPicker({ validateArchivedValue: true, modelValue: 99, unassignedValue: -1 })
      await flushPromises()
      expect(last(wrapper, 'update:modelValue')).toEqual([-1])
    })

    it('keeps a value that exists in the raw options', async () => {
      wrapper = mountPicker({ validateArchivedValue: true, modelValue: 1, hiddenOptionsKeys: [1] })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('replaces a value whose option is flagged archived', async () => {
      wrapper = mountPicker({
        validateArchivedValue: true,
        modelValue: 1,
        options: [
          { key: 1, text: 'A', archived: true },
          { key: 2, text: 'B', default: true },
        ],
      })
      await flushPromises()
      expect(last(wrapper, 'update:modelValue')).toEqual([2])
    })

    it('is inactive for multiple selects', async () => {
      wrapper = mountPicker({ validateArchivedValue: true, multiple: true, modelValue: [99] })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })
  })

  describe('rendering variants', () => {
    it('renders the multiple trigger in multiple mode and the single trigger otherwise', () => {
      wrapper = mountPicker({ multiple: true })
      expect(wrapper.find('.multi-trigger').exists()).toBe(true)
      expect(wrapper.find('.single-trigger').exists()).toBe(false)
      wrapper.unmount()
      wrapper = mountPicker()
      expect(wrapper.find('.single-trigger').exists()).toBe(true)
    })

    it('uses the placeholder prop, else the i18n default', () => {
      wrapper = mountPicker({ placeholder: 'Pick one' })
      expect(wrapper.findComponent({ name: 'DropdownTrigger' }).props('placeholder')).toBe(
        'Pick one'
      )
      wrapper.unmount()
      wrapper = mountPicker()
      expect(wrapper.findComponent({ name: 'DropdownTrigger' }).props('placeholder')).toBe('select')
    })

    it('large data sets use the virtual scroller and omit disabled items', () => {
      wrapper = mountPicker({
        isLargeDataSet: true,
        options: [
          { key: 1, text: 'A' },
          { key: 2, text: 'B', disabled: true },
        ],
      })
      expect(wrapper.find('.DynamicScroller').exists()).toBe(true)
      expect(wrapper.find('.FlotoScrollView').exists()).toBe(false)
    })

    it('renders checkboxes per row in showCheckbox mode', () => {
      wrapper = mountPicker({ showCheckbox: true, multiple: true })
      expect(wrapper.findAll('.dropdown-item .checkbox').length).toBe(3)
    })

    it('marks the selected single option with a check icon', () => {
      wrapper = mountPicker({ modelValue: 2 })
      expect(wrapper.findAll('.dropdown-item i[data-name="check"]')).toHaveLength(1)
    })

    it('dispatches a window resize when options change', async () => {
      const spy = vi.fn()
      window.addEventListener('resize', spy)
      wrapper = mountPicker()
      await wrapper.setProps({ options: [{ key: 5, text: 'New' }] })
      expect(spy).toHaveBeenCalled()
      window.removeEventListener('resize', spy)
    })

    it('exposes dummyChange emitting an empty change', () => {
      wrapper = mountPicker()
      wrapper.vm.$.exposed.dummyChange()
      expect(wrapper.emitted('change')).toEqual([['']])
    })
  })
})
