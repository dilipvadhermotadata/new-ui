<template>
  <!-- Product-wide pill / chip primitive.
         • default (background=false) — muted neutral chip, optional accent dot
           and `selected` state (type labels, counters, status chips)
         • background=true — filled pill: a color.js-derived tint of `color`, with
           `color` text + border (e.g. true/false edge labels, tags)
       Content comes from the default slot, falling back to `label`. -->
  <!-- Built on the design-system tag (MTag → ant Tag). `:closable="false"` drops
       MTag's default close affordance; the pill's three looks come from the scoped
       modifier classes + inline fillStyle rather than ant's preset `color`. -->
  <MTag
    :closable="false"
    class="floto-pill"
    :class="[
      background ? 'floto-pill--filled' : 'floto-pill--neutral',
      {
        'floto-pill--accent': accent && !background,
        'floto-pill--selected': selected,
        'floto-pill--truncate': truncate,
      },
    ]"
    :style="fillStyle"
  >
    <span v-if="showDot" class="floto-pill__dot" :style="{ backgroundColor: color }" />
    <span class="floto-pill__label">
      <slot>{{ label }}</slot>
    </span>
  </MTag>
</template>

<script setup>
import { computed } from 'vue'
import { getColorFadeValue } from '@utils/color'

defineOptions({ name: 'FlotoPill' })

const props = defineProps({
  // Fallback text when no default slot is provided (caller pre-translates it).
  label: { type: String, default: '' },
  // Give the pill a color.js-derived tinted background (text + border take `color`
  // too). Off = a muted neutral chip with an optional accent dot.
  background: { type: Boolean, default: false },
  // background=true: the pill colour (text + border + tint). Else: the dot colour.
  color: { type: String, default: '' },
  // Neutral chip: render a small accent dot before the label (needs `color`).
  dot: { type: Boolean, default: false },
  // Bound the width and ellipsize overflowing text.
  truncate: { type: Boolean, default: false },
  // Neutral chip: primary-tinted selected variant.
  selected: { type: Boolean, default: false },
  // Neutral chip: larger, filled accent capsule on the detail surfaces
  // (--detail-pill-*), e.g. the sidebar's "Current Stage".
  accent: { type: Boolean, default: false },
})

const showDot = computed(() => !props.background && props.dot && !!props.color)

// Filled pill paints text + border in `color` over a soft (15%) color.js tint of
// the same colour, layered on the page background so the pill stays opaque over
// whatever sits behind it (e.g. a connection edge line).
const fillStyle = computed(() => {
  if (!props.background || !props.color) return null
  const faded = getColorFadeValue(props.color, 0.15)
  const tint =
    faded && typeof faded.toRgbString === 'function'
      ? faded.toRgbString()
      : faded || 'var(--page-background-color, #fff)'
  return {
    color: props.color,
    borderColor: props.color,
    background: `linear-gradient(${tint}, ${tint}), var(--page-background-color, #fff)`,
  }
})
</script>

<style lang="less" src="./_base-pill.less"></style>
