import {
  boldIcon,
  italicIcon,
  underlineIcon,
  paragraphIcon,
  textFormatIcon,
  h1Icon,
  h2Icon,
  h3Icon,
  alignLeftIcon,
  alignCenterIcon,
  alignRightIcon,
  alignJustifyIcon,
  listIcon,
  listOlIcon,
  linkIcon,
  videoIcon,
  imageIcon,
  tableGridIcon,
  horizontalRuleIcon,
  fontSizeIcon,
  textBackgroundIcon,
  textColorIcon,
  cellBackgroundIcon,
  undoIcon,
  redoIcon,
  fullscreenIcon,
  shrink,
  ExpandMsg,
  rephrase,
  FriendlyIcon,
  empatheticIcon,
  ConciseIcon,
  fontFamilyIcon,
  ProfessionalIcon,
  htmlIcon,
  formalIcon,
  collapseIcon,
} from '@/assets/icons/editor-toolbar'

// Positions of image nodes in the selection's block, so a caret sitting beside
// a (freshly pasted) inline image still aligns it without a node-selection.
function imagePositionsInBlock(state) {
  const { $from } = state.selection
  for (let d = $from.depth; d >= 0; d--) {
    const node = $from.node(d)
    if (node.isTextblock) {
      const start = $from.start(d)
      const positions = []
      node.forEach((child, offset) => {
        if (child.type.name === 'image') positions.push(start + offset)
      })
      return positions
    }
  }
  return []
}

// Toolbar align must land where it survives serialization. An image is a
// block-level <img>, so paragraph text-align does nothing to it once saved —
// bake alignment onto the image node's `align` attr (same path as the image
// bubble menu), whether the image is node-selected or the caret is next to it.
// Justify has no image equivalent, so it always falls through to text-align.
export function applyAlign(editor, align) {
  const inner = editor.innerEditor
  if (inner && align !== 'justify') {
    if (inner.state.selection.node?.type.name === 'image') {
      inner.chain().focus().updateAttributes('image', { align }).run()
      return
    }
    const positions = imagePositionsInBlock(inner.state)
    if (positions.length) {
      inner
        .chain()
        .focus()
        .command(({ tr }) => {
          positions.forEach((pos) => {
            const node = tr.doc.nodeAt(pos)
            if (node?.type.name === 'image') {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, align })
            }
          })
          return true
        })
        .run()
      return
    }
  }
  editor.commands().setTextAlign(align)
  editor.focus()
}

// Logical toolbar groups. Items carry their group so the format row can insert a
// separator wherever the group changes, without index-based boundaries that break
// as soon as an extension is disallowed.
export const FORMAT_GROUP = {
  style: 'style',
  emphasis: 'emphasis',
  size: 'size',
  align: 'align',
  list: 'list',
  color: 'color',
  rule: 'rule',
  insert: 'insert',
}

// AiEditor renders these buttons into its own header before we relocate them into
// the format row, so position in this list is the only handle on which node is
// which — the order here must stay in step with createToolbarConfig().
export function getFormatItemMeta(items) {
  return items
    .filter(
      (item) =>
        typeof item === 'object' &&
        (item.className === 'rte-format-item' || item.className === 'cell-bg-button')
    )
    .map((item) => ({ group: item.group, caret: Boolean(item.caret) }))
}

export function createAlignOptions(t) {
  return [
    { key: 'left', text: t('align_left'), icon: alignLeftIcon },
    { key: 'center', text: t('align_center'), icon: alignCenterIcon },
    { key: 'right', text: t('align_right'), icon: alignRightIcon },
    { key: 'justify', text: t('align_justify'), icon: alignJustifyIcon },
  ]
}

export function createTextStyleOptions(t) {
  return [
    { key: 'paragraph', text: t('paragraph'), icon: paragraphIcon },
    { key: 'h1', text: `${t('heading')} 1`, icon: h1Icon, level: 1 },
    { key: 'h2', text: `${t('heading')} 2`, icon: h2Icon, level: 2 },
    { key: 'h3', text: `${t('heading')} 3`, icon: h3Icon, level: 3 },
  ]
}

// AiEditor toggles `.active` on every toolbar item per transaction via
// `button.onActive(innerEditor)`, but custom menus hard-code it to false —
// override it so toggle buttons reflect the formatting at the cursor.
export function trackActive(isActiveArgs) {
  return (button) => {
    button.onActive = (innerEditor) => !!innerEditor?.isActive(...isActiveArgs)
  }
}

export function createToolbarConfig({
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
  toggleTextFormats,
}) {
  // `native`: the execCommand that runs instead while the caret is inside an imported HTML block.
  return [
    // Font Family
    {
      icon: fontFamilyIcon,
      tip: t('font_family'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.style,
      caret: true,
      onClick: (e) => openFontFamilyMenu(e),
    },

    // Bold
    {
      icon: boldIcon,
      tip: t('bold'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.emphasis,
      native: ['bold'],
      onCreate: trackActive(['bold']),
      onClick: (_e, editor) => {
        editor.commands().toggleBold()
        editor.focus()
      },
    },

    // Italic
    {
      icon: italicIcon,
      tip: t('italic'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.emphasis,
      native: ['italic'],
      onCreate: trackActive(['italic']),
      onClick: (_e, editor) => {
        editor.commands().toggleItalic()
        editor.focus()
      },
    },

    // Underline
    {
      icon: underlineIcon,
      tip: t('underline'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.emphasis,
      native: ['underline'],
      onCreate: trackActive(['underline']),
      onClick: (_e, editor) => {
        editor.commands().toggleUnderline()
        editor.focus()
      },
    },

    // Text size — paragraph/heading levels live here too, so the toolbar keeps
    // one control for "how big is this text" instead of four separate buttons.
    {
      icon: fontSizeIcon,
      tip: t('font_size'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.size,
      caret: true,
      onClick: (e) => openFontSizeMenu(e),
    },

    // Alignment
    {
      icon: alignLeftIcon,
      tip: t('align_left'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.align,
      caret: true,
      onClick: (e) => openAlignMenu(e),
    },

    // Bullet List
    {
      icon: listIcon,
      tip: t('bullet_list'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.list,
      native: ['insertUnorderedList'],
      onCreate: trackActive(['bulletList']),
      onClick: (_e, editor) => editor.commands().toggleBulletList(),
    },

    // Ordered List
    {
      icon: listOlIcon,
      tip: t('ordered_list'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.list,
      native: ['insertOrderedList'],
      onCreate: trackActive(['orderedList']),
      onClick: (_e, editor) => editor.commands().toggleOrderedList(),
    },

    // Text Background / Highlight
    {
      icon: textBackgroundIcon,
      tip: t('text_highlight'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.color,
      onClick: (e) => openColorPicker(e, 'highlight'),
    },

    // Font Color
    {
      icon: textColorIcon,
      tip: t('text_color'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.color,
      onClick: (e) => openColorPicker(e, 'font-color'),
    },

    // Horizontal Rule
    {
      icon: horizontalRuleIcon,
      tip: t('hr'),
      native: ['insertHorizontalRule'],
      className: 'rte-format-item',
      group: FORMAT_GROUP.rule,
      onClick: (_e, editor) => {
        editor.commands().setHorizontalRule()
        editor.focus()
      },
    },

    // Table
    {
      icon: tableGridIcon,
      tip: t('table'),
      className: 'rte-format-item',
      group: FORMAT_GROUP.insert,
      onClick: (e) => openTableToolbarMenu(e),
    },
    {
      icon: cellBackgroundIcon,
      className: 'cell-bg-button',
      tip: t('table_background'),
      group: FORMAT_GROUP.insert,
      onClick: (e) => openColorPicker(e, 'cell-background'),
    },

    // Link
    {
      icon: linkIcon,
      tip: t('link'),
      onClick: (e) => openLinkPopup(e),
    },
    {
      icon: imageIcon,
      tip: t('image'),
      onClick: (e) => openImagePopup(e),
    },

    // Video
    {
      icon: videoIcon,
      tip: t('video'),
      onClick: (e) => openVideoUrlPopup(e),
    },

    // Import HTML
    {
      icon: htmlIcon,
      tip: t('import_html'),
      onClick: () => {
        openImportHtmlModal()
      },
    },

    // Fullscreen (icon will be updated via DOM manipulation)
    {
      icon: fullscreenIcon,
      className: 'fullscreen-button',
      tip: t('fullscreen'),
      onClick: () => toggleFullscreen(),
    },

    // AI (built-in)
    'ai',

    // Text-formatting toggle: reveals the tagged .rte-format-item group
    {
      icon: textFormatIcon,
      className: 'rte-format-toggle',
      tip: t('text_formats'),
      onClick: () => toggleTextFormats?.(),
    },

    // Undo
    {
      icon: undoIcon,
      tip: t('undo'),
      native: ['undo'],
      onClick: (_e, editor) => {
        editor.commands().undo()
        editor.focus()
      },
    },

    // Redo
    {
      icon: redoIcon,
      tip: t('redo'),
      native: ['redo'],
      onClick: (_e, editor) => {
        editor.commands().redo()
        editor.focus()
      },
    },
  ]
}

/**
 * AI Menu configuration for toolbar and bubble menu
 * @param {Function} handleAiMenuClick - Handler for AI menu item clicks
 * @returns {Array} Array of AI menu configurations
 */
export function createAiMenuConfig(handleAiMenuClick) {
  return [
    {
      name: 'Professional Tone',
      icon: ProfessionalIcon,
      onClick: (_c, editor) => handleAiMenuClick('professional', editor),
    },
    {
      name: 'Empathetic Tone',
      icon: empatheticIcon,
      onClick: (_c, editor) => handleAiMenuClick('empathetic', editor),
    },
    {
      name: 'Concise Tone',
      icon: ConciseIcon,
      onClick: (_c, editor) => handleAiMenuClick('concise', editor),
    },
    {
      name: 'Formal Tone',
      icon: formalIcon,
      onClick: (_c, editor) => handleAiMenuClick('formal', editor),
    },
    {
      name: 'Friendly Tone',
      icon: FriendlyIcon,
      onClick: (_c, editor) => handleAiMenuClick('friendly', editor),
    },
    {
      name: 'Rephrase',
      icon: rephrase,
      onClick: (_c, editor) => handleAiMenuClick('rephrase', editor),
    },
    {
      name: 'Expand',
      icon: ExpandMsg,
      onClick: (_c, editor) => handleAiMenuClick('expand', editor),
    },
    {
      name: 'Shrink',
      icon: shrink,
      onClick: (_c, editor) => handleAiMenuClick('shrink', editor),
    },
  ]
}
