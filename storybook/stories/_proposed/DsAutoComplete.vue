<!--
  Proposed AutoComplete (Suggested Design System). A text field that suggests values as you type.
  The typed text is the value: picking a suggestion fills it in, text that matches nothing is kept.
  (Select = pick one of a fixed list; AutoComplete = free text with help.)

  Molecule: our TextField (the field) + the floating list of Select (same panel, rows and keyboard).
  Live product uses (5): key / value in integration mapping, "Add a tag", SNMP table name (from the server).

  modelValue   the text (v-model)
  options      suggestions: strings or { value, label }; the list shows label, a pick puts value in the field;
               filtered by what is typed (contains, any case, on label or value)
  loadOptions  async (text) => suggestions, for suggestions from the server (debounced, latest answer wins)
  size         sm 28px | md 32px                                  (default: md)
  placeholder, disabled, invalid, clearable
  prefix slot  e.g. a search icon
  emits        update:modelValue (every change), select (a suggestion was picked), enter (Enter on free text)
  keys         ↓ ↑ move through the list and preview the suggestion in the field (the product's backfill),
               Enter picks, Esc closes and puts back what was typed, Tab / click outside keeps what is shown
-->
<template>
  <div ref="root" class="ds-autocomplete">
    <DsTextField
      ref="field"
      :model-value="text"
      :size="size"
      :placeholder="placeholder"
      :disabled="disabled"
      :invalid="invalid"
      :clearable="clearable && !isLoading"
      :force-state="forceState"
      :input-attrs="{
        role: 'combobox',
        autocomplete: 'off',
        'aria-autocomplete': 'list',
        'aria-expanded': String(isOpen),
        'aria-controls': listId,
        'aria-activedescendant': active >= 0 && isOpen ? `${listId}-${active}` : undefined,
        'aria-label': ariaLabel || placeholder,
      }"
      @update:model-value="onType"
      @keydown="onKey"
      @focusin="onFocus"
    >
      <template v-if="$slots.prefix" #prefix><slot name="prefix" /></template>
      <template v-if="isLoading" #suffix><span class="ds-spinner" aria-label="Loading" /></template>
    </DsTextField>

    <Teleport to="body" :disabled="staticMenu">
      <div
        v-if="isOpen"
        :id="listId"
        ref="panel"
        class="ds-menu ds-autocomplete__menu"
        :class="staticMenu ? 'ds-autocomplete__menu--static' : 'ds-autocomplete__menu--float'"
        :style="staticMenu ? undefined : float.style.value"
        role="listbox"
      >
        <div v-if="isLoading && !shown.length" class="ds-menu__empty"><span class="ds-spinner ds-autocomplete__spin" />Loading…</div>
        <div
          v-for="(o, i) in shown"
          :id="`${listId}-${i}`"
          :key="o.value"
          class="ds-menu__item"
          :class="i === active && 'ds-menu__item--active'"
          role="option"
          :aria-selected="i === active"
          @mousedown.prevent
          @mouseenter="active = i"
          @click="pick(o)"
        >
          <span class="ds-menu__item-text">{{ o.label }}</span>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useFloating } from './useFloating'
import './forms.css'
import DsTextField from './DsTextField.vue'

defineOptions({ name: 'DsAutoComplete' })
const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  loadOptions: { type: Function, default: null },
  loading: { type: Boolean, default: false },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  placeholder: { type: String, default: undefined },
  ariaLabel: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  clearable: { type: Boolean, default: false },
  /** Storybook only: show the list open, with this row highlighted. */
  staticMenu: { type: Boolean, default: false },
  activeIndex: { type: Number, default: -1 },
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue', 'select', 'enter', 'search'])

const listId = `ds-ac-${Math.random().toString(36).slice(2, 9)}`
const text = ref(String(props.modelValue ?? ''))
watch(() => props.modelValue, (v) => (text.value = String(v ?? '')))
const typed = ref(text.value) // what the user typed (Esc puts it back after ↓ ↑ filled the field)
const open = ref(false)
const active = ref(props.activeIndex)

const norm = (list) => (list || []).map((o) => (typeof o === 'object' ? { value: o.value ?? o.label, label: o.label ?? String(o.value) } : { value: o, label: String(o) }))
const textOf = (o) => String(o.value ?? o.label) // what a pick puts in the field

// Suggestions from the server: debounced, latest answer wins.
const remote = ref([])
const busy = ref(false)
let seq = 0
let timer = null
const ask = (q, wait) => {
  clearTimeout(timer)
  busy.value = true
  const id = ++seq
  timer = setTimeout(async () => {
    try {
      const res = await props.loadOptions(q.trim())
      if (id === seq) remote.value = norm(res)
    } finally {
      if (id === seq) busy.value = false
    }
  }, wait)
}
onBeforeUnmount(() => clearTimeout(timer))
const isLoading = computed(() => props.loading || busy.value)

const shown = computed(() => {
  if (props.loadOptions) return remote.value // the server already filtered
  const q = typed.value.trim().toLowerCase()
  const all = norm(props.options)
  return q ? all.filter((o) => `${o.label} ${textOf(o)}`.toLowerCase().includes(q) && textOf(o).toLowerCase() !== q) : all
})
// Nothing to suggest = no panel (the typed text simply stays); while the server answers: "Loading…".
const isOpen = computed(() => props.staticMenu || (open.value && !props.disabled && (shown.value.length > 0 || isLoading.value)))

const root = ref(null)
const field = ref(null)
const panel = ref(null)
const anchor = computed(() => field.value?.$el)
const float = useFloating(anchor, panel, computed(() => isOpen.value && !props.staticMenu), { matchWidth: true, onClose: () => (open.value = false) })
const onDoc = (e) => { if (open.value && !root.value?.contains(e.target) && !panel.value?.contains(e.target)) close() }
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))

const set = (v) => {
  text.value = v
  emit('update:modelValue', v)
}
// Leaving the list keeps what the field shows: a suggestion previewed with ↓ ↑ becomes the value.
const close = () => {
  if (text.value !== typed.value) { typed.value = text.value; set(text.value) }
  open.value = false
  active.value = -1
}
// The list can change under the highlight (server answer, new options): never point past its end.
watch(() => shown.value.length, (n) => { if (active.value >= n) active.value = -1 })
const onType = (v) => {
  typed.value = v ?? ''
  set(typed.value)
  emit('search', typed.value)
  active.value = -1
  open.value = true
  if (props.loadOptions) ask(typed.value, 300)
}
const onFocus = () => {
  if (props.disabled) return
  open.value = true
  if (props.loadOptions && !remote.value.length) ask(typed.value, 0)
}
const pick = (o) => {
  typed.value = textOf(o)
  set(textOf(o))
  emit('select', o.value, o)
  close()
}
const move = (step) => {
  if (!shown.value.length) return
  open.value = true
  const n = shown.value.length
  active.value = active.value < 0 ? (step > 0 ? 0 : n - 1) : (active.value + step + n) % n
  text.value = textOf(shown.value[active.value]) // preview in the field; sent on pick, Enter or leaving (not on every arrow)
  panel.value?.querySelector(`#${listId}-${active.value}`)?.scrollIntoView({ block: 'nearest' })
}
const onKey = (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
  else if (e.key === 'Enter') {
    if (isOpen.value && shown.value[active.value]) { e.preventDefault(); pick(shown.value[active.value]) }
    else { emit('enter', text.value); close() }
  } else if (e.key === 'Escape') {
    if (isOpen.value) { e.preventDefault(); text.value = typed.value; close() }
  } else if (e.key === 'Tab') close()
}
</script>

<style>
.ds-autocomplete { position: relative; display: flex; flex-direction: column; width: 100%; min-width: 0; }
.ds-autocomplete .ds-textfield { width: 100%; }
.ds-autocomplete__menu { max-height: 280px; overflow: auto; box-sizing: border-box; }
.ds-autocomplete__menu--float { position: fixed; z-index: 2000; }
.ds-autocomplete__menu--static { position: static; margin-top: 4px; }
.ds-autocomplete__spin { display: inline-block; vertical-align: -2px; margin-right: 6px; }
</style>
