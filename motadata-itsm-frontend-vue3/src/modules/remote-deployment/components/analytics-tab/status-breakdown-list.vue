<template>
  <div>
    <!-- Proportion bar: the counts alone don't show how the four states split. -->
    <div v-if="total > 0" class="mb-3 flex h-1.5 gap-px overflow-hidden rounded-full">
      <span
        v-for="row in rows"
        :key="row.key"
        :style="{ flexGrow: row.count, backgroundColor: row.color }"
      />
    </div>

    <div class="flex flex-col gap-1.5">
      <div
        v-for="row in rows"
        :key="row.key"
        class="flex items-center justify-between rounded bg-subtle px-3 py-2"
        :class="{ 'cursor-pointer': row.interactive }"
        :role="row.interactive ? 'button' : undefined"
        :tabindex="row.interactive ? 0 : undefined"
        @click="openOther(row)"
        @keydown.enter="openOther(row)"
        @keydown.space.prevent="openOther(row)"
      >
        <span class="inline-flex items-center gap-2 text-body text-muted">
          <FlotoDot :size="8" :bg="row.color" />
          {{ row.label }}
        </span>
        <span class="text-body font-semibold tabular-nums" :style="{ color: row.color }">
          {{ row.count }}
        </span>
      </div>
    </div>

    <div class="mt-3 flex items-center justify-between border-t border-line pt-3">
      <span class="text-body font-medium text-detail">{{ totalLabel }}</span>
      <span class="text-title font-bold tabular-nums text-detail">{{ total }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { summaryExecutionStatusPoints } from '@/data/execution-status-points'

defineOptions({ name: 'RemoteDeploymentStatusBreakdownList' })

const props = defineProps({
  /** ExecutionStatus-keyed counts plus the server's `other` and `total` buckets. */
  statusData: { type: Object, default: () => ({}) },
  totalLabel: { type: String, required: true },
})

const emit = defineEmits(['open-other'])

const rows = computed(() =>
  summaryExecutionStatusPoints(props.statusData || {}).map((point) => ({
    key: point.key,
    label: point.name,
    color: point.color,
    count: point.y,
    // Only "Other" opens anything — the rest are plain counters.
    interactive: point.key === 'other',
  }))
)

const openOther = (row) => {
  if (row.interactive) emit('open-other')
}

const total = computed(() => props.statusData?.total || 0)
</script>
