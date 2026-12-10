<!--
  Proposed Popover ("Suggested" mode). Not used by the product yet.

  title      optional header
  size       sm 240px | md 320px | lg 400px            (default: md)
  placement  bottom-start | bottom-end | top-start | top-end | left | right
  open       v-model:open; opens on click (never on hover), closes on Esc and outside click
  slots      #trigger, default (body), #footer (actions, right-aligned)

  Here it renders the panel inline (static) so the sheet can show it. One
  surface: page background, 1px border, 8px radius, card shadow.
-->
<template>
  <div class="ds-pop" :class="`ds-pop--${placement}`">
    <div v-if="$slots.trigger" class="ds-pop__trigger"><slot name="trigger" /></div>
    <div class="ds-pop__panel" :class="`ds-pop__panel--${size}`" role="dialog" :aria-label="title || undefined">
      <DsText v-if="title" as="div" variant="base" weight="semibold" class="ds-pop__head">{{ title }}</DsText>
      <div class="ds-pop__body"><slot /></div>
      <div v-if="$slots.footer" class="ds-pop__foot"><slot name="footer" /></div>
    </div>
  </div>
</template>

<script setup>
import DsText from './DsText.vue'
defineOptions({ name: 'DsPopover' })
defineProps({
  title: { type: String, default: '' },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  placement: { type: String, default: 'bottom-start', validator: (v) => ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'left', 'right'].includes(v) },
})
</script>

<style>
.ds-pop { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.ds-pop--bottom-end { align-items: flex-end; }
.ds-pop--top-start { flex-direction: column-reverse; }
.ds-pop--top-end { flex-direction: column-reverse; align-items: flex-end; }
.ds-pop--left { flex-direction: row-reverse; align-items: flex-start; }
.ds-pop--right { flex-direction: row; align-items: flex-start; }
.ds-pop__panel {
  color: var(--page-text-color);
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  /* The library's popover radius (override/popover.less): 4px, like dropdowns. */
  border-radius: 4px;
  box-shadow: var(--ds-shadow-sm);
  font-size: var(--ds-text-body);
  line-height: 20px;
  text-align: left;
}
.ds-pop__panel--sm { width: 240px; }
.ds-pop__panel--md { width: 320px; }
.ds-pop__panel--lg { width: 400px; }
.ds-pop__head { padding: 12px 16px 0; } /* type: Text base semibold */
.ds-pop__body { padding: 12px 16px; }
.ds-pop__foot { display: flex; justify-content: flex-end; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--border-color); }
</style>
