<!--
  Proposed Select (Suggested Design System). ONE select for every list in the
  product. Domain pickers (technician, status, priority, location …) become data
  adapters that pass `options`, not separate components.

  options     [{ value, label, description?, group?, disabled?, avatar? }]
              avatar: true (initials from the label) or an image URL; people pickers
              (requester, technician) show one line: avatar + name, as in the product
  multiple    chips in the control, "+N" after maxChips
  searchable  search box at the top of the menu
  clearable, loading, disabled, invalid
  loadOptions async (query) => options. Options come from the server: the list
              shows "Loading…" while it waits (300ms after the last key), then the
              results; a slower, older answer never replaces a newer one.
  size        sm 28px | md 32px
  trigger     field (default: the bordered box) | inline (approved prototype: value + chevron with
              no box, for table cells and detail headers; a 1px border and 8px corners show on hover
              and while open)
  noneOption  a label ("Unassigned"): a fixed first choice with an empty dashed avatar, then a
              divider; picking it sets the value to null
  option.avatar    people: avatar + name on one line (no description line under a person)
  option.presence  online | away | offline   availability dot at the end of the row (people pickers)
  option.tone      status / priority options: drawn as status text (Badge appearance="plain")
  staticMenu  Storybook only: draw the menu open, in the page flow
-->
<template>
  <div ref="root" class="ds-select" :class="block !== false && 'ds-select--block'">
    <div
      ref="anchor"
      class="ds-control ds-select__control"
      :class="[trigger === 'inline' && 'ds-select__control--inline', size === 'sm' && 'ds-control--sm', invalid && 'ds-control--invalid', disabled && 'ds-control--disabled', isOpen && 'ds-control--open']"
      role="combobox"
      :aria-expanded="isOpen"
      :aria-disabled="disabled || undefined"
      :tabindex="disabled ? -1 : 0"
      :data-state="forceState"
      @click="toggle"
      @keydown.enter.prevent="toggle"
      @keydown.esc="open = false"
    >
      <span v-if="$slots.prefix" class="ds-control__affix"><slot name="prefix" /></span>
      <template v-if="multiple && selected.length">
        <span class="ds-control__chips">
          <span v-for="o in selected.slice(0, maxChips)" :key="o.value" class="ds-chip">
            <span class="ds-chip__label">{{ o.label }}</span>
            <button v-if="!disabled" type="button" :aria-label="`Remove ${o.label}`" @click.stop="pick(o)">
              <DsIcon name="lucide-x" size="sm" />
            </button>
          </span>
          <span v-if="selected.length > maxChips" class="ds-chip ds-chip--count">+{{ selected.length - maxChips }}</span>
        </span>
      </template>
      <span v-else-if="selected.length" class="ds-control__value ds-select__single">
        <DsBadge v-if="selected[0].tone" appearance="plain" :tone="selected[0].tone" :label="selected[0].label" />
        <template v-else><DsAvatar v-if="selected[0].avatar" :name="selected[0].label" :src="typeof selected[0].avatar === 'string' ? selected[0].avatar : undefined" :size="trigger === 'inline' ? 'xs' : 'sm'" />{{ selected[0].label }}</template>
      </span>
      <span v-else-if="noneOption" class="ds-control__value ds-select__single"><span class="ds-select__none" aria-hidden="true" />{{ noneOption }}</span>
      <span v-else class="ds-control__value ds-control__placeholder">{{ placeholder }}</span>
      <span v-if="isLoading" class="ds-spinner ds-control__affix" aria-label="Loading" />
      <button v-else-if="clearable && selected.length && !disabled" type="button" class="ds-control__clear" aria-label="Clear" @click.stop="clear">
        <DsIcon name="lucide-x" size="sm" />
      </button>
      <DsIcon name="lucide-chevron-down" size="sm" class="ds-control__affix ds-select__chevron" />
    </div>

    <Teleport to="body" :disabled="staticMenu">
    <div v-if="isOpen" ref="panel" class="ds-menu ds-select__menu" :class="[staticMenu ? 'ds-select__menu--static' : 'ds-select__menu--float', trigger === 'inline' && 'ds-select__menu--inline']" :style="staticMenu ? undefined : float.style.value" role="listbox" :aria-multiselectable="multiple || undefined">
      <div v-if="searchable" class="ds-menu__search">
        <div class="ds-control ds-control--sm">
          <DsIcon name="lucide-search" size="sm" class="ds-control__affix" />
          <input ref="searchEl" v-model="query" :placeholder="searchPlaceholder" :aria-label="searchPlaceholder" @click.stop @keydown.enter.prevent="pickFirst" @keydown.down.prevent="focusRow(0)" />
        </div>
      </div>
      <div v-if="isLoading" class="ds-menu__empty"><span class="ds-spinner" style="display: inline-block; vertical-align: -2px; margin-right: 6px" />Loading…</div>
      <div v-else-if="!filtered.length" class="ds-menu__empty">{{ emptyText }}</div>
      <template v-else>
        <template v-if="noneOption && !query.trim()">
          <div class="ds-menu__item" :class="values.length === 0 && 'ds-menu__item--selected'" role="option" tabindex="-1" :aria-selected="values.length === 0" @click.stop="set(null); open = false" @keydown.enter.prevent="set(null); open = false" @keydown.down.prevent="focusRow(1)" @keydown.up.prevent="searchEl?.focus()">
            <span class="ds-select__none" aria-hidden="true" />
            <span class="ds-menu__item-text">{{ noneOption }}</span>
            <DsIcon v-if="values.length === 0" name="lucide-check" size="sm" class="ds-menu__check" />
          </div>
          <div class="ds-select__divider" role="separator" />
        </template>
        <template v-for="(o, i) in filtered" :key="o.value">
          <div v-if="o.group && o.group !== filtered[i - 1]?.group" class="ds-menu__group">{{ o.group }}</div>
          <div
            class="ds-menu__item"
            :class="[o.description && !o.avatar && 'ds-menu__item--two-line', isSel(o) && 'ds-menu__item--selected', o.disabled && 'ds-menu__item--disabled', i === activeIndex && 'ds-menu__item--active']"
            role="option"
            tabindex="-1"
            :aria-selected="isSel(o)"
            @click.stop="!o.disabled && pick(o)"
            @keydown.enter.prevent="!o.disabled && pick(o)"
            @keydown.down.prevent="focusRow(i + 1 + (noneOption && !query.trim() ? 1 : 0))"
            @keydown.up.prevent="focusRow(i - 1 + (noneOption && !query.trim() ? 1 : 0))"
          >
            <span v-if="multiple" class="ds-select__box" :class="isSel(o) && 'ds-select__box--on'">
              <DsIcon v-if="isSel(o)" name="lucide-check" size="sm" />
            </span>
            <DsAvatar v-if="o.avatar" :name="o.label" :src="typeof o.avatar === 'string' ? o.avatar : undefined" :role="o.role" size="xs" />
            <span class="ds-menu__item-text">
              <DsBadge v-if="o.tone" appearance="plain" :tone="o.tone" :label="o.label" />
              <template v-else>{{ o.label }}</template>
              <span v-if="o.description && !o.avatar" class="ds-menu__item-desc">{{ o.description }}</span>
            </span>
            <span v-if="o.presence" class="ds-select__presence" :class="`ds-select__presence--${o.presence}`" role="img" :aria-label="PRESENCE[o.presence]" :title="PRESENCE[o.presence]" />
            <DsIcon v-if="!multiple && isSel(o)" name="lucide-check" size="sm" class="ds-menu__check" />
          </div>
        </template>
      </template>
    </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useFloating } from './useFloating'
import './forms.css'
import DsIcon from './DsIcon.vue'
import DsAvatar from './DsAvatar.vue'
import DsBadge from './DsBadge.vue'

defineOptions({ name: 'DsSelect' })
const props = defineProps({
  modelValue: { type: [String, Number, Array], default: undefined },
  options: { type: Array, default: () => [] },
  multiple: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  clearable: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  loadOptions: { type: Function, default: null },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  placeholder: { type: String, default: 'Select' },
  emptyText: { type: String, default: 'No results' },
  maxChips: { type: Number, default: 2 },
  block: { type: Boolean, default: true },
  trigger: { type: String, default: 'field', validator: (v) => ['field', 'inline'].includes(v) },
  noneOption: { type: String, default: undefined },
  searchPlaceholder: { type: String, default: 'Search' },
  /** Storybook only */
  staticMenu: { type: Boolean, default: false },
  staticQuery: { type: String, default: '' },
  activeIndex: { type: Number, default: -1 },
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const open = ref(false)
const query = ref(props.staticQuery)
const local = ref(props.modelValue)
watch(() => props.modelValue, (v) => (local.value = v))
const isOpen = computed(() => props.staticMenu || open.value)
// The list floats at the top level of the page, so no table, card or preview can cut it off.
const root = ref(null)
const anchor = ref(null)
const panel = ref(null)
const float = useFloating(anchor, panel, computed(() => open.value && !props.staticMenu), { matchWidth: props.trigger !== 'inline', onClose: () => (open.value = false) })
const onDoc = (e) => { if (open.value && !root.value?.contains(e.target) && !panel.value?.contains(e.target)) open.value = false }
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))
// Options from the server (loadOptions): debounced, latest answer wins.
const remote = ref([])
const known = ref([]) // picked options, so their labels stay after the list changes
const busy = ref(false)
let seq = 0
let timer = null
const isLoading = computed(() => props.loading || busy.value)
const allOptions = computed(() => (props.loadOptions ? [...remote.value, ...known.value.filter((k) => !remote.value.some((o) => o.value === k.value))] : props.options))
watch([query, open], ([q, o], [, wasOpen]) => {
  if (!props.loadOptions || !o) return
  clearTimeout(timer)
  busy.value = true
  const id = ++seq
  timer = setTimeout(async () => {
    try {
      const res = await props.loadOptions(q.trim())
      if (id === seq) remote.value = res || []
    } finally {
      if (id === seq) busy.value = false
    }
  }, wasOpen === o ? 300 : 0)
})
onBeforeUnmount(() => clearTimeout(timer))
const values = computed(() => (props.multiple ? [].concat(local.value ?? []) : local.value == null ? [] : [local.value]))
const selected = computed(() => values.value.map((v) => allOptions.value.find((o) => o.value === v)).filter(Boolean))
const isSel = (o) => values.value.includes(o.value)
const filtered = computed(() => {
  if (props.loadOptions) return remote.value // the server already filtered
  const q = query.value.trim().toLowerCase()
  return q ? props.options.filter((o) => o.label.toLowerCase().includes(q)) : props.options
})
const set = (v) => {
  local.value = v
  emit('update:modelValue', v)
}
const pick = (o) => {
  if (props.loadOptions && !known.value.some((k) => k.value === o.value)) known.value = [...known.value, o]
  if (props.multiple) set(isSel(o) ? values.value.filter((v) => v !== o.value) : [...values.value, o.value])
  else {
    set(o.value)
    open.value = false
  }
}
const clear = () => set(props.multiple ? [] : undefined)
const PRESENCE = { online: 'Available', away: 'Away', offline: 'Offline' }
const searchEl = ref(null)
const rows = () => [...(panel.value?.querySelectorAll('[role=option]') || [])]
const focusRow = (i) => { const r = rows(); if (i < 0) return searchEl.value?.focus(); r[Math.min(i, r.length - 1)]?.focus() }
const pickFirst = () => { const r = rows(); r[props.noneOption && !query.value.trim() ? 1 : 0]?.click() }
/* Opening the list puts the cursor in its search box (approved prototype); without search, on the chosen row. */
watch(open, async (v) => {
  if (!v || props.staticMenu) return
  await new Promise((r) => setTimeout(r, 30))
  if (searchEl.value) searchEl.value.focus()
  else (panel.value?.querySelector('[aria-selected=true]') || rows()[0])?.focus()
})
const toggle = () => {
  if (!props.disabled) open.value = !open.value
}
</script>

<style>
.ds-select { position: relative; display: inline-flex; flex-direction: column; min-width: 200px; }
.ds-select--block { min-width: 0; }
.ds-select--block { display: flex; width: 100%; }
.ds-select__control { cursor: pointer; }
.ds-select__control:focus-visible { outline: none; border-color: var(--border-color-input-hover); }
.ds-select__chevron { margin-left: auto; }
.ds-select__single { display: inline-flex; align-items: center; gap: 8px; }
.ds-select__menu { max-height: 280px; overflow: auto; box-sizing: border-box; }
.ds-select__menu--float { position: fixed; z-index: 2000; }
.ds-select__menu--inline { min-width: 260px; }
.ds-select__menu--static { position: static; margin-top: 4px; }
.ds-select__box {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; flex: none; box-sizing: border-box;
  /* Same grey box and dark tick as the product checkbox. */
  border: 1px solid var(--checkbox-checked-border-color, var(--neutral-light)); border-radius: 4px; background: var(--checkbox-bg, var(--page-background-color)); color: var(--checkbox-checked-color, var(--primary));
}
.ds-select__box--on { background: var(--checkbox-bg, var(--page-background-color)); }
.ds-select__box svg { width: 12px; height: 12px; }
/* inline trigger: no box at rest, value + chevron; border on hover and while open (table cells, detail header) */
.ds-select__control--inline { height: 36px; padding: 0 10px; margin-inline-start: -11px; border-color: transparent; border-radius: 8px; background: transparent; font-weight: var(--ds-weight-medium); }
.ds-select__control--inline:hover, .ds-select__control--inline.ds-control--open { border-color: var(--border-color); background: var(--page-background-color); }
.ds-select__control--inline .ds-select__chevron { margin-left: 4px; width: 14px; color: var(--neutral-regular); }
.ds-select:has(.ds-select__control--inline) { display: inline-flex; width: auto; min-width: 0; }
.ds-select__none { width: 20px; height: 20px; flex: none; box-sizing: border-box; border: 1.5px dashed var(--border-color-hover); border-radius: 4px; background: var(--page-background-color); }
.ds-select__divider { height: 1px; margin: 4px 0; background: var(--neutral-lightest); }
.ds-select__presence { margin-left: auto; width: 8px; height: 8px; border-radius: 50%; flex: none; }
.ds-select__presence--online { background: var(--secondary-green); }
.ds-select__presence--away { background: var(--secondary-yellow); }
.ds-select__presence--offline { background: var(--neutral-regular); }
.ds-select__presence + .ds-menu__check { margin-left: 12px; }
.ds-select__menu .ds-menu__item:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
</style>
