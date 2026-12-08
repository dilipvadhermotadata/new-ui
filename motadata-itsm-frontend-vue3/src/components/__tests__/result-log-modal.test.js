import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(() => true),
}))

import ResultLogModal from '../result-log-modal.vue'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

const MModalStub = {
  props: ['open'],
  template: '<div v-if="open"><slot name="title"/><slot/><slot name="footer"/></div>',
}

const MButtonStub = {
  // emits must be declared, else Vue also falls the onClick attr through onto
  // the root <button> natively, double-firing the parent's @click handler.
  emits: ['click'],
  template: '<button @click="$emit(\'click\')"><slot/></button>',
}

const MTooltipStub = {
  template: '<div><slot name="trigger"/><slot/></div>',
}

const MIconStub = {
  props: ['name'],
  template: '<i :data-icon="name"></i>',
}

const mountComp = (props = {}) =>
  mount(ResultLogModal, {
    props: {
      open: true,
      title: 'Result',
      ...props,
    },
    global: {
      stubs: {
        MModal: MModalStub,
        MButton: MButtonStub,
        MTooltip: MTooltipStub,
        MIcon: MIconStub,
      },
    },
  })

describe('ResultLogModal (result-log-modal.vue)', () => {
  beforeEach(() => {
    copyToClipboard.mockReset().mockReturnValue(true)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('M1: renders full multi-line text in <pre>, shows resourceName pill and title when open with text', () => {
    // Given a multi-line result text and a resourceName
    const text = 'line1\nline2\nline3'

    // When the modal is mounted open, with text and resourceName
    const wrapper = mountComp({ text, resourceName: 'HOST-01', title: 'Deployment Result' })

    // Then the <pre> contains the full text, the pill shows resourceName, and the title is shown
    expect(wrapper.find('pre').text()).toBe(text)
    expect(wrapper.find('.resource-name-pill').text()).toBe('HOST-01')
    expect(wrapper.text()).toContain('Deployment Result')
  })

  it('M2: shows the no_result_available empty state and no <pre> when text is blank', () => {
    // Given a blank text prop
    // When the modal is mounted open
    const wrapper = mountComp({ text: '' })

    // Then the empty state message is shown and no <pre> is rendered
    expect(wrapper.find('pre').exists()).toBe(false)
    expect(wrapper.text()).toContain('no_result_available')
  })

  it('M3: does not render the resourceName pill when resourceName is not provided', () => {
    // Given no resourceName
    // When the modal is mounted with text
    const wrapper = mountComp({ text: 'hello' })

    // Then no pill is rendered
    expect(wrapper.find('.resource-name-pill').exists()).toBe(false)
  })

  it('M4: copies via the shared copyToClipboard util and shows the check icon for 1500ms', async () => {
    // Given the util reports a successful copy
    vi.useFakeTimers()
    const wrapper = mountComp({ text: 'copy me' })

    // When the copy button is clicked
    await wrapper.find('button').trigger('click')

    // Then the util receives the text and the icon switches to 'check'
    expect(copyToClipboard).toHaveBeenCalledWith('copy me')
    expect(wrapper.find('i').attributes('data-icon')).toBe('check')

    // When 1500ms elapse
    vi.advanceTimersByTime(1500)
    await flushPromises()

    // Then the icon reverts to 'copy'
    expect(wrapper.find('i').attributes('data-icon')).toBe('copy')
  })

  it('M5: does not call the util when there is no text to copy', async () => {
    // Given a blank text prop the copy button is not rendered at all
    const wrapper = mountComp({ text: '' })

    // Then no copy button exists and the util is never called
    expect(wrapper.find('[data-icon="copy"]').exists()).toBe(false)
    expect(copyToClipboard).not.toHaveBeenCalled()
  })

  it('M6: leaves copied false when the util reports failure', async () => {
    // Given the util reports the copy failed
    copyToClipboard.mockReturnValue(false)
    const wrapper = mountComp({ text: 'copy me' })

    // When the copy button is clicked
    await wrapper.find('button').trigger('click')

    // Then the util was called and the icon stays 'copy'
    expect(copyToClipboard).toHaveBeenCalledWith('copy me')
    expect(wrapper.find('i').attributes('data-icon')).toBe('copy')
  })

  it('M7: Close button emits "close" and resets copied', async () => {
    // Given a modal with copied already true
    vi.useFakeTimers()
    const wrapper = mountComp({ text: 'copy me' })
    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(wrapper.find('i').attributes('data-icon')).toBe('check')

    // When the Close footer button is clicked
    const closeButton = wrapper.findAll('button').at(1)
    await closeButton.trigger('click')

    // Then 'close' is emitted and copied is reset
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.find('i').attributes('data-icon')).toBe('copy')
    vi.useRealTimers()
  })

  it('M8: re-opening the modal (open false -> true) resets copied', async () => {
    // Given a modal with copied already true
    vi.useFakeTimers()
    const wrapper = mountComp({ text: 'copy me' })
    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(wrapper.find('i').attributes('data-icon')).toBe('check')

    // When the modal closes then reopens
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })

    // Then copied is reset back to false
    expect(wrapper.find('i').attributes('data-icon')).toBe('copy')
    vi.useRealTimers()
  })
})
