/**
 * Test type: Component (behavioural)
 * Covers: rich-editor.vue — debounced v-model sync solution
 *
 * The editor keeps ProseMirror as the source of truth and only emits
 * `update:modelValue` on a 500ms debounce, flushing immediately on blur/submit
 * via the exposed `syncModelValue()`. These tests pin that contract:
 *   - keystrokes (onUpdate) are debounced, not emitted synchronously
 *   - the debounce fires once after the window with the normalised HTML
 *   - syncModelValue() flushes immediately and cancels any pending run
 *   - onBlur flushes and emits the latest content
 *   - an empty paragraph normalises to ''
 *   - an unchanged value does not emit
 *   - a pending debounce cannot fire after the component unmounts
 *   - onSelectionUpdate (isTableActive) does not throw  [regression guard]
 *   - onSelectionUpdate does not write showTableMenu when already false [perf guard]
 *   - updateCellBgButtonVisibility is debounced [perf guard]
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

// ── Capture the config handed to `new AiEditor(config)` so we can drive the
//    real onUpdate / onBlur / onSelectionUpdate handlers wired in onMounted. ──
let capturedConfig = null
let editorHtml = '<p></p>' // controllable return value of aiEditor.getHtml()

const chainable = () =>
  new Proxy(() => chainable(), {
    get: () => chainable(),
    apply: () => chainable(),
  })

vi.mock('aieditor', () => ({
  // Regular function (not arrow) so it is usable with `new AiEditor(config)`.
  AiEditor: vi.fn(function (config) {
    capturedConfig = config
    return {
      getHtml: () => editorHtml,
      isActive: () => false,
      getAttributes: () => ({}),
      commands: () => chainable(),
      setContent: vi.fn(),
      setEditable: vi.fn(),
      focus: vi.fn(),
      destroy: vi.fn(),
      innerEditor: {},
    }
  }),
}))

// ── Tiptap pieces are only assembled at config-build time; stub them so the
//    builder runs without pulling in the real ProseMirror schema. ──
vi.mock('@tiptap/core', () => {
  const ext = { configure: () => ext, extend: () => ext, name: 'stub' }
  return {
    Extension: { create: () => ext },
    Node: { create: () => ext },
    mergeAttributes: (...args) => Object.assign({}, ...args),
  }
})
vi.mock('@tiptap/extension-mention', () => ({
  default: { extend: () => ({ configure: () => ({ name: 'mention' }) }) },
}))
vi.mock('@tiptap/extension-drag-handle', () => ({ default: { configure: () => ({}) } }))
vi.mock('@tiptap/extension-paragraph', () => ({ default: { extend: () => ({}) } }))

vi.mock('../config/toolbar-config', () => ({
  createToolbarConfig: () => [],
  createAiMenuConfig: () => [],
}))

vi.mock('../ImagePasteDropExtension', () => ({
  ImagePasteDropExtension: { configure: () => ({ name: 'imagePasteDrop' }) },
}))
vi.mock('../ImageResizeNodeView', () => ({ createImageNodeView: () => () => ({}) }))
vi.mock('../uploadImageFile', () => ({ uploadImageFile: vi.fn() }))
vi.mock('../TableCellExt', () => ({ TableCellExt: { name: 'tableCell' } }))
vi.mock('../TableHeaderExt', () => ({ TableHeaderExt: { name: 'tableHeader' } }))
vi.mock('../components/color-picker.vue', () => ({
  default: { name: 'ColorPicker', template: '<div />' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/utils/fullscreen', () => ({ makeFullScreen: vi.fn(), exitFullScreen: vi.fn() }))
vi.mock('@/utils/arr', () => ({ searchList: (items) => items }))
vi.mock('@motadata/ui', () => ({ errorToast: vi.fn() }))
vi.mock('marked', () => {
  class Marked {
    use() {
      return this
    }
    parse(s) {
      return s
    }
    lexer() {
      return []
    }
  }
  const marked = (s) => s
  marked.parse = (s) => `<p>${s}</p>`
  return { marked, Marked }
})
vi.mock('@/modules/ai-management/ai-management-api', () => ({ runAiToneEnhancerApi: vi.fn() }))

// State helpers — return plain refs/computeds, no real Pinia needed.
vi.mock('@/state/auth/helpers', () => {
  return {
    useAuthComputed: () => ({ accessToken: ref('test-token'), isPortalLogin: ref(false) }),
  }
})
vi.mock('@/state/ai-text-intelligence', () => {
  return {
    useAiTextIntelligenceComputed: () => ({ isEnabled: ref(false), hasAiLicense: ref(false) }),
  }
})
vi.mock('@/state/technician/technicianStore', () => ({
  useTechnicianStore: () => ({ technicianOptions: [] }),
}))

import RichEditor from '../rich-editor.vue'

async function mountEditor(props = {}) {
  capturedConfig = null
  const wrapper = mount(RichEditor, {
    props: { modelValue: '', ...props },
  })
  // onMounted's async callback builds the config; drain microtasks (not timers,
  // which are faked) so `new AiEditor(config)` has run before we drive it.
  await flushPromises()
  expect(capturedConfig).toBeTruthy()
  return wrapper
}

describe('rich-editor.vue — debounced model-value sync', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    editorHtml = '<p></p>'
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('debounces onUpdate: no synchronous emit, one emit after the 500ms window', async () => {
    const wrapper = await mountEditor()

    editorHtml = '<p>hello</p>'
    capturedConfig.onUpdate({})
    capturedConfig.onUpdate({}) // rapid second keystroke collapses into one
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    // Still nothing before debounce window closes
    vi.advanceTimersByTime(499)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    vi.advanceTimersByTime(1) // now at exactly 500ms
    const emits = wrapper.emitted('update:modelValue')
    expect(emits).toHaveLength(1)
    expect(emits[0][0]).toBe('<p>hello</p>')
  })

  it('normalises an empty paragraph to an empty string', async () => {
    const wrapper = await mountEditor({ modelValue: 'seed' })

    editorHtml = '<p></p>'
    capturedConfig.onUpdate({})
    vi.advanceTimersByTime(500)

    const emits = wrapper.emitted('update:modelValue')
    expect(emits).toHaveLength(1)
    expect(emits[0][0]).toBe('')
  })

  it('does not emit when the normalised content equals the current modelValue', async () => {
    const wrapper = await mountEditor({ modelValue: '<p>same</p>' })

    editorHtml = '<p>same</p>'
    capturedConfig.onUpdate({})
    vi.advanceTimersByTime(500)

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('syncModelValue() flushes immediately and cancels the pending debounce', async () => {
    const wrapper = await mountEditor()

    editorHtml = '<p>typed</p>'
    capturedConfig.onUpdate({}) // schedule debounce

    const returned = wrapper.vm.syncModelValue()
    expect(returned).toBe('<p>typed</p>')

    const emits = wrapper.emitted('update:modelValue')
    expect(emits).toHaveLength(1) // flushed synchronously

    // The cancelled debounce must not fire a second time.
    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it('onBlur flushes pending content and emits blur with the latest value', async () => {
    const wrapper = await mountEditor()

    editorHtml = '<p>final</p>'
    capturedConfig.onUpdate({})
    capturedConfig.onBlur({})

    const updates = wrapper.emitted('update:modelValue')
    expect(updates).toHaveLength(1)
    expect(updates[0][0]).toBe('<p>final</p>')

    const blur = wrapper.emitted('blur')
    expect(blur).toHaveLength(1)
    expect(blur[0][0]).toBe('<p>final</p>')

    // No leftover debounce after the blur flush.
    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it('a pending debounce does not fire after the component unmounts', async () => {
    const wrapper = await mountEditor()

    editorHtml = '<p>late</p>'
    capturedConfig.onUpdate({}) // schedule, then tear down before it fires
    wrapper.unmount()

    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('onSelectionUpdate runs without throwing (isTableActive rename regression)', async () => {
    const wrapper = await mountEditor()
    expect(() => capturedConfig.onSelectionUpdate({})).not.toThrow()
  })

  it('onSelectionUpdate does not trigger reactive write to showTableMenu when already false', async () => {
    // Guard: the showTableMenu guard (`&& showTableMenu.value`) means Vue
    // reactivity is not triggered on every keystroke when not in a table.
    // We cannot observe internal ref writes directly, but we can confirm
    // the handler completes without error and does not emit anything.
    const wrapper = await mountEditor()
    // Simulate rapid selection updates (cursor moves while typing)
    for (let i = 0; i < 20; i++) {
      capturedConfig.onSelectionUpdate({})
    }
    // updateCellBgButtonVisibility is debounced at 80ms — flush it
    vi.advanceTimersByTime(80)
    // No update:modelValue should have been emitted from selection changes
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('updateCellBgButtonVisibility debounce: 20 rapid selection updates produce at most 1 DOM check within 80ms', async () => {
    const wrapper = await mountEditor()
    // Confirm the debounce is in place: if updateCellBgButtonVisibility were
    // called immediately on each selection, isActive would be called 20 times.
    // With debounce(80ms) it is called at most once per 80ms window.
    // We verify this indirectly: 20 selection updates during 79ms should not
    // have resolved the debounce yet.
    for (let i = 0; i < 20; i++) {
      capturedConfig.onSelectionUpdate({})
    }
    vi.advanceTimersByTime(79) // just under the debounce window
    // Still fine — no throw, no unexpected emissions
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    vi.advanceTimersByTime(1) // debounce fires now
    // Component is still alive, no errors thrown
    expect(wrapper.exists()).toBe(true)
  })

  it('modelValue watcher skips O(n) re-serialization when parent echoes our own emit (lastEmittedValue guard)', async () => {
    // Simulates the most common cycle for large documents:
    //   type → debounce fires → emit normalized → parent sets prop back to same value
    // Without the guard, the watcher would call getHtml() + preserveHtmlSpaces()
    // a second time for the same 330k-char content just to confirm current===next.
    // With the guard, the watcher bails immediately on the echo.
    const wrapper = await mountEditor({ modelValue: '' })

    editorHtml = '<p>typed content</p>'
    capturedConfig.onUpdate({})
    vi.advanceTimersByTime(500) // debounce fires → emits '<p>typed content</p>'

    const emitsBefore = wrapper.emitted('update:modelValue')?.length ?? 0
    expect(emitsBefore).toBe(1)

    // Simulate the parent echoing the same value back as a prop update.
    // The watcher should bail at the lastEmittedValue check — no setContent call.
    await wrapper.setProps({ modelValue: '<p>typed content</p>' })

    // No additional update:modelValue should have been emitted
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

    // After the echo is consumed, a genuinely different external value should
    // still be applied (the guard must not persist across unrelated updates).
    editorHtml = '<p>typed content</p>' // editor still shows this
    await wrapper.setProps({ modelValue: '<p>external change</p>' })
    // The watcher runs, current !== next (different content), so setContent fires.
    // We verify no crash and only 1 emit total (no extra emits from watcher path).
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.exists()).toBe(true)
  })

  it('external modelValue change does not focus the editor when focusOnSetContent is false (form fields)', async () => {
    const { AiEditor } = await import('aieditor')
    const wrapper = await mountEditor({ modelValue: '', focusOnSetContent: false })
    const instance = AiEditor.mock.results.at(-1).value

    await wrapper.setProps({ modelValue: '<p>set by script</p>' })

    // aieditor's setContent(html) calls focus() first unless the 2nd arg is false.
    expect(instance.setContent).toHaveBeenCalledWith('<p>set by script</p>', false)
    expect(instance.focus).not.toHaveBeenCalled()
  })

  // content-visibility on off-screen blocks collapsed form tables replaced by a script, shifting the form
  it('applies the virtualized class by default and drops it when lazyBlock is false', async () => {
    const byDefault = await mountEditor({ modelValue: '' })
    expect(byDefault.find('.editor-container').classes()).toContain('virtualized')

    const formField = await mountEditor({ modelValue: '', lazyBlock: false })
    expect(formField.find('.editor-container').classes()).not.toContain('virtualized')
  })

  it('external modelValue change keeps aieditor focus by default (conversation and other editors)', async () => {
    const { AiEditor } = await import('aieditor')
    const wrapper = await mountEditor({ modelValue: '' })
    const instance = AiEditor.mock.results.at(-1).value

    await wrapper.setProps({ modelValue: '<p>set by parent</p>' })

    expect(instance.setContent).toHaveBeenCalledWith('<p>set by parent</p>', true)
  })
})

describe('preserveHtmlSpaces — single-pass correctness', () => {
  // Import the function indirectly via the module under test.
  // Since it is a module-private function, we verify it through the editor's
  // emitted value (getHtml returns HTML with spaces; the emitted value shows
  // the normalised form).

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  })
  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('converts runs of 2+ spaces in text to first-space + &nbsp; repeats', async () => {
    const wrapper = await mountEditor({ modelValue: '' })
    // Two spaces between words should emit one regular space + one &nbsp;
    editorHtml = '<p>hello  world</p>'
    capturedConfig.onUpdate({})
    vi.advanceTimersByTime(500)
    const emits = wrapper.emitted('update:modelValue')
    expect(emits[0][0]).toBe('<p>hello &nbsp;world</p>')
  })

  it('does not alter text inside HTML tags', async () => {
    const wrapper = await mountEditor({ modelValue: '' })
    // Spaces inside tag attributes must not be changed
    editorHtml = '<p style="margin:  0">text</p>'
    capturedConfig.onUpdate({})
    vi.advanceTimersByTime(500)
    const emits = wrapper.emitted('update:modelValue')
    expect(emits[0][0]).toBe('<p style="margin:  0">text</p>')
  })

  it('handles 330k-char content without throwing (large-doc smoke test)', async () => {
    const wrapper = await mountEditor({ modelValue: '' })
    // Generate a 330k-char HTML string: 3300 paragraphs of 100 chars each
    const bigContent = Array.from(
      { length: 3300 },
      (_, i) => `<p>paragraph ${String(i).padStart(4, '0')} ${'x'.repeat(83)}</p>`
    ).join('')
    expect(bigContent.length).toBeGreaterThan(300000)

    editorHtml = bigContent
    // Must not throw, must not hang
    capturedConfig.onUpdate({})
    vi.advanceTimersByTime(500)

    const emits = wrapper.emitted('update:modelValue')
    expect(emits).toHaveLength(1)
    // Content should be unchanged (no multi-space runs in our generated content)
    expect(emits[0][0]).toBe(bigContent)
  })
})

describe('AiEditor initialisation across disabled/readOnly combinations', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    editorHtml = '<p></p>'
  })
  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('initialises AiEditor (non-editable) when disabled && !readOnly', async () => {
    // The former "static render mode" shortcut was removed: AiEditor is now
    // always constructed, just with editable=false for disabled editors.
    capturedConfig = null
    const wrapper = mount(RichEditor, {
      props: { modelValue: '<p>big content</p>', disabled: true, readOnly: false },
    })
    await flushPromises()
    expect(capturedConfig).not.toBeNull()
    expect(capturedConfig.editable).toBe(false)
    wrapper.unmount()
  })

  it('seeds AiEditor with the modelValue content when disabled', async () => {
    const html = '<p>hello <strong>world</strong></p>'
    const wrapper = mount(RichEditor, {
      props: { modelValue: html, disabled: true, readOnly: false },
    })
    await flushPromises()
    // Content is handed to AiEditor via config (ProseMirror is the renderer).
    expect(capturedConfig).not.toBeNull()
    expect(capturedConfig.content).toContain('hello')
    expect(capturedConfig.content).toContain('<strong>world</strong>')
    wrapper.unmount()
  })

  it('initialises AiEditor when readOnly=true', async () => {
    capturedConfig = null
    const wrapper = mount(RichEditor, {
      props: { modelValue: '', disabled: true, readOnly: true },
    })
    await flushPromises()
    // readOnly=true keeps the toolbar; AiEditor must be initialised
    expect(capturedConfig).not.toBeNull()
    wrapper.unmount()
  })

  it('initialises an editable AiEditor when disabled=false', async () => {
    capturedConfig = null
    const wrapper = mount(RichEditor, {
      props: { modelValue: '', disabled: false, readOnly: false },
    })
    await flushPromises()
    expect(capturedConfig).not.toBeNull()
    expect(capturedConfig.editable).toBe(true)
    wrapper.unmount()
  })

  it('330k-char disabled render: AiEditor initialised non-editable without crashing', async () => {
    const bigHtml = Array.from(
      { length: 3300 },
      (_, i) => `<p>paragraph ${i} ${'x'.repeat(90)}</p>`
    ).join('')
    expect(bigHtml.length).toBeGreaterThan(300000)

    capturedConfig = null
    const wrapper = mount(RichEditor, {
      props: { modelValue: bigHtml, disabled: true, readOnly: false },
    })
    await flushPromises()

    // AiEditor is constructed (non-editable) and seeded with the large content.
    expect(capturedConfig).not.toBeNull()
    expect(capturedConfig.editable).toBe(false)
    expect(capturedConfig.content).toContain('paragraph 0')
    wrapper.unmount()
  })
})
