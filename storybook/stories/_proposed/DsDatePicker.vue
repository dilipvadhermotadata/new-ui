<!--
  Proposed DatePicker (Suggested Design System). One picker for date,
  date + time, range and time. Same control box as TextField and Select.

  mode        date | datetime | range | time   (default: date)
  modelValue  a display string ('05 Dec 2026', '05 Dec 2026, 10:30',
              '01 Dec 2026 – 07 Dec 2026', '10:30'), or a timestamp / Date
              (range: an array of two). The same type is emitted back.
  size        sm 28px | md 32px
  clearable, disabled, invalid, placeholder
  staticPanel Storybook only: keep the panel open, in the page flow

  Click opens the panel; a day click picks it (range: two clicks); datetime
  also needs a time; Today / Now / range presets; Esc or a click outside closes.
-->
<template>
  <div ref="root" class="ds-date" :class="staticPanel && 'ds-date--static'">
    <div
      ref="anchor"
      class="ds-control ds-date__control"
      :class="[size === 'sm' && 'ds-control--sm', invalid && 'ds-control--invalid', disabled && 'ds-control--disabled', isOpen && 'ds-control--open']"
      :data-state="forceState"
      :tabindex="disabled ? -1 : 0"
      role="button"
      :aria-expanded="isOpen"
      :aria-label="`${label}: ${display || 'not set'}`"
      @click="toggle"
      @keydown.enter.prevent="toggle"
      @keydown.space.prevent="toggle"
      @keydown.esc="open = false"
    >
      <DsIcon :name="mode === 'time' ? 'lucide-clock' : 'lucide-calendar'" size="sm" class="ds-control__affix" />
      <span v-if="display" class="ds-control__value">{{ display }}</span>
      <span v-else class="ds-control__value ds-control__placeholder">{{ placeholder || PLACEHOLDERS[mode] }}</span>
      <button v-if="clearable && display && !disabled" type="button" class="ds-control__clear" aria-label="Clear" @click.stop="clear">
        <DsIcon name="lucide-x" size="xs" />
      </button>
    </div>

    <Teleport to="body" :disabled="staticPanel">
    <div v-if="isOpen" ref="panel" class="ds-menu ds-date__panel" :class="!staticPanel && 'ds-date__panel--float'" :style="staticPanel ? undefined : float.style.value" @click.stop>
      <div v-if="mode !== 'time'" class="ds-cal">
        <div class="ds-cal__head">
          <span class="ds-cal__title" aria-live="polite">{{ MONTHS_LONG[view.m] }} {{ view.y }}</span>
          <button type="button" class="ds-cal__nav" aria-label="Previous month" @click="shift(-1)"><DsIcon name="lucide-chevron-left" size="sm" /></button>
          <button type="button" class="ds-cal__nav" aria-label="Next month" @click="shift(1)"><DsIcon name="lucide-chevron-right" size="sm" /></button>
        </div>
        <div ref="grid" class="ds-cal__grid" role="grid" @keydown="onGridKey">
          <span v-for="d in ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']" :key="d" class="ds-cal__wd">{{ d }}</span>
          <span
            v-for="c in cells"
            :key="c.key"
            class="ds-cal__cell"
            :class="[c.band && 'ds-cal__cell--band', c.from && 'ds-cal__cell--from', c.to && 'ds-cal__cell--to', c.preview && 'ds-cal__cell--preview']"
            @mouseenter="hover = c.date"
            @mouseleave="hover = null"
          >
            <button
              type="button"
              class="ds-cal__day"
              :class="[c.out && 'ds-cal__day--out', c.today && 'ds-cal__day--today', c.sel && 'ds-cal__day--sel']"
              :aria-pressed="c.sel"
              :aria-label="c.label"
              @click="pickDay(c.date)"
            >{{ c.date.getDate() }}</button>
          </span>
        </div>
      </div>
      <!-- range: quick ranges in a list on the right (our tertiary Buttons, grouped by thin lines; the chosen one is pressed) -->
      <div v-if="mode === 'range'" class="ds-date__quick" role="group" aria-label="Quick ranges">
        <template v-for="(p, i) in PRESETS" :key="p.key">
          <span v-if="i && p.group !== PRESETS[i - 1].group" class="ds-date__quick-sep" role="separator" />
          <DsButton variant="tertiary" size="sm" block class="ds-date__quick-item" :pressed="isPreset(p)" @click="preset(p)">{{ p.label }}</DsButton>
        </template>
      </div>
      <div v-if="mode === 'datetime' || mode === 'time'" ref="timeList" class="ds-time" :class="mode === 'time' && 'ds-time--only'">
        <button v-for="t in TIMES" :key="t" type="button" class="ds-menu__item ds-time__item" :class="t === timeOf(draftStart) && 'ds-menu__item--selected ds-menu__item--active'" @click="pickTime(t)">{{ t }}</button>
      </div>
      <div v-if="mode !== 'range'" class="ds-date__foot">
        <button type="button" class="ds-date__link" @click="pickNow">{{ mode === 'time' ? 'Now' : 'Today' }}</button>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useFloating } from './useFloating'
import './forms.css'
import DsIcon from './DsIcon.vue'
import DsButton from './DsButton.vue'

defineOptions({ name: 'DsDatePicker' })
const props = defineProps({
  modelValue: { type: [String, Number, Date, Array], default: undefined },
  mode: { type: String, default: 'date', validator: (v) => ['date', 'datetime', 'range', 'time'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  placeholder: { type: String, default: undefined },
  label: { type: String, default: 'Date' },
  clearable: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  /** What to emit: auto (same type as modelValue) | timestamp | string */
  valueType: { type: String, default: 'auto' },
  /** Storybook only */
  staticPanel: { type: Boolean, default: false },
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue', 'change'])

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const PLACEHOLDERS = { date: 'DD MMM YYYY', datetime: 'DD MMM YYYY, HH:mm', range: 'Start date – End date', time: 'HH:mm' }
const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
const pad = (n) => String(n).padStart(2, '0')
const dayOnly = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const same = (a, b) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const fmtDate = (d) => `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
const timeOf = (d) => (d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '')

/** Parse one value: '12 Dec 2026', '12 Dec 2026, 10:30', '10:30', timestamp or Date. */
function parseOne(v) {
  if (v == null || v === '') return null
  if (v instanceof Date) return new Date(v)
  if (typeof v === 'number') return new Date(v)
  const s = String(v)
  const dm = s.match(/(\d{1,2}) ([A-Za-z]{3}) (\d{4})/)
  const tm = s.match(/(\d{1,2}):(\d{2})/)
  const base = dm ? new Date(Number(dm[3]), MONTHS.indexOf(dm[2].slice(0, 1).toUpperCase() + dm[2].slice(1, 3).toLowerCase()), Number(dm[1])) : new Date()
  if (!dm && !tm) return null
  if (tm) base.setHours(Number(tm[1]), Number(tm[2]), 0, 0)
  else if (dm) base.setHours(0, 0, 0, 0)
  return base
}
function parse(v) {
  if (props.mode === 'range') {
    if (Array.isArray(v)) return v.map(parseOne)
    const parts = typeof v === 'string' ? v.split(/\s+[–-]\s+/) : []
    return [parseOne(parts[0]), parseOne(parts[1])]
  }
  return [parseOne(v), null]
}

const kind = computed(() => {
  if (props.valueType === 'timestamp') return 'number'
  if (props.valueType === 'string') return 'string'
  const v = Array.isArray(props.modelValue) ? props.modelValue[0] : props.modelValue
  return v instanceof Date ? 'date' : typeof v === 'number' ? 'number' : 'string'
})
// Quick ranges, from the last 15 minutes to this quarter. Weeks start on Monday.
const ago = (ms) => () => { const e = new Date(); return [new Date(e.getTime() - ms), e] }
const daysBack = (n) => () => { const e = dayOnly(new Date()); const st = new Date(e); st.setDate(e.getDate() - (n - 1)); return [st, e] }
const monday = (d) => { const r = dayOnly(d); r.setDate(r.getDate() - ((r.getDay() + 6) % 7)); return r }
const MIN = 60000, HOUR = 3600000
const PRESETS = [
  { key: '15m', group: 'recent', label: 'Last 15 minutes', range: ago(15 * MIN) },
  { key: '30m', group: 'recent', label: 'Last 30 minutes', range: ago(30 * MIN) },
  { key: '1h', group: 'recent', label: 'Last 1 hour', range: ago(HOUR) },
  { key: '6h', group: 'recent', label: 'Last 6 hours', range: ago(6 * HOUR) },
  { key: '12h', group: 'recent', label: 'Last 12 hours', range: ago(12 * HOUR) },
  { key: '24h', group: 'recent', label: 'Last 24 hours', range: ago(24 * HOUR) },
  { key: 'today', group: 'days', label: 'Today', days: true, range: daysBack(1) },
  { key: 'yesterday', group: 'days', label: 'Yesterday', days: true, range: () => { const d = dayOnly(new Date()); d.setDate(d.getDate() - 1); return [d, new Date(d)] } },
  { key: '7d', group: 'days', label: 'Last 7 days', days: true, range: daysBack(7) },
  { key: '30d', group: 'days', label: 'Last 30 days', days: true, range: daysBack(30) },
  { key: '90d', group: 'days', label: 'Last 90 days', days: true, range: daysBack(90) },
  { key: 'tw', group: 'calendar', label: 'This week', days: true, range: () => { const st = monday(new Date()); const e = new Date(st); e.setDate(st.getDate() + 6); return [st, e] } },
  { key: 'lw', group: 'calendar', label: 'Last week', days: true, range: () => { const st = monday(new Date()); st.setDate(st.getDate() - 7); const e = new Date(st); e.setDate(st.getDate() + 6); return [st, e] } },
  { key: 'tm', group: 'calendar', label: 'This month', days: true, range: () => { const n = new Date(); return [new Date(n.getFullYear(), n.getMonth(), 1), new Date(n.getFullYear(), n.getMonth() + 1, 0)] } },
  { key: 'lm', group: 'calendar', label: 'Last month', days: true, range: () => { const n = new Date(); return [new Date(n.getFullYear(), n.getMonth() - 1, 1), new Date(n.getFullYear(), n.getMonth(), 0)] } },
  { key: 'tq', group: 'calendar', label: 'This quarter', days: true, range: () => { const n = new Date(); const q = Math.floor(n.getMonth() / 3) * 3; return [new Date(n.getFullYear(), q, 1), new Date(n.getFullYear(), q + 3, 0)] } },
]
/* The chosen quick range (its name shows in the field); picking days by hand clears it. */
const presetKey = ref(null)
let emitted
const start = ref(null)
const end = ref(null)
const sync = () => {
  const named = props.mode === 'range' && typeof props.modelValue === 'string' && PRESETS.find((p) => p.label === props.modelValue)
  if (named) { presetKey.value = named.key; [start.value, end.value] = named.range(); return }
  if (presetKey.value && props.modelValue === emitted) return // our own emit of a preset
  presetKey.value = null
  ;[start.value, end.value] = parse(props.modelValue)
}
sync()
watch(() => props.modelValue, sync)

const display = computed(() => {
  const s = start.value
  if (!s) return ''
  if (props.mode === 'time') return timeOf(s)
  if (props.mode === 'datetime') return `${fmtDate(s)}, ${timeOf(s)}`
  if (props.mode === 'range' && presetKey.value) return PRESETS.find((p) => p.key === presetKey.value)?.label || ''
  if (props.mode === 'range') return end.value ? `${fmtDate(s)} – ${fmtDate(end.value)}` : fmtDate(s)
  return fmtDate(s)
})

const out = (d) => (kind.value === 'number' ? d.getTime() : kind.value === 'date' ? new Date(d) : null)
function commit(s, e) {
  start.value = s
  end.value = e
  let v
  if (!s) v = props.mode === 'range' ? [] : undefined
  else if (kind.value === 'string') v = display.value
  else v = props.mode === 'range' ? [out(s), e ? out(e) : null] : out(s)
  if (kind.value === 'string' && props.mode === 'range' && !s) v = undefined
  emitted = v
  emit('update:modelValue', v)
  emit('change', v)
}

// Panel
const open = ref(false)
const root = ref(null)
const timeList = ref(null)
const isOpen = computed(() => props.staticPanel || open.value)
// The panel floats at the top level of the page, so no table, card or preview can cut it off.
const anchor = ref(null)
const panel = ref(null)
const float = useFloating(anchor, panel, computed(() => open.value && !props.staticPanel), { onClose: () => (open.value = false) })
const today = new Date()
const view = ref({ y: (start.value || today).getFullYear(), m: (start.value || today).getMonth() })
const draftStart = ref(start.value)
const draftEnd = ref(end.value)
const hover = ref(null)
const resetDraft = () => {
  draftStart.value = start.value
  draftEnd.value = end.value
  const ref0 = start.value || today
  view.value = { y: ref0.getFullYear(), m: ref0.getMonth() }
}
watch([start, end], () => { if (!open.value) resetDraft() })
const toggle = () => {
  if (props.disabled || props.staticPanel) return
  if (!open.value) resetDraft()
  open.value = !open.value
}
const close = () => (open.value = false)
watch(isOpen, async (v) => {
  if (!v) return
  await nextTick()
  timeList.value?.querySelector('.ds-menu__item--selected')?.scrollIntoView({ block: 'center' })
  // the chosen quick range is in view (scroll the list only, never the page)
  const q = panel.value?.querySelector('.ds-date__quick'), on = q?.querySelector('.ds-btn--pressed')
  if (q && on) q.scrollTop = on.offsetTop - q.offsetTop - q.clientHeight / 2 + on.offsetHeight / 2
})
const onDoc = (e) => { if (open.value && root.value && !root.value.contains(e.target) && !panel.value?.contains(e.target)) close() }
const onKey = (e) => { if (e.key === 'Escape') close() }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey) })
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) })

const shift = (n) => {
  const d = new Date(view.value.y, view.value.m + n, 1)
  view.value = { y: d.getFullYear(), m: d.getMonth() }
}
const cells = computed(() => {
  const first = new Date(view.value.y, view.value.m, 1)
  const lead = (first.getDay() + 6) % 7 // Monday-first
  const s = draftStart.value, e = draftEnd.value
  // Range band: the chosen start and end, or (while the second day is being chosen) the start and the hovered day.
  let a = s && dayOnly(s), b = e && dayOnly(e), preview = false
  if (props.mode === 'range' && a && !b && hover.value && !same(hover.value, a)) { b = dayOnly(hover.value); preview = true }
  if (a && b && b < a) [a, b] = [b, a]
  const isRange = props.mode === 'range' && a && b
  // only the weeks this month needs (4–6 rows), no spare row of next month
  const weeks = Math.ceil((lead + new Date(view.value.y, view.value.m + 1, 0).getDate()) / 7)
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = new Date(view.value.y, view.value.m, 1 - lead + i)
    const t = date.getTime()
    const from = isRange && t === a.getTime()
    const to = isRange && t === b.getTime()
    return {
      key: t,
      date,
      label: `${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`,
      out: date.getMonth() !== view.value.m,
      today: same(date, today),
      sel: same(date, s) || same(date, e),
      band: isRange && t >= a.getTime() && t <= b.getTime() && !same(a, b),
      from, to, preview,
    }
  })
})

function withTime(d, from) {
  const r = dayOnly(d)
  if (from) r.setHours(from.getHours(), from.getMinutes())
  return r
}
function pickDay(d) {
  presetKey.value = null
  if (props.mode === 'range') {
    if (!draftStart.value || draftEnd.value) {
      draftStart.value = dayOnly(d)
      draftEnd.value = null
      return
    }
    let a = draftStart.value, b = dayOnly(d)
    if (b < a) [a, b] = [b, a]
    draftStart.value = a
    draftEnd.value = b
    commit(a, b)
    close()
    return
  }
  if (props.mode === 'datetime') {
    const base = draftStart.value || (() => { const x = new Date(); x.setHours(9, 0, 0, 0); return x })()
    draftStart.value = withTime(d, base)
    commit(draftStart.value, null)
    return
  }
  draftStart.value = dayOnly(d)
  commit(draftStart.value, null)
  close()
}
function pickTime(t) {
  const [hh, mm] = t.split(':').map(Number)
  const d = draftStart.value ? new Date(draftStart.value) : dayOnly(new Date())
  d.setHours(hh, mm, 0, 0)
  draftStart.value = d
  commit(d, null)
  close()
}
function pickNow() {
  const now = new Date()
  if (props.mode === 'time' || props.mode === 'datetime') {
    now.setMinutes(now.getMinutes() < 30 ? 0 : 30, 0, 0)
    draftStart.value = now
    commit(now, null)
  } else if (props.mode === 'range') {
    draftStart.value = dayOnly(now)
    draftEnd.value = dayOnly(now)
    commit(draftStart.value, draftEnd.value)
  } else {
    draftStart.value = dayOnly(now)
    commit(draftStart.value, null)
  }
  view.value = { y: now.getFullYear(), m: now.getMonth() }
  close()
}
/* Arrow keys move between days (← → one day, ↑ ↓ one week); Home / End to the row ends. */
const grid = ref(null)
function onGridKey(e) {
  const days = [...(grid.value?.querySelectorAll('.ds-cal__day') || [])]
  const i = days.indexOf(document.activeElement)
  if (i < 0) return
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
  let j = step != null ? i + step : e.key === 'Home' ? i - (i % 7) : e.key === 'End' ? i - (i % 7) + 6 : null
  if (j == null) return
  e.preventDefault()
  if (j < 0) { shift(-1); nextTick(() => { const d = [...grid.value.querySelectorAll('.ds-cal__day')]; d[d.length + j]?.focus() }); return }
  if (j >= days.length) { const k = j - days.length; shift(1); nextTick(() => grid.value.querySelectorAll('.ds-cal__day')[k]?.focus()); return }
  days[j].focus()
}
const isPreset = (p) => (presetKey.value ? presetKey.value === p.key : !!p.days && !!draftEnd.value && (() => { const [a, b] = p.range(); return same(a, draftStart.value) && same(b, draftEnd.value) })())
function preset(p) {
  const [s, e] = p.range()
  presetKey.value = p.key
  view.value = { y: e.getFullYear(), m: e.getMonth() }
  draftStart.value = s
  draftEnd.value = e
  commit(s, e)
  close()
}
const clear = () => {
  presetKey.value = null
  draftStart.value = null
  draftEnd.value = null
  commit(null, null)
}
</script>

<style>
.ds-date { position: relative; display: flex; flex-direction: column; width: 100%; }
.ds-date__control { cursor: pointer; }
.ds-date__control:focus-visible { outline: none; border-color: var(--border-color-input-hover); }
.ds-date__panel { display: inline-grid; grid-template-columns: auto auto; align-self: flex-start; column-gap: 8px; margin-top: 4px; padding: 8px; }
/* Opened by a click: floats over the page like the product picker. In
   staticPanel samples it stays in the page flow, so nothing overlaps it. */
.ds-date__panel--float { position: fixed; z-index: 2000; margin-top: 0; }
.ds-cal { width: 252px; }
.ds-cal__head { display: flex; align-items: center; gap: 4px; padding: 4px 4px 8px 8px; }
.ds-cal__title { flex: 1; font-size: var(--ds-text-base); font-weight: var(--ds-weight-semibold); color: var(--page-text-color); }
.ds-cal__nav { display: inline-flex; padding: 6px; border: 0; border-radius: 8px; background: transparent; color: var(--page-text-color); cursor: pointer; }
.ds-cal__nav:hover { background: var(--ds-state-hover); } /* same hover as days and quick ranges */
.ds-cal__nav:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
/* Approved look (2026-12-11): days are rounded squares (8px corners); chosen day = ink square, white
   number; a range is a light ink band with 8px corners at its ends and row edges; hover = a lighter
   ink square. Solid colours. */
.ds-cal__grid { display: grid; grid-template-columns: repeat(7, 36px); row-gap: 4px; }
.ds-cal__wd { height: 28px; line-height: 28px; text-align: center; font-size: var(--ds-text-small); font-weight: var(--ds-weight-medium); color: var(--neutral-regular); }
.ds-cal__cell { position: relative; display: flex; justify-content: center; height: 36px; }
.ds-cal__cell--band { background: var(--ds-state-selected); }
.ds-cal__cell--from,
.ds-cal__cell--band:nth-child(7n + 8) { border-start-start-radius: 8px; border-end-start-radius: 8px; }
.ds-cal__cell--to,
.ds-cal__cell--band:nth-child(7n + 14) { border-start-end-radius: 8px; border-end-end-radius: 8px; }
.ds-cal__day {
  width: 36px; height: 36px; padding: 0; border: 0; border-radius: 8px; background: transparent;
  font: inherit; font-size: var(--ds-text-body); font-weight: var(--ds-weight-medium); line-height: 36px; text-align: center; color: var(--page-text-color); cursor: pointer;
}
.ds-cal__day:hover { background: var(--ds-state-hover); }
/* inside the range band (already the selected shade) a hovered day shows a thin ink outline instead */
.ds-cal__cell--band .ds-cal__day:hover:not(.ds-cal__day--sel) { background: transparent; box-shadow: inset 0 0 0 1px var(--ds-selected); }
.ds-cal__day:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
.ds-cal__day--out { color: var(--neutral-regular); font-weight: var(--ds-weight-regular); }
.ds-cal__day { position: relative; }
/* today: a small dot under the number (white on a chosen day) */
.ds-cal__day--today { font-weight: var(--ds-weight-semibold); }
.ds-cal__day--today::after { content: ''; position: absolute; left: 50%; bottom: 5px; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: currentColor; }
.ds-cal__cell--preview .ds-cal__day:hover,
.ds-cal__day--sel,
.ds-cal__day--sel:hover { background: var(--ds-selected); color: var(--ds-selected-text); font-weight: var(--ds-weight-semibold); }
.ds-time { display: flex; flex-direction: column; width: 96px; max-height: 300px; overflow: auto; padding-left: 8px; border-left: 1px solid var(--border-color); }
.ds-time--only { border-left: 0; padding-left: 0; }
.ds-time__item { width: 100%; border: 0; background: transparent; font: inherit; text-align: left; color: inherit; }
.ds-date__foot { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--neutral-lightest); }
.ds-date__quick { grid-row: 1; grid-column: 2; display: flex; flex-direction: column; gap: 1px; width: 148px; height: 0; min-height: 100%; overflow-y: auto; padding-inline-start: 12px; margin-inline-start: 4px; border-inline-start: 1px solid var(--neutral-lightest); }
.ds-date__quick-item.ds-btn { justify-content: flex-start; flex: none; font-weight: var(--ds-weight-regular); color: var(--page-text-color); }
/* one hover colour in the whole panel: the light shade of our ink, as on the calendar days (not the blue-grey --neutral-lightest) */
.ds-date__quick-item.ds-btn:not(.ds-btn--pressed) { --ds-bg-hover: var(--ds-state-hover); --ds-fg-hover: var(--page-text-color); }
.ds-date__quick-item.ds-btn--pressed { font-weight: var(--ds-weight-medium); color: var(--ds-selected-text); }
.ds-date__quick-sep { flex: none; height: 1px; margin: 4px 8px; background: var(--neutral-lightest); }
/* Footer actions are link buttons: page text, dotted underline, solid on hover (DS link rule). */
.ds-date__link { white-space: nowrap; padding: 0; border: 0; background: transparent; color: var(--page-text-color); font-family: inherit; font-size: var(--ds-text-body); font-weight: var(--ds-weight-medium); line-height: 1.4; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px; }
.ds-date__link:hover { text-decoration-style: solid; }
.ds-date__link:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 2px; }
/* the shared menu surface sets padding 4px 0; the calendar panel needs room on every side */
.ds-menu.ds-date__panel { display: inline-grid; flex-direction: initial; padding: 12px; }
</style>
