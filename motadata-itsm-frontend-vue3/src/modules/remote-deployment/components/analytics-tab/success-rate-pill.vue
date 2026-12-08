<template>
  <span
    class="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-[color-mix(in_srgb,var(--secondary-green)_10%,transparent)] px-2.5 py-0.5 text-caption font-semibold text-secondary-green"
  >
    {{ overall ? t('overall_success_rate_value', { rate }) : t('success_rate_value', { rate }) }}
  </span>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RemoteDeploymentSuccessRatePill' })

defineProps({
  /** As the analytics API sends it — already a fixed-point string like "83.33". */
  rate: { type: [String, Number], default: 0 },
  /** Card-level "Overall Success Rate" wording instead of the tile's "Success". */
  overall: { type: Boolean, default: false },
})

const { t } = useI18n()
</script>
