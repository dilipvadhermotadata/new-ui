<template>
  <div
    v-if="isLoading"
    class="w-full flex-1 min-h-full flex flex-col"
    :class="classes"
    v-bind="attrs"
  >
    <slot name="waiting">
      <FlotoDetailSkeleton v-if="skeleton === 'detail'" />
      <FlotoDetailV2Skeleton v-else-if="skeleton === 'detail-v2'" v-bind="skeletonProps" />
      <FlotoTableSkeleton v-else-if="skeleton === 'table'" />
      <FlotoChartSkeleton v-else-if="skeleton === 'chart'" />
      <FlotoKpiSkeleton v-else-if="skeleton === 'kpi'" />
      <FlotoAiSkeleton v-else-if="skeleton === 'ai'" />
      <FlotoFormSkeleton v-else-if="skeleton === 'form'" />
      <FlotoListSkeleton v-else-if="skeleton === 'list'" />
      <FlotoProfileFormSkeleton v-else-if="skeleton === 'profile-form'" />
      <FlotoCardSkeleton v-else-if="skeleton === 'card'" />
      <FlotoOverviewSkeleton v-else-if="skeleton === 'overview'" />
      <!-- Stacked full-width cards (a list of cards) rather than the default
           3-column grid — for vertical card lists like the task/relation lists. -->
      <FlotoCardSkeleton v-else-if="skeleton === 'card-list'" :col-size="12" :card-count="4" />
      <FlotoAuditSkeleton v-else-if="skeleton === 'audit'" />
      <FlotoWorkflowSkeleton v-else-if="skeleton === 'workflow'" />
      <FlotoGraphSkeleton v-else-if="skeleton === 'graph'" />
      <FlotoAdminShellSkeleton v-else-if="skeleton === 'admin-shell'" />
      <FlotoDefaultSkeleton v-else />
    </slot>
  </div>
  <div
    v-else
    class="w-full flex-1 min-h-full flex flex-col content-fade-in"
    :class="classes"
    v-bind="attrs"
  >
    <slot />
  </div>
</template>

<script setup>
import { ref, watch, computed, useAttrs } from 'vue'
import { useLoadingStore } from '@/state/loading/module'
import { generateId } from '@utils/id'

defineOptions({
  name: 'FlotoContentLoader',
})

const props = defineProps({
  loading: { type: Boolean, required: true },
  height: { type: Number, default: 300 },
  width: {
    type: [Number, String],
    default: () => '100%',
  },
  classes: { type: String, default: '' },
  skeleton: { type: String, default: undefined },
  // Declared, not left to attrs: attrs land on the wrapper div and never reach the skeleton.
  skeletonProps: { type: Object, default: () => ({}) },
})

const uniqueName = ref(generateId())
const loader = useLoadingStore()
const attrs = useAttrs()

watch(
  () => props.loading,
  (newValue) => {
    if (newValue) {
      loader.start(uniqueName.value)
    } else {
      loader.end(uniqueName.value)
    }
  },
  { immediate: true }
)

const isLoading = computed(() => loader.isLoading(uniqueName.value))
</script>
