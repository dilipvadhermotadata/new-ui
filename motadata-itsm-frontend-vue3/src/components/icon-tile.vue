<template>
  <span class="icon-tile inline-flex shrink-0 items-center justify-center" :style="tileStyle">
    <slot>
      <MIcon v-if="icon" :name="icon" :size="iconSize" />
    </slot>
  </span>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({ name: 'IconTile' })

// [glyph, fill]. A null fill means "tint the glyph colour at `alpha`" — the
// semantic ramps do that; the brand/neutral ones have a flat token instead.
const TONES = {
  primary: ['var(--primary)', 'var(--primary-faded-bg)'],
  'primary-alt': ['var(--primary-alt)', 'var(--primary-faded-bg)'],
  muted: ['var(--detail-text)', 'var(--primary-faded-bg)'],
  neutral: ['var(--neutral-regular)', 'var(--neutral-lightest)'],
  link: ['var(--page-link-color)', 'var(--detail-tag-info-bg)'],
  success: ['var(--secondary-green)', null],
  warning: ['var(--secondary-yellow)', null],
  error: ['var(--secondary-red)', null],
  info: ['var(--page-link-color)', null],
  purple: ['var(--chart-indigo)', null],
  orange: ['var(--chart-amber)', null],
  // Neither is set inline, so a caller's own class (or inherited colour) wins.
  none: null,
}

const props = defineProps({
  /** MIcon name. Omit and use the #default slot for a CustomIcon/SVG glyph. */
  icon: { type: String, default: '' },
  iconSize: { type: String, default: 'md' },
  /** Square edge in px, or 'auto' to let the caller's padding size the box. */
  size: { type: [Number, String], default: 28 },
  /** Corner radius in px, a CSS length/var, or 'full' for a circle. */
  radius: { type: [Number, String], default: 8 },
  /** Named ramp; `color` overrides it, `none` leaves colours to the caller. */
  tone: { type: String, default: 'primary' },
  /** Any CSS colour — the glyph takes it, the fill is it tinted at `alpha`. */
  color: { type: String, default: '' },
  alpha: { type: Number, default: 0.1 },
})

const len = (v) => (typeof v === 'number' ? `${v}px` : v)

const tileStyle = computed(() => {
  const box = props.size === 'auto' ? {} : { width: len(props.size), height: len(props.size) }
  const shape = {
    ...box,
    borderRadius: props.radius === 'full' ? '9999px' : len(props.radius),
  }
  // An unrecognised tone falls back to the brand ramp; only `none` opts out.
  const named = props.tone in TONES ? TONES[props.tone] : TONES.primary
  const ramp = props.color ? [props.color, null] : named
  if (!ramp) return shape
  const [fg, flat] = ramp
  return {
    ...shape,
    color: fg,
    background: flat || `color-mix(in srgb, ${fg} ${props.alpha * 100}%, transparent)`,
  }
})
</script>
