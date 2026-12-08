<template>
  <!-- No horizontal padding: the shell's tab-content gutter already inserts it. -->
  <FlotoScrollView class="h-full py-1" suppress-x>
    <!-- ═══ Change Schedule ═══ -->
    <DetailSection
      icon="calendar"
      :title="t('module_schedule', { module: tc(moduleName) })"
      :subtitle="t('change_activity_subtitle')"
    >
      <a
        v-if="resource.changeScheduleDetected"
        target="_blank"
        :href="scheduleConflictHref"
        class="block"
      >
        <MAlert :closable="false" class="mb-3" banner type="warning">
          {{ t('change_schedule_conflict_message') }}
        </MAlert>
      </a>

      <DetailFieldGrid>
        <FlotoFormItem
          id="start-date-picker"
          :label="t('start_date')"
          :model-value="startDate"
          :rules="dateRules('startDate')"
        >
          <FlotoDatePicker
            :allow-clear="false"
            :disabled="disabled || singleFieldRulesStateFn('startDate').disable"
            :model-value="startDate"
            :max-date="endDate"
            :placeholder="t('select')"
            @change="updateResource({ startDate: $event ? $event : 0 })"
          />
        </FlotoFormItem>
        <FlotoFormItem
          id="end-date-picker"
          :label="t('end_date')"
          :model-value="endDate"
          :rules="dateRules('endDate')"
        >
          <FlotoDatePicker
            :allow-clear="false"
            :disabled="disabled || singleFieldRulesStateFn('endDate').disable"
            :model-value="endDate"
            :min-date="startDate"
            :placeholder="t('select')"
            :disabled-time="disabledEndTime"
            @change="updateResource({ endDate: $event ? $event : 0 })"
          />
        </FlotoFormItem>
      </DetailFieldGrid>

      <!-- Half width, left column: the reference puts Impact in a two-column
           grid with an empty right cell, not full-bleed across the pane. -->
      <FlotoContentLoader :loading="loading">
        <DetailFieldGrid v-if="!loading" class="cat-grid mt-4">
          <WorkDetail
            v-if="!hiddenWork('impact')"
            v-model="work.impact"
            :disabled="disabledWork('impact')"
            prop-key="impact"
            class="!m-0 min-w-0"
            :parent-id="resource.id"
            :module-name="moduleName"
          >
            <template v-slot:title>{{ t('impact') }}</template>
          </WorkDetail>
        </DetailFieldGrid>
      </FlotoContentLoader>
    </DetailSection>

    <MDivider class="!my-8" />

    <!-- ═══ Rollout Plan ═══ -->
    <DetailSection
      icon="clipboard-list-check"
      :title="tc('rolloutplan')"
      :subtitle="t('change_activity_plan_subtitle', { module: tc(moduleName) })"
    >
      <h5 class="detail-title m-0 mb-2">{{ tc('rolloutplan') }}</h5>
      <DetailFieldGrid>
        <FlotoFormItem id="rollout-start-date-picker" :label="t('start_date')">
          <FlotoDatePicker
            :disabled="disabled"
            :allow-clear="false"
            :model-value="rollOutDateStartTime"
            :min-date="startDate"
            :max-date="endDate"
            :placeholder="t('select')"
            :disabled-time="disabledRolloutTime"
            @change="updateResource({ rollOutDateStartTime: $event ? $event : 0 })"
          />
        </FlotoFormItem>
        <FlotoFormItem id="rollout-end-date-picker" :label="t('end_date')">
          <FlotoDatePicker
            :disabled="disabled"
            :allow-clear="false"
            :model-value="rollOutDateEndTime"
            :min-date="rollOutDateStartTime || startDate"
            :max-date="endDate"
            :placeholder="t('select')"
            :disabled-time="disabledRolloutEndTime"
            @change="updateResource({ rollOutDateEndTime: $event ? $event : 0 })"
          />
        </FlotoFormItem>
      </DetailFieldGrid>

      <FlotoContentLoader :loading="loading">
        <template v-if="!loading">
          <DetailFieldGrid class="cat-grid mt-5">
            <WorkDetail
              v-if="!hiddenWork('rolloutPlan')"
              v-model="work.rolloutPlan"
              :disabled="disabledWork('rolloutPlan')"
              prop-key="rolloutPlan"
              class="!m-0 min-w-0"
              :parent-id="resource.id"
              :module-name="moduleName"
            >
              <template v-slot:title>{{ tc('rolloutplan') }}</template>
            </WorkDetail>
            <WorkDetail
              v-if="!hiddenWork('backoutPlan')"
              v-model="work.backoutPlan"
              :disabled="disabledWork('backoutPlan')"
              prop-key="backoutPlan"
              class="!m-0 min-w-0"
              :parent-id="resource.id"
              :module-name="moduleName"
            >
              <template v-slot:title>{{ t('backoutplan') }}</template>
            </WorkDetail>
          </DetailFieldGrid>
          <DetailFieldGrid v-if="moduleName === Constants.RELEASE" class="cat-grid mt-5">
            <WorkDetail
              v-model="work.buildPlan"
              :disabled="disabledWork('buildPlan')"
              prop-key="buildPlan"
              class="!m-0 min-w-0"
              :parent-id="resource.id"
              :module-name="moduleName"
            >
              <template v-slot:title>{{ t('buildplan') }}</template>
            </WorkDetail>
            <WorkDetail
              v-model="work.testPlan"
              :disabled="disabledWork('testPlan')"
              prop-key="testPlan"
              class="!m-0 min-w-0"
              :parent-id="resource.id"
              :module-name="moduleName"
            >
              <template v-slot:title>{{ t('testplan') }}</template>
            </WorkDetail>
          </DetailFieldGrid>
        </template>
      </FlotoContentLoader>

      <template v-if="rollOutDateStartTime && rollOutDateEndTime">
        <MDivider class="!my-8" />
        <ChangeDownTimes
          :key="`${rollOutDateStartTime}${rollOutDateEndTime}`"
          :resource="resource"
          :disabled="disabled"
          :down-time-schedule="resource.downTimeSchedule"
          @change="updateResource({ downTimeSchedule: $event })"
        />
      </template>
    </DetailSection>
  </FlotoScrollView>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTicketWork } from '@/modules/ticket/composables/useTicketWork'
import { stageConstants } from '@/utils/status'
import WorkDetail from './work-detail.vue'
import DetailSection from './detail/detail-section.vue'
import ChangeDownTimes from './change-down-times/change-down-times.vue'
import DetailFieldGrid from '@/components/detail-card/detail-field-grid.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'ChangeActivityTab' })

const props = defineProps({
  disabled: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  updateApi: { type: Function, default: undefined },
  moduleName: { type: String, required: true },
  changeStage: { type: String, default: undefined },
  singleFieldRulesStateFn: {
    type: Function,
    default: () => ({}),
  },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModulesStore()
const router = useRouter()

// Shared with the sidebar's Change/Release Calendar — one fetch, and a save here
// updates the calendar's event descriptions without a refetch.
const { work, loading } = useTicketWork(
  computed(() => props.moduleName),
  computed(() => props.resource.id)
)
const startDate = ref(props.resource.startDate)
const endDate = ref(props.resource.endDate)
const rollOutDateStartTime = ref(props.resource.rollOutDateStartTime)
const rollOutDateEndTime = ref(props.resource.rollOutDateEndTime)

const scheduleConflictHref = computed(() => {
  return router.resolve(
    getModuleRoute('ticket', 'change-schedule-conflict', {
      query: {
        startDate: startDate.value,
        endDate: endDate.value,
      },
      params: {
        ticketType: props.moduleName,
      },
    })
  ).href
})

watch(
  () => props.resource.startDate,
  (newValue) => {
    if (newValue) {
      startDate.value = newValue
    }
  }
)

watch(
  () => props.resource.endDate,
  (newValue) => {
    if (newValue) {
      endDate.value = newValue
    }
  }
)

watch(
  () => props.resource.rollOutDateStartTime,
  (newValue) => {
    if (newValue) {
      rollOutDateStartTime.value = newValue
    }
  }
)

watch(
  () => props.resource.rollOutDateEndTime,
  (newValue) => {
    if (newValue) {
      rollOutDateEndTime.value = newValue
    }
  }
)

const updateResource = (change) => {
  return props.updateApi({ id: props.resource.id, ...change })
}

const disabledEndTime = computed(() => {
  return (date) => {
    if (startDate.value) {
      return date < startDate.value
    }
    return false
  }
})

// min-date/max-date only gate the calendar day; on the boundary days the time picker
// stays open, so rollout times must be clamped to the change schedule window explicitly.
const disabledRolloutTime = computed(() => {
  return (date) => {
    if (startDate.value && date < startDate.value) {
      return true
    }
    if (endDate.value && date > endDate.value) {
      return true
    }
    return false
  }
})

// rollout end must not precede rollout start, on top of the schedule window clamp.
const disabledRolloutEndTime = computed(() => {
  return (date) => {
    const lowerBound = rollOutDateStartTime.value || startDate.value
    if (lowerBound && date < lowerBound) {
      return true
    }
    if (endDate.value && date > endDate.value) {
      return true
    }
    return false
  }
})

// FlotoFormItem derives its asterisk from `rules` alone — it has no standalone
// `required` prop — so a Mandate rule registers a real vee-validate `required`.
// That only stays asterisk-only while both pickers keep `:allow-clear="false"`;
// allowing a clear writes 0, which `required` rejects on submit.
const dateRules = (key) => ((props.singleFieldRulesStateFn(key) || {}).mandatory ? 'required' : '')

const hiddenWork = (work) => !!(props.singleFieldRulesStateFn(work) || {}).hide

const disabledWork = (work) => {
  if (props.disabled) {
    if (props.moduleName === Constants.RELEASE) {
      if (props.changeStage === stageConstants.TESTING && work === 'testPlan') {
        return false
      }
      if (props.changeStage === stageConstants.BUILD && work === 'buildPlan') {
        return false
      }
    }
    return props.disabled || (props.singleFieldRulesStateFn(work) || {}).disable
  }
  if (props.moduleName === Constants.RELEASE) {
    if (props.changeStage === stageConstants.DEPLOYMENT) {
      return true
    }
    if ([stageConstants.BUILD, stageConstants.TESTING].indexOf(props.changeStage) === -1) {
      return false
    }
    return true
  }
  return props.disabled || (props.singleFieldRulesStateFn(work) || {}).disable
}
</script>

<style scoped>
:deep(.mx-icon-calendar) {
  font-size: var(--text-sm);
  color: var(--neutral-regular);
}

/* On a narrow detail pane the work-detail cards (Impact, rollout / backout /
   build / test plan) stack rather than crush. The date grids above deliberately
   keep their two columns at every width — a date control is narrow enough to
   stay readable, and stacking them only makes the schedule taller.
   Measured against the content column (dv2-content, declared on
   .detail-v2-tab-content), not the whole body — the body includes the sidebar,
   so a split panel holding ~490px of content still measured ~850px and never
   reached the breakpoint. */
@container dv2-content (max-width: 720px) {
  .cat-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}
</style>
