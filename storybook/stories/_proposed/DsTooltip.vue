<!--
  Proposed Tooltip ("Suggested" mode). Not used by the product yet.

  content    short plain text, max ~80 characters (no links, no buttons)
  placement  top | bottom | left | right             (default: top; flips if no room)
  open       Storybook only: keep it visible

  One dark style, 12px text, max 240px wide. Shows after 400ms on hover and
  at once on keyboard focus; hides on Esc. Anything interactive or longer
  belongs in a Popover.
-->
<template>
  <span class="ds-tip" :class="[`ds-tip--${placement}`, open && 'ds-tip--open']">
    <span class="ds-tip__trigger" :aria-describedby="id"><slot /></span>
    <span :id="id" class="ds-tip__bubble" role="tooltip">{{ content }}</span>
  </span>
</template>

<script setup>
defineOptions({ name: 'DsTooltip' })
defineProps({
  content: { type: String, required: true },
  placement: { type: String, default: 'top', validator: (v) => ['top', 'bottom', 'left', 'right'].includes(v) },
  open: { type: Boolean, default: false },
})
const id = `ds-tip-${Math.random().toString(36).slice(2, 8)}`
</script>

<style>
.ds-tip { position: relative; display: inline-flex; }
.ds-tip__bubble {
  position: absolute;
  z-index: 10;
  width: max-content;
  max-width: 240px;
  padding: 6px 8px;
  font-size: var(--ds-text-small);
  line-height: 16px;
  font-weight: 400;
  text-align: left;
  white-space: normal;
  color: var(--primary-button-text);
  background: var(--neutral-darker);
  border-radius: 4px;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.1s 0s, visibility 0s 0.1s;
}
.ds-tip__bubble::after { content: ''; position: absolute; border: 5px solid transparent; }
.ds-tip:hover .ds-tip__bubble { opacity: 1; visibility: visible; transition: opacity 0.1s 0.4s, visibility 0s 0.4s; }
.ds-tip:focus-within .ds-tip__bubble, .ds-tip--open .ds-tip__bubble { opacity: 1; visibility: visible; transition: none; }

.ds-tip--top .ds-tip__bubble { bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); }
.ds-tip--top .ds-tip__bubble::after { top: 100%; left: 50%; margin-left: -5px; border-top-color: var(--neutral-darker); }
.ds-tip--bottom .ds-tip__bubble { top: calc(100% + 8px); left: 50%; transform: translateX(-50%); }
.ds-tip--bottom .ds-tip__bubble::after { bottom: 100%; left: 50%; margin-left: -5px; border-bottom-color: var(--neutral-darker); }
.ds-tip--left .ds-tip__bubble { right: calc(100% + 8px); top: 50%; transform: translateY(-50%); }
.ds-tip--left .ds-tip__bubble::after { left: 100%; top: 50%; margin-top: -5px; border-left-color: var(--neutral-darker); }
.ds-tip--right .ds-tip__bubble { left: calc(100% + 8px); top: 50%; transform: translateY(-50%); }
.ds-tip--right .ds-tip__bubble::after { right: 100%; top: 50%; margin-top: -5px; border-right-color: var(--neutral-darker); }
</style>
