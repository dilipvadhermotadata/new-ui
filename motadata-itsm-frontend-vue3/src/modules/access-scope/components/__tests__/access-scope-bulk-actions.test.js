import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k }),
}))

import AccessScopeBulkActions from '../access-scope-bulk-actions.vue'

// The real menu is a dropdown; the stub renders the one action with a hide() to call.
const BulkActionMenuStub = {
  name: 'BulkActionMenu',
  props: ['actions'],
  template: '<div class="menu"><slot name="remove" :hide="hide" /></div>',
  setup() {
    return { hide: vi.fn() }
  },
}
const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open', 'processing', 'preventAutoCloseOnConfirm'],
  emits: ['confirm', 'cancel'],
  template: '<div class="modal"><slot name="icon" /><slot name="message" /></div>',
}

const mountComp = (props = {}) =>
  mount(AccessScopeBulkActions, {
    props: {
      selectedItemIds: [1, 2],
      toggleSelectAll: vi.fn(),
      itemType: 'technician',
      removeItems: vi.fn(() => Promise.resolve()),
      ...props,
    },
    global: {
      stubs: {
        BulkActionMenu: BulkActionMenuStub,
        FlotoConfirmModal: FlotoConfirmModalStub,
        FlotoAnchorLink: { template: '<a @click="$emit(\'click\')"><slot /></a>' },
      },
    },
  })

const modal = (wrapper) => wrapper.findComponent({ name: 'FlotoConfirmModal' })

describe('AccessScopeBulkActions', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('offers a single Remove action in the Take Action menu', () => {
    const wrapper = mountComp()

    expect(wrapper.findComponent({ name: 'BulkActionMenu' }).props('actions')).toEqual(['remove'])
    expect(wrapper.text()).toContain('remove')
  })

  it('names the item type in the confirm message', () => {
    expect(mountComp({ itemType: 'technician_group' }).text()).toContain(
      'confirm_remove_item:{"item":"technician_group"}'
    )
  })

  // The dropdown closes first; opening the modal in the same tick leaves it underneath.
  it('closes the menu, then opens the confirm after it has gone', async () => {
    const wrapper = mountComp()

    await wrapper.find('a').trigger('click')
    expect(modal(wrapper).props('open')).toBe(false)

    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()
    expect(modal(wrapper).props('open')).toBe(true)
  })

  it('removes a copy of the ticked ids, then closes and clears the ticks', async () => {
    const removeItems = vi.fn(() => Promise.resolve())
    const toggleSelectAll = vi.fn()
    const selectedItemIds = [1, 2]
    const wrapper = mountComp({ removeItems, toggleSelectAll, selectedItemIds })
    wrapper.vm.$.setupState.showModal = true

    modal(wrapper).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(modal(wrapper).props('processing')).toBe(true)
    await flushPromises()

    expect(removeItems).toHaveBeenCalledWith([1, 2])
    expect(removeItems.mock.calls[0][0]).not.toBe(selectedItemIds)
    expect(toggleSelectAll).toHaveBeenCalledWith(false, true)
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    expect(modal(wrapper).props('processing')).toBe(false)
  })

  it('keeps the confirm open, with the ticks, when the remove fails', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const toggleSelectAll = vi.fn()
      const wrapper = mountComp({
        removeItems: vi.fn(() => Promise.reject(new Error('boom'))),
        toggleSelectAll,
      })
      wrapper.vm.$.setupState.showModal = true

      modal(wrapper).vm.$emit('confirm')
      await flushPromises()

      expect(wrapper.vm.$.setupState.showModal).toBe(true)
      expect(toggleSelectAll).not.toHaveBeenCalled()
      expect(modal(wrapper).props('processing')).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('closes the confirm on cancel without removing anything or clearing the ticks', async () => {
    const removeItems = vi.fn(() => Promise.resolve())
    const toggleSelectAll = vi.fn()
    const wrapper = mountComp({ removeItems, toggleSelectAll })
    wrapper.vm.$.setupState.showModal = true

    modal(wrapper).vm.$emit('cancel')
    await wrapper.vm.$nextTick()

    expect(modal(wrapper).props('open')).toBe(false)
    expect(removeItems).not.toHaveBeenCalled()
    expect(toggleSelectAll).not.toHaveBeenCalled()
  })

  it('marks the confirm as destructive with a red trash icon', () => {
    const icon = mountComp().find('.modal .stub-MIcon')

    expect(icon.attributes('name')).toBe('trash-alt')
    expect(icon.classes()).toContain('text-secondary-red')
  })
})
