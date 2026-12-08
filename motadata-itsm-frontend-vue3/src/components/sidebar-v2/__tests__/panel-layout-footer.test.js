/**
 * Test type: Component
 * Covers: components/sidebar-v2/panel-layout-footer.vue — entry-point guard, legend, draft reorder
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import PanelLayoutFooter from '../panel-layout-footer.vue'

const SECTIONS = [
  { key: 'fields', label: 'Key Information', icon: 'lucide-file-text' },
  { key: 'system', label: 'System Information', icon: 'info-circle' },
  { key: 'requester', label: 'Requester Information', icon: 'lucide-user' },
]
const asOrder = (keys) => keys.map((k) => SECTIONS.find((s) => s.key === k))

// MModal's global stub renders nothing and SortableList needs a real drag
// layer, so both are stubbed locally to get the rows into the DOM.
const stubs = {
  MModal: {
    name: 'MModal',
    props: ['open'],
    template:
      '<div v-if="open" class="modal"><slot name="title" /><slot /><slot name="footer" /></div>',
  },
  // A real <button>: the parent's @click falls through onto it natively, and a
  // native `disabled` blocks the click the same way the guard must.
  MButton: {
    name: 'MButton',
    props: ['disabled'],
    template: '<button class="btn" :disabled="disabled"><slot /></button>',
  },
  SortableList: {
    name: 'SortableList',
    props: ['modelValue'],
    template:
      '<div class="sortable"><template v-for="(item, index) in modelValue" :key="item.key"><slot name="item" :item="item" :index="index" /></template></div>',
  },
}

const mountFooter = (props = {}) =>
  mount(PanelLayoutFooter, {
    props: {
      order: asOrder(['fields', 'system', 'requester']),
      sections: SECTIONS,
      visibleCount: 3,
      ...props,
    },
    global: { stubs },
  })

const openModal = async (wrapper) => {
  await wrapper.find('.pp-customize-btn').trigger('click')
  return wrapper
}
const draftLabels = (wrapper) =>
  wrapper.findAll('.sortable .pp-customize-row-label').map((n) => n.text())

describe('PanelLayoutFooter — entry point', () => {
  it('offers Customize Layout once there are at least two sections', () => {
    expect(mountFooter().find('.pp-customize-btn').exists()).toBe(true)
  })

  // A lone section has nothing to be reordered against, so the modal would open
  // on a single immovable row.
  it('hides Customize Layout for a single-section panel', () => {
    const wrapper = mountFooter({ order: asOrder(['fields']), visibleCount: 1 })
    expect(wrapper.find('.pp-customize-btn').exists()).toBe(false)
  })

  // The saved order keeps sections that are momentarily empty, so the entry
  // point has to follow what is on screen rather than the order's length.
  it('hides Customize Layout when only one of the saved sections renders', () => {
    expect(mountFooter({ visibleCount: 1 }).find('.pp-customize-btn').exists()).toBe(false)
  })

  it('keeps the modal closed until the button is clicked', async () => {
    const wrapper = mountFooter()
    expect(wrapper.find('.modal').exists()).toBe(false)
    await openModal(wrapper)
    expect(wrapper.find('.modal').exists()).toBe(true)
  })
})

describe('PanelLayoutFooter — legend', () => {
  it('renders one row per hint the panel offers', () => {
    const wrapper = mountFooter({
      hints: [
        { icon: 'lucide-pin', term: 'Pin', text: 'Mark fields' },
        { icon: 'lucide-search', term: 'Search', text: 'Find any field' },
      ],
    })
    const rows = wrapper.findAll('.pp-legend > div')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('Pin')
    expect(rows[0].text()).toContain('Mark fields')
  })

  // A panel with no field tools would otherwise render an empty tinted card.
  it('drops the legend card entirely when no hints are passed', () => {
    expect(mountFooter().find('.pp-legend').exists()).toBe(false)
  })
})

describe('PanelLayoutFooter — modal contents', () => {
  it('lists the sections in the order the panel currently uses', async () => {
    const wrapper = await openModal(
      mountFooter({ order: asOrder(['system', 'fields']), visibleCount: 2 })
    )
    expect(draftLabels(wrapper)).toEqual(['System Information', 'Key Information'])
  })

  it('pins the fixed Pinned Fields row above the reorderable list', async () => {
    const wrapper = await openModal(mountFooter())
    const fixed = wrapper.find('.pp-customize-row--fixed')
    expect(fixed.exists()).toBe(true)
    expect(fixed.text()).toContain('pinned_fields')
    expect(fixed.find('.pp-customize-drag--disabled').exists()).toBe(true)
  })

  it('resolves each row’s icon from the section descriptors', async () => {
    const wrapper = await openModal(mountFooter())
    const icons = wrapper.findAll('.sortable .pp-customize-row-icon')
    expect(icons[0].attributes('name')).toBe('lucide-file-text')
  })
})

describe('PanelLayoutFooter — reordering', () => {
  const moveButtons = (wrapper, rowIndex) =>
    wrapper.findAll('.sortable .pp-customize-row')[rowIndex].findAll('.pp-customize-move-btn')

  it('moves a section down and back up again', async () => {
    const wrapper = await openModal(mountFooter())
    await moveButtons(wrapper, 0)[1].trigger('click')
    expect(draftLabels(wrapper)).toEqual([
      'System Information',
      'Key Information',
      'Requester Information',
    ])
    await moveButtons(wrapper, 1)[0].trigger('click')
    expect(draftLabels(wrapper)).toEqual([
      'Key Information',
      'System Information',
      'Requester Information',
    ])
  })

  it('disables the moves that would run off either end of the list', async () => {
    const wrapper = await openModal(mountFooter())
    expect(moveButtons(wrapper, 0)[0].attributes('disabled')).toBeDefined()
    expect(moveButtons(wrapper, 0)[1].attributes('disabled')).toBeUndefined()
    expect(moveButtons(wrapper, 2)[1].attributes('disabled')).toBeDefined()
  })

  it('takes a drag-and-drop reorder from the sortable list', async () => {
    const wrapper = await openModal(mountFooter())
    wrapper.findComponent({ name: 'SortableList' }).vm.$emit('update', {
      items: asOrder(['requester', 'fields', 'system']),
    })
    await wrapper.vm.$nextTick()
    expect(draftLabels(wrapper)[0]).toBe('Requester Information')
  })

  it('restores the descriptors’ own order on reset', async () => {
    const wrapper = await openModal(
      mountFooter({ order: asOrder(['requester', 'system']), visibleCount: 2 })
    )
    await wrapper.findAll('.modal .btn').at(-2).trigger('click')
    expect(draftLabels(wrapper)).toEqual([
      'Key Information',
      'System Information',
      'Requester Information',
    ])
  })
})

describe('PanelLayoutFooter — commit semantics', () => {
  const save = (wrapper) => wrapper.findAll('.modal .btn').at(-1).trigger('click')
  const moveFirstDown = (wrapper) =>
    wrapper
      .findAll('.sortable .pp-customize-row')[0]
      .findAll('.pp-customize-move-btn')[1]
      .trigger('click')

  it('emits the reordered list and closes only on save', async () => {
    const wrapper = await openModal(mountFooter())
    await moveFirstDown(wrapper)
    expect(wrapper.emitted('save')).toBeUndefined()
    await save(wrapper)
    expect(wrapper.emitted('save')[0][0].map((s) => s.key)).toEqual([
      'system',
      'fields',
      'requester',
    ])
    expect(wrapper.find('.modal').exists()).toBe(false)
  })

  // The modal edits a draft copy, so dismissing it must leave the panel's own
  // order untouched — and reopening must start from that order again.
  it('discards an uncommitted reorder when the modal is dismissed', async () => {
    const wrapper = await openModal(mountFooter())
    await moveFirstDown(wrapper)
    wrapper.findComponent({ name: 'MModal' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('save')).toBeUndefined()
    await openModal(wrapper)
    expect(draftLabels(wrapper)[0]).toBe('Key Information')
  })

  it('does not mutate the order prop while the draft is edited', async () => {
    const order = asOrder(['fields', 'system', 'requester'])
    const wrapper = await openModal(mountFooter({ order }))
    await moveFirstDown(wrapper)
    expect(order.map((s) => s.key)).toEqual(['fields', 'system', 'requester'])
  })
})
