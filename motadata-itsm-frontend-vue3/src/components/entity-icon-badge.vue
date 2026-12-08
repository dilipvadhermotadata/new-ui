<template>
  <span
    class="entity-icon-badge relative !inline-flex items-center justify-center shrink-0 rounded-md bg-primary-faded"
    :class="[sizeClass]"
  >
    <slot>
      <CustomIcon v-if="icon" :name="icon" :size="iconSize || size" class="text-primary-alt" />
    </slot>
    <FlotoDot
      v-if="statusColor"
      :bg="statusColor"
      :size="dotSize"
      class="entity-icon-badge-status absolute"
    />
  </span>
</template>

<script setup>
import { computed } from 'vue'
import CustomIcon from '@components/custom-icon/custom-icon.vue'

defineOptions({ name: 'EntityIconBadge' })

const props = defineProps({
  // Icon key resolved via CustomIcon (e.g. osIconName(item.osName)). Omit and
  // use the #default slot instead when the caller needs a non-CustomIcon icon.
  icon: { type: String, default: '' },
  // Badge tile size.
  size: { type: String, default: 'lg' },
  // CustomIcon size, independent of the tile — defaults to size.
  iconSize: { type: String, default: null },
  // Corner status dot color; omitted/empty hides the dot entirely.
  statusColor: { type: String, default: '' },
  dotSize: { type: Number, default: 10 },
})

const sizeClasses = { lg: 'w-10 h-10', md: 'w-7 h-7', sm: 'w-6 h-6' }
const sizeClass = computed(() => sizeClasses[props.size] || sizeClasses.lg)
</script>

<style lang="less" scoped>
.entity-icon-badge {
  color: var(--neutral-regular);
  background-color: var(--primary-faded);
}

// content-box keeps the dot at its full size with the ring outside it; the ring
// matches the card surface so the dot reads as cut out of the tile's corner.
.entity-icon-badge-status {
  top: -5px;
  right: -5px;
  box-sizing: content-box;
  border: 2px solid var(--widget-background);
}
</style>
