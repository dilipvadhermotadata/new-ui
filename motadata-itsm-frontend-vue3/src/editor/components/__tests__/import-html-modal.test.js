import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-codemirror', () => ({
  Codemirror: {
    name: 'Codemirror',
    template: '<div class="codemirror" />',
    props: ['modelValue', 'extensions'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('codemirror', () => ({
  basicSetup: [],
}))

vi.mock('@codemirror/view', () => ({
  EditorView: { lineWrapping: {} },
}))

vi.mock('@codemirror/lang-html', () => ({
  html: vi.fn(() => ({})),
}))

vi.mock('dompurify', () => ({
  default: { sanitize: vi.fn((html) => html) },
}))

import ImportHtmlModal from '../import-html-modal.vue'
import importHtmlModalSrc from '../import-html-modal.vue?raw'

describe('import-html-modal.vue', () => {
  function mountComponent(props = {}) {
    return mount(ImportHtmlModal, {
      props: { open: false, value: '', ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('internalOpen getter returns props.open', () => {
    const wrapper = mountComponent({ open: true })
    const setup = wrapper.vm.$.setupState
    expect(setup.internalOpen).toBe(true)
  })

  it('internalOpen setter emits update:open', async () => {
    const wrapper = mountComponent({ open: false })
    const setup = wrapper.vm.$.setupState
    setup.internalOpen = true
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([true])
  })

  it('htmlInputLabel returns "HTML Input" when t returns key unchanged', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    // t returns the key (e.g. 'html_input'), which !== 'HTML Input' fallback is returned
    expect(setup.htmlInputLabel).toBe('HTML Input')
  })

  it('previewLabel returns "Preview" when t returns key unchanged', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    expect(setup.previewLabel).toBe('Preview')
  })

  it('onCodeChange updates rawHtml', async () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    setup.onCodeChange('<p>Hello</p>')
    await wrapper.vm.$nextTick()
    expect(setup.rawHtml).toBe('<p>Hello</p>')
  })

  it('watch: when open=true sets rawHtml from props.value', async () => {
    const wrapper = mountComponent({ open: true, value: '<p>test</p>' })
    await wrapper.vm.$nextTick()
    const setup = wrapper.vm.$.setupState
    // rawHtml should be set (possibly formatted) from props.value
    expect(setup.rawHtml).toContain('<p>')
    expect(setup.rawHtml).toContain('test')
  })

  it('watch: when open=false clears rawHtml to empty string', async () => {
    const wrapper = mountComponent({ open: true, value: '<p>test</p>' })
    await wrapper.vm.$nextTick()
    await wrapper.setProps({ open: false })
    await wrapper.vm.$nextTick()
    const setup = wrapper.vm.$.setupState
    expect(setup.rawHtml).toBe('')
  })

  describe('normalizeHtml', () => {
    it('returns "" for null/empty', () => {
      const wrapper = mountComponent()
      const { normalizeHtml } = wrapper.vm.$.setupState
      expect(normalizeHtml('')).toBe('')
      expect(normalizeHtml(null)).toBe('')
      expect(normalizeHtml(undefined)).toBe('')
    })

    it('returns "" for "<p></p>"', () => {
      const wrapper = mountComponent()
      const { normalizeHtml } = wrapper.vm.$.setupState
      expect(normalizeHtml('<p></p>')).toBe('')
    })

    it('returns "" for "<p><br></p>"', () => {
      const wrapper = mountComponent()
      const { normalizeHtml } = wrapper.vm.$.setupState
      expect(normalizeHtml('<p><br></p>')).toBe('')
    })

    it('keeps whitespace between tags, which can render', () => {
      const wrapper = mountComponent()
      const { normalizeHtml } = wrapper.vm.$.setupState
      const result = normalizeHtml('<div>   <span>hello</span>   </div>')
      expect(result).toBe('<div>   <span>hello</span>   </div>')
    })
  })

  it('handleCancel emits update:open false', async () => {
    const wrapper = mountComponent({ open: true })
    const setup = wrapper.vm.$.setupState
    setup.handleCancel()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    const events = wrapper.emitted('update:open')
    expect(events[events.length - 1]).toEqual([false])
  })

  it('handleInsert emits insert and update:open false', async () => {
    const wrapper = mountComponent({ open: true })
    const setup = wrapper.vm.$.setupState
    setup.rawHtml = '<p>Hello world</p>'
    await wrapper.vm.$nextTick()
    setup.handleInsert()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('insert')).toBeTruthy()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    const openEvents = wrapper.emitted('update:open')
    expect(openEvents[openEvents.length - 1]).toEqual([false])
  })
})

// TFS-51037: inside a click-triggered ant popover (Report/Dashboard Export) the teleported modal's
// clicks counted as outside clicks, so the popover closed and destroyed the HTML editor.
describe('import-html-modal.vue inside an ant popover (TFS-51037)', () => {
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

  async function mountInPopover({ modalOpen = true } = {}) {
    const { defineComponent, h, ref: vueRef } = await import('vue')
    const { Popover } = await import('ant-design-vue')
    const popoverOpen = vueRef(true)
    const Host = defineComponent({
      setup: () => () =>
        h(
          Popover,
          {
            trigger: 'click',
            open: popoverOpen.value,
            destroyTooltipOnHide: true,
            'onUpdate:open': (val) => (popoverOpen.value = val),
          },
          {
            default: () => h('button', { class: 'popover-trigger' }, 'Export'),
            content: () => h(ImportHtmlModal, { open: modalOpen, value: '<p>Default</p>' }),
          }
        ),
    })
    // setup.js stubs ATooltip, which Popover renders through; the real one is needed here
    const wrapper = mount(Host, { attachTo: document.body, global: { stubs: { ATooltip: false } } })
    await pause(50)
    return { wrapper, popoverOpen }
  }

  // Stands in for the modal DOM ant teleports to <body> with our wrapClassName.
  function appendModalWrap() {
    const wrap = document.createElement('div')
    wrap.className = 'import-html-modal-wrap'
    const editable = document.createElement('div')
    wrap.appendChild(editable)
    document.body.appendChild(wrap)
    return { wrap, editable }
  }

  function pointerDown(target) {
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  }

  it('keeps the host popover open when the user clicks inside the HTML modal', async () => {
    const { wrapper, popoverOpen } = await mountInPopover()
    const { wrap, editable } = appendModalWrap()

    pointerDown(editable)
    await pause(200)

    expect(popoverOpen.value).toBe(true)
    wrap.remove()
    wrapper.unmount()
  })

  it('still lets a genuine outside click close the host popover', async () => {
    const { wrapper, popoverOpen } = await mountInPopover()
    const outside = document.createElement('div')
    document.body.appendChild(outside)

    pointerDown(outside)
    await pause(200)

    expect(popoverOpen.value).toBe(false)
    outside.remove()
    wrapper.unmount()
  })

  it('stops claiming clicks once the HTML modal is closed', async () => {
    const { wrapper, popoverOpen } = await mountInPopover({ modalOpen: false })
    const { wrap, editable } = appendModalWrap()

    pointerDown(editable)
    await pause(200)

    expect(popoverOpen.value).toBe(false)
    wrap.remove()
    wrapper.unmount()
  })

  it('sets the wrap class the click guard matches on', () => {
    expect(importHtmlModalSrc).toMatch(/<MModal[^>]*:overlay-class-name="MODAL_WRAP_CLASS"/)
    expect(importHtmlModalSrc).toContain("const MODAL_WRAP_CLASS = 'import-html-modal-wrap'")
  })
})
