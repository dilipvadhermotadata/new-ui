<template>
  <div class="flex items-center gap-1">
    <!-- Non-dot style -->
    <MTag
      v-if="!dot"
      class="cursor-default text-ellipsis"
      :closable="false"
      :style="{ ...currentStyle, maxWidth: '210px' }"
    >
      <slot name="prefix-text"></slot>
      <MTooltip>
        <template #trigger>
          <span class="text-ellipsis">{{ t(status) }}</span>
        </template>
        {{ t(status) }}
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
            {{ t(status) }}
          </span>
        </template>
        <span>{{ t(status) }}</span>
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getTagStyleFromColor, colors } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'

// ✅ Props
const props = defineProps({
  status: { type: String, required: true },
  size: { type: String, default: '2x' },
  dot: { type: Boolean, default: false },
})

const { theme } = usePreferenceComputed()
const { t } = useI18n()

const color = computed(() => {
  switch (props.status) {
    case 'pending':
    case 'referred_back':
      return colors.orange
    case 'ignored':
      return colors['neutral-light']
    case 'rejected':
      return colors.error
    case 'approved':
    case 'pre_approved':
      return colors.success
    default:
      return colors['neutral-light']
  }
})

const currentStyle = computed(() => {
  return getTagStyleFromColor(color.value, theme.value) || {}
})
</script>
