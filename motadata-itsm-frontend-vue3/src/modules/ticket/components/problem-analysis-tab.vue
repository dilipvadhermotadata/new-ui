<template>
  <!-- No horizontal padding: the shell's tab-content gutter already inserts it. -->
  <FlotoScrollView class="h-full pt-1 pb-6" suppress-x>
    <!-- ═══ Analysis ═══ -->
    <DetailSection
      icon="lucide-stethoscope"
      :title="t('analysis')"
      :subtitle="t('problem_analysis_subtitle', { module: tc('problem') })"
    >
      <FlotoContentLoader :loading="loading">
        <div v-if="!loading" class="pa-grid grid grid-cols-2 gap-x-5">
          <WorkDetail
            v-for="unit in WORK_UNITS"
            :key="unit.key"
            v-model="work[unit.key]"
            :disabled="disabledWork(unit.key)"
            :prop-key="unit.key"
            :parent-id="resource.id"
            :module-name="constants.PROBLEM"
          >
            <template #title>{{ unit.label }}</template>
          </WorkDetail>
        </div>
      </FlotoContentLoader>
    </DetailSection>
  </FlotoScrollView>
</template>

<script setup>
import { computed } from 'vue'
import { useTicketWork } from '@/modules/ticket/composables/useTicketWork'
import WorkDetail from './work-detail.vue'
import DetailSection from './detail/detail-section.vue'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ProblemAnalysisTab' })

const { t, tc } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
})

// Reference order, filled row-major into a two-column grid:
// Root Cause | Symptoms
// Impact     | Work Around
const WORK_UNITS = computed(() => [
  { key: 'rootCause', label: t('rootcause') },
  { key: 'symptomps', label: t('symptomps') },
  { key: 'impact', label: t('impact') },
  { key: 'workaround', label: t('workaround') },
])

const { work, loading } = useTicketWork(
  constants.PROBLEM,
  computed(() => props.resource.id)
)

function disabledWork(key) {
  return props.disabled || Boolean((props.singleFieldRulesStateFn(key) || {}).disable)
}
</script>

<style scoped>
/* Two-up work cards; WorkDetail carries its own bottom margin, so only the
   column gap is set here. */
/* On a narrow detail pane the two-up grid stacks rather than crush. Measured
   against the content column (dv2-content), not the whole body — the body
   includes the sidebar, so a split panel never reached the breakpoint. */
@container dv2-content (max-width: 720px) {
  .pa-grid {
    grid-template-columns: 1fr;
  }
}
</style>
