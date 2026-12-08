/**
 * Test type: Component
 * Covers: components/search/_base-search-selector.vue — real mount: select, pin, delete, emits
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive, defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const ctl = vi.hoisted(() => ({
  state: null,
  methods: {},
  pinned: undefined,
  prefs: { updateModulePreference: null },
  hide: null,
}))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({
    requestSearches: () => ctl.state.searches,
    requestSelectedSearch: () => ctl.state.selected,
    requestLoading: () => ctl.state.loading,
  }),
  usePageMethods: () => ctl.methods,
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ defaultSearchId: () => ctl.pinned }),
  usePreferenceMethods: () => ctl.prefs,
}))

import SearchSelector from '../_base-search-selector.vue'

const DropdownStub = defineComponent({
  name: 'FlotoScrollDropdown',
  props: ['options', 'modelValue', 'disabled'],
  emits: ['update:modelValue', 'show', 'hide', 'update:open'],
  setup(props, { slots, expose, emit }) {
    expose({ hide: (...a) => ctl.hide(...a) })
    return () =>
      h('div', [
        slots.trigger?.({ toggle: () => emit('show') }),
        slots['before-menu']?.(),
        ...(props.options || []).map((item) =>
          h(
            'div',
            { class: 'row', 'data-id': item.id },
            slots['menu-item']?.({
              item,
              selectItem: (i) => emit('update:modelValue', i.key),
            })
          )
        ),
      ])
  },
})
const ModalStub = defineComponent({
  name: 'FlotoConfirmModal',
  props: ['open'],
  emits: ['cancel', 'confirm'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', [slots.icon?.(), slots.message?.()]),
})

let wrappers = []
let errors = []

const searches = () => [
  { id: 1, name: 'Open', canDelete: false },
  { id: 2, name: 'Closed', canDelete: true },
  { id: 3, name: 'Archive me', systemName: 'archive_all', canDelete: true },
]

const mountIt = (props = {}) => {
  const w = mount(SearchSelector, {
    props: { moduleName: 'request', ...props },
    global: {
      stubs: { FlotoScrollDropdown: DropdownStub, FlotoConfirmModal: ModalStub },
      config: { errorHandler: (e) => errors.push(e) },
    },
  })
  wrappers.push(w)
  return w
}
const dd = (w) => w.findComponent({ name: 'FlotoScrollDropdown' })
const modal = (w) => w.findComponent({ name: 'FlotoConfirmModal' })

beforeEach(() => {
  errors = []
  ctl.state = reactive({
    searches: searches(),
    selected: { id: 2, name: 'Closed' },
    loading: false,
  })
  ctl.methods = { requestSelectSearch: vi.fn(), requestRemoveSearch: vi.fn().mockResolvedValue() }
  ctl.pinned = undefined
  ctl.prefs = { updateModulePreference: vi.fn().mockResolvedValue({}) }
  ctl.hide = vi.fn()
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  expect(errors).toEqual([])
})

describe('selection and emits', () => {
  it('shows the selected search name and emits it once on mount', async () => {
    const w = mountIt()
    await flushPromises()
    expect(w.find('[role="button"]').text()).toContain('Closed')
    expect(w.emitted('change')).toEqual([[expect.objectContaining({ id: 2 })]])
    expect(dd(w).props('modelValue')).toBe(2)
  })

  it('persists a picked search through the store and clears the query', async () => {
    const w = mountIt()
    dd(w).vm.$emit('update:modelValue', 1)
    await flushPromises()
    expect(ctl.methods.requestSelectSearch).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
  })

  it('emits the picked search directly when persistSearch is off', async () => {
    const w = mountIt({ persistSearch: false })
    await flushPromises()
    dd(w).vm.$emit('update:modelValue', 1)
    await flushPromises()
    expect(ctl.methods.requestSelectSearch).not.toHaveBeenCalled()
    expect(w.emitted('change').at(-1)[0]).toMatchObject({ id: 1 })
  })

  it('emits directly when the module has no select method', async () => {
    ctl.methods = {}
    const w = mountIt()
    await flushPromises()
    dd(w).vm.$emit('update:modelValue', 1)
    await flushPromises()
    expect(w.emitted('change').at(-1)[0]).toMatchObject({ id: 1 })
  })

  it('does not re-emit the same search id', async () => {
    const w = mountIt({ persistSearch: false })
    await flushPromises()
    const before = w.emitted('change').length
    dd(w).vm.$emit('update:modelValue', 2)
    await flushPromises()
    expect(w.emitted('change')).toHaveLength(before)
  })

  it('emits the new selection when the store selection changes', async () => {
    const w = mountIt()
    await flushPromises()
    ctl.state.selected = { id: 1, name: 'Open' }
    await flushPromises()
    expect(w.emitted('change').at(-1)[0]).toMatchObject({ id: 1 })
  })

  it('emits the first available search when availableSearches changes', async () => {
    ctl.state.searches = []
    const w = mountIt({ availableSearches: [] })
    await flushPromises()
    await w.setProps({ availableSearches: [{ id: 9, name: 'Custom' }] })
    await flushPromises()
    expect(w.emitted('change').at(-1)[0]).toMatchObject({ id: 9 })
  })

  it('waits for loading to finish before the first emit', async () => {
    ctl.state.loading = true
    const w = mountIt()
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
    ctl.state.loading = false
    await flushPromises()
    expect(w.emitted('change')).toHaveLength(1)
  })

  it('emits when options first appear without a loading flag', async () => {
    ctl.state.searches = []
    ctl.state.selected = undefined
    const w = mountIt()
    await flushPromises()
    ctl.state.searches = searches()
    await flushPromises()
    expect(w.emitted('change').at(-1)[0]).toMatchObject({ id: 1 })
  })
})

describe('option filtering', () => {
  it('hides archive and spam searches when excluded', () => {
    ctl.state.searches.push(
      { id: 4, name: 'Spam', systemName: 'spam' },
      { id: 5, name: 'Watched', systemName: 'requests watched by me' }
    )
    const w = mountIt({ excludeArchivedSpamQual: true })
    expect(
      dd(w)
        .props('options')
        .map((o) => o.id)
    ).toEqual([1, 2])
  })

  it('applies filterFn', () => {
    const w = mountIt({ filterFn: (s) => s.id === 1 })
    expect(
      dd(w)
        .props('options')
        .map((o) => o.id)
    ).toEqual([1])
  })

  it('filters by the search box text', async () => {
    const w = mountIt()
    w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'clo')
    await flushPromises()
    expect(
      dd(w)
        .props('options')
        .map((o) => o.id)
    ).toEqual([2])
    dd(w).vm.$emit('show')
    await flushPromises()
    expect(dd(w).props('options')).toHaveLength(3)
  })

  it('resets the query on dropdown hide', async () => {
    const w = mountIt()
    w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'clo')
    await flushPromises()
    dd(w).vm.$emit('hide')
    await flushPromises()
    expect(dd(w).props('options')).toHaveLength(3)
  })
})

describe('pin', () => {
  const pinIcons = (w) => w.findAll('.row span.cursor-pointer')

  it('pins a search, then selects it and hides the menu', async () => {
    const w = mountIt()
    await flushPromises()
    await w.find('.row[data-id="1"] span.cursor-pointer').trigger('click')
    await flushPromises()
    expect(ctl.prefs.updateModulePreference).toHaveBeenCalledWith({
      moduleName: 'request',
      defaultSearchId: 1,
    })
    expect(ctl.methods.requestSelectSearch).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    expect(ctl.hide).toHaveBeenCalled()
  })

  it('hides pin and delete controls on the already pinned search', async () => {
    ctl.pinned = 2
    const w = mountIt()
    expect(w.find('.row[data-id="2"] span.cursor-pointer').exists()).toBe(false)
    expect(w.find('.row[data-id="1"] span.cursor-pointer').exists()).toBe(true)
  })

  it('offers no pin or delete when allowPin is off', () => {
    const w = mountIt({ allowPin: false })
    expect(pinIcons(w)).toHaveLength(0)
  })

  it('still hides the menu when saving the preference fails', async () => {
    ctl.prefs.updateModulePreference.mockRejectedValue(new Error('x'))
    const w = mountIt()
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    await w.find('.row[data-id="1"] span.cursor-pointer').trigger('click')
    await flushPromises()
    process.off('unhandledRejection', unhandled)
    // Vue routes the rejected handler promise to the error handler
    expect(errors).toHaveLength(1)
    errors = []
    expect(ctl.hide).toHaveBeenCalled()
    expect(ctl.methods.requestSelectSearch).not.toHaveBeenCalled()
  })

  it('unpins through the exposed handler without selecting', async () => {
    ctl.pinned = 1
    const w = mountIt()
    await w.vm.$.setupState.handlePinSearch({ id: 1 })
    expect(ctl.prefs.updateModulePreference).toHaveBeenCalledWith({
      moduleName: 'request',
      defaultSearchId: null,
    })
    expect(ctl.methods.requestSelectSearch).not.toHaveBeenCalled()
  })
})

describe('delete', () => {
  const openDelete = async (w, id) => {
    await w.find(`.row[data-id="${id}"] span.text-secondary-red`).trigger('click')
    await flushPromises()
  }

  it('only offers delete for deletable searches', () => {
    const w = mountIt()
    expect(w.find('.row[data-id="1"] span.text-secondary-red').exists()).toBe(false)
    expect(w.find('.row[data-id="2"] span.text-secondary-red').exists()).toBe(true)
  })

  it('opens the confirm modal and disables the dropdown', async () => {
    const w = mountIt()
    await openDelete(w, 3)
    expect(modal(w).props('open')).toBe(true)
    expect(dd(w).props('disabled')).toBe(true)
  })

  it('cancel closes the modal without removing', async () => {
    const w = mountIt()
    await openDelete(w, 3)
    modal(w).vm.$emit('cancel')
    await flushPromises()
    expect(modal(w).props('open')).toBe(false)
    expect(ctl.methods.requestRemoveSearch).not.toHaveBeenCalled()
  })

  it('confirm removes a non-selected search without hiding the menu', async () => {
    const w = mountIt()
    await openDelete(w, 3)
    modal(w).vm.$emit('confirm')
    await flushPromises()
    expect(ctl.methods.requestRemoveSearch).toHaveBeenCalledWith(3)
    expect(ctl.hide).not.toHaveBeenCalled()
    expect(modal(w).props('open')).toBe(false)
  })

  it('confirm on the selected search also hides the menu', async () => {
    const w = mountIt()
    await openDelete(w, 2)
    modal(w).vm.$emit('confirm')
    await flushPromises()
    expect(ctl.methods.requestRemoveSearch).toHaveBeenCalledWith(2)
    expect(ctl.hide).toHaveBeenCalled()
  })

  it('closes the modal even when the module has no remove method', async () => {
    ctl.methods = { requestSelectSearch: vi.fn() }
    const w = mountIt()
    await openDelete(w, 3)
    modal(w).vm.$emit('confirm')
    await flushPromises()
    expect(modal(w).props('open')).toBe(false)
  })
})

describe('keyboard and pinned lookup', () => {
  it('space on the trigger clicks it instead of scrolling', async () => {
    const w = mountIt()
    const el = w.find('[role="button"]')
    const click = vi.spyOn(el.element, 'click')
    const ev = new KeyboardEvent('keydown', { key: ' ', cancelable: true, bubbles: true })
    el.element.dispatchEvent(ev)
    expect(ev.defaultPrevented).toBe(true)
    expect(click).toHaveBeenCalled()
  })

  it('ignores other keys', () => {
    const w = mountIt()
    const el = w.find('[role="button"]')
    const ev = new KeyboardEvent('keydown', { key: 'a', cancelable: true })
    el.element.dispatchEvent(ev)
    expect(ev.defaultPrevented).toBe(false)
  })

  it('renders the optional icon and trigger class', () => {
    const w = mountIt({ iconName: 'filter', triggerClass: 'dropdown-button' })
    expect(w.find('.stub-MIcon[name="filter"]').exists()).toBe(true)
    expect(w.find('[role="button"]').classes()).toContain('dropdown-button')
  })

  it('does nothing on pin without a module name', async () => {
    const w = mountIt({ moduleName: '' })
    await w.vm.$.setupState.handlePinSearch({ id: 1 })
    expect(ctl.prefs.updateModulePreference).not.toHaveBeenCalled()
  })
})
