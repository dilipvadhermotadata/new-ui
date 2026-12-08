import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@utils/emitter', () => ({
  default: { $on: vi.fn(), $off: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

import Bus from '@utils/emitter'
import Archive from '@/modules/asset-management/components/discovery-component/action-menu-items/archive.vue'

describe('Archive', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(Archive, {
      props: {
        moduleName: 'discovery_agent',
        handleArchiveItems: vi.fn(() => Promise.resolve()),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing defaults to false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger event', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls handleArchiveItems and emits done', async () => {
    const handleArchiveItems = vi.fn(() => Promise.resolve())
    const w = shallowMount(Archive, {
      props: { moduleName: 'agent', handleArchiveItems },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(handleArchiveItems).toHaveBeenCalled()
    expect(w.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction works without handleArchiveItems', () => {
    const w = shallowMount(Archive, {
      props: { moduleName: 'agent' },
      global: { plugins: [createPinia()] },
    })
    expect(() => w.vm.handleConfirmAction()).not.toThrow()
    expect(w.vm.showModal).toBe(false)
  })

  describe('endpoint scope option', () => {
    // FlotoConfirmModal is globally stubbed, so its message slot needs an
    // explicit slot-rendering stub for the checkbox to reach the DOM.
    const confirmModalStub = {
      name: 'FlotoConfirmModal',
      template: '<div><slot name="message" /></div>',
    }

    const mountFor = (moduleName, handleArchiveItems) =>
      shallowMount(Archive, {
        props: { moduleName, handleArchiveItems },
        global: {
          plugins: [createPinia()],
          stubs: { FlotoConfirmModal: confirmModalStub },
        },
      })

    it('is offered for the agent module', () => {
      expect(mountFor('agent').vm.showEndpointScopeOption).toBe(true)
    })

    it('is hidden for non-agent modules', () => {
      expect(mountFor('credential_profile').vm.showEndpointScopeOption).toBe(false)
      expect(mountFor('rdp_agent').vm.showEndpointScopeOption).toBe(false)
      expect(mountFor('integration_connector').vm.showEndpointScopeOption).toBe(false)
    })

    it('renders the checkbox only for the agent module', () => {
      expect(mountFor('agent').find('#archive-endpoint-scope').exists()).toBe(true)
      expect(mountFor('credential_profile').find('#archive-endpoint-scope').exists()).toBe(false)
    })

    it('archiveEndPointScope defaults to true', () => {
      expect(mountFor('agent').vm.archiveEndPointScope).toBe(true)
    })

    it('passes archiveEndPointScope=true to handleArchiveItems when checked', async () => {
      const handleArchiveItems = vi.fn(() => Promise.resolve())
      const w = mountFor('agent', handleArchiveItems)
      await w.vm.handleConfirmAction()
      expect(handleArchiveItems).toHaveBeenCalledWith(true)
      expect(w.emitted('done')[0]).toEqual([true])
    })

    it('passes archiveEndPointScope=false to handleArchiveItems when unchecked', async () => {
      const handleArchiveItems = vi.fn(() => Promise.resolve())
      const w = mountFor('agent', handleArchiveItems)
      w.vm.archiveEndPointScope = false
      await w.vm.handleConfirmAction()
      expect(handleArchiveItems).toHaveBeenCalledWith(false)
      expect(w.emitted('done')[0]).toEqual([false])
    })

    // Without gating the value, these modules would send the ref's `true` default
    // despite never showing the user a checkbox.
    it.each(['credential_profile', 'rdp_agent', 'integration_connector'])(
      'passes undefined to handleArchiveItems for %s (checkbox hidden)',
      async (moduleName) => {
        const handleArchiveItems = vi.fn(() => Promise.resolve())
        const w = mountFor(moduleName, handleArchiveItems)
        await w.vm.handleConfirmAction()
        expect(handleArchiveItems).toHaveBeenCalledWith(undefined)
        expect(w.emitted('done')[0]).toEqual([undefined])
      }
    )
  })

  describe('modal and shortcut behaviour', () => {
    const stubs = {
      FlotoAnchorLink: {
        name: 'FlotoAnchorLink',
        emits: ['click'],
        setup(_, { slots, emit }) {
          return () => h('a', { onClick: () => emit('click') }, slots.default?.())
        },
      },
      FlotoConfirmModal: {
        name: 'FlotoConfirmModal',
        props: ['open', 'processing'],
        emits: ['cancel', 'confirm'],
        setup(_, { slots }) {
          return () => h('div', [slots.icon?.(), slots.message?.()])
        },
      },
      MCheckbox: {
        name: 'MCheckbox',
        props: ['checked'],
        emits: ['update:checked'],
        template: '<div><slot /></div>',
      },
    }
    const mountIt = (props = {}) =>
      mount(Archive, {
        props: { moduleName: 'agent', ...props },
        global: { plugins: [createPinia()], stubs },
      })

    it('opens the modal 400ms after the link is clicked and emits trigger', async () => {
      vi.useFakeTimers()
      const w = mountIt()
      await w.find('a').trigger('click')
      expect(w.emitted('trigger')).toHaveLength(1)
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
      vi.advanceTimersByTime(400)
      await w.vm.$nextTick()
      vi.useRealTimers()
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(true)
    })

    it('cancel closes the modal', async () => {
      const w = mountIt()
      w.vm.showModal = true
      await w.vm.$nextTick()
      w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    })

    it('confirm shows processing until the archive call settles, then closes', async () => {
      let resolve
      const handleArchiveItems = vi.fn(() => new Promise((r) => (resolve = r)))
      const w = mountIt({ handleArchiveItems })
      w.vm.showModal = true
      w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('processing')).toBe(true)
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(true)
      resolve()
      await flushPromises()
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('processing')).toBe(false)
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    })

    it('toggling the endpoint scope checkbox changes the archived scope', async () => {
      const handleArchiveItems = vi.fn(() => Promise.resolve())
      const w = mountIt({ handleArchiveItems })
      w.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', false)
      await w.vm.$nextTick()
      w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(handleArchiveItems).toHaveBeenCalledWith(false)
    })

    it('binds the archive shortcut only when requested and unbinds on unmount', async () => {
      const plain = mountIt()
      expect(Bus.$on).not.toHaveBeenCalled()
      plain.unmount()
      expect(Bus.$off).not.toHaveBeenCalled()

      vi.useFakeTimers()
      const w = mountIt({ bindShortcut: true })
      expect(Bus.$on).toHaveBeenCalledWith('archive', expect.any(Function))
      const handler = Bus.$on.mock.calls[0][1]
      handler()
      expect(w.emitted('trigger')).toHaveLength(1)
      vi.advanceTimersByTime(400)
      vi.useRealTimers()
      expect(w.vm.showModal).toBe(true)
      w.unmount()
      expect(Bus.$off).toHaveBeenCalledWith('archive', handler)
    })
  })
})
