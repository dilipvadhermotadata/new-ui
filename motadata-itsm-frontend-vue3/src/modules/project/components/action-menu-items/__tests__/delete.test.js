import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import Delete from '../delete.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, args) => (args?.resource ? `${k} ${args.resource}` : k),
    tc: (k, count) => (count > 1 ? `${k}s` : k),
  }),
}))

const baseProps = {
  moduleName: 'project',
  handleDeleteItems: vi.fn().mockResolvedValue({}),
}

function getModal(wrapper) {
  return wrapper.findComponent({ name: 'FlotoConfirmModal' })
}

describe('Delete action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    baseProps.handleDeleteItems.mockResolvedValue({})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Delete, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders delete text', () => {
    const wrapper = shallowMount(Delete, { props: baseProps })
    expect(wrapper.text()).toContain('delete')
  })

  it('renders confirm modal', () => {
    const wrapper = shallowMount(Delete, { props: baseProps })
    expect(getModal(wrapper).exists()).toBe(true)
  })

  // ── triggerAction ──────────────────────────────────────────────────────────
  describe('triggerAction', () => {
    it('emits trigger event when clicked', async () => {
      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')
      expect(wrapper.emitted('trigger')).toHaveLength(1)
    })

    it('opens modal after 400ms delay', async () => {
      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')

      // Modal should not be open immediately
      expect(getModal(wrapper).attributes('open')).toBe('false')

      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      expect(getModal(wrapper).attributes('open')).toBe('true')
    })
  })

  // ── handleConfirmAction ────────────────────────────────────────────────────
  describe('handleConfirmAction', () => {
    it('calls handleDeleteItems on confirm', async () => {
      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      await getModal(wrapper).vm.$emit('confirm')
      await wrapper.vm.$nextTick()

      expect(baseProps.handleDeleteItems).toHaveBeenCalled()
    })

    it('sets processing to true during deletion', async () => {
      let resolveDelete
      baseProps.handleDeleteItems.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveDelete = resolve
          })
      )

      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      getModal(wrapper).vm.$emit('confirm')
      await wrapper.vm.$nextTick()

      expect(getModal(wrapper).attributes('processing')).toBe('true')

      resolveDelete()
      await wrapper.vm.$nextTick()
    })

    it('closes modal on successful deletion', async () => {
      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      await getModal(wrapper).vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()

      expect(getModal(wrapper).attributes('open')).toBe('false')
    })

    it('resets processing to false after error', async () => {
      baseProps.handleDeleteItems.mockRejectedValue(new Error('Delete failed'))

      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      await getModal(wrapper).vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()

      expect(getModal(wrapper).attributes('processing')).toBe('false')
    })

    it('resets processing to false after success', async () => {
      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      await getModal(wrapper).vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()

      expect(getModal(wrapper).attributes('processing')).toBe('false')
    })
  })

  // ── modal hide ─────────────────────────────────────────────────────────────
  describe('modal hide event', () => {
    it('closes modal on cancel event', async () => {
      const wrapper = shallowMount(Delete, { props: baseProps })
      await wrapper.find('div').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      expect(getModal(wrapper).attributes('open')).toBe('true')

      await getModal(wrapper).vm.$emit('cancel')
      await wrapper.vm.$nextTick()

      expect(getModal(wrapper).attributes('open')).toBe('false')
    })
  })

  // ── confirm message pluralization ──────────────────────────────────────────
  describe('confirm message', () => {
    const messageStubs = { FlotoConfirmModal: { template: '<div><slot name="message" /></div>' } }

    it('uses the singular resource by default', () => {
      const wrapper = shallowMount(Delete, { props: baseProps, global: { stubs: messageStubs } })
      expect(wrapper.text()).toContain('confirm_delete project')
      expect(wrapper.text()).not.toContain('confirm_delete projects')
    })

    it('pluralizes the resource when count is more than 1', () => {
      const wrapper = shallowMount(Delete, {
        props: { ...baseProps, count: 2 },
        global: { stubs: messageStubs },
      })
      expect(wrapper.text()).toContain('confirm_delete projects')
    })
  })
})
