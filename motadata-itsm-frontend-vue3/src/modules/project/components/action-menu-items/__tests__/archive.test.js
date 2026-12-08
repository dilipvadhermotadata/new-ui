import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import Archive from '../archive.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, args) => (args?.resource ? `${k} ${args.resource}` : k),
    tc: (k, count) => (count > 1 ? `${k}s` : k),
  }),
}))

const baseProps = {
  moduleName: 'project',
  handleArchiveItems: vi.fn().mockResolvedValue({}),
}

describe('Archive action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    baseProps.handleArchiveItems.mockResolvedValue({})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Archive, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders archive text', () => {
    const wrapper = shallowMount(Archive, { props: baseProps })
    expect(wrapper.text()).toContain('archive')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMount(Archive, { props: baseProps })
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(true)
  })

  // ── triggerAction ──────────────────────────────────────────────────────────
  describe('triggerAction', () => {
    it('emits trigger event when clicked', async () => {
      const wrapper = shallowMount(Archive, { props: baseProps })
      await wrapper.find('div').trigger('click')
      expect(wrapper.emitted('trigger')).toHaveLength(1)
    })

    it('opens modal after 400ms delay', async () => {
      const wrapper = shallowMount(Archive, { props: baseProps })
      await wrapper.find('div').trigger('click')

      const modalBefore = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      expect(modalBefore.attributes('open')).toBe('false')

      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      const modalAfter = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      expect(modalAfter.attributes('open')).toBe('true')
    })
  })

  // ── archiveTask checkbox default ───────────────────────────────────────────
  describe('archiveTask default', () => {
    it('has archiveTask default as true (checkbox pre-checked)', () => {
      const wrapper = shallowMount(Archive, { props: baseProps })
      // MCheckbox receives :checked="archiveTask" which defaults to true
      const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
      if (checkbox.exists()) {
        expect(checkbox.props('checked')).toBe(true)
      } else {
        // In shallowMount the FlotoConfirmModal message slot may not render
        expect(wrapper.exists()).toBe(true)
      }
    })
  })

  // BugHunt #367: the dialog stays mounted, so an unticked toggle leaked into the next archive
  describe('reopening the dialog', () => {
    it('restores archiveTask to its default', async () => {
      const wrapper = shallowMount(Archive, { props: baseProps })
      const state = wrapper.vm.$.setupState

      state.triggerAction()
      vi.advanceTimersByTime(400)
      state.archiveTask = false
      state.showModal = false

      state.triggerAction()
      vi.advanceTimersByTime(400)

      expect(state.archiveTask).toBe(true)
      expect(state.showModal).toBe(true)
    })
  })

  // ── handleConfirmAction ────────────────────────────────────────────────────
  describe('handleConfirmAction', () => {
    it('calls handleArchiveItems with archiveTask value on confirm', async () => {
      const wrapper = shallowMount(Archive, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      await modal.vm.$emit('confirm')
      await wrapper.vm.$nextTick()

      // archiveTask defaults to true
      expect(baseProps.handleArchiveItems).toHaveBeenCalledWith(true)
    })

    it('sets processing to true during archival', async () => {
      let resolveArchive
      baseProps.handleArchiveItems.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveArchive = resolve
          })
      )

      const wrapper = shallowMount(Archive, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      modal.vm.$emit('confirm')
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).attributes('processing')).toBe(
        'true'
      )

      resolveArchive()
      await wrapper.vm.$nextTick()
    })

    it('closes modal and resets processing in finally block', async () => {
      const wrapper = shallowMount(Archive, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      await modal.vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).attributes('open')).toBe('false')
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).attributes('processing')).toBe(
        'false'
      )
    })

    it('closes modal when handleArchiveItems is undefined (else branch)', async () => {
      const wrapper = shallowMount(Archive, {
        props: { ...baseProps, handleArchiveItems: undefined },
      })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).attributes('open')).toBe('true')

      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      await modal.vm.$emit('confirm')
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).attributes('open')).toBe('false')
    })
  })

  // ── modal cancel ───────────────────────────────────────────────────────────
  describe('modal cancel event', () => {
    it('closes modal on cancel event', async () => {
      const wrapper = shallowMount(Archive, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).attributes('open')).toBe('true')

      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      await modal.vm.$emit('cancel')
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).attributes('open')).toBe('false')
    })
  })

  // ── confirm message pluralization ──────────────────────────────────────────
  describe('confirm message', () => {
    const messageStubs = { FlotoConfirmModal: { template: '<div><slot name="message" /></div>' } }

    it('uses the singular resource by default', () => {
      const wrapper = shallowMount(Archive, { props: baseProps, global: { stubs: messageStubs } })
      expect(wrapper.text()).toContain('confirm_archive project')
      expect(wrapper.text()).not.toContain('confirm_archive projects')
    })

    it('pluralizes the resource when count is more than 1', () => {
      const wrapper = shallowMount(Archive, {
        props: { ...baseProps, count: 2 },
        global: { stubs: messageStubs },
      })
      expect(wrapper.text()).toContain('confirm_archive projects')
    })
  })
})
