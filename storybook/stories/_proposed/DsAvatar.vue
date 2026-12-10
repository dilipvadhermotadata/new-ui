<!--
  Proposed Avatar ("Suggested" mode). Re-based on the product's own avatar:
  every avatar in the product is FlotoUserAvatar → MAvatar shape="square"
  (4px radius, --neutral-light fill, white text, Ant user icon fallback).
  Kept: the square shape, radius, fill and icon. Fixed: one size scale instead
  of ad-hoc pixel sizes, initials from the name, an optional status dot.

  name      person or group name: initials and alt text
  src       image URL; falls back to the default slot / initials, then a person icon
  size      xs 20 | sm 24 | md 32 | lg 40 | xl 64    (default: sm)
            numbers are accepted and snapped to the nearest step
  shape     square (default, as in the product) | circle (only for non-person marks)
  status    online | away | busy | offline           (optional dot)
  slots     default (text, overrides initials), #icon

  Group: wrap several in <span class="ds-avatar-group"> and add a "+N" avatar.
-->
<template>
  <span
    class="ds-avatar"
    :class="[`ds-avatar--${step}`, `ds-avatar--${shape}`]"
    role="img"
    :aria-label="name || 'User'"
    :title="name || undefined"
  >
    <img v-if="showImage" :src="src" alt="" @error="failed = true" />
    <span v-else-if="$slots.icon" class="ds-avatar__slot" aria-hidden="true"><slot name="icon" /></span>
    <span v-else-if="$slots.default || initials" class="ds-avatar__initials" aria-hidden="true"><slot>{{ initials }}</slot></span>
    <DsIcon v-else name="lucide-user" class="ds-avatar__icon" />
    <span v-if="status" class="ds-avatar__status" :class="`ds-avatar__status--${status}`" />
  </span>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsAvatar' })
const STEPS = { xs: 20, sm: 24, md: 32, lg: 40, xl: 64 }
const props = defineProps({
  name: { type: String, default: '' },
  src: { type: String, default: undefined },
  size: { type: [String, Number], default: 'sm' },
  shape: { type: String, default: 'square', validator: (v) => ['circle', 'square'].includes(v) },
  status: { type: String, default: undefined, validator: (v) => ['online', 'away', 'busy', 'offline'].includes(v) },
})
const failed = ref(false)
watch(() => props.src, () => (failed.value = false))
const showImage = computed(() => props.src && !failed.value)
/** Product sizes (small, 20, 24, 25, 32, 50, 70 …) snap to the nearest step. */
const step = computed(() => {
  const s = props.size
  if (STEPS[s]) return s
  const px = { small: 24, default: 32, large: 40 }[s] ?? Number(s)
  if (!px) return 'sm'
  return Object.entries(STEPS).reduce((best, [k, v]) => (Math.abs(v - px) < Math.abs(STEPS[best] - px) ? k : best), 'sm')
})
const initials = computed(() => {
  if (/^\+\d+$/.test(props.name)) return props.name
  return props.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
})
</script>

<style>
.ds-avatar {
  --ds-s: 24px;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--ds-s);
  height: var(--ds-s);
  box-sizing: border-box;
  border-radius: 4px;
  /* Same fill and text colour as the product's MAvatar (Ant avatar on the theme tokens). */
  background: var(--neutral-light);
  color: var(--white-regular, #fff);
  font-weight: 500;
  line-height: 1;
  vertical-align: middle;
  user-select: none;
  overflow: hidden;
}
.ds-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.ds-avatar__initials { display: block; max-width: 88%; overflow: hidden; white-space: nowrap; text-overflow: clip; text-align: center; }
.ds-avatar--circle { border-radius: 50%; overflow: visible; }
.ds-avatar--xs { --ds-s: 20px; font-size: var(--ds-text-micro); }
.ds-avatar--sm { --ds-s: 24px; font-size: var(--ds-text-micro); }
.ds-avatar--md { --ds-s: 32px; font-size: var(--ds-text-body); }
.ds-avatar--lg { --ds-s: 40px; font-size: var(--ds-text-title); }
.ds-avatar--xl { --ds-s: 64px; font-size: var(--ds-text-display); border-radius: 6px; }
.ds-avatar__icon { --ds-icon: 60%; width: 60%; height: 60%; }
.ds-avatar__icon svg { width: 100% !important; height: 100% !important; }
.ds-avatar__slot { display: inline-flex; font-size: 60%; }
.ds-avatar--xl .ds-avatar__slot { --ds-icon: 28px; font-size: 28px; } /* icon size, not text */
.ds-avatar__status {
  position: absolute; right: -2px; bottom: -2px;
  width: 30%; height: 30%; min-width: 6px; min-height: 6px;
  border-radius: 50%; border: 2px solid var(--page-background-color); box-sizing: content-box;
}
.ds-avatar:has(.ds-avatar__status) { overflow: visible; }
.ds-avatar__status--online { background: var(--secondary-green); }
.ds-avatar__status--away { background: var(--secondary-orange); }
.ds-avatar__status--busy { background: var(--secondary-red); }
.ds-avatar__status--offline { background: var(--neutral-regular); }
.ds-avatar-group { display: inline-flex; align-items: center; }
.ds-avatar-group > .ds-avatar { box-shadow: 0 0 0 2px var(--page-background-color); }
.ds-avatar-group > .ds-avatar + .ds-avatar { margin-left: -4px; }
</style>
