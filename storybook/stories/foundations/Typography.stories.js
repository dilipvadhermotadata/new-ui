import { computed, ref, onMounted, nextTick } from 'vue'
import { readVar, useThemeTick, toHex } from './token-utils'
import './foundations.css'

/**
 * Type tokens and text classes, measured live from the rendered DOM.
 * Sources: `src/design/variable.less` (--text-* tiers), `src/design/text.less`
 * (h1–h6, colour classes), `src/design/index.less` (@font-family).
 */
export default {
  title: 'Foundation/Typography',
  tags: ['!autodocs'],
  parameters: { layout: 'padded', controls: { disable: true }, actions: { disable: true } },
}

const TIERS = [
  ['--text-hero', 'text-hero', 'Portal article title — the only prose at this size'],
  ['--text-display', 'text-display', 'Numeric readouts (timers, counters) — not prose'],
  ['--text-lg', 'text-lg', 'Large emphasis'],
  ['--text-regular', '', 'Page titles in dialogs, h5'],
  ['--text-title', 'text-title', 'Panel / section title — one step above body'],
  ['--text-base', '', 'Comfortable body (14px)'],
  ['--text-body', 'text-body', 'Dense body text, detail values'],
  ['--text-sm', 'text-sm', 'Base UI size: inputs, tables, menus (= --font-size-base)'],
  ['--text-caption', 'text-caption', 'Captions, field hints, table meta'],
  ['--text-micro', 'text-micro', 'Chips, count badges, tag labels'],
  ['--text-xs', '', 'Smallest — avoid for anything users must read'],
]

/** Measure a rendered element after mount. */
function useMeasure(refs, tick) {
  const out = ref({})
  const measure = async () => {
    await nextTick()
    const r = {}
    for (const [k, el] of Object.entries(refs)) {
      const node = el.value
      if (!node) continue
      const cs = getComputedStyle(node)
      r[k] = {
        size: cs.fontSize,
        line: cs.lineHeight,
        weight: cs.fontWeight,
        family: cs.fontFamily,
        color: toHex(cs.color),
      }
    }
    out.value = r
  }
  onMounted(measure)
  return { out, measure }
}

export const FontFamily = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { tick } = useThemeTick()
      const sample = ref(null)
      const mono = ref(null)
      const info = ref({})
      onMounted(() => {
        info.value = {
          app: readVar('--app-font-family') || '(not set — fallback used)',
          family: getComputedStyle(sample.value).fontFamily,
          mono: getComputedStyle(mono.value).fontFamily,
        }
      })
      return { sample, mono, info, tick }
    },
    template: `
      <div class="fd-grid" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">
        <div class="fd-card">
          <div class="fd-caption">UI typeface</div>
          <div ref="sample" style="font-size:40px;line-height:1.2;margin:6px 0 10px">Inter Aa Bb 123</div>
          <div style="font-size:13px;line-height:1.6">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br/>abcdefghijklmnopqrstuvwxyz<br/>0123456789 ₹ € $ % # @ &amp;</div>
          <table class="fd-table" style="margin-top:12px">
            <tr><td class="fd-caption">Computed</td><td class="fd-value">{{ info.family }}</td></tr>
            <tr><td class="fd-caption">--app-font-family</td><td class="fd-value">{{ info.app }}</td></tr>
          </table>
        </div>
        <div class="fd-card">
          <div class="fd-caption">Numeric / chart typeface</div>
          <div ref="mono" style="font-family:var(--numeric-font-family);font-size:40px;line-height:1.2;margin:6px 0 10px">02:45:18</div>
          <div style="font-family:var(--numeric-font-family);font-size:13px;line-height:1.6">SLA 98.42% · MTTR 3h 12m<br/>INC-1042 · 192.168.10.24</div>
          <table class="fd-table" style="margin-top:12px">
            <tr><td class="fd-caption">Computed</td><td class="fd-value">{{ info.mono }}</td></tr>
            <tr><td class="fd-caption">Token</td><td class="fd-value">--numeric-font-family / --chart-font-family</td></tr>
          </table>
        </div>
      </div>`,
  }),
}

export const TypeScale = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { tick } = useThemeTick()
      const rows = computed(() => {
        tick.value
        const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
        return TIERS.map(([token, cls, use]) => {
          const raw = readVar(token)
          const px = raw.endsWith('rem') ? parseFloat(raw) * root : parseFloat(raw)
          return { token, cls, use, raw, px: Math.round(px * 10) / 10 }
        })
      })
      return { rows }
    },
    template: `
      <table class="fd-table">
        <thead><tr><th>Token</th><th>Utility</th><th>Size</th><th>Sample</th><th>Use for</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.token">
            <td><code class="fd-value">{{ r.token }}</code></td>
            <td><code v-if="r.cls" class="fd-value">.{{ r.cls }}</code><span v-else class="fd-caption">—</span></td>
            <td class="fd-value">{{ r.raw }} · {{ r.px }}px</td>
            <td><span :style="{ fontSize: 'var(' + r.token + ')', lineHeight: 1.3, whiteSpace: 'nowrap' }">Network outage — Floor 3</span></td>
            <td class="fd-note" style="max-width:260px">{{ r.use }}</td>
          </tr>
        </tbody>
      </table>`,
  }),
}

export const Headings = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const refs = { h1: ref(null), h2: ref(null), h3: ref(null), h4: ref(null), h5: ref(null), h6: ref(null), p: ref(null), small: ref(null) }
      const { out } = useMeasure(refs)
      return { ...refs, out }
    },
    template: `
      <div class="fd-card" style="padding:8px 16px">
        <table class="fd-table">
          <thead><tr><th style="width:80px">Element</th><th>Sample</th><th style="width:240px">Computed</th></tr></thead>
          <tbody>
            <tr><td><code>h1</code></td><td><h1 ref="h1" class="skip-toc" style="margin:0">Service desk overview</h1></td><td class="fd-value">{{ out.h1?.size }} / {{ out.h1?.line }} · {{ out.h1?.weight }}</td></tr>
            <tr><td><code>h2</code></td><td><h2 ref="h2" class="skip-toc" style="margin:0">Incidents by priority</h2></td><td class="fd-value">{{ out.h2?.size }} / {{ out.h2?.line }} · {{ out.h2?.weight }}</td></tr>
            <tr><td><code>h3</code></td><td><h3 ref="h3" class="skip-toc" style="margin:0">VPN connection drops every hour</h3></td><td class="fd-value">{{ out.h3?.size }} / {{ out.h3?.line }} · {{ out.h3?.weight }}</td></tr>
            <tr><td><code>h4</code></td><td><h4 ref="h4" class="skip-toc" style="margin:0">Request details</h4></td><td class="fd-value">{{ out.h4?.size }} / {{ out.h4?.line }} · {{ out.h4?.weight }}</td></tr>
            <tr><td><code>h5</code></td><td><h5 ref="h5" class="skip-toc" style="margin:0">Assignment</h5></td><td class="fd-value">{{ out.h5?.size }} / {{ out.h5?.line }} · {{ out.h5?.weight }}</td></tr>
            <tr><td><code>h6</code></td><td><h6 ref="h6" class="skip-toc" style="margin:0">Linked assets</h6></td><td class="fd-value">{{ out.h6?.size }} / {{ out.h6?.line }} · {{ out.h6?.weight }}</td></tr>
            <tr><td><code>p</code></td><td><p ref="p" style="margin:0">The requester reports that the VPN client disconnects every 60 minutes since the 4.2 update.</p></td><td class="fd-value">{{ out.p?.size }} / {{ out.p?.line }} · {{ out.p?.weight }}</td></tr>
            <tr><td><code>small</code></td><td><small ref="small">Created 2 hours ago by Priya Nair</small></td><td class="fd-value">{{ out.small?.size }} / {{ out.small?.line }} · {{ out.small?.weight }}</td></tr>
          </tbody>
        </table>
      </div>`,
  }),
}

const COLOR_CLASSES = [
  ['text-regular', '--page-text-color', 'Default body text'],
  ['text-neutral', '--neutral-darker', 'Strong / heading text'],
  ['text-neutral-dark', '--neutral-dark', 'Form & list text'],
  ['text-neutral-regular', '--neutral-regular', 'Secondary text'],
  ['text-neutral-light', '--neutral-light', 'Muted, labels, icons'],
  ['text-helper', '--secondary-text-color', 'Helper / hint text'],
  ['text-primary', '--primary', 'Brand emphasis (not for links)'],
  ['text-page-link', '--page-link-color', 'Links'],
  ['text-info', '--page-link-color', 'Info state'],
  ['text-success', '--secondary-green', 'Success'],
  ['text-warning', '--secondary-yellow', 'Warning'],
  ['text-secondary-orange', '--secondary-orange', 'Attention'],
  ['text-error', '--secondary-red', 'Error, destructive'],
  ['text-detail', '--detail-text', 'Detail page values'],
  ['text-detail-secondary', '--detail-text-secondary', 'Detail page labels'],
  ['text-detail-faint', '--detail-text-faint', 'Timestamps'],
]

export const TextClasses = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { tick } = useThemeTick()
      const rows = computed(() => {
        tick.value
        return COLOR_CLASSES.map(([cls, token, use]) => ({ cls, token, use, hex: toHex(getComputedStyle(document.body).getPropertyValue(token).trim()) }))
      })
      return { rows }
    },
    template: `
      <table class="fd-table">
        <thead><tr><th>Class</th><th>Sample</th><th>Token</th><th>Use for</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.cls">
            <td><code class="fd-value">.{{ r.cls }}</code></td>
            <td><span :class="r.cls" style="font-size:13px;font-weight:500">Assigned to Network Team</span></td>
            <td><code class="fd-value">{{ r.token }}</code></td>
            <td class="fd-note">{{ r.use }}</td>
          </tr>
        </tbody>
      </table>`,
  }),
}

export const WeightsAndUtilities = {
  name: 'Weights & utilities',
  tags: ['!dev'],
  render: () => ({
    template: `
      <div class="fd-grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">
        <div class="fd-card">
          <div class="fd-caption" style="margin-bottom:8px">Weights</div>
          <div style="font-size:15px;font-weight:400">400 · Regular — body</div>
          <div class="font-500" style="font-size:15px">500 · .font-500 — labels, h5/h6</div>
          <div class="font-600" style="font-size:15px">600 · .font-600 — titles, emphasis</div>
          <div class="font-semibold" style="font-size:15px">600 · font-semibold (Tailwind)</div>
        </div>
        <div class="fd-card">
          <div class="fd-caption" style="margin-bottom:8px">.text-ellipsis (single line)</div>
          <div class="text-ellipsis" style="width:220px;font-size:13px">Unable to access shared drive \\\\fs01\\finance after password reset</div>
          <div class="fd-caption" style="margin:12px 0 8px">.text-clip</div>
          <div class="text-clip" style="width:220px;font-size:13px">Unable to access shared drive \\\\fs01\\finance after password reset</div>
        </div>
        <div class="fd-card">
          <div class="fd-caption" style="margin-bottom:8px">Tailwind tier utilities</div>
          <div class="text-title font-600">.text-title — Section title</div>
          <div class="text-body">.text-body — Detail value</div>
          <div class="text-caption text-neutral-light">.text-caption — Updated 5 min ago</div>
          <div class="text-micro text-neutral-regular">.text-micro — BADGE</div>
        </div>
      </div>`,
  }),
}
