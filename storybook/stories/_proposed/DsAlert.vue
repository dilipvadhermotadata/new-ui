<!--
  Proposed Alert ("Suggested" mode). Not used by the product yet.

  tone         info | success | warning | danger      (default: info)
  variant      inline (in the page, rounded) | banner (full width, top of a page or panel)
  title        optional bold first line
  dismissible  shows a close button (emits dismiss)
  slots        default (message), #action (one link or tertiary button)

  icon         the tone icon (default on). Turn it off only where the colour and the words already say it,
               e.g. a bulk-error banner directly above its list. Without it the text starts at a 16 px inset.
-->
<template>
  <div class="ds-alert" :class="[`ds-alert--${tone}`, `ds-alert--${variant}`, { 'ds-alert--no-icon': !icon }]" :role="tone === 'danger' || tone === 'warning' ? 'alert' : 'status'">
    <DsIcon v-if="icon" class="ds-alert__icon" :name="ICONS[tone]" />
    <div class="ds-alert__body">
      <div v-if="title || $slots.title" class="ds-alert__title"><slot name="title">{{ title }}</slot></div>
      <div class="ds-alert__message"><slot /></div>
    </div>
    <div v-if="$slots.action" class="ds-alert__action"><slot name="action" /></div>
    <DsButton v-if="dismissible" class="ds-alert__close" variant="tertiary" tone="inherit" size="sm" icon-only aria-label="Dismiss" @click="$emit('dismiss')">
      <DsIcon name="x" />
    </DsButton>
  </div>
</template>

<script setup>
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsAlert' })
defineProps({
  tone: { type: String, default: 'info', validator: (v) => ['info', 'success', 'warning', 'danger'].includes(v) },
  variant: { type: String, default: 'inline', validator: (v) => ['inline', 'banner'].includes(v) },
  title: { type: String, default: '' },
  dismissible: { type: Boolean, default: false },
  icon: { type: Boolean, default: true },
})
defineEmits(['dismiss'])
// Lucide icons, the same shapes as the product's MAlert (tick, info, exclamation); error is a
// circled × because a plain × looks like the close button.
const ICONS = { info: 'info', success: 'circle-check', warning: 'circle-alert', danger: 'circle-x' }
</script>

<style>
/* Re-based on the product's own alert (design/general.less): the same soft tint
   (12% fill, 25% border) of the same tone colours, 8px radius, text-sm. Only
   changes: error uses the same tint as the other three (today it is a solid red
   block with white text), and the icon sits on the title line. */
.ds-alert {
  --ds-alert-fg: var(--blue-600);
  --ds-alert-bg: var(--ds-info-tint);
  --ds-alert-bd: var(--ds-info-border);
  --ds-inherit-hover: var(--ds-alert-bd); /* close button hover/press: solid tone tint */
  display: flex;
  align-items: flex-start;
  /* Same box as the live product alert: 35 px high for one line, 12 px text on a 19 px line,
     16 px icon 16 px from the left edge, text starting 36 px from the left edge. */
  gap: 8px;
  padding: 7px 12px 7px 11px;
  font-size: var(--ds-text-small);
  line-height: 19px;
  color: var(--page-text-color);
  background: var(--ds-alert-bg);
  border: 1px solid var(--ds-alert-bd);
  border-radius: 8px;
}
.ds-alert--banner {
  border-radius: 0;
  border-width: 0 0 1px;
  padding: 8px 12px 7px 12px;
  align-items: center;
}
.ds-alert--success { --ds-alert-fg: var(--green-600); --ds-alert-bg: var(--ds-success-tint); --ds-alert-bd: var(--ds-success-border); }
.ds-alert--warning { --ds-alert-fg: var(--secondary-orange); --ds-alert-bg: var(--ds-warning-tint); --ds-alert-bd: var(--ds-warning-border); }
.ds-alert--danger { --ds-alert-fg: var(--secondary-red); --ds-alert-bg: var(--ds-danger-tint); --ds-alert-bd: var(--ds-danger-border); }
.ds-alert__icon { display: inline-flex; align-items: center; height: 19px; color: var(--ds-alert-fg); flex: none; }
.ds-alert__body { flex: 0 1 auto; min-width: 0; }
.ds-alert__title { font-weight: 600; }
/* Action (one at most: "View error details", "Retry"). Minimal, as in Linear, Vercel and Stripe: no box,
   just the words in the text colour, semi-bold, with a small arrow, at the end of the row before the close
   control. The alert's colour already says what kind of message it is; a box around the action would be a
   second container inside the first. Underline on hover only. */
/* One row: the message shrinks and wraps inside itself; the action and the close × keep their place on the right. */
.ds-alert__body { flex: 1 1 0; }
.ds-alert__action { flex: none; display: flex; align-items: center; margin-left: auto; padding-left: 16px; height: 19px; }
.ds-alert__action > :is(a, button) {
  display: inline-flex; align-items: center; gap: 2px; padding: 0; border: 0; background: none;
  color: var(--page-text-color); font-size: var(--ds-text-small); font-weight: 600; line-height: 19px;
  text-decoration: none; white-space: nowrap; cursor: pointer;
}
.ds-alert__action > :is(a, button)::after {
  content: ''; width: 12px; height: 12px; flex: none; background: currentColor;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9 18 6-6-6-6'/%3E%3C/svg%3E") center / contain no-repeat;
          mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9 18 6-6-6-6'/%3E%3C/svg%3E") center / contain no-repeat;
  transition: transform .12s ease;
}
.ds-alert__action > :is(a, button):hover { text-decoration: underline; text-underline-offset: 2px; }
.ds-alert__action > :is(a, button):hover::after { transform: translateX(2px); }
.ds-alert__action > :is(a, button):focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 2px; }
/* A link inside the sentence is our link Button (molecule: Alert + Button variant="link"): same dotted → solid
   underline as everywhere, but it flows with the sentence (alert text size, inline) and is semi-bold so it stands
   out from the text. Dots: the same solid --neutral-light as every link button (no opacity: a see-through colour
   changes with the background and cannot be checked for contrast). */
.ds-alert__message .ds-btn--link {
  display: inline; vertical-align: baseline; --ds-fs: inherit; line-height: inherit;
  font-weight: var(--ds-weight-semibold, 600); color: var(--page-text-color);
}
/* Plain <a> (older samples) */
.ds-alert__message a:not(.ds-btn) { color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
.ds-alert__close { margin: -4px -4px -4px 8px; flex: none; color: var(--ds-alert-fg); } /* our Button, tertiary, tone inherit */
.ds-alert__close:active { background: var(--ds-alert-bd); }
.ds-alert__close:focus-visible { outline: 2px solid var(--ds-alert-fg); outline-offset: 1px; }
/* No icon: 16 px inset left and right. On the 4 px grid, the same inset as the list cells under a
   bulk-error banner (so the text lines up with the first column) and the spot where the icon would start. */
.ds-alert--no-icon { --ds-alert-inset: 16px; padding-left: var(--ds-alert-inset); padding-right: var(--ds-alert-inset); }
</style>
