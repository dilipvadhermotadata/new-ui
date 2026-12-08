<template>
  <i class="anticon" v-bind="attrs">
    <component
      :is="lucideIcon"
      v-if="lucideIcon"
      :size="mappedEmSize"
      :stroke-width="strokeWidth"
      :style="lucideTransform"
    />
    <font-awesome-icon
      v-else
      :border="border"
      :fixed-width="fixedWidth"
      :flip="flip"
      :icon="[type, name]"
      :pulse="pulse"
      :rotation="rotate"
      :size="mappedSize"
      :spin="spin"
      :transform="transform"
    />
  </i>
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { lucideRegistry } from './lucide-registry'

defineOptions({
  name: 'MIcon'
})

const props = defineProps({
  type: {
    default: 'fal',
    type: String,
  },
  name: {
    type: String,
  },
  size: {
    type: String,
    default: 'md',
  },
  fixedWidth: {
    type: Boolean,
    default: false,
  },
  rotate: {
    type: String,
  },
  flip: {
    type: String,
  },
  border: {
    type: Boolean,
  },
  spin: {
    type: Boolean,
  },
  pulse: {
    type: Boolean,
  },
  transform: {
    type: [String, Object],
  },
  // Lucide's default of 2 is far heavier than FA Pro Light; 1.5 matches closer.
  strokeWidth: {
    type: [Number, String],
    default: 2,
  },
})

const attrs = computed(() => {
  const { tabindex, ...rest } = useAttrs()
  return rest
})

// Only the default `fal` weight resolves to Lucide — `fas`/`fad` call sites
// (favourite stars, read/unread) rely on a filled glyph Lucide has no match for.
const lucideIcon = computed(() =>
  props.type === 'fal' ? lucideRegistry[props.name] : undefined
)

// FA applies rotate/flip itself; Lucide has no such props, so mirror them as a
// CSS transform (MCollapse turns its chevron with rotate="90").
const lucideTransform = computed(() => {
  const transforms = []
  if (props.rotate) transforms.push(`rotate(${props.rotate}deg)`)
  if (props.flip === 'horizontal' || props.flip === 'both') transforms.push('scaleX(-1)')
  if (props.flip === 'vertical' || props.flip === 'both') transforms.push('scaleY(-1)')
  return transforms.length ? { transform: transforms.join(' ') } : undefined
})

// Map custom sizes to FontAwesome valid sizes
const mappedSize = computed(() => {
  const sizeMap = {
    'xs': 'xs',
    'small': 'sm',
    'sm': 'sm',
    'md': 'lg',  // Map 'md' to 'lg' as FontAwesome doesn't have 'md'
    'lg': 'lg',
    'xl': 'xl',
    '2x': '2x',
    '3x': '3x',
    '5x': '5x',
    '7x': '7x',
    '10x': '10x'
  }

  return sizeMap[props.size] || props.size || 'lg'
})

// FA6 sizes are font-size multipliers rendered at height 1em; Lucide takes
// width/height directly, so mirror the same em values to keep glyphs aligned.
const mappedEmSize = computed(() => {
  const emMap = {
    'xs': '0.75rem',
    'small': '0.875rem',
    'sm': '0.875rem',
    // rem, not em: a fixed 16px wherever it sits (a 0.875rem button made 1em 14px).
    'md': '1rem',
    'lg': '1.25em',
    'xl': '1.5em',
    '2x': '2em',
    '3x': '3em',
    '5x': '5em',
    '7x': '7em',
    '10x': '10em',
  }

  return emMap[props.size] || '1rem'
})
</script>

<style>
/* Match FA's .svg-inline--fa baseline so swapped icons don't shift rows. */
.anticon > svg.lucide {
  vertical-align: -0.125em;
}
</style>
