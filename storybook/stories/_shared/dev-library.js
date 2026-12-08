/**
 * DEV tab (toolbar DEV | CODE | SUGGESTED, global `designMode: 'dev'`).
 *
 * On a component page that the developers' Storybook also has (see
 * dev-library-map.js), DEV shows their page exactly as they published it: the
 * copy in dev-library/ (served at ./dev-library/) is loaded in a frame that
 * takes the place of our page. CODE and SUGGESTED show our own page as before.
 *
 * The preview learns the page and the mode from:
 *   - the decorator in .storybook/preview.js (setDevPage on every render)
 *   - the manager's channel events (setCurrentStory, updateGlobals), so it also
 *     follows pages that render no story.
 */
import { addons } from 'storybook/preview-api'
import { devComponentFor } from './dev-library-map'

const BASE = 'dev-library/' // relative to iframe.html, so it also works under a sub-path (GitHub Pages)
const state = { id: null, viewMode: 'story', mode: 'before', theme: 'Light' }
// Their pages read the theme from the URL (globals=theme:light|dark); follow our Theme toolbar.
const themeQuery = () => `&globals=theme:${/dark/i.test(state.theme || '') ? 'dark' : 'light'}`
let devIndex = null
let devIndexLoad = null
const loadIndex = () =>
  (devIndexLoad ||= fetch(`${BASE}index.json`)
    .then((r) => r.json())
    .then((j) => (devIndex = j.entries || {}))
    .catch(() => (devIndex = {})))

/** URL of the developers' page for our page id, or null. */
function devUrl(id, viewMode) {
  const c = devComponentFor(id)
  if (!c || !devIndex) return null
  const docsId = `${c.dev}--docs`
  const suffix = String(id).split('--')[1]
  if (viewMode !== 'docs' && suffix !== 'docs' && devIndex[`${c.dev}--${suffix}`]?.type === 'story')
    return { url: `${BASE}iframe.html?id=${c.dev}--${suffix}&viewMode=story${themeQuery()}`, docs: false }
  return devIndex[docsId] ? { url: `${BASE}iframe.html?id=${docsId}&viewMode=docs${themeQuery()}`, docs: true } : null
}

let host = null
let frame = null
let ro = null

function ensureHost() {
  if (host) return
  host = document.createElement('div')
  host.id = 'sb-dev-library'
  host.innerHTML = '<iframe title="Developers\' Storybook" scrolling="no"></iframe>'
  document.body.appendChild(host)
  frame = host.querySelector('iframe')
  frame.addEventListener('load', fit)
}

/** Docs pages grow the frame to their full height so our page scrolls; stories fill the view. */
function fit() {
  ro?.disconnect()
  ro = null
  if (host.dataset.docs !== 'true') {
    frame.setAttribute('scrolling', 'auto')
    frame.style.height = '100vh'
    return
  }
  frame.setAttribute('scrolling', 'no')
  let doc
  try {
    doc = frame.contentDocument
  } catch {
    return
  }
  if (!doc?.body) return
  // Links in their pages point at their own Storybook ids, which ours does not have.
  doc.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]')
    if (a && /[?&]path=|^\/?\?id=/.test(a.getAttribute('href') || '')) e.preventDefault()
  }, true)
  const size = () => {
    frame.style.height = `${Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight, 200)}px`
  }
  ro = new ResizeObserver(size)
  ro.observe(doc.body)
  size()
}

async function update() {
  if (typeof document === 'undefined') return
  const want = state.mode === 'dev' && devComponentFor(state.id)
  if (want && !devIndex) await loadIndex()
  const target = want ? devUrl(state.id, state.viewMode) : null
  const html = document.documentElement
  if (!target) {
    html.removeAttribute('data-dev-library')
    if (host) host.hidden = true
    return
  }
  ensureHost()
  host.hidden = false
  host.dataset.docs = String(target.docs)
  html.setAttribute('data-dev-library', target.docs ? 'docs' : 'story')
  if (frame.getAttribute('src') !== target.url) {
    frame.style.height = '100vh'
    frame.setAttribute('src', target.url)
  } else fit()
}

/** Called by the decorator on every render. */
export function setDevPage(context) {
  const viewMode = context.viewMode === 'docs' ? 'docs' : 'story'
  const id = viewMode === 'docs' ? `${String(context.id).split('--')[0]}--docs` : context.id
  const mode = context.globals?.designMode || 'before'
  const theme = context.globals?.theme || state.theme
  if (id === state.id && viewMode === state.viewMode && mode === state.mode && theme === state.theme) return
  Object.assign(state, { id, viewMode, mode, theme })
  update()
}

export function installDevLibrary() {
  if (typeof window === 'undefined') return
  const q = new URLSearchParams(window.location.search)
  state.id = q.get('id')
  state.viewMode = q.get('viewMode') === 'docs' ? 'docs' : 'story'
  const g = /(?:^|;)designMode:([^;]+)/.exec(q.get('globals') || '')
  if (g) state.mode = g[1]
  const t = /(?:^|;)theme:([^;]+)/.exec(q.get('globals') || '')
  if (t) state.theme = t[1]
  const style = document.createElement('style')
  style.textContent = `
    html[data-dev-library] #storybook-root,
    html[data-dev-library] #storybook-docs,
    html[data-dev-library] .sb-scroll-next { display: none !important; }
    #sb-dev-library { position: absolute; inset: 0 0 auto 0; z-index: 10; background: var(--page-background-color, #fff); }
    #sb-dev-library[hidden] { display: none; }
    #sb-dev-library iframe { display: block; width: 100%; border: 0; }`
  document.head.appendChild(style)
  try {
    const ch = addons.getChannel()
    ch.on('setCurrentStory', ({ storyId, viewMode }) => {
      state.id = storyId
      state.viewMode = viewMode === 'docs' ? 'docs' : 'story'
      update()
    })
    ch.on('updateGlobals', ({ globals }) => {
      if (globals && ('designMode' in globals || 'theme' in globals)) {
        if ('designMode' in globals) state.mode = globals.designMode
        if ('theme' in globals) state.theme = globals.theme
        update()
      }
    })
  } catch {
    /* no channel */
  }
  update()
}
