<!--
  Proposed Menu ("Suggested" mode). The action menu behind "⋯" and
  "Actions ▾" buttons. Trigger is always a Button (tertiary iconOnly or
  secondary with a chevron); this is the panel.

  items  [{ key, label, icon?, shortcut?, tone?: 'danger', disabled?, description?,
            badge?: 'dot'          trailing dot: something new (approved prototype)
            checked?: boolean      a chosen value: light fill + check (radio or checkbox menus)
            value?: string         shown muted on the right ("Group by · None ›")
            children?: items       opens a second menu beside this row (with value: shows the current choice) }
          | { divider: true } | { group: 'Label' }
          | { type: 'tiles', key, label?, value, options: [{ key, label, icon }] }   icon tiles, one choice ]
  width        min width in px                                  (default: 200)
  searchable   search box on top; filters as you type            (default: false)
  searchPlaceholder, emptyText ("No results")

  Events: select(key, parentKey?)   parentKey is the row or tile group the choice belongs to.
  role="menu" / "menuitem"; ↑ ↓ move focus, → opens a second menu, ← or Esc closes it;
  danger items sit last, after a divider. Panel: 10px corners, 1px light border (approved prototype).
-->
<template>
  <div ref="root" class="ds-menu" role="menu" :style="{ minWidth: `${width}px` }" @keydown="onKey">
    <div v-if="searchable" class="ds-menu__search ds-menu__search--top">
      <div class="ds-control ds-control--sm">
        <DsIcon name="lucide-search" size="sm" class="ds-control__affix" />
        <input ref="searchEl" v-model="query" :placeholder="searchPlaceholder" :aria-label="searchPlaceholder" />
      </div>
    </div>
    <template v-for="(it, i) in shown" :key="it.key || `${i}-${it.group || 'd'}`">
      <div v-if="it.divider" class="ds-menu__divider" role="separator" />
      <div v-else-if="it.group" class="ds-menu__group" role="presentation">{{ it.group }}</div>
      <div v-else-if="it.type === 'tiles'" class="ds-menu__tiles" role="group" :aria-label="it.label || 'Layout'">
        <button
          v-for="o in it.options"
          :key="o.key"
          type="button"
          role="menuitemradio"
          class="ds-menu__tile"
          :aria-checked="o.key === it.value"
          @click="$emit('select', o.key, it.key)"
        >
          <DsIcon v-if="o.icon" :name="o.icon" size="sm" />{{ o.label }}
        </button>
      </div>
      <button
        v-else
        :ref="(el) => (rowEls[it.key] = el)"
        type="button"
        :role="it.checked !== undefined ? 'menuitemradio' : 'menuitem'"
        class="ds-menu__item"
        :class="[it.tone === 'danger' && 'ds-menu__item--danger', it.active && 'ds-menu__item--active', it.checked && 'ds-menu__item--checked', subKey === it.key && 'ds-menu__item--open']"
        :disabled="it.disabled"
        :aria-checked="it.checked !== undefined ? !!it.checked : undefined"
        :aria-haspopup="it.children ? 'menu' : undefined"
        :aria-expanded="it.children ? subKey === it.key : undefined"
        @click="onItem(it)"
      >
        <DsIcon v-if="it.icon" :name="it.icon" size="sm" class="ds-menu__icon" />
        <span class="ds-menu__text">
          <span class="ds-menu__label">{{ it.label }}</span>
          <span v-if="it.description" class="ds-menu__desc">{{ it.description }}</span>
        </span>
        <span v-if="it.value !== undefined || it.children" class="ds-menu__value">
          <span v-if="it.value !== undefined">{{ it.value }}</span>
          <DsIcon v-if="it.children" name="lucide-chevron-right" size="sm" />
        </span>
        <span v-if="it.badge === 'dot'" class="ds-menu__dot" role="img" aria-label="New" />
        <DsIcon v-if="it.checked" name="lucide-check" size="sm" class="ds-menu__check" />
        <kbd v-if="it.shortcut" class="ds-menu__kbd">{{ it.shortcut }}</kbd>
      </button>
    </template>
    <div v-if="searchable && query && !matches" class="ds-menu__empty">{{ emptyText }}</div>

    <Teleport to="body">
      <DsMenu
        v-if="subItem"
        ref="subPanel"
        class="ds-menu--sub"
        :style="float.style.value"
        :items="subItem.children"
        :width="180"
        @select="(k) => { $emit('select', k, subItem.key); closeSub(false) }"
        @close="closeSub(true)"
      />
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import DsIcon from './DsIcon.vue'
import { useFloating } from './useFloating'
defineOptions({ name: 'DsMenu' })
const emit = defineEmits(['select', 'close'])
const props = defineProps({
  items: { type: Array, default: () => [] },
  width: { type: Number, default: 200 },
  searchable: { type: Boolean, default: false },
  searchPlaceholder: { type: String, default: 'Search' },
  emptyText: { type: String, default: 'No results' },
})
const root = ref(null)
const query = ref('')
const searchEl = ref(null)
/* Search: only rows whose label matches; headings and dividers step aside while a search is typed. */
const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return props.items
  return props.items.filter((it) => it.label && !it.divider && !it.group && it.type !== 'tiles' && it.label.toLowerCase().includes(q))
})
const matches = computed(() => shown.value.length)

/* Second menu beside a row (value rows such as "Group by · None ›") */
const rowEls = {}
const subKey = ref(null)
const subItem = computed(() => props.items.find((i) => i.key === subKey.value && i.children) || null)
const subAnchor = ref(null)
const subPanel = ref(null)
const float = useFloating(subAnchor, subPanel, computed(() => !!subItem.value), { placement: 'right-start', nested: true, onClose: () => (subKey.value = null) })
const openSub = async (it, focus) => {
  subAnchor.value = rowEls[it.key]
  subKey.value = it.key
  if (focus) { await nextTick(); await nextTick(); (subPanel.value?.$el || subPanel.value)?.querySelector('.ds-menu__item')?.focus() }
}
const closeSub = (refocus) => { const k = subKey.value; subKey.value = null; if (refocus && k) rowEls[k]?.focus() }
const onItem = (it) => {
  if (it.children) return subKey.value === it.key ? closeSub(false) : openSub(it, false)
  closeSub(false)
  emit('select', it.key)
}
const onDoc = (e) => {
  const sp = subPanel.value?.$el || subPanel.value
  if (subKey.value && !root.value?.contains(e.target) && !sp?.contains?.(e.target)) closeSub(false)
}
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))

/* Keyboard: ↑ ↓ move between rows and tiles, → opens a second menu, ← / Esc closes it. */
const onKey = (e) => {
  if (e.target.closest('.ds-menu') !== root.value) return // keys inside the submenu are handled there
  const list = [...root.value.querySelectorAll(':scope > .ds-menu__item:not(:disabled), :scope > .ds-menu__tiles > .ds-menu__tile, :scope input')]
  const i = list.indexOf(document.activeElement)
  const it = props.items.find((x) => x.key && rowEls[x.key] === document.activeElement)
  if (e.key === 'ArrowDown') { e.preventDefault(); (list[i + 1] || list[0])?.focus() }
  else if (e.key === 'ArrowUp') { e.preventDefault(); (list[i - 1] || list[list.length - 1])?.focus() }
  else if (e.key === 'ArrowRight' && it?.children) { e.preventDefault(); openSub(it, true) }
  else if ((e.key === 'ArrowLeft' || e.key === 'Escape') && root.value.classList.contains('ds-menu--sub')) { e.preventDefault(); e.stopPropagation(); emit('close') }
  else if (e.key === 'Enter' && e.target === searchEl.value) { e.preventDefault(); list.find((x) => x.tagName !== 'INPUT')?.click() }
}
defineExpose({ focusFirst: () => (searchEl.value || root.value?.querySelector('.ds-menu__item:not(:disabled)'))?.focus() })
</script>

<style>
/* Re-based on the product's dropdown menu (ui/style/override/dropdown.less,
   design/dropdown.less) and the approved prototype (2026-12-11): 10px panel corners,
   1px light border, 36px rows with 16px side padding, 13px medium text, quiet
   uppercase group headings, a full-width divider after each group. */
.ds-menu {
  display: inline-flex; flex-direction: column; padding: 4px 0; box-sizing: border-box;
  background: var(--dropdown-background, var(--page-background-color)); border: 1px solid var(--neutral-lightest);
  border-radius: var(--ds-radius-panel, 10px); box-shadow: var(--ds-shadow-sm); font-size: var(--ds-text-body); color: var(--page-text-color);
}
.ds-menu--sub { position: fixed; z-index: 2001; }
.ds-menu__item {
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 36px; padding: 8px 16px; box-sizing: border-box;
  border: 0; border-radius: 0; background: transparent; color: var(--page-text-color);
  font: inherit; font-weight: var(--ds-weight-medium); text-align: left; cursor: pointer;
}
.ds-menu__item:hover:not(:disabled):not(.ds-menu__item--disabled), .ds-menu__item--open { background: var(--ds-state-hover); }
.ds-menu__item--active { background: var(--ds-state-selected); color: var(--dropdown-selected-text, var(--primary)); }
.ds-menu__item--checked, .ds-menu__item--selected { background: var(--ds-state-selected); }
.ds-menu__item:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.ds-menu__item:disabled, .ds-menu__item--disabled { color: var(--ds-text-disabled); cursor: not-allowed; }
.ds-menu__item a { color: inherit; text-decoration: none; }
.ds-menu__icon { display: inline-flex; color: var(--neutral-regular); flex: none; }
.ds-menu__item--danger, .ds-menu__item--danger .ds-menu__icon, .ds-menu__item--danger a { color: var(--secondary-red); }
.ds-menu__item--danger:hover:not(:disabled) { background: var(--red-50, var(--secondary-red-light)); }
.ds-menu__item:disabled .ds-menu__icon { color: inherit; }
.ds-menu__text { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ds-menu__desc { font-size: var(--ds-text-small); font-weight: var(--ds-weight-regular); color: var(--neutral-regular); }
.ds-menu__kbd { font: var(--ds-text-caption) ui-monospace, Consolas, monospace; color: var(--neutral-regular); background: none; border: 0; }
.ds-menu__value { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; color: var(--neutral-regular); font-weight: var(--ds-weight-regular); white-space: nowrap; }
.ds-menu__dot { margin-left: auto; width: 8px; height: 8px; border-radius: 50%; background: var(--primary); flex: none; }
.ds-menu__check { margin-left: auto; color: var(--primary); flex: none; }
.ds-menu__value + .ds-menu__check, .ds-menu__dot + .ds-menu__check { margin-left: 8px; }
.ds-menu__divider { height: 1px; margin: 4px 0; background: var(--neutral-lightest); }
.ds-menu__group { padding: 10px 16px 4px; font-size: var(--ds-text-caption); font-weight: 600; text-transform: uppercase; letter-spacing: .5px; color: var(--neutral-regular); }
.ds-menu__empty { padding: 10px 16px; color: var(--neutral-regular); }
.ds-menu__search--top { padding: 8px; }
.ds-menu__search--top .ds-control { width: 100%; }
/* Tiles: one choice drawn as icon tiles (Layout: List + KPI · List · Kanban) */
.ds-menu__tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 4px 12px 8px; }
.ds-menu__tile {
  display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 8px;
  border: 1px solid var(--neutral-lightest); border-radius: 8px; background: var(--page-background-color);
  font: inherit; font-size: var(--ds-text-small); font-weight: var(--ds-weight-medium); color: var(--neutral-regular); cursor: pointer;
}
.ds-menu__tile:hover { color: var(--page-text-color); background: var(--ds-state-hover); }
.ds-menu__tile[aria-checked='true'] { border-color: var(--ds-selected); box-shadow: inset 0 0 0 .5px var(--ds-selected); background: var(--page-background-color); color: var(--page-text-color); }
.ds-menu__tile:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-menu__sub-title .ds-menu__chev { margin-left: auto; color: var(--neutral-regular); display: inline-flex; }
.ds-menu__sub-items { display: flex; flex-direction: column; padding-left: 12px; }
/* nav: the same items as a page or sidebar list (no panel frame) */
.ds-menu--nav { display: flex; width: 100%; padding: 0; border: 0; box-shadow: none; background: transparent; }
.ds-menu--nav .ds-menu__item { border-radius: 4px; padding: 5px 12px; min-height: 32px; font-weight: var(--ds-weight-regular); }
.ds-menu--horizontal { display: flex; flex-direction: row; gap: 4px; width: 100%; padding: 0; border: 0; border-bottom: 1px solid var(--border-color); border-radius: 0; box-shadow: none; background: transparent; }
.ds-menu--horizontal > .ds-menu__item, .ds-menu--horizontal > .ds-menu__sub > .ds-menu__item { width: auto; min-height: 44px; border-radius: 0; font-weight: var(--ds-weight-regular); }
.ds-menu--horizontal > .ds-menu__item--active { background: transparent; box-shadow: inset 0 0 0 0 transparent, inset 0 -2px 0 var(--primary); }
/* product content inside an item (icon + text written by the caller) stays on one line */
.ds-menu__content { flex: 1; min-width: 0; display: flex; align-items: center; gap: 4px; }
</style>
