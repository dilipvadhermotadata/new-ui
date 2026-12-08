<template>
  <div class="w-full text-sm text-regular">
    <template v-if="expiryDate">
      <div class="font-semibold">{{ expiryDate }}</div>
      <div class="mt-1 h-1 overflow-hidden rounded-full bg-neutral-lightest">
        <div
          class="h-full rounded-full"
          :class="isExpired ? 'bg-secondary-red' : 'bg-secondary-green'"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>
      <div class="mt-1" :class="isExpired ? 'text-secondary-red' : 'text-secondary-green'">
        {{ isExpired ? t('expired') : t('expired_in', { time: remaining }) }}
      </div>
    </template>
    <div v-else>{{ t('never') }}</div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'OsDeploymentPasscodeExpiryValue' })

const props = defineProps({
  startTime: { type: Number, default: 0 },
  expiryTime: { type: Number, default: 0 },
  /** Formatted expiry; null when the passcode never expires. */
  expiryDate: { type: String, default: null },
  remaining: { type: String, default: null },
  isExpired: { type: Boolean, default: false },
})

const { t } = useI18n()

const progressPercent = computed(() => {
  if (!props.startTime || !props.expiryTime) return 0
  if (props.isExpired) return 100

  const totalDuration = props.expiryTime - props.startTime
  if (totalDuration <= 0) return 0

  const percent = ((Date.now() - props.startTime) / totalDuration) * 100
  return Math.max(0, Math.min(100, Math.round(percent)))
})
</script>
