<!--
  Proposed Menu ("Suggested" mode). The action menu behind "⋯" and
  "Actions ▾" buttons. Trigger is always a Button (tertiary iconOnly or
  secondary with a chevron); this is the panel.

  items  [{ key, label, icon?, shortcut?, tone?: 'danger', disabled?, description? }
          | { divider: true } | { group: 'Label' }]
  width  min width in px                                  (default: 200)
  static Storybook only: render inline instead of in a popover

  role="menu" / "menuitem"; arrow keys move focus; Esc closes; danger items
  sit last, after a divider.
-->
<template>
  <div class="ds-menu" role="menu" :style="{ minWidth: `${width}px` }">
    <template v-for="(it, i) in items" :key="it.key || i">
      <div v-if="it.divider" class="ds-menu__divider" role="separator" />
      <div v-else-if="it.group" class="ds-menu__group">{{ it.group }}</div>
      <button
        v-else
        type="button"
        role="menuitem"
        class="ds-menu__item"
        :class="[it.tone === 'danger' && 'ds-menu__item--danger', it.active && 'ds-menu__item--active']"
        :disabled="it.disabled"
        @click="$emit('select', it.key)"
      >
        <DsIcon v-if="it.icon" :name="it.icon" size="sm" class="ds-menu__icon" />
        <span class="ds-menu__text">
          <span class="ds-menu__label">{{ it.label }}</span>
          <span v-if="it.description" class="ds-menu__desc">{{ it.description }}</span>
        </span>
        <kbd v-if="it.shortcut" class="ds-menu__kbd">{{ it.shortcut }}</kbd>
      </button>
    </template>
  </div>
</template>

<script setup>
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsMenu' })
defineEmits(['select'])
defineProps({
  items: { type: Array, default: () => [] },
  width: { type: Number, default: 200 },
})
</script>

<style>
/* Re-based on the product's dropdown menu (ui/style/override/dropdown.less,
   design/dropdown.less): 4px corners, 0.8rem text, the product's dropdown hover
   and selected colours. Changes: one item height, danger items keep their red,
   and every item can show an icon in the same place. */
.ds-menu {
  display: inline-flex; flex-direction: column; padding: 4px; box-sizing: border-box;
  background: var(--dropdown-background, var(--page-background-color)); border: 1px solid var(--border-color);
  border-radius: 4px; box-shadow: var(--shadow-card); font-size: var(--ds-text-body); color: var(--page-text-color);
}
.ds-menu__item {
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 32px; padding: 5px 12px; box-sizing: border-box;
  border: 0; border-radius: 4px; background: transparent; color: var(--page-text-color);
  font: inherit; text-align: left; cursor: pointer;
}
.ds-menu__item:hover:not(:disabled):not(.ds-menu__item--disabled) { background: var(--dropdown-hover-bg, var(--neutral-lightest)); }
.ds-menu__item--active { background: var(--dropdown-active-bg, var(--neutral-lightest)); color: var(--dropdown-selected-text, var(--primary)); }
.ds-menu__item:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.ds-menu__item:disabled, .ds-menu__item--disabled { color: var(--neutral-regular); opacity: .45; cursor: not-allowed; }
.ds-menu__item a { color: inherit; text-decoration: none; }
.ds-menu__icon { display: inline-flex; color: var(--neutral-regular); flex: none; }
.ds-menu__item--danger, .ds-menu__item--danger .ds-menu__icon, .ds-menu__item--danger a { color: var(--secondary-red); }
.ds-menu__item--danger:hover:not(:disabled) { background: var(--red-50, var(--secondary-red-light)); }
.ds-menu__item:disabled .ds-menu__icon { color: inherit; }
.ds-menu__text { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ds-menu__desc { font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-menu__kbd { font: var(--ds-text-caption) ui-monospace, Consolas, monospace; color: var(--neutral-regular); background: none; border: 0; }
.ds-menu__divider { height: 1px; margin: 4px -4px; background: var(--border-color); }
.ds-menu__group { padding: 8px 12px 4px; font-size: var(--ds-text-caption); font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--neutral-regular); }
.ds-menu__sub-title .ds-menu__chev { margin-left: auto; color: var(--neutral-regular); display: inline-flex; }
.ds-menu__sub-items { display: flex; flex-direction: column; padding-left: 12px; }
/* nav: the same items as a page or sidebar list (no panel frame) */
.ds-menu--nav { display: flex; width: 100%; padding: 0; border: 0; box-shadow: none; background: transparent; }
.ds-menu--horizontal { display: flex; flex-direction: row; gap: 4px; width: 100%; padding: 0; border: 0; border-bottom: 1px solid var(--border-color); border-radius: 0; box-shadow: none; background: transparent; }
.ds-menu--horizontal > .ds-menu__item, .ds-menu--horizontal > .ds-menu__sub > .ds-menu__item { width: auto; min-height: 44px; border-radius: 0; }
.ds-menu--horizontal > .ds-menu__item--active { background: transparent; box-shadow: inset 0 -2px 0 var(--primary); }
/* product content inside an item (icon + text written by the caller) stays on one line */
.ds-menu__content { flex: 1; min-width: 0; display: flex; align-items: center; gap: 4px; }
</style>
