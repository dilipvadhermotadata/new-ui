<!--
  Proposed Icon ("Suggested" mode). A thin wrapper over the product's MIcon
  (Lucide first, Font Awesome fallback) with a fixed pixel scale.

  name     icon name (same names as MIcon)
  size     xs 12 | sm 16 | md 20 | lg 24          (default: sm)
  label    accessible name; without it the icon is decorative (aria-hidden)
  tone     inherit | muted | primary | success | warning | danger   (default: inherit = currentColor)
  spin     for loading glyphs only
-->
<template>
  <span
    class="ds-icon"
    :class="[`ds-icon--${size}`, tone !== 'inherit' && `ds-icon--${tone}`]"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
  >
    <MIcon :name="name" size="md" :spin="spin" />
  </span>
</template>

<script setup>
import { resolveComponent } from 'vue'
defineOptions({ name: 'DsIcon' })
const MIcon = resolveComponent('MIcon')
defineProps({
  name: { type: String, required: true },
  size: { type: String, default: 'sm', validator: (v) => ['xs', 'sm', 'md', 'lg'].includes(v) },
  tone: { type: String, default: 'inherit', validator: (v) => ['inherit', 'muted', 'primary', 'success', 'warning', 'danger'].includes(v) },
  label: { type: String, default: undefined },
  spin: { type: Boolean, default: false },
})
</script>

<style>
.ds-icon {
  --ds-icon: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--ds-icon);
  height: var(--ds-icon);
  flex: none;
  color: inherit;
  line-height: 0;
}
.ds-icon.ds-icon > .anticon,
.ds-icon.ds-icon > .anticon > svg {
  width: var(--ds-icon);
  height: var(--ds-icon);
  font-size: var(--ds-icon);
  vertical-align: 0;
}
.ds-icon--xs { --ds-icon: 12px; }
.ds-icon--sm { --ds-icon: 16px; }
.ds-icon--md { --ds-icon: 20px; }
.ds-icon--lg { --ds-icon: 24px; }
.ds-icon--muted { color: var(--neutral-regular); }
.ds-icon--primary { color: var(--primary); }
.ds-icon--success { color: var(--secondary-green); }
.ds-icon--warning { color: var(--secondary-orange); }
.ds-icon--danger { color: var(--secondary-red); }
</style>
