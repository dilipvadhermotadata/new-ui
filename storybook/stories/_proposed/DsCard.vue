<!--
  Proposed Card ("Suggested" mode). One surface style.

  padding      sm 12px | md 16px                   (default: md)
  interactive  whole card is clickable: hover border + elevation, focus ring
  selected     selected state for interactive cards
  title        header title (or #header slot); #actions on the right
  slots        default (body), #header, #actions, #footer
-->
<template>
  <component
    :is="interactive ? 'button' : 'section'"
    :type="interactive ? 'button' : undefined"
    class="ds-card"
    :class="[`ds-card--${padding}`, interactive && 'ds-card--interactive', selected && 'ds-card--selected']"
    :aria-pressed="interactive && selected ? 'true' : undefined"
    :data-state="forceState"
  >
    <header v-if="title || $slots.header || $slots.actions" class="ds-card__header">
      <DsText as="div" variant="base" weight="semibold" class="ds-card__title"><slot name="header">{{ title }}</slot></DsText>
      <div v-if="$slots.actions" class="ds-card__actions"><slot name="actions" /></div>
    </header>
    <div class="ds-card__body" :style="bodyStyle"><slot /></div>
    <footer v-if="$slots.footer" class="ds-card__footer"><slot name="footer" /></footer>
  </component>
</template>

<script setup>
import DsText from './DsText.vue'
defineOptions({ name: 'DsCard' })
defineProps({
  title: { type: String, default: undefined },
  padding: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  interactive: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
  /** Same as the product's MCard bodyStyle (e.g. padding: 0 for a table inside). */
  bodyStyle: { type: [Object, String], default: undefined },
  /** Storybook only: draw hover or focus without interacting. */
  forceState: { type: String, default: undefined },
})
</script>

<style>
.ds-card {
  --ds-p: 16px;
  display: flex;
  flex-direction: column;
  width: 100%;
  margin: 0;
  padding: 0;
  text-align: left;
  font: inherit;
  color: var(--page-text-color);
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-radius: 8px;
}
.ds-card--sm { --ds-p: 12px; }
.ds-card__header { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 10px var(--ds-p); border-bottom: 1px solid var(--border-color); box-sizing: border-box; }
.ds-card__title { flex: 1; min-width: 0; } /* type: Text base semibold */
.ds-card__actions { display: flex; gap: 4px; margin: -4px 0; }
.ds-card__body { padding: var(--ds-p); font-size: var(--ds-text-body); color: var(--neutral-dark); }
.ds-card__footer { display: flex; align-items: center; gap: 8px; padding: 10px var(--ds-p); border-top: 1px solid var(--border-color); font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-card--interactive { cursor: pointer; transition: border-color .15s, box-shadow .15s; }
.ds-card--interactive:hover,
.ds-card--interactive[data-state='hover'] { border-color: var(--neutral-regular); box-shadow: var(--ds-shadow-sm); }
.ds-card--interactive:focus-visible,
.ds-card--interactive[data-state='focus'] { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-card--hoverable { transition: border-color .15s, box-shadow .15s; }
.ds-card--hoverable:hover { border-color: var(--neutral-light); box-shadow: var(--ds-shadow-sm); }
.ds-card--flat { border-color: transparent; }
.ds-card--raised { box-shadow: var(--ds-shadow-sm); }
.ds-card--selected { border-color: var(--primary); box-shadow: inset 0 0 0 1px var(--primary); }
</style>
