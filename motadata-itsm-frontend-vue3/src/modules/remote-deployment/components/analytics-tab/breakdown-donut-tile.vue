<template>
  <!-- Same chrome as the card it sits in, so the OS/severity tiles read as
       smaller siblings of the breakdown card rather than a second style — minus
       the header gradient, which belongs to the outer card only. -->
  <AnalyticsCard
    :icon="icon"
    :color="color"
    :title="title"
    :subtitle="t('total_with_count', { count: total })"
    head-spacing="md"
    :banded="false"
  >
    <template #icon>
      <slot name="icon" />
    </template>
    <template #title-extra>
      <SuccessRatePill class="ml-auto" :rate="successRate" />
    </template>

    <div class="flex min-w-0 items-center gap-4">
      <div class="relative h-40 w-40 shrink-0">
        <MiniDonutChart :values="slices" />
        <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span class="text-display leading-none font-semibold tabular-nums text-detail">{{
            total
          }}</span>
          <span class="mt-1 text-caption text-soft">{{ tc('total') }}</span>
        </div>
      </div>
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div v-for="row in rows" :key="row.key" class="flex items-center gap-2 text-body">
          <FlotoDot :size="8" :bg="row.color" class="shrink-0" />
          <span class="min-w-0 flex-1 truncate text-muted">{{ row.name }}</span>
          <span class="font-semibold tabular-nums" :style="{ color: row.color }">{{ row.y }}</span>
        </div>
      </div>
    </div>
  </AnalyticsCard>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { summaryExecutionStatusPoints } from '@/data/execution-status-points'
import MiniDonutChart from '@components/overview/mini-donut-chart.vue'
import AnalyticsCard from './analytics-card.vue'
import SuccessRatePill from './success-rate-pill.vue'

/**
 * One dimension's execution-status breakdown (an OS, a severity): donut
 * beside the Success / Failed / In Progress / Other legend, as the legacy
 * analytics tab drew them.
 */
defineOptions({ name: 'RemoteDeploymentBreakdownDonutTile' })

const props = defineProps({
  title: { type: String, required: true },
  /** MIcon name for the header chip; the #icon slot takes a CustomIcon instead. */
  icon: { type: String, default: '' },
  color: { type: String, default: 'var(--page-link-color)' },
  /** ExecutionStatus-keyed counts plus the server's `other` and `total` buckets. */
  statusData: { type: Object, default: () => ({}) },
  successRate: { type: [String, Number], default: 0 },
})

const { t, tc } = useI18n()

const rows = computed(() => summaryExecutionStatusPoints(props.statusData || {}))

const slices = computed(() => rows.value.map((row) => ({ value: row.y, color: row.color })))

const total = computed(() => props.statusData?.total || 0)
</script>
