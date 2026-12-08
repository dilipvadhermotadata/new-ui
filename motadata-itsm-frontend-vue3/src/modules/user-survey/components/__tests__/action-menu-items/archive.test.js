import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// vi.mock is hoisted, so const declarations above the factory aren't visible.
// Use vi.hoisted to share the spies between the mock factory and the tests.
const { busOn, busOff } = vi.hoisted(() => ({
  busOn: vi.fn(),
  busOff: vi.fn(),
}))
vi.mock('@/utils/emitter', () => ({
  default: { on: busOn, off: busOff, emit: vi.fn() },
}))

import Archive from '../../action-menu-items/archive.vue'

const FlotoAnchorLinkStub = {
  name: 'FlotoAnchorLink',
  emits: ['click'],
  template: '<a class="stub-FlotoAnchorLink" @click="$emit(\'click\', $event)"><slot /></a>',
}

const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open', 'processing', 'preventAutoCloseOnConfirm'],
  emits: ['cancel', 'confirm'],
  template:
    '<div class="stub-FlotoConfirmModal" v-if="open"><slot name="icon" /><slot name="message" /><button data-test="confirm" @click="$emit(\'confirm\')">c</button><button data-test="cancel" @click="$emit(\'cancel\')">x</button></div>',
}

const mountArchive = (props = {}) =>
  mount(Archive, {
    props: { moduleName: 'user_survey', ...props },
    global: {
      stubs: {
        FlotoAnchorLink: FlotoAnchorLinkStub,
        FlotoConfirmModal: FlotoConfirmModalStub,
      },
    },
  })

describe('Archive', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  it('renders the archive anchor link with text + icon', () => {
    const wrapper = mountArchive()
    expect(wrapper.find('.stub-FlotoAnchorLink').exists()).toBe(true)
    expect(wrapper.text()).toContain('archive')
  })

  it('does not show the confirm modal initially', () => {
    const wrapper = mountArchive()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
  })

  it('clicking the link emits trigger and (after 400ms) opens the modal', async () => {
    const wrapper = mountArchive()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    // modal opens after the 400ms delay
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    vi.advanceTimersByTime(400)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(true)
  })

  it('confirm button emits done and calls handleArchiveItems prop', async () => {
    const handleArchiveItems = vi.fn().mockResolvedValue({})
    const wrapper = mountArchive({ handleArchiveItems })
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    vi.advanceTimersByTime(400)
    await flushPromises()
    await wrapper.find('[data-test="confirm"]').trigger('click')
    expect(wrapper.emitted('done')).toHaveLength(1)
    expect(handleArchiveItems).toHaveBeenCalled()
  })

  it('confirm with no handleArchiveItems prop just closes the modal', async () => {
    const wrapper = mountArchive()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    vi.advanceTimersByTime(400)
    await flushPromises()
    await wrapper.find('[data-test="confirm"]').trigger('click')
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
  })

  it('cancel button closes the modal without emitting done', async () => {
    const wrapper = mountArchive()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    vi.advanceTimersByTime(400)
    await flushPromises()
    await wrapper.find('[data-test="cancel"]').trigger('click')
    expect(wrapper.emitted('done')).toBeUndefined()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
  })

  it('subscribes to Bus "archive" event when bindShortcut is true', () => {
    mountArchive({ bindShortcut: true })
    expect(busOn).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('does not subscribe to Bus when bindShortcut is false', () => {
    mountArchive({ bindShortcut: false })
    expect(busOn).not.toHaveBeenCalled()
  })

  it('unsubscribes from Bus on unmount when bindShortcut is true', async () => {
    const wrapper = mountArchive({ bindShortcut: true })
    wrapper.unmount()
    expect(busOff).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('declares moduleName as required and bindShortcut/handleArchiveItems with sensible defaults', () => {
    expect(Archive.props.moduleName.required).toBe(true)
    expect(Archive.props.bindShortcut.default).toBe(false)
    expect(Archive.props.handleArchiveItems.default).toBeUndefined()
  })
})

describe('Archive — keyboard shortcut binding', () => {
  beforeEach(() => vi.clearAllMocks())

  it('opens the confirm modal when the archive shortcut fires', async () => {
    vi.useFakeTimers()
    const wrapper = mountArchive({ bindShortcut: true })
    const call = busOn.mock.calls.find((c) => c[0] === 'archive')
    expect(call).toBeDefined()
    call[1]()
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })
})
