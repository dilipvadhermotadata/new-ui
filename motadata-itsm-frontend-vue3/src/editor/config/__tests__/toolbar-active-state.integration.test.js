import { it, expect, beforeAll } from 'vitest'
import { AiEditor } from 'aieditor'
import { createToolbarConfig } from '../toolbar-config.js'

const noop = () => {}
const config = () =>
  createToolbarConfig({
    t: (k) => k,
    openFontFamilyMenu: noop,
    openFontSizeMenu: noop,
    openTableToolbarMenu: noop,
    openColorPicker: noop,
    openVideoUrlPopup: noop,
    openLinkPopup: noop,
    openImagePopup: noop,
    openImportHtmlModal: noop,
    toggleFullscreen: noop,
    isFullscreen: false,
  }).filter((i) => ['bold', 'italic', 'underline'].includes(i.tip))

// jsdom lacks layout APIs that ProseMirror's scrollIntoView and AiEditor's tooltips touch.
beforeAll(() => {
  const rects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] })
  Element.prototype.getClientRects ||= rects
  Range.prototype.getClientRects ||= rects
  Range.prototype.getBoundingClientRect ||= () => ({
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
  })
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

async function mount(items) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const ed = new AiEditor({ element: el, content: '<p>hello</p>', toolbarKeys: items })
  await new Promise((r) => setTimeout(r, 300))
  const btns = [...el.querySelectorAll('aie-custom.aie-menu-item > div')]
  ed.innerEditor.commands.setTextSelection({ from: 1, to: 6 })
  return { inner: ed.innerEditor, active: (i) => btns[i].classList.contains('active') }
}

it('real AiEditor highlights Bold and Italic together and clears Bold when toggled off (Bug 49073)', async () => {
  const { inner, active } = await mount(config())
  expect(active(0)).toBe(false)
  inner.commands.toggleBold()
  expect(active(0)).toBe(true)
  inner.commands.toggleItalic()
  expect([active(0), active(1), active(2)]).toEqual([true, true, false])
  inner.commands.toggleBold()
  expect([active(0), active(1)]).toEqual([false, true])
})

it('custom menus without trackActive never become active (library default — guards the override contract)', async () => {
  const { inner, active } = await mount(config().map(({ onCreate, ...rest }) => rest))
  inner.commands.toggleBold()
  expect(active(0)).toBe(false)
})
