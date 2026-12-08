/**
 * Scroll to continue: at the end of a page, keep scrolling (wheel, touch,
 * Space / Page Down / Arrow Down) and the next page in the sidebar opens, so
 * the Introduction, Audit and Suggested pages read as one continuous document.
 *
 * The manager (.storybook/manager.js) knows the sidebar order. On every render
 * this asks it for the next page; the manager answers with { enabled, nextTitle }.
 * When the user scrolls far enough past the end, this asks the manager to open it.
 * A bar at the bottom shows where the user is going, so it never feels like a jump.
 */
import { addons } from 'storybook/preview-api'

export const ASK = 'serviceops/scroll-next/ask'
export const INFO = 'serviceops/scroll-next/info'
export const GO = 'serviceops/scroll-next/go'

const NEEDED = 600 // px of scrolling past the end before moving on
const RESET_MS = 900 // pause this long and the progress starts again

let info = { enabled: false, nextTitle: '' }
let built = 0
let resetTimer = null
let bar = null
let going = false

const atBottom = () => {
  const el = document.scrollingElement || document.documentElement
  return Math.ceil(window.innerHeight + window.scrollY) >= el.scrollHeight - 4
}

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
  const text = b.querySelector('.sb-scroll-next__text')
  text.textContent = ''
  text.append('Keep scrolling: ')
  const strong = document.createElement('b')
  strong.textContent = info.nextTitle
  text.append(strong)
  b.querySelector('.sb-scroll-next__fill').style.width = `${Math.min(100, (built / NEEDED) * 100)}%`
  b.classList.add('sb-scroll-next--show')
}

function hide() {
  built = 0
  if (bar) bar.classList.remove('sb-scroll-next--show')
}

// The first question can go out before the manager listens; ask again (at most
// once a second) when the user is at the end and no answer has come yet.
let lastAsk = 0
function askAgain() {
  if (Date.now() - lastAsk < 1000) return
  lastAsk = Date.now()
  addons.getChannel().emit(ASK)
}

function push(amount) {
  if (amount > 0 && !info.enabled && atBottom()) askAgain()
  if (!info.enabled || going || amount <= 0 || !atBottom()) return
  built += amount
  clearTimeout(resetTimer)
  resetTimer = setTimeout(hide, RESET_MS)
  show()
  if (built >= NEEDED) {
    going = true
    clearTimeout(resetTimer)
    if (bar) bar.style.transition = 'none'
    hide()
    addons.getChannel().emit(GO)
    requestAnimationFrame(() => bar && (bar.style.transition = ''))
  }
}

let wasAtBottom = false
function onWheel(e) {
  if (e.deltaY <= 0) return hide()
  // The wheel that brings the page to its end does not count; only scrolling after it.
  const now = atBottom()
  if (now && wasAtBottom) push(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY)
  wasAtBottom = now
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
  if (e.key === ' ' && !e.shiftKey) push(140)
  else if (e.key === 'PageDown') push(140)
  else if (e.key === 'ArrowDown') push(70)
  else if (e.key === 'End') push(NEEDED)
}

function onScroll() {
  if (!atBottom()) {
    wasAtBottom = false
    hide()
  }
}

export function installScrollNext() {
  if (typeof window === 'undefined' || window.__sbScrollNext) return
  window.__sbScrollNext = true
  const channel = addons.getChannel()
  channel.on(INFO, (next) => {
    info = next || { enabled: false, nextTitle: '' }
    going = false
    wasAtBottom = false
    hide()
  })
  const ask = () => channel.emit(ASK)
  channel.on('storyRendered', ask)
  channel.on('docsRendered', ask)
  ask()
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: true })
  window.addEventListener('keydown', onKey)
  window.addEventListener('scroll', onScroll, { passive: true })
}
