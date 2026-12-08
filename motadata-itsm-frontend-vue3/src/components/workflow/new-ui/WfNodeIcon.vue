<template>
  <!-- Tinted node-type icon tile (rounded square + glyph). The node type drives
       both the glyph and the tint via the shared workflow tokens. Reused wherever
       a node icon appears — config header, node cards, node picker, next-step. -->
  <span
    class="wf-node-icon flex shrink-0 items-center justify-center rounded-[6px]"
    :class="size === 'sm' ? 'w-5 h-5' : 'w-7 h-7'"
    :style="iconStyle"
  >
    <MIcon :name="icon" type="fal" :size="size === 'sm' ? 'xs' : 'sm'" />
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { NODE_TYPE_ICON_MAP } from '../helpers/option-map'
import { getTagStyleFromColor } from '@utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getNodeColor, getNodeIconStyle } from './tokens'

defineOptions({ name: 'WfNodeIcon' })

const props = defineProps({
  // NODE_TYPES value — drives the glyph and the tint.
  nodeType: { type: String, required: true },
  // 'md' = 24px tile (default), 'sm' = 20px tile.
  size: { type: String, default: 'md' },
})

const { theme } = usePreferenceComputed()

const icon = computed(() => NODE_TYPE_ICON_MAP[props.nodeType] || 'question')

// A per-type design override (e.g. merge) wins over the generic accent tint;
// otherwise fall back to the accent colour at 20% alpha.
const iconStyle = computed(
  () =>
    getNodeIconStyle(props.nodeType) ||
    getTagStyleFromColor(getNodeColor(props.nodeType), theme.value) ||
    {}
)
</script>
