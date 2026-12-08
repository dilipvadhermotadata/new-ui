<template>
  <FlotoContentLoader :loading="loading">
    <!-- Header start -->
    <div
      class="flex items-start px-2 py-3 border-b border-neutral-light"
      style="border-bottom-style: solid"
    >
      <FlotoBackButton
        id="back-btn"
        :to="getModuleRoute('advanced-workflow', 'execution-log')"
        style="margin-top: 2px"
        class="text-neutral-light mr-2"
      />
      <span class="font-semibold text-base">
        {{ executionLogDetail.name || '---' }}
      </span>
    </div>
    <!-- Header end -->

    <!-- Primary details start -->
    <div
      class="flex items-center px-2 py-3 border-b border-neutral-light w-full"
      style="border-bottom-style: solid"
    >
      <FlotoFormItemReadOnly :label="t('start_time')" class="px-2 w-1/4">
        <span v-if="executionLogDetail.startTime">
          {{ formatDateTime(executionLogDetail.startTime) }}
        </span>
        <span v-else>---</span>
      </FlotoFormItemReadOnly>
      <FlotoFormItemReadOnly :label="t('end_time')" class="px-2 w-1/4">
        <span v-if="executionLogDetail.endTime">
          {{ formatDateTime(executionLogDetail.endTime) }}
        </span>
        <span v-else>---</span>
      </FlotoFormItemReadOnly>
      <FlotoFormItemReadOnly :label="t('duration')" class="px-2 w-1/4">
        <span v-if="executionLogDetail.duration">
          {{ formatDuration(executionLogDetail.duration) }}
        </span>
        <span v-else>---</span>
      </FlotoFormItemReadOnly>
      <FlotoFormItemReadOnly :label="tc('status')" class="px-2 w-1/4">
        <MTag
          v-if="executionLogDetail.status"
          :closable="false"
          :style="(executionResults[executionLogDetail.status] || {}).style"
          style="padding-block: 2px"
          class="px-2"
        >
          {{ (executionResults[executionLogDetail.status] || {}).label }}
        </MTag>
        <span v-else>---</span>
      </FlotoFormItemReadOnly>
    </div>
    <!-- Primary details end -->

    <!-- Execution timeline start -->
    <div class="p-3 border-b border-neutral-light w-full">
      <span class="font-semibold text-sm text-primary mb-3 block">
        {{ __t('execution_timeline') }}
      </span>
      <MCollapse :bordered="false" class="collapse-menu">
        <MCollapsePanel
          v-for="item in executionLogDetail.list"
          :key="item.id"
          class="border rounded border-solid border-neutral-lighter my-2 w-full"
        >
          <template #header>
            <div class="flex items-center justify-between">
              <div class="text-xs flex flex-col">
                <span>{{ item.nodeName }}</span>
                <span class="text-neutral-darker">{{ item.nodeType }}</span>
              </div>
              <div class="flex">
                <div style="min-width: 230px" class="mx-2 flex items-center">
                  <span class="text-neutral-darker">{{ t('start_time') }}</span
                  >:
                  <span v-if="item.startTime" class="mx-1">{{
                    formatDateTime(item.startTime)
                  }}</span>
                  <span v-else class="mx-1">---</span>
                </div>
                <div style="min-width: 230px" class="mx-2 flex items-center">
                  <span class="text-neutral-darker">{{ t('end_time') }}</span
                  >:
                  <span v-if="item.endTime" class="mx-1">{{ formatDateTime(item.endTime) }}</span>
                  <span v-else class="mx-1">---</span>
                </div>
                <div style="min-width: 85px" class="mx-2 flex items-center">
                  <MIcon name="clock" class="text-primary" size="lg" />
                  <span class="mx-1">{{ formatDuration(item.duration) }}</span>
                </div>
                <div style="min-width: 90px" class="ml-3 flex items-center mr-6">
                  <MTag
                    v-if="item.status"
                    :closable="false"
                    :style="(executionResults[item.status] || {}).style"
                    style="padding-block: 2px"
                    class="px-2"
                  >
                    {{ (executionResults[item.status] || {}).label }}
                  </MTag>
                  <span v-else>---</span>
                </div>
              </div>
            </div>
          </template>
          <div>
            <ExecutionLogViewInputOutputData :item="item" />

            <ExecutionLogRecursive
              v-if="item.nodeType === 'loop' || item.executionHistoryType === 'iteration'"
              :parent-item="item"
              :workflow-instance-id="route.params.logId"
              :execution-results="executionResults"
              :format-duration="formatDuration"
              :level="0"
            />
          </div>
        </MCollapsePanel>
      </MCollapse>
    </div>
    <!-- Execution timeline end -->
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@utils/color'
import { formatDateTime } from '@utils/date'
import { formatDuration } from '../../utils'
import ExecutionLogViewInputOutputData from './view-input-output-data.vue'
import ExecutionLogRecursive from './execution-log-recursive.vue'
import {
  getWorkflowExecutionLogDetailApi,
  getWorkflowExecutionLogById,
} from '../../advanced-workflow-api'

defineOptions({ name: 'ExecutionLogView' })

const route = useRoute()
const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { theme } = usePreferenceComputed()

const loading = ref(true)
const executionLogDetail = ref({})

const executionResults = computed(() => ({
  waiting: {
    style: getTagStyleFromColor(colors['neutral-lighter'], theme.value),
    label: t('waiting'),
  },
  initiated: {
    style: getTagStyleFromColor(colors['warning-light'], theme.value),
    label: t('initiated'),
  },
  partial_completed: {
    style: getTagStyleFromColor(colors['success-partial'], theme.value),
    label: t('partial_completed'),
  },
  completed: {
    style: getTagStyleFromColor(colors.success, theme.value),
    label: t('completed'),
  },
  in_progress: {
    style: getTagStyleFromColor(colors.primary, theme.value),
    label: t('in_progress'),
  },
  failed: {
    style: getTagStyleFromColor(colors.error, theme.value),
    label: t('failed'),
  },
  skipped: {
    style: getTagStyleFromColor(colors['neutral-light'], theme.value),
    label: t('skipped'),
  },
  running: {
    style: getTagStyleFromColor(colors['primary-alt'], theme.value),
    label: t('running'),
  },
  cancelled: {
    style: getTagStyleFromColor(colors['neutral-regular'], theme.value),
    label: t('cancelled'),
  },
}))

// created() logic
getWorkExecutionLogDetail()

function getWorkExecutionLogDetail() {
  getWorkflowExecutionLogById(route.params.moduleName, route.params.logId)
    .then((log) => {
      getWorkflowExecutionLogDetailApi({
        id: route.params.logId,
        onlyParentNode: true,
      }).then((res) => {
        executionLogDetail.value = {
          ...log,
          list: res.items,
        }
      })
    })
    .finally(() => {
      loading.value = false
    })
}
</script>
