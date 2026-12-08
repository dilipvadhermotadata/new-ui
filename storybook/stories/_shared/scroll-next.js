/**
 * Scroll to continue, both ways: keep scrolling past the end of a page (wheel,
 * touch, Space / Page Down / Arrow Down / End) and the next page in the sidebar
 * opens; keep scrolling up past the top (Shift+Space / Page Up / Arrow Up / Home)
 * and the previous one opens, landing at its bottom so reading back stays
 * continuous. The Introduction, Audit and Suggested pages read as one document.
 *
 * The manager (.storybook/manager.js) knows the sidebar order. On every render
 * this asks it for the neighbours; it answers { next, nextTitle, prev, prevTitle }.
 * A bar (at the bottom going down, at the top going up) shows where the user is
 * going, so it never feels like a jump.
 */
import { addons } from 'storybook/preview-api'

export const ASK = 'serviceops/scroll-next/ask'
export const INFO = 'serviceops/scroll-next/info'
export const GO = 'serviceops/scroll-next/go'

const NEEDED = 600 // px of scrolling past the edge before moving on
const RESET_MS = 900 // pause this long and the progress starts again

const NONE = { next: false, nextTitle: '', prev: false, prevTitle: '' }
let info = NONE
let built = 0
let dir = 'next'
let resetTimer = null
let bar = null
let going = false
let landAtBottom = false

const scroller = () => document.scrollingElement || document.documentElement
const atBottom = () => Math.ceil(window.innerHeight + window.scrollY) >= scroller().scrollHeight - 4
const atTop = () => window.scrollY <= 4
const atEdge = (d) => (d === 'next' ? atBottom() : atTop())
const available = (d) => (d === 'next' ? info.next : info.prev)

function ensureBar() {
  if (bar) return bar
  bar = document.createElement('div')
  bar.setAttribute('role', 'status')
  bar.setAttribute('aria-live', 'polite')
  bar.className = 'sb-scroll-next'
  bar.innerHTML = '<div class="sb-scroll-next__text"></div><div class="sb-scroll-next__track"><div class="sb-scroll-next__fill"></div></div>'
  document.body.appendChild(bar)
  const style = document.createElement('style')
  style.textContent = `
    .sb-scroll-next { position: fixed; left: 50%; bottom: 16px; transform: translate(-50%, 12px); opacity: 0;
      z-index: 2147483000; pointer-events: none; min-width: 260px; max-width: 80vw; padding: 10px 14px 8px;
      border-radius: 8px; background: #07101f; color: #fff; font: 500 13px/1.3 Inter, system-ui, sans-serif;
      box-shadow: 0 6px 20px rgb(0 0 0 / 0.18); transition: opacity .15s ease, transform .15s ease; }
    .sb-scroll-next--up { bottom: auto; top: 16px; transform: translate(-50%, -12px); }
    .sb-scroll-next--show { opacity: 1; transform: translate(-50%, 0); }
    .sb-scroll-next__text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sb-scroll-next__text b { font-weight: 600; }
    .sb-scroll-next__track { margin-top: 8px; height: 3px; border-radius: 2px; background: rgb(255 255 255 / 0.2); overflow: hidden; }
    .sb-scroll-next__fill { height: 100%; width: 0; background: #fff; transition: width .08s linear; }
    @media (prefers-reduced-motion: reduce) { .sb-scroll-next, .sb-scroll-next__fill { transition: none; } }`
  document.head.appendChild(style)
  return bar
}

function show() {
  const b = ensureBar()
  const up = dir === 'prev'
  // Moving the bar between top and bottom must not animate across the page.
  if (b.classList.contains('sb-scroll-next--up') !== up) {
    b.style.transition = 'none'
    b.classList.toggle('sb-scroll-next--up', up)
    void b.offsetHeight
    b.style.transition = ''
  }
  const text = b.querySelector('.sb-scroll-next__text')
  text.textContent = ''
  text.append(up ? 'Keep scrolling up: ' : 'Keep scrolling: ')
  const strong = document.createElement('b')
  strong.textContent = up ? info.prevTitle : info.nextTitle
  text.append(strong)
  b.querySelector('.sb-scroll-next__fill').style.width = `${Math.min(100, (built / NEEDED) * 100)}%`
  b.classList.add('sb-scroll-next--show')
}

function hide() {
  built = 0
  if (bar) bar.classList.remove('sb-scroll-next--show')
}

// The first question can go out before the manager listens; ask again (at most
// once a second) when the user is at an edge and no answer has come yet.
let lastAsk = 0
function askAgain() {
  if (Date.now() - lastAsk < 1000) return
  lastAsk = Date.now()
  addons.getChannel().emit(ASK)
}

/** amount > 0 scrolls toward the next page, < 0 toward the previous one. */
function push(amount) {
  if (!amount) return
  const d = amount > 0 ? 'next' : 'prev'
  if (!atEdge(d)) return
  if (info === NONE) askAgain()
  if (!available(d) || going) return
  if (d !== dir) {
    hide()
    dir = d
  }
  built += Math.abs(amount)
  clearTimeout(resetTimer)
  resetTimer = setTimeout(hide, RESET_MS)
  show()
  if (built >= NEEDED) {
    going = true
    landAtBottom = d === 'prev'
    clearTimeout(resetTimer)
    if (bar) bar.style.transition = 'none'
    hide()
    addons.getChannel().emit(GO, d)
    requestAnimationFrame(() => bar && (bar.style.transition = ''))
  }
}

// The wheel that brings the page to its edge does not count; only scrolling after it.
let wasAt = { next: false, prev: false }
function onWheel(e) {
  if (!e.deltaY) return
  const d = e.deltaY > 0 ? 'next' : 'prev'
  if (d !== dir) hide()
  const now = atEdge(d)
  if (now && wasAt[d]) push(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY)
  wasAt[d] = now
}

let touchY = null
const onTouchStart = (e) => (touchY = e.touches[0]?.clientY ?? null)
function onTouchMove(e) {
  const y = e.touches[0]?.clientY
  if (touchY == null || y == null) return
  push(touchY - y)
  touchY = y
}

function onKey(e) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
  const t = e.target
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
  if (e.key === ' ') push(e.shiftKey ? -140 : 140)
  else if (e.key === 'PageDown') push(140)
  else if (e.key === 'PageUp') push(-140)
  else if (e.key === 'ArrowDown') push(70)
  else if (e.key === 'ArrowUp') push(-70)
  else if (e.key === 'End') push(NEEDED)
  else if (e.key === 'Home') push(-NEEDED)
}

function onScroll() {
  if (!atBottom()) wasAt.next = false
  if (!atTop()) wasAt.prev = false
  if (!atEdge(dir)) hide()
}

// Docs pages render in stages, so keep pinning to the bottom until the height settles.
function scrollToBottom() {
  let last = -1
  let tries = 0
  const tick = () => {
    const h = scroller().scrollHeight
    window.scrollTo(0, h)
    if ((h !== last || tries < 3) && tries++ < 30) {
      last = h
      setTimeout(tick, 100)
    }
  }
  tick()
}

export function installScrollNext() {
  if (typeof window === 'undefined' || window.__sbScrollNext) return
  window.__sbScrollNext = true
  const channel = addons.getChannel()
  channel.on(INFO, (next) => {
    info = next || NONE
    going = false
    wasAt = { next: false, prev: false }
    hide()
  })
  const rendered = () => {
    channel.emit(ASK)
    if (landAtBottom) {
      landAtBottom = false
      scrollToBottom()
    }
  }
  channel.on('storyRendered', rendered)
  channel.on('docsRendered', rendered)
  channel.emit(ASK)
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: true })
  window.addEventListener('keydown', onKey)
  window.addEventListener('scroll', onScroll, { passive: true })
}
