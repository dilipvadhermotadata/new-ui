<template>
  <span
    :id="id"
    class="inline-flex items-center gap-1.5 p-[2px_10px] rounded text-md border"
    :class="
      status === 'reachable'
        ? 'bg-[var(--email-status-reachable-bg)] text-secondary-green border-secondary-green/0'
        : 'bg-[var(--email-status-unreachable-bg)] text-secondary-red border-secondary-red/0'
    "
  >
    <span
      class="w-1.5 h-1.5 rounded-full"
      :class="status === 'reachable' ? 'bg-secondary-green' : 'bg-secondary-red'"
    />
    {{ t(status) }}
  </span>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'EmailServerStatusPill' })

defineProps({
  status: {
    type: String,
    required: true,
    validator: (v) => ['reachable', 'unreachable'].includes(v),
  },
  id: { type: String, default: undefined },
})

const { t } = useI18n()
</script>
