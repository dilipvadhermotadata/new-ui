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
          <button type="button" class="ds-cal__nav" aria-label="Previous month" @click="shift(-1)"><DsIcon name="lucide-chevron-left" size="sm" /></button>
          <span class="ds-cal__title">{{ MONTHS_LONG[view.m] }} {{ view.y }}</span>
          <button type="button" class="ds-cal__nav" aria-label="Next month" @click="shift(1)"><DsIcon name="lucide-chevron-right" size="sm" /></button>
        </div>
        <div class="ds-cal__grid" role="grid">
          <span v-for="d in ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']" :key="d" class="ds-cal__wd">{{ d }}</span>
          <button
            v-for="c in cells"
            :key="c.key"
            type="button"
            class="ds-cal__day"
            :class="[c.out && 'ds-cal__day--out', c.today && 'ds-cal__day--today', c.sel && 'ds-cal__day--sel', c.range && 'ds-cal__day--range']"
            :aria-pressed="c.sel"
            @click="pickDay(c.date)"
          >{{ c.date.getDate() }}</button>
        </div>
      </div>
      <div v-if="mode === 'datetime' || mode === 'time'" ref="timeList" class="ds-time" :class="mode === 'time' && 'ds-time--only'">
        <button v-for="t in TIMES" :key="t" type="button" class="ds-menu__item ds-time__item" :class="t === timeOf(draftStart) && 'ds-menu__item--selected ds-menu__item--active'" @click="pickTime(t)">{{ t }}</button>
      </div>
      <div class="ds-date__foot">
        <button type="button" class="ds-date__link" @click="pickNow">{{ mode === 'time' ? 'Now' : 'Today' }}</button>
        <span v-if="mode === 'range'" class="ds-date__presets">
          <button v-for="p in PRESETS" :key="p.label" type="button" class="ds-date__link" @click="preset(p)">{{ p.label }}</button>
        </span>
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
const start = ref(null)
const end = ref(null)
const sync = () => { [start.value, end.value] = parse(props.modelValue) }
sync()
watch(() => props.modelValue, sync)

const display = computed(() => {
  const s = start.value
  if (!s) return ''
  if (props.mode === 'time') return timeOf(s)
  if (props.mode === 'datetime') return `${fmtDate(s)}, ${timeOf(s)}`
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
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(view.value.y, view.value.m, 1 - lead + i)
    const t = date.getTime()
    return {
      key: t,
      date,
      out: date.getMonth() !== view.value.m,
      today: same(date, today),
      sel: same(date, s) || same(date, e),
      range: props.mode === 'range' && s && e && t > dayOnly(s).getTime() && t < dayOnly(e).getTime(),
    }
  })
})

function withTime(d, from) {
  const r = dayOnly(d)
  if (from) r.setHours(from.getHours(), from.getMinutes())
  return r
}
function pickDay(d) {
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
const PRESETS = [
  { label: 'Last 7 days', range: () => { const e = dayOnly(new Date()); const s = new Date(e); s.setDate(e.getDate() - 6); return [s, e] } },
  { label: 'Last 30 days', range: () => { const e = dayOnly(new Date()); const s = new Date(e); s.setDate(e.getDate() - 29); return [s, e] } },
  { label: 'This month', range: () => { const n = new Date(); return [new Date(n.getFullYear(), n.getMonth(), 1), new Date(n.getFullYear(), n.getMonth() + 1, 0)] } },
]
function preset(p) {
  const [s, e] = p.range()
  draftStart.value = s
  draftEnd.value = e
  commit(s, e)
  close()
}
const clear = () => {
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
.ds-cal__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.ds-cal__title { font-size: var(--ds-text-body); font-weight: 600; }
.ds-cal__nav { display: inline-flex; padding: 6px; border: 0; border-radius: 4px; background: transparent; color: var(--neutral-regular); cursor: pointer; }
.ds-cal__nav:hover { background: var(--neutral-lightest); color: var(--page-text-color); }
.ds-cal__grid { display: grid; grid-template-columns: repeat(7, 36px); row-gap: 2px; }
.ds-cal__wd { height: 28px; line-height: 28px; text-align: center; font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-cal__day {
  height: 32px; padding: 0; border: 0; border-radius: 4px; background: transparent;
  font: inherit; font-size: var(--ds-text-body); line-height: 32px; text-align: center; color: var(--page-text-color); cursor: pointer;
}
.ds-cal__day:hover { background: var(--neutral-lightest); }
.ds-cal__day:focus-visible { outline: 2px solid var(--border-color-input-hover); outline-offset: -2px; }
.ds-cal__day--out { color: var(--input-placeholder-color); }
.ds-cal__day--today { box-shadow: inset 0 0 0 1px var(--primary); font-weight: 600; }
.ds-cal__day--range { background: var(--neutral-lighter); border-radius: 0; }
.ds-cal__day--sel,
.ds-cal__day--sel:hover { background: var(--primary); color: var(--page-background-color); font-weight: 600; }
.ds-time { display: flex; flex-direction: column; width: 96px; max-height: 248px; overflow: auto; padding-left: 8px; border-left: 1px solid var(--border-color); }
.ds-time--only { border-left: 0; padding-left: 0; }
.ds-time__item { width: 100%; border: 0; background: transparent; font: inherit; text-align: left; color: inherit; }
.ds-date__foot { grid-column: 1 / -1; display: flex; justify-content: space-between; gap: 12px; margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--border-color); }
.ds-date__presets { display: flex; gap: 12px; }
.ds-date__link { white-space: nowrap; padding: 0; border: 0; background: transparent; color: var(--page-link-color, var(--primary)); font-family: inherit; font-size: var(--ds-text-body); font-weight: 500; line-height: 1.4; cursor: pointer; }
.ds-date__link:hover { text-decoration: underline; }
</style>
