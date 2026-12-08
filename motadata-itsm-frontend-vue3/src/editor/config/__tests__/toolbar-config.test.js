import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/assets/icons/editor-toolbar', () => ({
  textFormatIcon: '',
  boldIcon: '',
  italicIcon: '',
  underlineIcon: '',
  paragraphIcon: '',
  h1Icon: '',
  h2Icon: '',
  h3Icon: '',
  alignLeftIcon: '',
  alignCenterIcon: '',
  alignRightIcon: '',
  alignJustifyIcon: '',
  listIcon: '',
  listOlIcon: '',
  linkIcon: '',
  videoIcon: '',
  imageIcon: '',
  tableGridIcon: '',
  horizontalRuleIcon: '',
  fontSizeIcon: '',
  textBackgroundIcon: '',
  textColorIcon: '',
  cellBackgroundIcon: '',
  undoIcon: '',
  redoIcon: '',
  fullscreenIcon: '',
  shrink: '',
  ExpandMsg: '',
  rephrase: '',
  FriendlyIcon: '',
  empatheticIcon: '',
  ConciseIcon: '',
  fontFamilyIcon: '',
  ProfessionalIcon: '',
  htmlIcon: '',
  formalIcon: '',
  collapseIcon: '',
}))

import {
  createToolbarConfig,
  createAiMenuConfig,
  createAlignOptions,
  createTextStyleOptions,
  getFormatItemMeta,
  applyAlign,
  FORMAT_GROUP,
} from '../../config/toolbar-config.js'

function createMockEditor(overrides = {}) {
  const commands = {
    toggleBold: vi.fn(),
    toggleItalic: vi.fn(),
    toggleUnderline: vi.fn(),
    setParagraph: vi.fn(),
    toggleHeading: vi.fn(),
    setTextAlign: vi.fn(),
    toggleBulletList: vi.fn(),
    toggleOrderedList: vi.fn(),
    setHorizontalRule: vi.fn(),
    undo: vi.fn(),
    redo: vi.fn(),
    ...overrides,
  }
  return {
    commands: () => commands,
    focus: vi.fn(),
    _commands: commands,
  }
}

describe('toolbar-config.js', () => {
  const t = (k) => k
  let openFontFamilyMenu
  let openFontSizeMenu
  let openAlignMenu
  let openTableToolbarMenu
  let openColorPicker
  let openVideoUrlPopup
  let openLinkPopup
  let openImagePopup
  let openImportHtmlModal
  let toggleFullscreen
  let isFullscreen
  let toolbar

  beforeEach(() => {
    vi.clearAllMocks()
    openFontFamilyMenu = vi.fn()
    openFontSizeMenu = vi.fn()
    openAlignMenu = vi.fn()
    openTableToolbarMenu = vi.fn()
    openColorPicker = vi.fn()
    openVideoUrlPopup = vi.fn()
    openLinkPopup = vi.fn()
    openImagePopup = vi.fn()
    openImportHtmlModal = vi.fn()
    toggleFullscreen = vi.fn()
    isFullscreen = false

    toolbar = createToolbarConfig({
      t,
      openFontFamilyMenu,
      openFontSizeMenu,
      openAlignMenu,
      openTableToolbarMenu,
      openColorPicker,
      openVideoUrlPopup,
      openLinkPopup,
      openImagePopup,
      openImportHtmlModal,
      toggleFullscreen,
      isFullscreen,
    })
  })

  describe('createToolbarConfig', () => {
    it('returns an array', () => {
      expect(Array.isArray(toolbar)).toBe(true)
    })

    it('array includes the string "ai"', () => {
      expect(toolbar).toContain('ai')
    })

    it('bold item has a tip of "bold"', () => {
      const boldItem = toolbar.find((item) => typeof item === 'object' && item.tip === 'bold')
      expect(boldItem).toBeDefined()
    })

    it('bold item onClick calls editor.commands().toggleBold() and editor.focus()', () => {
      const boldItem = toolbar.find((item) => typeof item === 'object' && item.tip === 'bold')
      const editor = createMockEditor()
      boldItem.onClick({}, editor)
      expect(editor._commands.toggleBold).toHaveBeenCalled()
      expect(editor.focus).toHaveBeenCalled()
    })

    it('italic item onClick calls editor.commands().toggleItalic()', () => {
      const italicItem = toolbar.find((item) => typeof item === 'object' && item.tip === 'italic')
      const editor = createMockEditor()
      italicItem.onClick({}, editor)
      expect(editor._commands.toggleItalic).toHaveBeenCalled()
    })

    it('font family item onClick calls openFontFamilyMenu with the event', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'font_family')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openFontFamilyMenu).toHaveBeenCalledWith(event)
    })

    it('font size item onClick calls openFontSizeMenu with the event', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'font_size')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openFontSizeMenu).toHaveBeenCalledWith(event)
    })

    it('link item onClick calls openLinkPopup', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'link')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openLinkPopup).toHaveBeenCalledWith(event)
    })

    it('image item onClick calls openImagePopup', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'image')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openImagePopup).toHaveBeenCalledWith(event)
    })

    it('video item onClick calls openVideoUrlPopup', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'video')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openVideoUrlPopup).toHaveBeenCalledWith(event)
    })

    it('table item onClick calls openTableToolbarMenu', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'table')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openTableToolbarMenu).toHaveBeenCalledWith(event)
    })

    it('import HTML item onClick calls openImportHtmlModal', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'import_html')
      item.onClick()
      expect(openImportHtmlModal).toHaveBeenCalled()
    })

    it('fullscreen item onClick calls toggleFullscreen', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'fullscreen')
      item.onClick()
      expect(toggleFullscreen).toHaveBeenCalled()
    })

    it('highlight item onClick calls openColorPicker with "highlight"', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'text_highlight')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openColorPicker).toHaveBeenCalledWith(event, 'highlight')
    })

    it('font color item onClick calls openColorPicker with "font-color"', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'text_color')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openColorPicker).toHaveBeenCalledWith(event, 'font-color')
    })

    it('table background item onClick calls openColorPicker with "cell-background"', () => {
      const item = toolbar.find(
        (item) => typeof item === 'object' && item.tip === 'table_background'
      )
      expect(item).toBeDefined()
      expect(item.className).toBe('cell-bg-button')
      const event = { type: 'click' }
      item.onClick(event)
      expect(openColorPicker).toHaveBeenCalledWith(event, 'cell-background')
    })

    it('undo item onClick calls editor.commands().undo()', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'undo')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(editor._commands.undo).toHaveBeenCalled()
    })

    it('redo item onClick calls editor.commands().redo()', () => {
      const item = toolbar.find((item) => typeof item === 'object' && item.tip === 'redo')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(editor._commands.redo).toHaveBeenCalled()
    })

    it('underline item onClick triggers toggleUnderline + focus', () => {
      const item = toolbar.find((i) => typeof i === 'object' && i.tip === 'underline')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(editor._commands.toggleUnderline).toHaveBeenCalled()
      expect(editor.focus).toHaveBeenCalled()
    })

    it('paragraph and heading levels are offered by the text-style menu, not as buttons', () => {
      const tips = toolbar.filter((i) => typeof i === 'object').map((i) => i.tip)
      expect(tips).not.toContain('paragraph')
      expect(tips).not.toContain('heading 1')
    })

    it('alignment is a single dropdown trigger that opens the align menu', () => {
      const aligns = toolbar.filter((i) => typeof i === 'object' && i.tip.startsWith('align_'))
      expect(aligns).toHaveLength(1)
      const event = { type: 'click' }
      aligns[0].onClick(event)
      expect(openAlignMenu).toHaveBeenCalledWith(event)
    })

    it.each([['left'], ['center'], ['right'], ['justify']])(
      'applyAlign(%s) triggers setTextAlign',
      (align) => {
        const editor = createMockEditor()
        applyAlign(editor, align)
        expect(editor._commands.setTextAlign).toHaveBeenCalledWith(align)
      }
    )

    it.each([['left'], ['center'], ['right']])(
      'applyAlign(%s) sets image align attr when an image is selected',
      (align) => {
        const run = vi.fn()
        const updateAttributes = vi.fn(() => ({ run }))
        const focusChain = vi.fn(() => ({ updateAttributes }))
        const editor = createMockEditor()
        editor.innerEditor = {
          state: { selection: { node: { type: { name: 'image' } } } },
          chain: () => ({ focus: focusChain }),
        }
        applyAlign(editor, align)
        expect(updateAttributes).toHaveBeenCalledWith('image', { align })
        expect(editor._commands.setTextAlign).not.toHaveBeenCalled()
      }
    )

    it('applyAlign aligns an image when the caret sits beside it (no node selection)', () => {
      const imageNode = { type: { name: 'image' }, attrs: { src: 'x', align: null } }
      const paragraph = {
        isTextblock: true,
        forEach: (cb) => cb(imageNode, 0),
      }
      const setNodeMarkup = vi.fn()
      const run = vi.fn()
      const command = vi.fn((fn) => {
        fn({ tr: { doc: { nodeAt: () => imageNode }, setNodeMarkup } })
        return { run }
      })
      const editor = createMockEditor()
      editor.innerEditor = {
        state: {
          selection: {
            node: undefined,
            $from: { depth: 1, node: (d) => (d === 1 ? paragraph : {}), start: () => 1 },
          },
        },
        chain: () => ({ focus: () => ({ command }) }),
      }
      applyAlign(editor, 'center')
      expect(setNodeMarkup).toHaveBeenCalledWith(1, undefined, {
        src: 'x',
        align: 'center',
      })
      expect(editor._commands.setTextAlign).not.toHaveBeenCalled()
    })

    it('align falls back to setTextAlign when the block has no image', () => {
      const paragraph = { isTextblock: true, forEach: () => {} }
      const editor = createMockEditor()
      editor.innerEditor = {
        state: {
          selection: {
            node: undefined,
            $from: { depth: 1, node: (d) => (d === 1 ? paragraph : {}), start: () => 1 },
          },
        },
        chain: vi.fn(),
      }
      applyAlign(editor, 'center')
      expect(editor._commands.setTextAlign).toHaveBeenCalledWith('center')
    })

    it('applyAlign(justify) falls back to setTextAlign even when an image is selected', () => {
      const editor = createMockEditor()
      editor.innerEditor = {
        state: { selection: { node: { type: { name: 'image' } } } },
        chain: vi.fn(),
      }
      applyAlign(editor, 'justify')
      expect(editor._commands.setTextAlign).toHaveBeenCalledWith('justify')
    })

    it('bullet list item onClick triggers toggleBulletList', () => {
      const item = toolbar.find((i) => typeof i === 'object' && i.tip === 'bullet_list')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(editor._commands.toggleBulletList).toHaveBeenCalled()
    })

    it('ordered list item onClick triggers toggleOrderedList', () => {
      const item = toolbar.find((i) => typeof i === 'object' && i.tip === 'ordered_list')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(editor._commands.toggleOrderedList).toHaveBeenCalled()
    })

    it('horizontal rule item onClick triggers setHorizontalRule + focus', () => {
      const item = toolbar.find((i) => typeof i === 'object' && i.tip === 'hr')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(editor._commands.setHorizontalRule).toHaveBeenCalled()
      expect(editor.focus).toHaveBeenCalled()
    })
  })

  describe('createAiMenuConfig', () => {
    let handleAiMenuClick
    let aiMenu

    beforeEach(() => {
      handleAiMenuClick = vi.fn()
      aiMenu = createAiMenuConfig(handleAiMenuClick)
    })

    it('returns array of 8 items', () => {
      expect(Array.isArray(aiMenu)).toBe(true)
      expect(aiMenu).toHaveLength(8)
    })

    it('each item has name, icon, onClick properties', () => {
      aiMenu.forEach((item) => {
        expect(item).toHaveProperty('name')
        expect(item).toHaveProperty('icon')
        expect(item).toHaveProperty('onClick')
      })
    })

    it('"Professional Tone" onClick calls handleAiMenuClick("professional", editor)', () => {
      const item = aiMenu.find((i) => i.name === 'Professional Tone')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(handleAiMenuClick).toHaveBeenCalledWith('professional', editor)
    })

    it('"Shrink" onClick calls handleAiMenuClick("shrink", editor)', () => {
      const item = aiMenu.find((i) => i.name === 'Shrink')
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(handleAiMenuClick).toHaveBeenCalledWith('shrink', editor)
    })

    it.each([
      ['Empathetic Tone', 'empathetic'],
      ['Concise Tone', 'concise'],
      ['Formal Tone', 'formal'],
      ['Friendly Tone', 'friendly'],
      ['Rephrase', 'rephrase'],
      ['Expand', 'expand'],
    ])('%s item invokes handler with %s', (name, slug) => {
      const item = aiMenu.find((i) => i.name === name)
      const editor = createMockEditor()
      item.onClick({}, editor)
      expect(handleAiMenuClick).toHaveBeenCalledWith(slug, editor)
    })
  })

  describe('text-formats toggle', () => {
    const findToggle = () =>
      toolbar.find((item) => typeof item === 'object' && item.tip === 'text_formats')

    it('adds a text-formats toggle item', () => {
      expect(findToggle()).toBeDefined()
    })

    it('tags the toggle so it is not swept into the format row', () => {
      expect(findToggle().className).toBe('rte-format-toggle')
    })

    it('onClick calls toggleTextFormats when supplied', () => {
      const toggleTextFormats = vi.fn()
      const bar = createToolbarConfig({ t, toggleTextFormats })
      bar.find((i) => typeof i === 'object' && i.tip === 'text_formats').onClick()
      expect(toggleTextFormats).toHaveBeenCalled()
    })

    it('onClick does not throw when toggleTextFormats is omitted', () => {
      expect(() => findToggle().onClick()).not.toThrow()
    })

    it('tags the formatting items that move into the format row', () => {
      const tagged = toolbar.filter(
        (i) => typeof i === 'object' && i.className === 'rte-format-item'
      )
      expect(tagged.length).toBeGreaterThan(10)
    })

    // AiEditor applies className via classList.add(), which throws on a
    // space-separated value and silently drops the whole item.
    it('never puts a space in any className', () => {
      const withClass = toolbar.filter((i) => typeof i === 'object' && i.className)
      expect(withClass.every((i) => !i.className.includes(' '))).toBe(true)
    })
  })

  describe('toolbar grouping', () => {
    it('every format-row item declares a group', () => {
      const formatItems = toolbar.filter(
        (i) =>
          typeof i === 'object' &&
          (i.className === 'rte-format-item' || i.className === 'cell-bg-button')
      )
      expect(formatItems.every((i) => Boolean(i.group))).toBe(true)
    })

    it('getFormatItemMeta returns group/caret in toolbar order', () => {
      const meta = getFormatItemMeta(toolbar)
      expect(meta[0]).toEqual({ group: FORMAT_GROUP.style, caret: true })
      expect(meta[1]).toEqual({ group: FORMAT_GROUP.emphasis, caret: false })
    })

    it('getFormatItemMeta skips items that stay in the action bar', () => {
      const meta = getFormatItemMeta(toolbar)
      const formatItems = toolbar.filter(
        (i) =>
          typeof i === 'object' &&
          (i.className === 'rte-format-item' || i.className === 'cell-bg-button')
      )
      expect(meta).toHaveLength(formatItems.length)
    })

    it('only the dropdown triggers carry a caret', () => {
      const carets = toolbar.filter((i) => typeof i === 'object' && i.caret).map((i) => i.tip)
      expect(carets).toEqual(['font_family', 'font_size', 'align_left'])
    })

    it('groups appear contiguously so a separator is needed only at each boundary', () => {
      const groups = getFormatItemMeta(toolbar).map((m) => m.group)
      const seen = new Set()
      groups.forEach((g, i) => {
        if (g !== groups[i - 1]) {
          expect(seen.has(g)).toBe(false)
          seen.add(g)
        }
      })
    })
  })

  describe('menu option builders', () => {
    it('createAlignOptions returns the four alignments with icons', () => {
      const options = createAlignOptions(t)
      expect(options.map((o) => o.key)).toEqual(['left', 'center', 'right', 'justify'])
      expect(options.every((o) => 'icon' in o)).toBe(true)
    })

    it('createTextStyleOptions returns paragraph plus three heading levels', () => {
      const options = createTextStyleOptions(t)
      expect(options.map((o) => o.key)).toEqual(['paragraph', 'h1', 'h2', 'h3'])
      expect(options[0].level).toBeUndefined()
      expect(options.slice(1).map((o) => o.level)).toEqual([1, 2, 3])
    })
  })

  describe('active state (Bug 49073)', () => {
    const findByTip = (tip) => toolbar.find((item) => typeof item === 'object' && item.tip === tip)
    const mountButton = (tip) => {
      const button = {}
      findByTip(tip).onCreate(button, {})
      return button
    }

    it.each([
      ['bold', ['bold']],
      ['italic', ['italic']],
      ['underline', ['underline']],
      ['bullet_list', ['bulletList']],
      ['ordered_list', ['orderedList']],
    ])('%s button reports active when the editor has that formatting', (tip, args) => {
      const button = mountButton(tip)
      const innerEditor = { isActive: vi.fn(() => true) }
      expect(button.onActive(innerEditor)).toBe(true)
      expect(innerEditor.isActive).toHaveBeenCalledWith(...args)
    })

    it('button returns to inactive when the formatting is removed', () => {
      const button = mountButton('bold')
      let bold = true
      const innerEditor = { isActive: (name) => name === 'bold' && bold }
      expect(button.onActive(innerEditor)).toBe(true)
      bold = false
      expect(button.onActive(innerEditor)).toBe(false)
    })

    it('bold and italic are tracked independently', () => {
      const bold = mountButton('bold')
      const italic = mountButton('italic')
      const innerEditor = { isActive: (name) => name === 'bold' || name === 'italic' }
      expect(bold.onActive(innerEditor)).toBe(true)
      expect(italic.onActive(innerEditor)).toBe(true)
      expect(mountButton('underline').onActive(innerEditor)).toBe(false)
    })

    it('onActive is safe before the editor is ready', () => {
      expect(mountButton('bold').onActive(undefined)).toBe(false)
    })

    it('non-toggle buttons keep the library default (no onCreate)', () => {
      expect(findByTip('font_family').onCreate).toBeUndefined()
      expect(findByTip('link').onCreate).toBeUndefined()
    })
  })
})
