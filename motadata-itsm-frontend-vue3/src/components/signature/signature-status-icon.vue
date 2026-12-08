<template>
  <div class="flex items-center gap-1">
    <!-- Non-dot style -->
    <MTag
      v-if="!dot"
      class="cursor-default text-ellipsis"
      :closable="false"
      :style="{ ...currentStyle, maxWidth: '200px' }"
    >
      <slot name="prefix-text" />
      <MTooltip>
        <template #trigger>
          <span class="text-ellipsis">{{ t(displayStatus) }}</span>
        </template>
        {{ t(displayStatus) }}
      </MTooltip>
    </MTag>

    <!-- Dot style -->
    <div v-else class="flex items-center gap-1">
      <FlotoDot :bg="color" class="mr-1" />
      <MTooltip>
        <template #trigger>
          <span
            class="text-ellipsis overflow-hidden whitespace-nowrap"
            style="display: inline-block; max-width: 100px"
          >
            {{ t(displayStatus) }}
          </span>
        </template>
        <span>{{ t(displayStatus) }}</span>
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getTagStyleFromColor, colors } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  status: { type: String, required: true },
  size: { type: String, default: '2x' },
  dot: { type: Boolean, default: false },
})

const { theme } = usePreferenceComputed()
const { t } = useI18n()

const displayStatus = computed(() => {
  return props.status
})

const color = computed(() => {
  const s = props.status
  if (['signed'].indexOf(s) !== -1) return colors.success
  if (['declined', 'failed'].indexOf(s) !== -1) return colors.error
  if (['pending', 'sent', 'viewed'].indexOf(s) !== -1) return colors.warning
  if (['ignored', 'reassigned'].indexOf(s) !== -1) return colors['neutral-light']
  return colors.primary
})

const currentStyle = computed(() => {
  return getTagStyleFromColor(color.value, theme.value) || {}
})
</script>
