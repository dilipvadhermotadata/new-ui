import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'
import { Schema, DOMParser as PMDOMParser } from 'prosemirror-model'
import { EditorState, TextSelection } from 'prosemirror-state'

// Capture AiEditor mock
const { mockAiEditorCommands, mockAiEditorInstance, aiEditorConfig } = vi.hoisted(() => {
  const aiEditorConfig = { current: null }
  const mockAiEditorCommands = {
    setContent: vi.fn(),
    insertContent: vi.fn(),
    insertTable: vi.fn(),
    setCellAttribute: vi.fn(),
    mergeCells: vi.fn(),
    addColumnBefore: vi.fn(),
    addColumnAfter: vi.fn(),
    deleteColumn: vi.fn(),
    addRowBefore: vi.fn(),
    addRowAfter: vi.fn(),
    deleteRow: vi.fn(),
    deleteTable: vi.fn(),
    setFontFamily: vi.fn(),
    unsetFontFamily: vi.fn(),
    setFontSize: vi.fn(),
    unsetFontSize: vi.fn(),
    setColor: vi.fn(),
    setHighlight: vi.fn(),
    setLink: vi.fn(),
    setImage: vi.fn(),
    setTextAlign: vi.fn(),
    toggleHeading: vi.fn(),
    setParagraph: vi.fn(),
  }
  const mockAiEditorInstance = {
    commands: vi.fn(() => mockAiEditorCommands),
    focus: vi.fn(),
    focusStart: vi.fn(),
    focusEnd: vi.fn(),
    destroy: vi.fn(),
    setContent: vi.fn(),
    setEditable: vi.fn(),
    getHtml: vi.fn(() => '<p>existing</p>'),
    getText: vi.fn(() => 'sample text'),
    getAttributes: vi.fn(() => ({})),
    isActive: vi.fn(() => false),
  }
  return { mockAiEditorCommands, mockAiEditorInstance, aiEditorConfig }
})

vi.mock('aieditor', () => {
  class AiEditorMock {
    constructor(config) {
      aiEditorConfig.current = config
      Object.assign(this, mockAiEditorInstance)
    }
  }
  return { AiEditor: AiEditorMock }
})

vi.mock('aieditor/dist/style.css', () => ({}))

vi.mock('@tiptap/extension-mention', () => ({
  default: {
    extend: () => ({
      configure: () => ({ name: 'mention' }),
    }),
  },
}))

const { disableTabConfig } = vi.hoisted(() => ({ disableTabConfig: { current: null } }))

vi.mock('@tiptap/core', () => ({
  Extension: {
    create: vi.fn((config) => {
      disableTabConfig.current = config
      return {}
    }),
  },
  Node: { create: vi.fn(() => ({ extend: vi.fn(() => ({})), configure: vi.fn(() => ({})) })) },
  mergeAttributes: vi.fn((x) => x),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { AI_TONE_ENHANCER: 'ai_tone' },
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  runAiToneEnhancerApi: vi.fn().mockResolvedValue('<p>enhanced</p>'),
}))

vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({
    isEnabled: ref(false),
    hasAiLicense: ref(false),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    accessToken: ref('tok'),
    isPortalLogin: ref(false),
  }),
}))

vi.mock('@/state/technician/technicianStore', () => ({
  useTechnicianStore: () => ({
    technicianOptions: [],
  }),
}))

vi.mock('@/utils/arr', () => ({
  searchList: (l) => l,
}))

vi.mock('@motadata/ui', () => ({
  errorToast: vi.fn(),
}))

vi.mock('@/utils/fullscreen', () => ({
  makeFullScreen: vi.fn(),
  exitFullScreen: vi.fn(),
}))

vi.mock('../config/toolbar-config', () => ({
  createToolbarConfig: vi.fn(() => [{ tip: 'Bold' }, { tip: 'Italic' }, 'image', { tip: 'Image' }]),
  createAiMenuConfig: vi.fn(() => []),
  getFormatItemMeta: vi.fn(() => []),
  applyAlign: vi.fn(),
}))

vi.mock('@/assets/icons/editor-toolbar', () => ({
  collapseIcon: '<svg></svg>',
  fullscreenIcon: '<svg></svg>',
}))

vi.mock('../ImagePasteDropExtension', () => ({
  ImagePasteDropExtension: {
    create: vi.fn(() => ({})),
    configure: vi.fn(() => ({ name: 'imagePasteDrop' })),
  },
}))

vi.mock('../uploadImageFile', () => ({
  uploadImageFile: vi.fn(() => Promise.resolve('http://img.test')),
}))

vi.mock('../ImageResizeNodeView', () => ({
  createImageNodeView: vi.fn(() => () => {}),
}))

vi.mock('../TableCellExt', () => ({
  TableCellExt: {},
}))

vi.mock('../TableHeaderExt', () => ({
  TableHeaderExt: {},
}))

vi.mock('marked', () => ({
  Marked: class {
    lexer = () => []
    parse = (v) => v
  },
}))

vi.mock('../font-family', () => ({
  DEFAULT_FONT_FAMILY: 'Arial',
}))

// Stub the AI menu: it pulls SolutionPreviewPopover -> markdown.js -> `Marked`,
// which the global `marked` mock does not export, and that breaks module load.
vi.mock('@/components/conversation/ai-assistant-popover.vue', () => ({
  default: { name: 'AiAssistantPopover', template: '<div />' },
}))

vi.mock('@/components/ai/ai-generating-indicator.vue', () => ({
  default: { name: 'AiGeneratingIndicator', template: '<div />' },
}))

vi.mock('../components/import-html-modal.vue', () => ({
  default: { name: 'ImportHtmlModal', template: '<div />' },
}))

vi.mock('../components/image-preview-modal.vue', () => ({
  default: { name: 'ImagePreviewModal', template: '<div />' },
}))

vi.mock('../components/video-url-popover.vue', () => ({
  default: { name: 'VideoUrlPopover', template: '<div />' },
}))

vi.mock('../components/link-popover.vue', () => ({
  default: { name: 'LinkPopover', template: '<div />' },
}))

vi.mock('../components/image-url-popover.vue', () => ({
  default: { name: 'ImageUrlPopover', template: '<div />' },
}))

vi.mock('../components/font-family-popover.vue', () => ({
  default: { name: 'FontFamilyPopover', template: '<div />' },
}))

vi.mock('../components/font-size-popover.vue', () => ({
  default: { name: 'FontSizePopover', template: '<div />' },
}))

vi.mock('../../components/color-picker.vue', () => ({
  default: { name: 'ColorPicker', template: '<div />' },
}))

import RichEditor from '../rich-editor.vue'

const stubs = {
  MDropdown: true,
  MMenu: true,
  MMenuItem: true,
  AiGeneratingIndicator: true,
  ImportHtmlModal: true,
  ImagePreviewModal: true,
  VideoUrlPopover: true,
  LinkPopover: true,
  ImageUrlPopover: true,
  FontFamilyPopover: true,
  FontSizePopover: true,
  ColorPicker: true,
}

const mountComp = (props = {}) =>
  shallowMount(RichEditor, {
    props: { modelValue: '<p>x</p>', ...props },
    global: { stubs },
    attachTo: document.body,
  })

const flush = async () => {
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
}

describe('RichEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const w = mountComp()
    expect(w.exists()).toBe(true)
  })

  it('initializes AiEditor instance on mount', async () => {
    const w = mountComp()
    await flush()
    expect(typeof w.vm.focus).toBe('function')
  })

  describe('DisableTab list-item Tab handling (TFS-46134)', () => {
    const fakeEditor = (activeType) => ({
      isActive: (type) => type === activeType,
      commands: {
        sinkListItem: vi.fn(() => true),
        liftListItem: vi.fn(() => true),
      },
    })

    it('Tab sinks the active taskItem (checklist row), not a plain listItem', () => {
      mountComp()
      const editor = fakeEditor('taskItem')
      const shortcuts = disableTabConfig.current.addKeyboardShortcuts()
      shortcuts.Tab({ editor })
      expect(editor.commands.sinkListItem).toHaveBeenCalledWith('taskItem')
    })

    it('Shift-Tab lifts the active taskItem (checklist row), not a plain listItem', () => {
      mountComp()
      const editor = fakeEditor('taskItem')
      const shortcuts = disableTabConfig.current.addKeyboardShortcuts()
      shortcuts['Shift-Tab']({ editor })
      expect(editor.commands.liftListItem).toHaveBeenCalledWith('taskItem')
    })

    it('Tab sinks a plain listItem when no taskItem is active', () => {
      mountComp()
      const editor = fakeEditor('listItem')
      const shortcuts = disableTabConfig.current.addKeyboardShortcuts()
      shortcuts.Tab({ editor })
      expect(editor.commands.sinkListItem).toHaveBeenCalledWith('listItem')
    })

    it('Tab is swallowed (returns true) without invoking sinkListItem when no list row is active', () => {
      mountComp()
      const editor = fakeEditor(null)
      const shortcuts = disableTabConfig.current.addKeyboardShortcuts()
      const handled = shortcuts.Tab({ editor })
      expect(handled).toBe(true)
      expect(editor.commands.sinkListItem).not.toHaveBeenCalled()
    })
  })

  describe('extension filtering', () => {
    const stubExt = (name) => ({
      name,
      options: {},
      extend: (config) => ({ ...config, name }),
      configure: (options) => ({ name, configuredWith: options }),
    })

    const buildExtensions = async (names, props = {}) => {
      mountComp(props)
      await flush()
      return aiEditorConfig.current.onCreateBefore({}, names.map(stubExt))
    }

    const namesOf = (extensions) => extensions.map((ext) => ext.name)

    // Pasted <pre>/<code> must degrade to plain text — a code block nested in a
    // table cell wrecks the layout, and no toolbar button creates either one.
    it('drops the code block extension', async () => {
      const names = namesOf(await buildExtensions(['image', 'codeBlock', 'paragraph']))
      expect(names).not.toContain('codeBlock')
      expect(names).toContain('paragraph')
    })

    // The inline `code` mark is a StarterKit child, so it survives name filtering.
    it('turns off the StarterKit inline code mark', async () => {
      const built = await buildExtensions(['image', 'starterKit'])
      const starterKit = built.find((ext) => ext.name === 'starterKit')
      expect(starterKit.configuredWith).toEqual({ code: false })
    })

    // prosemirror-tables sums cellMinWidth into table.style.minWidth for every
    // column without a colwidth, so 100 (Vue 2's ResizableTable colwidth) is what
    // makes a table wider than its container scroll instead of collapsing.
    it('gives the table extension a 100px cell minimum', async () => {
      const built = await buildExtensions(['image', 'table'])
      const table = built.find((ext) => ext.name === 'table')
      expect(table.configuredWith).toEqual({ cellMinWidth: 100 })
    })

    it('drops the extensions replaced by custom ones and honours disallowedExtensions', async () => {
      const names = namesOf(
        await buildExtensions(
          ['image', 'mention', 'tableBubble', 'linkBubble', 'paragraph', 'blockquote'],
          { disallowedExtensions: ['blockquote'] }
        )
      )
      expect(names).not.toContain('tableBubble')
      expect(names).not.toContain('linkBubble')
      expect(names).not.toContain('blockquote')
      expect(names.filter((name) => name === 'image')).toHaveLength(1) // custom image only
    })

    // Outlook strips <mark>, so a highlighted line arrived unhighlighted.
    it('renders highlights as <span> and still parses legacy <mark>', async () => {
      const built = await buildExtensions(['image', 'highlight'])
      const highlight = built.find((ext) => ext.name === 'highlight')
      const attrs = { 'data-color': '#7ed321', style: 'background-color: #7ed321' }
      expect(highlight.renderHTML({ HTMLAttributes: attrs })).toEqual(['span', attrs, 0])
      // No data-color to parse back, so Mod-Shift-h must stay a <mark>.
      expect(highlight.renderHTML({ HTMLAttributes: {} })).toEqual(['mark', {}, 0])
      expect(highlight.parseHTML().map((r) => r.tag)).toEqual(['mark', 'span[data-color]'])
      // Must beat aieditor's textStyle (101), which claims every span[style] first.
      expect(highlight.priority).toBeGreaterThan(101)
    })
  })

  describe('plain-text clipboard', () => {
    // A table nests table > row > cell > paragraph, and ProseMirror's default
    // serializer puts a blank line between every block -- a copied table used to
    // reach Notepad with blank lines between cells. `cell` stands in for that
    // nesting without pulling in the whole table schema.
    const schema = new Schema({
      nodes: {
        doc: { content: 'block+' },
        table: { group: 'block', content: 'row+' },
        row: { content: 'cell+' },
        cell: { group: 'block', content: 'paragraph+' },
        paragraph: { group: 'block', content: 'inline*' },
        horizontal_rule: { group: 'block' },
        hardBreak: { group: 'inline', inline: true },
        // tiptap compiles an extension's renderText() down to this spec.toText,
        // which is how a mention describes its own plain text.
        mention: {
          group: 'inline',
          inline: true,
          atom: true,
          attrs: { id: { default: null }, label: { default: null } },
          toText: ({ node }) => `@${node.attrs.label ?? node.attrs.id}`,
        },
        emoji: { group: 'inline', inline: true, atom: true },
        text: { group: 'inline' },
      },
    })
    const cell = (text) =>
      schema.node('cell', null, [schema.node('paragraph', null, schema.text(text))])
    const para = (...content) => schema.node('paragraph', null, content)

    const setProps = vi.fn()

    beforeEach(() => {
      setProps.mockClear()
      mockAiEditorInstance.innerEditor = { view: { setProps } }
    })

    afterEach(() => {
      delete mockAiEditorInstance.innerEditor
    })

    it('installs a serializer that joins nested blocks with a single newline', async () => {
      mountComp()
      await flush()

      const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
      const content = schema.node('doc', null, [cell('a'), cell('b')]).content

      expect(serialize({ content })).toBe('a\nb')
    })

    // aieditor's paste plugin turns every newline from a plain-text paste into a
    // <br>, so a round-trip through Notepad collapsed onto one line without these.
    it('keeps blank lines and hard breaks', async () => {
      mountComp()
      await flush()

      const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
      const content = schema.node('doc', null, [
        para(schema.text('a'), schema.node('hardBreak'), schema.text('b')),
        para(),
        para(schema.text('c')),
      ]).content

      expect(serialize({ content })).toBe('a\nb\n\nc')
    })

    it('puts every table cell on its own line', async () => {
      mountComp()
      await flush()

      const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
      const row = (...cells) => schema.node('row', null, cells)
      const content = schema.node('doc', null, [
        schema.node('table', null, [row(cell('a1'), cell('a2')), row(cell('b1'), cell('b2'))]),
      ]).content

      expect(serialize({ content })).toBe('a1\na2\nb1\nb2')
    })

    // A break the user typed inside a cell is content, not layout: it survives.
    it('keeps breaks and blocks inside a cell on their own lines', async () => {
      mountComp()
      await flush()

      const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
      const richCell = schema.node('cell', null, [
        para(schema.text('a'), schema.node('hardBreak'), schema.text('b')),
        para(schema.text('c')),
      ])
      const content = schema.node('doc', null, [
        schema.node('table', null, [schema.node('row', null, [richCell, cell('d')])]),
      ]).content

      expect(serialize({ content })).toBe('a\nb\nc\nd')
    })

    it('skips blocks that carry no text', async () => {
      mountComp()
      await flush()

      const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
      const content = schema.node('doc', null, [
        para(schema.text('a')),
        schema.node('horizontal_rule'),
        para(schema.text('b')),
      ]).content

      expect(serialize({ content })).toBe('a\nb')
    })

    // Vue 2's mention node held its "@label" as real text, so it survived a copy.
    // tiptap keeps the label in attrs and exposes it through spec.toText instead.
    it('lets a leaf node serialize itself through spec.toText', async () => {
      mountComp()
      await flush()

      const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
      const mention = schema.node('mention', { label: 'john' })
      const content = schema.node('doc', null, [
        para(schema.text('Hi '), mention, schema.text(' please check')),
      ]).content
      const inCell = schema.node('doc', null, [
        schema.node('table', null, [
          schema.node('row', null, [
            schema.node('cell', null, [para(schema.text('Hi '), mention)]),
            cell('x'),
          ]),
        ]),
      ]).content

      expect(serialize({ content })).toBe('Hi @john please check')
      expect(serialize({ content: inCell })).toBe('Hi @john\nx')
    })

    it('drops a leaf node that declares no text of its own', async () => {
      mountComp()
      await flush()

      const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
      const content = schema.node('doc', null, [
        para(schema.text('a'), schema.node('emoji'), schema.text('b')),
      ]).content

      expect(serialize({ content })).toBe('ab')
    })

    // Every case above hands the serializer a fragment of blocks. A selection that
    // stays inside one paragraph slices open at depth 0 instead, so the fragment
    // holds bare inline nodes -- reading .content off those yields nothing.
    describe('selections that do not start on a block boundary', () => {
      const doc = schema.node('doc', null, [
        para(schema.text('hello world')),
        para(schema.text('second para')),
      ])

      it('serializes a selection inside a single paragraph', async () => {
        mountComp()
        await flush()

        const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
        const slice = doc.slice(2, 10)

        expect(slice.openStart).toBe(0) // guards the premise of this test
        expect(serialize(slice)).toBe('ello wor')
      })

      it('serializes a leaf inside a partial selection through spec.toText', async () => {
        mountComp()
        await flush()

        const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
        const withMention = schema.node('doc', null, [
          para(schema.text('Hi '), schema.node('mention', { label: 'john' }), schema.text('!')),
        ])

        expect(serialize(withMention.slice(2, 5))).toBe('i @john')
      })

      it('still splits blocks when the selection spans two paragraphs', async () => {
        mountComp()
        await flush()

        const serialize = setProps.mock.calls.at(-1)[0].clipboardTextSerializer
        const slice = doc.slice(7, 20)

        expect(slice.openStart).toBe(1) // block path, not the inline shortcut
        expect(serialize(slice)).toBe('world\nsecond')
      })
    })
  })

  describe('plain-text paste', () => {
    const setProps = vi.fn()

    // parseSlice needs a schema that can round-trip through the DOM, so these
    // nodes carry the parseDOM/toDOM the serializer tests above did not need.
    const pasteSchema = new Schema({
      nodes: {
        doc: { content: 'block+' },
        paragraph: {
          group: 'block',
          content: 'inline*',
          parseDOM: [{ tag: 'p' }],
          toDOM: () => ['p', 0],
        },
        codeBlock: {
          group: 'block',
          content: 'text*',
          code: true,
          parseDOM: [{ tag: 'pre' }],
          toDOM: () => ['pre', 0],
        },
        hardBreak: {
          group: 'inline',
          inline: true,
          parseDOM: [{ tag: 'br' }],
          toDOM: () => ['br'],
        },
        text: { group: 'inline' },
      },
    })
    const p = (text) => pasteSchema.node('paragraph', null, text ? pasteSchema.text(text) : [])

    // aieditor's pasteExt pushes plain text through parseMarkdown(), which eats
    // tabs and leading indentation. A direct view prop outranks every plugin, so
    // the handler below is what actually runs for a text/plain paste.
    const pasteEvent = (data) => ({ clipboardData: { getData: (type) => data[type] ?? '' } })

    // A real state, not a stub: the handler builds a slice against view.state.schema
    // and dispatches it, so only the resulting document proves the paste landed right.
    const viewWith = (blocks, caret) => {
      let state = EditorState.create({ doc: pasteSchema.node('doc', null, blocks) })
      if (caret !== undefined)
        state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, caret)))
      const view = {
        get state() {
          return state
        },
        dispatch: (tr) => {
          state = state.apply(tr)
        },
      }
      return view
    }
    const textOf = (view) =>
      view.state.doc.content.content
        .map((node) => node.textBetween(0, node.content.size, '\n', () => '\n'))
        .join('\n\n')

    const handlerAfterMount = async () => {
      mountComp()
      await flush()
      return setProps.mock.calls.at(-1)[0].handlePaste
    }

    beforeEach(() => {
      setProps.mockClear()
      mockAiEditorCommands.insertContent.mockClear()
      mockAiEditorInstance.innerEditor = { view: { setProps } }
    })

    afterEach(() => {
      delete mockAiEditorInstance.innerEditor
    })

    // The caret sits mid-word, where a whole <p> cannot merge: inserting one splits
    // the block into three. The pasted text has to join the text it landed in.
    it('merges into the paragraph the caret sits in', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p('helloworld')], 6)

      const handled = handlePaste(view, pasteEvent({ 'text/plain': 'PASTE' }))

      expect(handled).toBe(true) // stops pasteExt from running as well
      expect(view.state.doc.childCount).toBe(1)
      expect(textOf(view)).toBe('helloPASTEworld')
    })

    it('appends at the end of a paragraph without starting a new one', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p('Hello ')], 7)

      handlePaste(view, pasteEvent({ 'text/plain': 'world' }))

      expect(view.state.doc.childCount).toBe(1)
      expect(textOf(view)).toBe('Hello world')
    })

    it('replaces the selected text rather than inserting beside it', async () => {
      const handlePaste = await handlerAfterMount()
      let state = EditorState.create({ doc: pasteSchema.node('doc', null, [p('keep drop keep')]) })
      state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 6, 10)))
      const view = {
        get state() {
          return state
        },
        dispatch: (tr) => {
          state = state.apply(tr)
        },
      }

      handlePaste(view, pasteEvent({ 'text/plain': 'new' }))

      expect(state.doc.firstChild.textContent).toBe('keep new keep')
    })

    it('fills an empty editor without leaving a blank paragraph behind', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p()], 1)

      handlePaste(view, pasteEvent({ 'text/plain': 'hello world' }))

      expect(view.state.doc.childCount).toBe(1)
      expect(textOf(view)).toBe('hello world')
    })

    it('keeps tab indentation and line breaks that markdown parsing would eat', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p()], 1)

      handlePaste(view, pasteEvent({ 'text/plain': '\tfirst\n\tsecond' }))

      // textToHtml renders a tab as four non-breaking spaces
      expect(textOf(view)).toBe('\u00a0\u00a0\u00a0\u00a0first\n\u00a0\u00a0\u00a0\u00a0second')
    })

    // A run of plain spaces becomes "space + nbsp * (n-1)", so the leading one is a
    // real space -- the whitespace the DOM parser collapses by default.
    it('keeps a run of spaces that DOM parsing would collapse', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p()], 1)

      handlePaste(view, pasteEvent({ 'text/plain': '    indented' }))

      expect(textOf(view)).toBe(' \u00a0\u00a0\u00a0indented')
    })

    // A blank line stays a blank line inside the block: two hard breaks, no new
    // paragraph, so the block the caret sits in is never split.
    it('keeps a blank line as two hard breaks in the same paragraph', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p()], 1)

      handlePaste(view, pasteEvent({ 'text/plain': 'a\n\nb' }))

      expect(view.state.doc.childCount).toBe(1)
      expect(textOf(view)).toBe('a\n\nb')
    })

    // Notepad copies CRLF; untouched, the blank-line split never matches and
    // every CR lands in the document as a stray character.
    it('treats Windows CRLF exactly like LF', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p()], 1)

      handlePaste(view, pasteEvent({ 'text/plain': '\tfirst\r\n\tsecond\r\n\r\nnext' }))

      expect(view.state.doc.childCount).toBe(1)
      expect(textOf(view)).toBe(
        '\u00a0\u00a0\u00a0\u00a0first\n\u00a0\u00a0\u00a0\u00a0second\n\nnext'
      )
    })

    // Stripping the separator paragraphs leaves an all-blank paste with an empty
    // slice; replaceSelection must still be a no-op rather than throw.
    it('survives a paste that is nothing but blank lines', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p('keep')], 3)

      expect(() => handlePaste(view, pasteEvent({ 'text/plain': '\r\n\r\n' }))).not.toThrow()
      expect(textOf(view)).toBe('keep')
    })

    it('escapes markup so pasted text is never parsed as HTML', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p()], 1)

      handlePaste(view, pasteEvent({ 'text/plain': '<img src=x onerror=alert(1)>' }))

      expect(textOf(view)).toBe('<img src=x onerror=alert(1)>')
    })

    // The three cases below stay with aieditor's own handling.
    it('defers a paste that carries HTML', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p('before')], 4)

      const handled = handlePaste(
        view,
        pasteEvent({ 'text/plain': 'hello', 'text/html': '<p>hello</p>' })
      )

      expect(handled).toBe(false)
      expect(textOf(view)).toBe('before')
    })

    it('defers a paste into a code block, where indentation is already literal', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([pasteSchema.node('codeBlock', null, pasteSchema.text('code'))], 3)

      const handled = handlePaste(view, pasteEvent({ 'text/plain': '\tindented' }))

      expect(handled).toBe(false)
      expect(textOf(view)).toBe('code')
    })

    it('defers an empty or file-only paste', async () => {
      const handlePaste = await handlerAfterMount()
      const view = viewWith([p('before')], 4)

      expect(handlePaste(view, pasteEvent({ 'text/plain': '' }))).toBe(false)
      expect(handlePaste(view, { clipboardData: null })).toBe(false)
      expect(textOf(view)).toBe('before')
    })
  })

  it('exposes focus method (defaults to focusEnd)', async () => {
    const w = mountComp()
    await flush()
    expect(typeof w.vm.focus).toBe('function')
    w.vm.focus()
    expect(mockAiEditorInstance.focusEnd).toHaveBeenCalled()
  })

  it('focus("start") caret goes to the start (focusStart, not full focus)', async () => {
    const w = mountComp()
    await flush()
    w.vm.focus('start')
    expect(mockAiEditorInstance.focusStart).toHaveBeenCalled()
    expect(mockAiEditorInstance.focusEnd).not.toHaveBeenCalled()
  })

  it('focus("end") caret goes to the end (focusEnd, not focusStart)', async () => {
    const w = mountComp()
    await flush()
    w.vm.focus('end')
    expect(mockAiEditorInstance.focusEnd).toHaveBeenCalled()
    expect(mockAiEditorInstance.focusStart).not.toHaveBeenCalled()
  })

  it('focus() with an unknown type falls back to plain focus', async () => {
    const w = mountComp()
    await flush()
    w.vm.focus('somewhere')
    expect(mockAiEditorInstance.focus).toHaveBeenCalled()
  })

  it('exposes addContentAtCurrentPosition', async () => {
    const w = mountComp()
    await flush()
    expect(typeof w.vm.addContentAtCurrentPosition).toBe('function')
    w.vm.addContentAtCurrentPosition('hello')
    expect(mockAiEditorCommands.insertContent).toHaveBeenCalled()
  })

  it('addContentAtCurrentPosition ignores null content', async () => {
    const w = mountComp()
    await flush()
    mockAiEditorCommands.insertContent.mockClear()
    w.vm.addContentAtCurrentPosition(null)
    expect(mockAiEditorCommands.insertContent).not.toHaveBeenCalled()
  })

  it('insertHTML calls insertContent', async () => {
    const w = mountComp()
    await flush()
    mockAiEditorCommands.insertContent.mockClear()
    w.vm.insertHTML('<b>x</b>')
    expect(mockAiEditorCommands.insertContent).toHaveBeenCalledWith('<b>x</b>')
  })

  it('insertHTML is no-op for empty string', async () => {
    const w = mountComp()
    await flush()
    mockAiEditorCommands.insertContent.mockClear()
    w.vm.insertHTML('')
    expect(mockAiEditorCommands.insertContent).not.toHaveBeenCalled()
  })

  it('getPopupContainer returns document.body when no ref', () => {
    const w = mountComp()
    expect(typeof w.vm.getPopupContainer).toBe('function')
  })

  it('disabled prop default is false', () => {
    const w = mountComp()
    expect(w.props('disabled')).toBe(false)
  })

  it('readOnly prop default is false', () => {
    const w = mountComp()
    expect(w.props('readOnly')).toBe(false)
  })

  it('toolbar prop default is true', () => {
    const w = mountComp()
    expect(w.props('toolbar')).toBe(true)
  })

  it('shows toolbar when not disabled', () => {
    const w = mountComp()
    expect(w.vm.$.setupState.showToolbar).toBe(true)
  })

  it('hides toolbar when disabled and not readOnly', () => {
    const w = mountComp({ disabled: true })
    expect(w.vm.$.setupState.showToolbar).toBe(false)
  })

  it('shows toolbar when readOnly+disabled+toolbar', () => {
    const w = mountComp({ disabled: true, readOnly: true, toolbar: true })
    expect(w.vm.$.setupState.showToolbar).toBe(true)
  })

  it('minHeight uses 8 minRows default value', () => {
    const w = mountComp()
    // default minRows is 8 → 8 * 20 = 160
    expect(w.vm.$.setupState.minHeight).toBe(160)
  })

  it('minHeight computed from minRows', () => {
    const w = mountComp({ minRows: 10 })
    expect(w.vm.$.setupState.minHeight).toBe(200)
  })

  it('tableMenuOptions contains Add Table by default', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.tableMenuOptions[0].key).toBe('table')
  })

  it('tableMenuOptions expands when isTableActive', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.isTableActive = true
    expect(state.tableMenuOptions.length).toBeGreaterThan(1)
  })

  it('executeTableCommand handles add_border', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.setCellAttribute.mockClear()
    state.executeTableCommand('add_border')
    expect(mockAiEditorCommands.setCellAttribute).toHaveBeenCalled()
  })

  it('executeTableCommand handles table insert', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.insertContent.mockClear()
    state.executeTableCommand('table')
    expect(mockAiEditorCommands.insertContent).toHaveBeenCalled()
  })

  it('executeTableCommand handles delete', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.deleteTable.mockClear()
    state.executeTableCommand('delete')
    expect(mockAiEditorCommands.deleteTable).toHaveBeenCalled()
  })

  it('executeTableCommand handles insert_2x2', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.insertContent.mockClear()
    state.executeTableCommand('insert_2x2')
    // Toolbar tables are inserted as HTML with borders baked in (so they survive to
    // the saved/emailed HTML), not via insertTable.
    const html = mockAiEditorCommands.insertContent.mock.calls[0][0]
    expect(html).toContain('border-collapse: collapse')
    expect(html).toContain('border: 1px solid #ced4da')
    expect(html).toContain('<th')
    // Every column has a width, so the table is 300px instead of stretching to 100%.
    expect(html.match(/colwidth="150"/g)).toHaveLength(4)
  })

  it('executeTableCommand handles toggle_merge_cells', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.mergeCells.mockClear()
    state.executeTableCommand('toggle_merge_cells')
    expect(mockAiEditorCommands.mergeCells).toHaveBeenCalled()
  })

  it('executeTableCommand ignores unknown key', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    state.executeTableCommand('unknown')
    // No throw
  })

  it('onTableMenuItemClick closes the menu', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    state.showTableMenu = true
    state.onTableMenuItemClick('add_border')
    expect(state.showTableMenu).toBe(false)
  })

  it('onFontFamilyClick handles Default selection', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.unsetFontFamily.mockClear()
    state.onFontFamilyClick('Default')
    expect(mockAiEditorCommands.unsetFontFamily).toHaveBeenCalled()
  })

  it('onFontFamilyClick sets named font', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.setFontFamily.mockClear()
    state.onFontFamilyClick('Times')
    expect(mockAiEditorCommands.setFontFamily).toHaveBeenCalledWith('Times')
  })

  it('onFontSizeClick sets font size', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.setFontSize.mockClear()
    state.onFontSizeClick('16')
    expect(mockAiEditorCommands.setFontSize).toHaveBeenCalledWith('16px')
  })

  it('onFontSizeClick Default unsets size', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.unsetFontSize.mockClear()
    state.onFontSizeClick('Default')
    expect(mockAiEditorCommands.unsetFontSize).toHaveBeenCalled()
  })

  it('handleColorPickerChange applies font-color', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    state.colorPickerType = 'font-color'
    mockAiEditorCommands.setColor.mockClear()
    state.handleColorPickerChange('#ff0000')
    expect(mockAiEditorCommands.setColor).toHaveBeenCalledWith('#ff0000')
  })

  it('handleColorPickerChange applies highlight', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    state.colorPickerType = 'highlight'
    mockAiEditorCommands.setHighlight.mockClear()
    state.handleColorPickerChange('#0000ff')
    expect(mockAiEditorCommands.setHighlight).toHaveBeenCalledWith({ color: '#0000ff' })
  })

  it('handleLinkInsert sets link with url', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.setLink.mockClear()
    state.handleLinkInsert('https://x.test')
    expect(mockAiEditorCommands.setLink).toHaveBeenCalledWith({
      href: 'https://x.test',
      target: '_blank',
    })
  })

  it('handleLinkInsert does nothing for empty url', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.setLink.mockClear()
    state.handleLinkInsert('')
    expect(mockAiEditorCommands.setLink).not.toHaveBeenCalled()
  })

  it('handleImageInsert calls setImage', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.setImage.mockClear()
    state.handleImageInsert('https://image.test/x.png')
    expect(mockAiEditorCommands.setImage).toHaveBeenCalledWith({
      src: 'https://image.test/x.png',
      width: 200,
    })
  })

  it('handleVideoInsert detects YouTube URL and inserts iframe', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.insertContent.mockClear()
    state.handleVideoInsert('https://www.youtube.com/watch?v=abcdEFGH')
    expect(mockAiEditorCommands.insertContent).toHaveBeenCalled()
    const call = mockAiEditorCommands.insertContent.mock.calls[0][0]
    expect(call).toContain('iframe')
  })

  it('handleVideoInsert detects Vimeo URL', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.insertContent.mockClear()
    state.handleVideoInsert('https://vimeo.com/12345')
    const call = mockAiEditorCommands.insertContent.mock.calls[0][0]
    expect(call).toContain('player.vimeo.com')
  })

  it('handleVideoInsert direct video URL inserts video tag', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorCommands.insertContent.mockClear()
    state.handleVideoInsert('https://example.com/video.mp4')
    const call = mockAiEditorCommands.insertContent.mock.calls[0][0]
    expect(call).toContain('<video')
  })

  it('toggleFullscreen toggles isFullscreen state', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    const initial = state.isFullscreen
    state.toggleFullscreen()
    expect(state.isFullscreen).toBe(!initial)
  })

  it('isAiGenerating initializes false', () => {
    const w = mountComp()
    expect(w.vm.$.setupState.isAiGenerating).toBe(false)
  })

  it('isSyncingContent initializes false', () => {
    const w = mountComp()
    expect(w.vm.$.setupState.isSyncingContent).toBe(false)
  })

  it('openFontFamilyMenu does not throw without event', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(() => state.openFontFamilyMenu({})).not.toThrow()
  })

  it('openFontSizeMenu does not throw without event', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(() => state.openFontSizeMenu({})).not.toThrow()
  })

  it('openTableToolbarMenu does not throw', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(() => state.openTableToolbarMenu({})).not.toThrow()
  })

  it('openColorPicker handles font-color type', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openColorPicker({}, 'font-color')
    expect(state.colorPickerType).toBe('font-color')
  })

  it('openColorPicker handles highlight type', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openColorPicker({}, 'highlight')
    expect(state.colorPickerType).toBe('highlight')
  })

  it('openVideoUrlPopup sets video position', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    state.videoPopoverRef = { triggerPopover: vi.fn() }
    state.openVideoUrlPopup({})
    expect(state.videoPopupPosition).toBeTruthy()
  })

  it('openLinkPopup sets link position', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    state.linkPopoverRef = { triggerPopover: vi.fn() }
    state.openLinkPopup({})
    expect(state.linkPopupPosition).toBeTruthy()
  })

  it('openImagePopup sets image position', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    state.imagePopoverRef = { triggerPopover: vi.fn() }
    state.openImagePopup({})
    expect(state.imagePopupPosition).toBeTruthy()
  })

  it('openImportHtmlModal sets importHtmlValue and opens modal', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openImportHtmlModal()
    expect(state.showImportHtmlModal).toBe(true)
  })

  it('handleImportHtmlInsert loads html as a raw block past aieditor preprocessing', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    const setContent = vi.fn()
    state.aiEditor.innerEditor = { commands: { setContent } }
    state.showImportHtmlModal = true
    state.handleImportHtmlInsert('<p>new</p>')
    expect(state.showImportHtmlModal).toBe(false)
    expect(setContent).toHaveBeenCalledWith('<div data-raw-html=""><p>new</p></div><p></p>')
  })

  it('handleImportHtmlInsert uses fallback for empty html', async () => {
    const w = mountComp()
    await flush()
    const state = w.vm.$.setupState
    mockAiEditorInstance.setContent.mockClear()
    state.handleImportHtmlInsert('   ')
    expect(mockAiEditorInstance.setContent).toHaveBeenCalledWith('<p></p>', true)
  })

  it('openImagePreview sets preview state', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openImagePreview('http://x.png')
    expect(state.previewImageSrc).toBe('http://x.png')
    expect(state.showImagePreview).toBe(true)
  })

  it('disabled+readOnly watcher sets editable false', async () => {
    const w = mountComp()
    await flush()
    await w.setProps({ disabled: true })
    expect(mockAiEditorInstance.setEditable).toHaveBeenCalledWith(false)
  })

  it('cleans up on unmount via destroy', async () => {
    const w = mountComp()
    await flush()
    mockAiEditorInstance.destroy.mockClear()
    w.unmount()
    expect(mockAiEditorInstance.destroy).toHaveBeenCalled()
  })
  // The toolbar popovers anchor to a 1px point rather than the real button, so
  // this component owns the container, the coordinates and the flip decision
  // that Ant would normally work out from a trigger box.
  describe('toolbar popup placement', () => {
    const rect = (r) => ({ left: 0, top: 0, bottom: 0, ...r })

    const scroller = (overflowY, { scrollHeight, clientHeight }) => {
      const el = document.createElement('div')
      el.style.overflowY = overflowY
      Object.defineProperty(el, 'scrollHeight', { value: scrollHeight, configurable: true })
      Object.defineProperty(el, 'clientHeight', { value: clientHeight, configurable: true })
      return el
    }

    const setFullscreenElement = (el) =>
      Object.defineProperty(document, 'fullscreenElement', { value: el, configurable: true })

    afterEach(() => setFullscreenElement(null))

    describe('getPopupContainer', () => {
      it('falls back to the document body when nothing around the editor scrolls', () => {
        const state = mountComp().vm.$.setupState
        expect(state.getPopupContainer()).toBe(document.body)
      })

      // The Fullscreen API paints only the fullscreen element's subtree, so a
      // menu portalled into body would simply not be visible.
      it('portals into the editor itself while fullscreen', () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        setFullscreenElement(state.editorRef)
        expect(state.getPopupContainer()).toBe(state.editorRef)
      })

      it('portals into the nearest scrolling ancestor so the menu travels with the content', () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        const outer = scroller('auto', { scrollHeight: 500, clientHeight: 100 })
        const editorEl = document.createElement('div')
        outer.appendChild(editorEl)
        document.body.appendChild(outer)
        state.editorRef = editorEl
        expect(state.getPopupContainer()).toBe(outer)
        outer.remove()
      })

      // PerfectScrollbar wraps its content in an `overflow: hidden` element —
      // portalling into that clips the menu.
      it('skips a non-scrolling wrapper on the way up', () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        const outer = scroller('scroll', { scrollHeight: 500, clientHeight: 100 })
        const hidden = scroller('hidden', { scrollHeight: 500, clientHeight: 100 })
        const editorEl = document.createElement('div')
        hidden.appendChild(editorEl)
        outer.appendChild(hidden)
        document.body.appendChild(outer)
        state.editorRef = editorEl
        expect(state.getPopupContainer()).toBe(outer)
        outer.remove()
      })

      // A container tall enough for its own content is not really a scroller;
      // treating it as one would pin the menu inside a box it overflows.
      it('ignores an overflow:auto ancestor that is not actually scrolling', () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        const outer = scroller('auto', { scrollHeight: 100, clientHeight: 100 })
        const editorEl = document.createElement('div')
        outer.appendChild(editorEl)
        document.body.appendChild(outer)
        state.editorRef = editorEl
        expect(state.getPopupContainer()).toBe(document.body)
        outer.remove()
      })
    })

    describe('anchorFor', () => {
      it('opens downward from the button when the menu fits below', () => {
        const { anchorFor } = mountComp().vm.$.setupState
        window.innerHeight = 800
        const anchor = anchorFor(
          rect({ left: 120, top: 80, bottom: 110 }),
          rect({ left: 20, top: 40 }),
          300
        )
        expect(anchor.placement).toBe('bottomLeft')
        expect(anchor.position).toEqual({ x: 100, y: 70 })
      })

      // In fullscreen the toolbar sits at the very bottom of the screen, where a
      // downward menu opens past the viewport and cannot be reached.
      it('flips upward and anchors to the button top when the menu would overflow', () => {
        const { anchorFor } = mountComp().vm.$.setupState
        window.innerHeight = 800
        const anchor = anchorFor(
          rect({ left: 120, top: 750, bottom: 780 }),
          rect({ left: 20, top: 40 }),
          300
        )
        expect(anchor.placement).toBe('topLeft')
        expect(anchor.position).toEqual({ x: 100, y: 710 })
      })

      it('measures against the menu height it is given', () => {
        const { anchorFor } = mountComp().vm.$.setupState
        window.innerHeight = 800
        const btn = rect({ left: 0, top: 570, bottom: 600 })
        expect(anchorFor(btn, rect({}), 180).placement).toBe('bottomLeft')
        expect(anchorFor(btn, rect({}), 220).placement).toBe('topLeft')
      })
    })

    // Ant builds a popup's portal once and never re-parents it, so a menu first
    // opened outside fullscreen would stay in body and vanish on entering it.
    describe('popupRemountKey', () => {
      it('bumps on every fullscreen transition, entering and leaving', async () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        const before = state.popupRemountKey
        document.dispatchEvent(new Event('fullscreenchange'))
        await w.vm.$nextTick()
        expect(w.vm.$.setupState.popupRemountKey).toBe(before + 1)
        document.dispatchEvent(new Event('fullscreenchange'))
        await w.vm.$nextTick()
        expect(w.vm.$.setupState.popupRemountKey).toBe(before + 2)
      })

      it('stops listening once the editor is gone', async () => {
        const remove = vi.spyOn(document, 'removeEventListener')
        const w = mountComp()
        await flush()
        w.unmount()
        expect(remove).toHaveBeenCalledWith('fullscreenchange', expect.any(Function))
        remove.mockRestore()
      })
    })

    describe('alignment menu', () => {
      it('anchors the menu to the clicked button', () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        window.innerHeight = 800
        const editorEl = { getBoundingClientRect: () => rect({ left: 20, top: 40 }) }
        state.editorRef = editorEl
        state.openAlignMenu({
          currentTarget: { getBoundingClientRect: () => rect({ left: 120, top: 80, bottom: 110 }) },
        })
        expect(state.alignMenuPosition).toEqual({ x: 100, y: 70 })
        expect(state.alignPlacement).toBe('bottomLeft')
      })

      it('falls back to a fixed offset when neither rect is measurable', () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        state.editorRef = null
        state.openAlignMenu({ currentTarget: null })
        expect(state.alignMenuPosition).toEqual({ x: 16, y: 48 })
      })

      it('opens the popover once it is positioned', () => {
        const w = mountComp()
        const state = w.vm.$.setupState
        const triggerPopover = vi.fn()
        state.alignPopoverRef = { triggerPopover }
        state.openAlignMenu({ currentTarget: null })
        expect(triggerPopover).toHaveBeenCalled()
      })

      it('hands the picked alignment to applyAlign, which knows about images', async () => {
        const { applyAlign } = await import('../config/toolbar-config')
        const w = mountComp()
        await flush()
        w.vm.$.setupState.onAlignClick('center')
        expect(applyAlign).toHaveBeenCalledWith(expect.anything(), 'center')
      })
    })

    describe('text style menu', () => {
      it('toggles the heading level the menu emitted', async () => {
        const w = mountComp()
        await flush()
        w.vm.$.setupState.onTextStyleClick(2)
        expect(mockAiEditorCommands.toggleHeading).toHaveBeenCalledWith({ level: 2 })
      })

      // Paragraph arrives as a null level and is a different command, not a
      // heading toggle with a falsy argument.
      it('drops back to a paragraph for a null level', async () => {
        const w = mountComp()
        await flush()
        w.vm.$.setupState.onTextStyleClick(null)
        expect(mockAiEditorCommands.setParagraph).toHaveBeenCalled()
        expect(mockAiEditorCommands.toggleHeading).not.toHaveBeenCalled()
      })
    })
  })
})

describe('AI tone enhancer bubble panel (Bug-48055)', () => {
  const schema = new Schema({
    nodes: {
      doc: { content: 'block+' },
      paragraph: {
        group: 'block',
        content: 'inline*',
        parseDOM: [{ tag: 'p' }],
        toDOM: () => ['p', 0],
      },
      // isolating like tiptap's Table, which is what decides how far a slice may open
      table: {
        group: 'block',
        content: 'tableRow+',
        isolating: true,
        parseDOM: [{ tag: 'table' }],
        toDOM: () => ['table', ['tbody', 0]],
      },
      tableRow: { content: 'tableCell+', parseDOM: [{ tag: 'tr' }], toDOM: () => ['tr', 0] },
      tableCell: {
        content: 'paragraph+',
        isolating: true,
        parseDOM: [{ tag: 'td' }],
        toDOM: () => ['td', 0],
      },
      text: { group: 'inline' },
    },
  })
  const p = (text) => schema.node('paragraph', null, text ? schema.text(text) : [])
  const linesOf = (state) => state.doc.content.content.map((node) => node.textContent)

  // aieditor's insertMarkdown()/parseMarkdown() live on innerEditor; a real EditorState
  // stands in so only the resulting document proves where "Replace" put the text.
  const mountWithInner = async (blocks, from, to) => {
    let state = EditorState.create({ doc: schema.node('doc', null, blocks) })
    state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, from, to)))
    const originalInsertMarkdown = vi.fn()
    mockAiEditorInstance.innerEditor = {
      get state() {
        return state
      },
      view: {
        setProps: vi.fn(),
        dispatch: (tr) => {
          state = state.apply(tr)
        },
      },
      insertMarkdown: originalInsertMarkdown,
      parseMarkdown: (md) => {
        const dom = document.createElement('div')
        // Already-HTML input stands in for markdown that renders to a table.
        dom.innerHTML = md.startsWith('<')
          ? md
          : md
              .split(/\n{2,}/)
              .map((line) => `<p>${line}</p>`)
              .join('')
        return PMDOMParser.fromSchema(schema).parse(dom).content
      },
    }
    mountComp()
    await flush()
    return {
      inner: mockAiEditorInstance.innerEditor,
      getState: () => state,
      originalInsertMarkdown,
    }
  }

  afterEach(() => {
    delete mockAiEditorInstance.innerEditor
  })

  it('wrapPayload keeps multi-line (AI-generated) content and sends a bare style', async () => {
    mountComp()
    await flush()
    const { wrapPayload } = aiEditorConfig.current.ai.models.custom
    const prompt = '<content>Dear user,\nThanks for reaching out.\nRegards</content>\nprofessional'

    expect(wrapPayload(prompt)).toEqual({
      content: 'Dear user,\nThanks for reaching out.\nRegards',
      style: 'professional',
    })
  })

  it('parseMessage shows the whole reply at once instead of the typewriter', async () => {
    const w = mountComp()
    await flush()
    const { bubblePanelMenus, models } = aiEditorConfig.current.ai
    const toneItems = bubblePanelMenus.filter((item) => typeof item !== 'string')
    // Same nesting as aieditor's panel (result box in the body, tone items in the footer),
    // with no aieditor class names: only our marker is used to find it.
    const panel = document.createElement('div')
    panel.innerHTML = `<div><div><textarea readonly></textarea></div></div>
      <div>${toneItems.map((item) => `<p>${item.icon}</p>`).join('')}</div>`
    w.vm.$.setupState.editorRef.appendChild(panel)

    const result = models.custom.parseMessage(
      JSON.stringify({ result: '  Enhanced reply\n\nSecond line  ' })
    )

    expect(toneItems.every((item) => item.icon.includes('class="ai-tone-option"'))).toBe(true)
    expect(result).toBeUndefined() // nothing handed to aieditor's 30ms/char typewriter
    expect(panel.querySelector('textarea').value).toBe('Enhanced reply\n\nSecond line')
  })

  it('parseMessage falls back to the typewriter when the panel markup is missing', async () => {
    mountComp()
    await flush()
    const { parseMessage } = aiEditorConfig.current.ai.models.custom

    expect(parseMessage(JSON.stringify({ result: ' Enhanced ' }))).toEqual({
      content: 'Enhanced',
      role: 'assistant',
    })
  })

  it('Replace swaps every selected line, including the first', async () => {
    const blocks = [p('Line one'), p('Line two'), p('Line three')]
    const docSize = schema.node('doc', null, blocks).content.size
    const { inner, getState } = await mountWithInner(blocks, 1, docSize - 1)

    inner.insertMarkdown('Enhanced A\n\nEnhanced B')

    expect(linesOf(getState())).toEqual(['Enhanced A', 'Enhanced B'])
  })

  it('Replace inside one line keeps the unselected text around it', async () => {
    const { inner, getState } = await mountWithInner([p('keep drop keep')], 6, 10)

    inner.insertMarkdown('new')

    expect(linesOf(getState())).toEqual(['keep new keep'])
  })

  it('Replace with a result that starts with a table leaves no empty line above it', async () => {
    const blocks = [p('Line one'), p('Line two')]
    const docSize = schema.node('doc', null, blocks).content.size
    const { inner, getState } = await mountWithInner(blocks, 1, docSize - 1)

    inner.insertMarkdown('<table><tr><td><p>Printer fixed</p></td></tr></table>')

    expect(getState().doc.content.content.map((node) => node.type.name)).toEqual(['table'])
  })

  it('Append (collapsed caret) still uses aieditor insertMarkdown', async () => {
    const { inner, getState, originalInsertMarkdown } = await mountWithInner([p('Line one')], 9, 9)

    inner.insertMarkdown('Added')

    expect(originalInsertMarkdown).toHaveBeenCalledWith('Added')
    expect(linesOf(getState())).toEqual(['Line one'])
  })
})

describe('RichEditor format row on text selection', () => {
  const selectContentText = (w) => {
    const content = w.element.querySelector('.aie-container-main')
    content.innerHTML = '<p>select me</p>'
    const range = document.createRange()
    range.selectNodeContents(content.querySelector('p'))
    const sel = document.getSelection()
    sel.removeAllRanges()
    sel.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
  }

  afterEach(() => {
    document.getSelection().removeAllRanges()
  })

  it('opens the format row when text is selected in an editable editor', async () => {
    const w = mountComp()
    await flush()
    selectContentText(w)
    expect(w.vm.$.setupState.isTextFormatsOpen).toBe(true)
    w.unmount()
  })

  // A read-only editor has no format buttons, so the open row was an empty
  // bordered strip under the selected text.
  it.each([
    ['disabled', { disabled: true }],
    ['readOnly', { readOnly: true }],
  ])('keeps the format row closed when the editor is %s', async (_, props) => {
    const w = mountComp(props)
    await flush()
    selectContentText(w)
    expect(w.vm.$.setupState.isTextFormatsOpen).toBe(false)
    w.unmount()
  })
})

describe('toolbar popup placement (Bug 50999)', () => {
  const VIEWPORT_HEIGHT = 800
  let originalInnerHeight

  beforeEach(() => {
    originalInnerHeight = window.innerHeight
    Object.defineProperty(window, 'innerHeight', { value: VIEWPORT_HEIGHT, configurable: true })
  })

  afterEach(() => {
    Object.defineProperty(window, 'innerHeight', { value: originalInnerHeight, configurable: true })
  })

  const buttonEvent = (top) => ({
    currentTarget: {
      getBoundingClientRect: () => ({ left: 100, top, bottom: top + 36 }),
    },
  })
  const NEAR_BOTTOM = VIEWPORT_HEIGHT - 60
  const NEAR_TOP = 100

  // The popovers are stubbed, so give each ref the method the open* handlers call.
  const mountState = () => {
    const state = mountComp().vm.$.setupState
    ;['fontFamily', 'fontSize', 'link', 'video', 'image'].forEach((name) => {
      state[`${name}PopoverRef`] = { triggerPopover: vi.fn() }
    })
    return state
  }

  it('opens the table menu upward, anchored to the button top, when it does not fit below', () => {
    const state = mountState()
    state.openTableToolbarMenu(buttonEvent(NEAR_BOTTOM))
    expect(state.tablePlacement).toBe('topLeft')
    expect(state.tableMenuPosition.y).toBe(NEAR_BOTTOM)
  })

  it('keeps the table menu below the button when there is room', () => {
    const state = mountState()
    state.openTableToolbarMenu(buttonEvent(NEAR_TOP))
    expect(state.tablePlacement).toBe('bottomLeft')
    expect(state.tableMenuPosition.y).toBe(NEAR_TOP + 36)
  })

  it.each([
    ['openFontFamilyMenu', 'fontFamilyMenuPosition', 'fontFamilyPlacement'],
    ['openFontSizeMenu', 'fontSizeMenuPosition', 'fontSizePlacement'],
    ['openLinkPopup', 'linkPopupPosition', 'linkPlacement'],
    ['openVideoUrlPopup', 'videoPopupPosition', 'videoPlacement'],
    ['openImagePopup', 'imagePopupPosition', 'imagePlacement'],
  ])('%s opens upward near the viewport bottom and downward otherwise', (open, pos, placement) => {
    const state = mountState()

    state[open](buttonEvent(NEAR_BOTTOM))
    expect(state[placement]).toBe('topLeft')
    expect(state[pos].y).toBe(NEAR_BOTTOM)

    state[open](buttonEvent(NEAR_TOP))
    expect(state[placement]).toBe('bottomLeft')
    expect(state[pos].y).toBe(NEAR_TOP + 36)
  })

  it('opens the colour picker upward near the viewport bottom', () => {
    const state = mountState()
    state.openColorPicker(buttonEvent(NEAR_BOTTOM), 'font-color')
    expect(state.colorPickerPlacement).toBe('topLeft')
    expect(state.colorPickerPosition.y).toBe(NEAR_BOTTOM)
  })
})
