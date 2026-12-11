<!--
  Proposed SplitButton (Suggested Design System, approved prototype 2026-12-11).
  One main action and a chevron that opens a Menu with related actions, in one 1px border.
  Built from our Button, ButtonGroup, Icon and Menu.

  label       main action text ("Add Relation")
  items       Menu items for the chevron (same shape as <DsMenu items>)
  menuOnly    the whole control opens the menu (status button: "● Open ▾")
  chevronLabel accessible name of the chevron ("More ways to add a relation")
  variant     secondary (default) | primary
  size        sm | md
  slots       default: content of the main part (e.g. <DsBadge appearance="plain">) instead of label
  events      click (main part), select(key) from the menu

  Menu: floats at page level (useFloating), one open at a time, Esc / outside click closes,
  focus goes into the menu and back to the chevron on close.
-->
<template>
  <span ref="root" class="ds-split">
    <DsButtonGroup :label="label">
      <DsButton :variant="variant" :size="size" :aria-haspopup="menuOnly ? 'menu' : undefined" :aria-expanded="menuOnly ? open : undefined" @click="menuOnly ? toggle() : $emit('click')">
        <slot>{{ label }}</slot>
      </DsButton>
      <DsButton ref="chev" :variant="variant" :size="size" icon-only class="ds-split__chev" :aria-label="chevronLabel" aria-haspopup="menu" :aria-expanded="open" @click="toggle">
        <DsIcon :name="open && upward ? 'lucide-chevron-up' : 'lucide-chevron-down'" size="sm" />
      </DsButton>
    </DsButtonGroup>
    <Teleport to="body">
      <DsMenu v-if="open" ref="panel" class="ds-split__menu" :style="float.style.value" :items="items" :width="200" @select="onSelect" @keydown.esc="close(true)" />
    </Teleport>
  </span>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import DsButton from './DsButton.vue'
import DsButtonGroup from './DsButtonGroup.vue'
import DsIcon from './DsIcon.vue'
import DsMenu from './DsMenu.vue'
import { useFloating } from './useFloating'
defineOptions({ name: 'DsSplitButton' })
const props = defineProps({
  label: { type: String, default: '' },
  items: { type: Array, default: () => [] },
  menuOnly: { type: Boolean, default: false },
  chevronLabel: { type: String, default: 'More actions' },
  variant: { type: String, default: 'secondary', validator: (v) => ['secondary', 'primary'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  upward: { type: Boolean, default: false },
})
const emit = defineEmits(['click', 'select'])
const root = ref(null)
const chev = ref(null)
const panel = ref(null)
const open = ref(false)
const anchor = computed(() => root.value)
const float = useFloating(anchor, panel, open, { placement: props.upward ? 'top-start' : 'bottom-start', onClose: () => (open.value = false) })
const toggle = async () => {
  open.value = !open.value
  if (open.value) { await nextTick(); await nextTick(); panel.value?.focusFirst?.() }
}
const close = (refocus) => { open.value = false; if (refocus) (chev.value?.$el || chev.value)?.focus() }
const onSelect = (k) => { emit('select', k); close(true) }
const onDoc = (e) => { const p = panel.value?.$el || panel.value; if (open.value && !root.value?.contains(e.target) && !p?.contains?.(e.target)) open.value = false }
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))
</script>

<style>
.ds-split { display: inline-flex; }
.ds-split__chev.ds-btn--icon { width: 30px; }
.ds-split__menu { position: fixed; z-index: 2000; }
</style>
