/**
 * Test type: Component
 * Covers: components/sidebar-v2/fields-form-modal.vue — title, search v-model,
 * count strip, Update → submit, Cancel → update:open
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import FieldsFormModal from '../fields-form-modal.vue'
import { popupAtBody, POPUP_CONTAINER_KEY } from '@/utils/popup'

// MModal's global stub renders only the default slot, so the title and footer
// have to be pulled into the DOM locally.
const stubs = {
  MModal: {
    name: 'MModal',
    props: ['open'],
    emits: ['cancel'],
    template:
      '<div v-if="open" class="modal"><div class="title"><slot name="title" /></div><slot /><div class="footer"><slot name="footer" /></div></div>',
  },
  MInput: {
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template:
      '<input class="search" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
  // `emits` declared, or the parent's @click also falls through natively onto
  // the <button> and every click fires twice.
  MButton: {
    name: 'MButton',
    props: ['loading', 'variant'],
    emits: ['click'],
    template: '<button :data-variant="variant" @click="$emit(\'click\')"><slot /></button>',
  },
  MIcon: { template: '<i />' },
  FlotoScrollView: { name: 'FlotoScrollView', template: '<div class="scroll-view"><slot /></div>' },
  // Reads the injected popup container the way FlotoDropdownPicker does.
  PickerProbe: {
    name: 'PickerProbe',
    inject: { popupContainer: { from: POPUP_CONTAINER_KEY, default: null } },
    template: '<div class="picker-probe" />',
  },
  DetailEmptyState: {
    name: 'DetailEmptyState',
    props: ['title', 'subtitle', 'icon', 'size'],
    template: '<div class="empty-state">{{ title }}</div>',
  },
}

const popupScroll = { mounted: vi.fn() }

const mountModal = (props = {}) =>
  mount(FieldsFormModal, {
    props: { open: true, title: 'Asset Information', ...props },
    slots: { default: '<div class="the-form" />' },
    global: { stubs, directives: { 'floto-popup-scroll': popupScroll } },
  })

describe('FieldsFormModal', () => {
  it('renders the title, the search box and the slotted form', () => {
    const w = mountModal()
    expect(w.find('.title').text()).toContain('Asset Information')
    expect(w.find('.search').exists()).toBe(true)
    expect(w.find('.the-form').exists()).toBe(true)
  })

  it('hides the search box when not searchable', () => {
    expect(mountModal({ searchable: false }).find('.search').exists()).toBe(false)
  })

  it('emits update:search as the user types — the host owns the value', async () => {
    const w = mountModal()
    await w.find('.search').setValue('note')
    expect(w.emitted('update:search')[0]).toEqual(['note'])
  })

  it('shows the count strip only while searching', async () => {
    const idle = mountModal({ visibleCount: 3, totalCount: 9 })
    expect(idle.find('.sidebar-fields-modal__search-count').exists()).toBe(false)

    const hit = mountModal({ search: 'no', visibleCount: 3, totalCount: 9 })
    expect(hit.find('.sidebar-fields-modal__search-count').text()).toBe('showing_fields_count')
    expect(hit.find('.empty-state').exists()).toBe(false)
  })

  // The form stays mounted under the empty state so hidden fields still validate.
  it('swaps the count strip for the detail empty state when nothing matches', () => {
    const miss = mountModal({ search: 'zzz', visibleCount: 0, totalCount: 9 })
    expect(miss.find('.sidebar-fields-modal__search-count').exists()).toBe(false)
    const empty = miss.find('.scroll-view .empty-state')
    expect(empty.text()).toBe('no_fields_match')
    expect(miss.find('.the-form').exists()).toBe(true)
  })

  it('Update emits submit and reflects the updating flag', async () => {
    const w = mountModal({ updating: true })
    const [update] = w.findAll('button')
    expect(update.text()).toBe('update')
    await update.trigger('click')
    expect(w.emitted('submit')).toHaveLength(1)
  })

  it('Cancel and the dialog close both emit update:open false', async () => {
    const w = mountModal()
    await w.find('button[data-variant="default"]').trigger('click')
    expect(w.emitted('update:open')[0]).toEqual([false])
    w.findComponent({ name: 'MModal' }).vm.$emit('cancel')
    expect(w.emitted('update:open')).toHaveLength(2)
  })

  // FlotoScrollView scrolls the body; the count strip stays pinned outside it.
  it('scrolls the form in FlotoScrollView with the count strip pinned above it', () => {
    const w = mountModal({ search: 'net', visibleCount: 1, totalCount: 3 })
    const scroller = w.find('.scroll-view')
    expect(scroller.find('.the-form').exists()).toBe(true)
    expect(scroller.find('.sidebar-fields-modal__search-count').exists()).toBe(false)
    expect(w.find('.sidebar-fields-modal__search-count').exists()).toBe(true)
  })

  // The body is overflow:hidden, so a picker anchored to the modal's own .ps
  // would be clipped — every picker inside must mount at body instead.
  it('provides popupAtBody to the pickers in its slot and tracks their scroll', () => {
    const w = mount(FieldsFormModal, {
      props: { open: true, title: 'x' },
      slots: { default: '<PickerProbe />' },
      global: { stubs, directives: { 'floto-popup-scroll': popupScroll } },
    })
    expect(w.findComponent({ name: 'PickerProbe' }).vm.popupContainer).toBe(popupAtBody)
    expect(popupScroll.mounted.mock.calls.at(-1)[0]).toBe(w.find('.scroll-view').element)
  })
})
