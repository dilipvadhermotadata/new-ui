<template>
  <AnalyticsCard
    icon="layers"
    color="var(--page-link-color)"
    :title="t('patch_status_by_category')"
    title-size="md"
    head-spacing="lg"
  >
    <template v-if="categories.length">
      <div class="min-h-0 flex-1">
        <StackedStatusChart :categories="categories" :series="series" />
      </div>
      <div class="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        <span
          v-for="entry in series"
          :key="entry.key"
          class="inline-flex items-center gap-1.5 text-caption text-muted"
        >
          <FlotoDot :size="8" :bg="entry.color" />
          {{ entry.label }}
        </span>
      </div>
    </template>
    <div v-else class="text-body text-neutral-regular">{{ NO_VALUE }}</div>
  </AnalyticsCard>
</template>

<script setup>
import { computed } from 'vue'
import { patchCategoryOptions } from '@/modules/patch/helpers/options-map'
import { useI18n } from '@/composables/useI18n'
import { summaryExecutionStatusPoints } from '@/data/execution-status-points'
import { NO_VALUE } from '@components/overview/overview-helpers'
import AnalyticsCard from './analytics-card.vue'
import StackedStatusChart from './stacked-status-chart.vue'

defineOptions({ name: 'CategoryPatchStatus' })

const props = defineProps({
  categorySummary: { type: Object, default: () => ({}) },
  categories: { type: Array, default: () => [] },
})

const { t } = useI18n()

// Every category the payload carries becomes one stacked column, so the whole
// breakdown reads at once rather than one category at a time behind a picker.
const categories = computed(() => {
  const labels = new Map(patchCategoryOptions().map((o) => [o.key, o.text]))
  return (props.categories || []).map((key) => ({
    key,
    label: labels.get(key) || key,
    statusdata: props.categorySummary?.[key]?.statusdata || {},
  }))
})

const series = computed(() =>
  summaryExecutionStatusPoints().map((point) => ({
    key: point.key,
    label: point.name,
    color: point.color,
    data: categories.value.map((category) => category.statusdata[point.key] || 0),
  }))
)
</script>
