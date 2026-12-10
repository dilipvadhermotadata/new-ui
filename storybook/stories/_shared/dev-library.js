/**
 * DEV and DEV SUGGESTED tabs (toolbar DEV | DEV SUGGESTED | CODE | CODE SUGGESTED,
 * global `designMode`: 'dev' · 'dev-suggested' · 'before' · 'suggested').
 *
 * On a component page that the developers' Storybook also has (dev-library-map.js):
 *   DEV            their page exactly as they published it: the copy in
 *                  dev-library/ (served at ./dev-library/) in a frame that takes
 *                  the place of our page.
 *   DEV SUGGESTED  our page about their library made consistent, ending with the
 *                  variant rules (stories/_proposed/RulesView.js devSuggestedPage),
 *                  rendered in the same place with the product's Vue setup.
 * CODE and CODE SUGGESTED show our own page.
 *
 * The preview learns the page and the mode from:
 *   - the decorator in .storybook/preview.js (setDevPage on every render)
 *   - the manager's channel events (setCurrentStory, updateGlobals), so it also
 *     follows pages that render no story.
 */
import { addons } from 'storybook/preview-api'
import { createApp, h } from 'vue'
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

// The product's Vue setup (plugins, M* library, icons), given by .storybook/preview.js.
let configureApp = null
let Wrapper = null
/** Called once by .storybook/preview.js: how to set up a Vue app like a story's. */
export function registerAppSetup(configure, wrapper) {
  configureApp = configure
  Wrapper = wrapper
}

/** URL of the developers' page for our page id, or null. */
function devUrl(id, viewMode) {
  const c = devComponentFor(id)
  if (!c || !c.dev || !devIndex) return null
  const docsId = `${c.dev}--docs`
  const suffix = String(id).split('--')[1]
  if (viewMode !== 'docs' && suffix !== 'docs' && devIndex[`${c.dev}--${suffix}`]?.type === 'story')
    return { url: `${BASE}iframe.html?id=${c.dev}--${suffix}&viewMode=story${themeQuery()}`, docs: false }
  return devIndex[docsId] ? { url: `${BASE}iframe.html?id=${docsId}&viewMode=docs${themeQuery()}`, docs: true } : null
}

let host = null
let frame = null
let pageEl = null
let pageApp = null
let pageKey = null
let ro = null

function ensureHost() {
  if (host) return
  host = document.createElement('div')
  host.id = 'sb-dev-library'
  host.innerHTML = '<iframe title="Developers\' Storybook" scrolling="no"></iframe><div class="sb-dev-suggested"></div>'
  document.body.appendChild(host)
  frame = host.querySelector('iframe')
  pageEl = host.querySelector('.sb-dev-suggested')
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
  // Resize on the next frame: resizing inside the observer callback loops ("ResizeObserver loop").
  let raf = 0
  ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(size)
  })
  ro.observe(doc.body)
  size()
}

function unmountPage() {
  pageApp?.unmount()
  pageApp = null
  pageKey = null
}

async function showSuggested(key) {
  frame.hidden = true
  frame.removeAttribute('src')
  pageEl.hidden = false
  const want = key
  if (pageKey === want && pageApp) return
  unmountPage()
  pageKey = want
  const views = await import('../_proposed/RulesView')
  if (pageKey !== want) return
  const page = () => views.devSuggestedPage(key)
  const app = createApp({ render: () => (Wrapper ? h(Wrapper, null, page) : page()) })
  configureApp?.(app)
  app.mount(pageEl)
  pageApp = app
}

function showFrame(target) {
  unmountPage()
  pageEl.hidden = true
  frame.hidden = false
  host.dataset.docs = String(target.docs)
  if (frame.getAttribute('src') !== target.url) {
    frame.style.height = '100vh'
    frame.setAttribute('src', target.url)
  } else fit()
}

/**
 * DEV SUGGESTED uses the developers' published styles (the stylesheet of their built
 * Storybook, mirrored in dev-library/), loaded after ours, so every component looks
 * exactly as on their site. Our local product styles differ in places (button corners
 * 4px instead of 8px, colour-variant buttons, link colour …), and the developers'
 * site is the reference. Our page layout and docs stay as they are.
 */
let devCssHref = null
// Our product and proposal styles (Vite dev ids / built file names). Switched off on
// DEV SUGGESTED so only the developers' stylesheet styles the components; Storybook's
// own styles and .storybook/preview.css (page layout) stay on.
const OUR_STYLES = /motadata-itsm-frontend-vue3|motadata-ui-vue3|stories\/_shared\/(tailwind|after)\.css|stories\/_proposed\//
// Scoped styles of product components (<style scoped>, Vite id "…&scoped=<hash>…") stay on: the developers'
// stylesheet carries the same rules under its own build's scope ids, which never match our components, so
// switching ours off left those parts unstyled (e.g. the chat status dot of FlotoUserAvatar).
const isScoped = (id) => /[?&]scoped=/.test(id) && /motadata-itsm-frontend-vue3/.test(id)
const isOurs = (el) => {
  const id = el.getAttribute('data-vite-dev-id') || ''
  return el.id !== 'sb-dev-styles' && OUR_STYLES.test(id) && !isScoped(id)
}
let styleWatch = null
function ourStyles(off) {
  for (const el of document.querySelectorAll('style[data-vite-dev-id]')) if (isOurs(el)) el.media = off ? 'not all' : ''
  if (off && !styleWatch) {
    styleWatch = new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) if (n.tagName === 'STYLE' && isOurs(n)) n.media = 'not all'
    })
    styleWatch.observe(document.head, { childList: true })
  } else if (!off && styleWatch) {
    styleWatch.disconnect()
    styleWatch = null
  }
}
async function devStyles(on) {
  let link = document.getElementById('sb-dev-styles')
  ourStyles(on)
  if (!on) {
    if (link) link.disabled = true
    return
  }
  if (!devCssHref) {
    try {
      const html = await (await fetch('dev-library/iframe.html')).text()
      const m = /href="\.\/(assets\/iframe-[^"]+\.css)"/.exec(html)
      devCssHref = m ? `dev-library/${m[1]}` : ''
    } catch {
      devCssHref = ''
    }
  }
  if (!devCssHref) return
  if (!link) {
    link = document.createElement('link')
    link.id = 'sb-dev-styles'
    link.rel = 'stylesheet'
    link.href = devCssHref
  }
  link.disabled = false
  document.head.appendChild(link) // keep it last so it wins over our product styles
}

async function update() {
  if (typeof document === 'undefined') return
  const c = devComponentFor(state.id)
  // DEV SUGGESTED shows the developers' components as they look on their site.
  devStyles(!!c && state.mode === 'dev-suggested')
  const html = document.documentElement
  const hide = () => {
    html.removeAttribute('data-dev-library')
    if (host) {
      host.hidden = true
      unmountPage()
    }
  }
  if (!c || !['dev', 'dev-suggested'].includes(state.mode)) return hide()

  if (state.mode === 'dev-suggested') {
    ensureHost()
    host.hidden = false
    html.setAttribute('data-dev-library', 'suggested')
    return showSuggested(c.key)
  }

  if (!devIndex) await loadIndex()
  const target = devUrl(state.id, state.viewMode)
  if (!target || state.mode !== 'dev') return hide()
  ensureHost()
  host.hidden = false
  html.setAttribute('data-dev-library', target.docs ? 'docs' : 'story')
  showFrame(target)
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
    html[data-dev-library] #storybook-docs { display: none !important; }
    #sb-dev-library { position: absolute; inset: 0 0 auto 0; z-index: 10; background: var(--page-background-color, #fff); min-height: 100vh; }
    #sb-dev-library[hidden], #sb-dev-library [hidden] { display: none !important; }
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
