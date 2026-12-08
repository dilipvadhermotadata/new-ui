<template>
  <AnalyticsCard
    icon="shield-alert"
    color="var(--secondary-red)"
    :title="tc('patches_status_by_severity')"
    :subtitle="t('count_total_patches_across_all_severity_levels', { count: total })"
    title-size="md"
    head-spacing="md"
  >
    <template #title-extra>
      <SuccessRatePill class="ml-auto" :rate="overallSuccessRate" overall />
    </template>

    <div
      v-if="severities.length"
      class="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4"
    >
      <BreakdownDonutTile
        v-for="severity in severities"
        :key="severity.key"
        :title="tc(severity.key)"
        :status-data="severity.statusdata"
        :success-rate="severity.successRate"
        icon="shield-alert"
        :color="severity.color"
      />
    </div>
    <div v-else class="text-body text-neutral-regular">{{ NO_VALUE }}</div>
  </AnalyticsCard>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { patchSeverityOptions, patchSeverityColor } from '@/modules/patch/helpers/options-map'
import { NO_VALUE } from '@components/overview/overview-helpers'
import AnalyticsCard from './analytics-card.vue'
import BreakdownDonutTile from './breakdown-donut-tile.vue'
import SuccessRatePill from './success-rate-pill.vue'

defineOptions({ name: 'SeverityStatusCard' })

const props = defineProps({
  /** `severitySummary` from the analytics API, keyed by severity. */
  severitySummary: { type: Object, default: () => ({}) },
  overallSuccessRate: { type: [String, Number], default: 0 },
})

const { t, tc } = useI18n()

const COLOR = patchSeverityColor()

// Fixed Critical → Unspecified order; the API only sends the severities this deployment has.
const severities = computed(() => {
  const summary = props.severitySummary || {}
  return patchSeverityOptions()
    .map((option) => option.key)
    .filter((key) => summary[key]?.statusdata)
    .map((key) => ({
      key,
      color: COLOR[key] || 'var(--neutral-regular)',
      statusdata: summary[key].statusdata,
      successRate: summary[key].successRate || 0,
    }))
})

const total = computed(() =>
  severities.value.reduce((sum, severity) => sum + (severity.statusdata.total || 0), 0)
)
</script>
