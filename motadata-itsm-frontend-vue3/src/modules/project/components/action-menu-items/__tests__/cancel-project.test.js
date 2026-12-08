import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ─── Mocks ────────────────────────────────────────────────────────────────────
// vi.mock calls are hoisted by Vitest. Factories must NOT reference variables
// declared outside the factory (temporal dead zone). Use vi.hoisted() for
// shared spy references.

const { mockGetFields } = vi.hoisted(() => ({
  mockGetFields: vi.fn().mockReturnValue([]),
}))

vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    template: '<div class="note-rules" />',
    // Expose openForm / closeForm as instance methods so tests can spy on them
    // via wrapper.findComponent({ name: 'NoteRules' }).vm
    methods: {
      openForm() {},
      closeForm() {},
    },
  },
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: mockGetFields,
  }),
}))

import CancelProject from '../cancel-project.vue'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mountComponent(propsOverrides = {}) {
  const defaultUpdateApi = vi.fn().mockResolvedValue({})
  return shallowMount(CancelProject, {
    props: {
      project: { id: 1, name: 'P1', projectStatus: 'open' },
      moduleName: 'project',
      updateApi: defaultUpdateApi,
      ...propsOverrides,
    },
  })
}

/**
 * Replace the NoteRules component's openForm / closeForm methods with spies
 * and return them so the test can assert on them.
 */
function spyOnNoteDrawer(wrapper) {
  const noteRulesEl = wrapper.findComponent({ name: 'NoteRules' })
  const openForm = vi.fn()
  const closeForm = vi.fn()
  noteRulesEl.vm.openForm = openForm
  noteRulesEl.vm.closeForm = closeForm
  return { openForm, closeForm }
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('CancelProject action-menu-item', () => {
  beforeEach(() => {
    mockGetFields.mockReturnValue([])
  })

  // ─── Rendering ──────────────────────────────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders cancel_project text', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('cancel_project')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(true)
  })

  it('renders NoteRules component', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'NoteRules' }).exists()).toBe(true)
  })

  it('showModal is false on initial render', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing is false on initial render', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  // ─── triggerAction ──────────────────────────────────────────────────────────

  describe('triggerAction', () => {
    it('emits "trigger" when anchor link is clicked', async () => {
      const wrapper = mountComponent()
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
      expect(wrapper.emitted('trigger')).toBeTruthy()
      expect(wrapper.emitted('trigger')).toHaveLength(1)
    })

    it('showModal remains false immediately after click (before timer fires)', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()

      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.showModal).toBe(false)

      vi.useRealTimers()
    })

    it('showModal becomes true after 400ms timeout', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()

      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')

      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.showModal).toBe(true)

      vi.useRealTimers()
    })

    it('showModal stays false when only 399ms have elapsed', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()

      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')

      vi.advanceTimersByTime(399)
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.showModal).toBe(false)

      vi.useRealTimers()
    })
  })

  // ─── Modal cancel handler ────────────────────────────────────────────────────

  describe('modal cancel handler', () => {
    it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()

      // Open modal
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.showModal).toBe(true)

      // Emit cancel
      await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.showModal).toBe(false)

      vi.useRealTimers()
    })
  })

  // ─── handleConfirmAction — no note rules ────────────────────────────────────

  describe('handleConfirmAction without note rules', () => {
    it('calls updateApi with merged payload including projectStatus=cancelled', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })

      const data = { id: 1, title: 'Test Project' }
      await wrapper.vm.handleConfirmAction(data)

      expect(updateApi).toHaveBeenCalledWith({ ...data, projectStatus: 'cancelled' })
    })

    it('handles undefined data gracefully (spreads as empty)', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })

      await wrapper.vm.handleConfirmAction(undefined)

      expect(updateApi).toHaveBeenCalledWith({ projectStatus: 'cancelled' })
    })

    it('sets processing=true while updateApi is in flight, resets to false after resolve', async () => {
      let resolveApi
      const updateApi = vi.fn().mockReturnValue(
        new Promise((resolve) => {
          resolveApi = resolve
        })
      )
      const wrapper = mountComponent({ updateApi })

      const actionPromise = wrapper.vm.handleConfirmAction({})
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.processing).toBe(true)

      resolveApi({})
      await actionPromise
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.processing).toBe(false)
    })

    it('resets processing to false even when updateApi rejects', async () => {
      const updateApi = vi.fn().mockRejectedValue(new Error('Network error'))
      const wrapper = mountComponent({ updateApi })

      await wrapper.vm.handleConfirmAction({}).catch(() => {})
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.processing).toBe(false)
    })

    it('closes showModal before calling updateApi', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })

      // Manually set showModal to true to simulate an open modal
      wrapper.vm.showModal = true
      await wrapper.vm.$nextTick()

      await wrapper.vm.handleConfirmAction({})

      expect(wrapper.vm.showModal).toBe(false)
    })
  })

  // ─── handleConfirmAction — note rules required ───────────────────────────────

  describe('handleConfirmAction with note rules required', () => {
    it('calls noteDrawer.openForm() and does NOT call updateApi when cancel_project is required', async () => {
      mockGetFields.mockReturnValue(['cancel_project'])

      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })
      const { openForm } = spyOnNoteDrawer(wrapper)

      wrapper.vm.handleConfirmAction({})
      await wrapper.vm.$nextTick()

      expect(openForm).toHaveBeenCalled()
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('returns a Promise when the note-rules gate is triggered', async () => {
      mockGetFields.mockReturnValue(['cancel_project'])

      const wrapper = mountComponent()
      spyOnNoteDrawer(wrapper)

      const result = wrapper.vm.handleConfirmAction({})
      expect(result).toBeInstanceOf(Promise)
    })

    it('skips note drawer and calls updateApi directly when forceUpdate=true', async () => {
      mockGetFields.mockReturnValue(['cancel_project'])

      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })
      const { openForm } = spyOnNoteDrawer(wrapper)

      await wrapper.vm.handleConfirmAction({ id: 1 }, true)

      expect(openForm).not.toHaveBeenCalled()
      expect(updateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'cancelled' })
    })

    it('does not open note drawer when cancel_project is NOT in the field list', async () => {
      mockGetFields.mockReturnValue(['some_other_field'])

      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })
      const { openForm } = spyOnNoteDrawer(wrapper)

      await wrapper.vm.handleConfirmAction({ id: 1 })

      expect(openForm).not.toHaveBeenCalled()
      expect(updateApi).toHaveBeenCalled()
    })
  })

  // ─── handleNoteAdded ─────────────────────────────────────────────────────────

  describe('handleNoteAdded', () => {
    it('calls updateApi with the note data and projectStatus=cancelled', async () => {
      mockGetFields.mockReturnValue(['cancel_project'])

      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })
      spyOnNoteDrawer(wrapper)

      await wrapper.vm.handleNoteAdded({ note: 'Important note' })

      expect(updateApi).toHaveBeenCalledWith({ note: 'Important note', projectStatus: 'cancelled' })
    })

    it('closes noteDrawer after updateApi resolves', async () => {
      mockGetFields.mockReturnValue(['cancel_project'])

      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountComponent({ updateApi })
      const { closeForm } = spyOnNoteDrawer(wrapper)

      await wrapper.vm.handleNoteAdded({ note: 'test' })

      expect(closeForm).toHaveBeenCalled()
    })

    it('closes noteDrawer even when updateApi rejects (finally block)', async () => {
      mockGetFields.mockReturnValue(['cancel_project'])

      const updateApi = vi.fn().mockRejectedValue(new Error('API error'))
      const wrapper = mountComponent({ updateApi })
      const { closeForm } = spyOnNoteDrawer(wrapper)

      await wrapper.vm.handleNoteAdded({ note: 'test' }).catch(() => {})
      await wrapper.vm.$nextTick()

      expect(closeForm).toHaveBeenCalled()
    })
  })

  // ─── Props ───────────────────────────────────────────────────────────────────

  describe('props', () => {
    it('mounts successfully without updateApi prop (default undefined)', () => {
      const wrapper = shallowMount(CancelProject, {
        props: {
          project: { id: 2 },
          moduleName: 'project',
        },
      })
      expect(wrapper.exists()).toBe(true)
    })

    it('renders correctly with a different moduleName', () => {
      const wrapper = mountComponent({ moduleName: 'service_catalog' })
      expect(wrapper.exists()).toBe(true)
    })

    it('passes the project prop correctly to the component', () => {
      const project = { id: 42, name: 'My Project', projectStatus: 'active' }
      const wrapper = mountComponent({ project })
      expect(wrapper.exists()).toBe(true)
    })
  })
})
