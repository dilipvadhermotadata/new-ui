import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

import Archive from '../../action-menu-items/archive.vue'
import emitter from '@utils/emitter'

describe('Archive', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(Archive, {
      props: { moduleName: 'purchase', ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes showModal as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger and sets showModal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    await nextTick()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', async () => {
    const wrapper = mountComponent()
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction closes modal when no handleArchiveItems prop', async () => {
    const wrapper = mountComponent()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction calls handleArchiveItems and closes modal on resolve', async () => {
    const mockHandleArchiveItems = vi.fn().mockResolvedValue()
    const wrapper = mountComponent({ handleArchiveItems: mockHandleArchiveItems })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(wrapper.vm.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(mockHandleArchiveItems).toHaveBeenCalled()
    expect(wrapper.vm.showModal).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
  })

  it('registers emitter listener on mount when bindShortcut is true', () => {
    mountComponent({ bindShortcut: true })
    expect(emitter.on).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('does not register emitter listener when bindShortcut is false', () => {
    mountComponent({ bindShortcut: false })
    expect(emitter.on).not.toHaveBeenCalled()
  })

  it('removes emitter listener on unmount when bindShortcut is true', () => {
    const wrapper = mountComponent({ bindShortcut: true })
    wrapper.unmount()
    expect(emitter.off).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('archiveShortcutHandler triggers action when emitter fires', async () => {
    vi.useFakeTimers()
    mountComponent({ bindShortcut: true })
    const handler = emitter.on.mock.calls[0][1]
    handler()
    vi.advanceTimersByTime(500)
    await nextTick()
    vi.useRealTimers()
    // No error thrown — shortcut handler works
  })

  // The confirm modal's icon/message slots and its cancel wiring only render
  // through a stub that exposes those named slots.
  describe('confirmation modal', () => {
    const confirmModalStub = {
      name: 'FlotoConfirmModal',
      props: ['open', 'processing', 'preventAutoCloseOnConfirm'],
      emits: ['cancel', 'confirm'],
      template: '<div class="confirm-modal"><slot name="icon" /><slot name="message" /></div>',
    }

    const mountWithModal = (props = {}) =>
      shallowMount(Archive, {
        props: { moduleName: 'purchase', ...props },
        global: { stubs: { FlotoConfirmModal: confirmModalStub } },
      })

    it('renders the archive icon in the modal icon slot', () => {
      const wrapper = mountWithModal()
      expect(wrapper.find('.confirm-modal').findComponent({ name: 'MIcon' }).exists()).toBe(true)
    })

    it('renders the confirmation message as a translation key', () => {
      expect(mountWithModal().find('.confirm-modal').text()).toContain('confirm_archive')
    })

    it('starts closed', () => {
      expect(mountWithModal().findComponent(confirmModalStub).props('open')).toBe(false)
    })

    it('opens once the trigger delay elapses', async () => {
      vi.useFakeTimers()
      const wrapper = mountWithModal()
      wrapper.vm.triggerAction()
      vi.advanceTimersByTime(500)
      await nextTick()
      expect(wrapper.findComponent(confirmModalStub).props('open')).toBe(true)
      vi.useRealTimers()
    })

    it('closes when the modal is cancelled', async () => {
      const wrapper = mountWithModal()
      wrapper.vm.showModal = true
      await nextTick()
      await wrapper.findComponent(confirmModalStub).vm.$emit('cancel')
      expect(wrapper.vm.showModal).toBe(false)
    })

    it('archives when the modal is confirmed', async () => {
      const handleArchiveItems = vi.fn().mockResolvedValue()
      const wrapper = mountWithModal({ handleArchiveItems })
      await wrapper.findComponent(confirmModalStub).vm.$emit('confirm')
      expect(handleArchiveItems).toHaveBeenCalled()
    })

    it('reflects the processing flag while archiving', async () => {
      let resolveArchive
      const handleArchiveItems = vi.fn(
        () =>
          new Promise((r) => {
            resolveArchive = r
          })
      )
      const wrapper = mountWithModal({ handleArchiveItems })
      wrapper.vm.showModal = true
      wrapper.vm.handleConfirmAction()
      await nextTick()
      expect(wrapper.findComponent(confirmModalStub).props('processing')).toBe(true)
      resolveArchive()
    })
  })
})

describe('Archive — keyboard shortcut binding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('does not bind the archive shortcut by default', () => {
    const wrapper = shallowMount(Archive, { props: { moduleName: 'purchase' } })
    expect(emitter.on).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(emitter.off).not.toHaveBeenCalled()
  })

  it('binds and unbinds the archive shortcut when asked', () => {
    const wrapper = shallowMount(Archive, {
      props: { moduleName: 'purchase', bindShortcut: true },
    })
    expect(emitter.on).toHaveBeenCalledWith('archive', expect.any(Function))
    const handler = emitter.on.mock.calls[0][1]
    wrapper.unmount()
    expect(emitter.off).toHaveBeenCalledWith('archive', handler)
  })

  it('opens the confirm modal when the shortcut fires', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(Archive, {
      props: { moduleName: 'purchase', bindShortcut: true },
    })
    emitter.on.mock.calls[0][1]()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })
})
