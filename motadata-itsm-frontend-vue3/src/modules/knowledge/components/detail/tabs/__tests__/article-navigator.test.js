import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ArticleNavigator from '../article-navigator.vue'

// jsdom has no layout, so every heading's geometry is supplied here. Positions
// are given in DOCUMENT space and converted to viewport space by the scroller's
// current scrollTop, which is exactly what the component reads.
function makeScroller({ headings, clientHeight = 900, scrollHeight = 5000 }) {
  const root = document.createElement('div')
  const content = document.createElement('div')
  content.id = 'kb-display'
  root.appendChild(content)
  document.body.appendChild(root)

  Object.defineProperty(root, 'clientHeight', { value: clientHeight, configurable: true })
  Object.defineProperty(root, 'scrollHeight', { value: scrollHeight, configurable: true })
  root.scrollTop = 0
  root.getBoundingClientRect = () => ({ top: 0, left: 0, width: 800, height: clientHeight })
  root.scrollTo = ({ top }) => {
    root.scrollTop = Math.max(0, Math.min(top, scrollHeight - clientHeight))
  }

  headings.forEach((docTop, i) => {
    const h = document.createElement('h2')
    h.textContent = `Heading ${i + 1}`
    h.getClientRects = () => [{ width: 100, height: 20 }]
    h.getBoundingClientRect = () => ({ top: docTop - root.scrollTop, height: 20 })
    Object.defineProperty(h, 'paddingTop', { value: '24px', configurable: true })
    content.appendChild(h)
  })
  return root
}

beforeEach(() => {
  document.body.innerHTML = ''
  global.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  }
  global.ResizeObserver = class {
    observe() {}
    disconnect() {}
  }
})

async function build(root) {
  const wrapper = mount(ArticleNavigator, {
    props: { scroller: root },
    global: { stubs: { MButton: { template: '<button><slot /></button>' }, MIcon: true } },
  })
  await wrapper.vm.$nextTick()
  await new Promise((r) => setTimeout(r, 0))
  return wrapper
}

describe('knowledge article navigator', () => {
  it('builds one tick per rendered heading and gives each an id', async () => {
    const root = makeScroller({ headings: [100, 900, 1800] })
    const w = await build(root)
    expect(w.vm.sections).toHaveLength(3)
    expect(w.vm.sections.every((s) => s.id)).toBe(true)
  })

  // The article keeps a print-only header block whose h2 must not earn a tick.
  it('skips headings that do not render', async () => {
    const root = makeScroller({ headings: [100, 900] })
    const hidden = root.querySelector('#kb-display').firstChild
    hidden.getClientRects = () => []
    const w = await build(root)
    expect(w.vm.sections).toHaveLength(1)
  })

  describe('active heading', () => {
    it('starts on the first heading', async () => {
      const w = await build(makeScroller({ headings: [100, 900, 1800] }))
      expect(w.vm.activeIndex).toBe(0)
    })

    it('advances as each heading passes the reference line', async () => {
      const root = makeScroller({ headings: [100, 900, 1800] })
      const w = await build(root)
      root.scrollTop = 900
      w.vm.updateActive()
      expect(w.vm.activeIndex).toBe(1)
      root.scrollTop = 1800
      w.vm.updateActive()
      expect(w.vm.activeIndex).toBe(2)
    })

    // Headings sharing the final frame can never reach the line — the document
    // ends first. They must still light in turn rather than jumping to the last.
    it('walks the unreachable tail in order instead of skipping to the end', async () => {
      // maxScroll 4100; the last three need more scroll than exists.
      const root = makeScroller({
        headings: [100, 1000, 2000, 3000, 4300, 4500, 4700],
        clientHeight: 900,
        scrollHeight: 5000,
      })
      const w = await build(root)
      const seen = []
      for (let y = 0; y <= 4100; y += 10) {
        root.scrollTop = y
        w.vm.updateActive()
        if (seen[seen.length - 1] !== w.vm.activeIndex) seen.push(w.vm.activeIndex)
      }
      expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6])
      const skips = seen.filter((v, i) => i && v - seen[i - 1] > 1)
      expect(skips).toEqual([])
    })

    it('ends on the last heading at the bottom of the document', async () => {
      const root = makeScroller({ headings: [100, 1000, 4300, 4500], scrollHeight: 5000 })
      const w = await build(root)
      root.scrollTop = 4100
      w.vm.updateActive()
      expect(w.vm.activeIndex).toBe(3)
    })

    // An article short enough not to scroll is entirely on screen; the first
    // heading reads better there than the last.
    it('stays on the first heading when the article does not scroll', async () => {
      const root = makeScroller({ headings: [100, 200, 300], clientHeight: 900, scrollHeight: 900 })
      const w = await build(root)
      w.vm.updateActive()
      expect(w.vm.activeIndex).toBe(0)
    })
  })

  describe('click pinning', () => {
    it('pins the clicked heading even when the scroll clamps short of it', async () => {
      const root = makeScroller({ headings: [100, 4300, 4500, 4700], scrollHeight: 5000 })
      const w = await build(root)
      w.vm.scrollTo(w.vm.sections[1], 1)
      expect(w.vm.activeIndex).toBe(1)
      // Scroll position alone would resolve to the lowest heading on screen.
      w.vm.updateActive()
      expect(w.vm.activeIndex).toBe(1)
    })

    it('releases the pin on a reader gesture', async () => {
      const root = makeScroller({ headings: [100, 1000, 2000] })
      const w = await build(root)
      w.vm.scrollTo(w.vm.sections[2], 2)
      expect(w.vm.activeIndex).toBe(2)
      root.scrollTop = 0
      w.vm.unpin()
      expect(w.vm.activeIndex).toBe(0)
    })

    // A scrollbar drag and a find-in-page jump emit scroll events and nothing
    // else, so the gesture listeners alone would leave the pin stuck.
    it('releases the pin on a scroll once its own animation has landed', async () => {
      const root = makeScroller({ headings: [100, 1000, 2000] })
      const w = await build(root)
      w.vm.scrollTo(w.vm.sections[2], 2)
      expect(w.vm.pinnedIndex).toBe(2)
      // Still inside the smooth-scroll window: the pin holds.
      w.vm.onScroll()
      expect(w.vm.pinnedIndex).toBe(2)
      vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 5000)
      root.scrollTop = 0
      w.vm.onScroll()
      expect(w.vm.pinnedIndex).toBeNull()
      vi.restoreAllMocks()
    })
  })

  it('marks the clicked heading so a clamped scroll still shows where it went', async () => {
    const root = makeScroller({ headings: [100, 4300, 4500], scrollHeight: 5000 })
    const w = await build(root)
    w.vm.scrollTo(w.vm.sections[2], 2)
    expect(w.vm.sections[2].el.classList.contains('kb-nav-flash')).toBe(true)
  })
})
