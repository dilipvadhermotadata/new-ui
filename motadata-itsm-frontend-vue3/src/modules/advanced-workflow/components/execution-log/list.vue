<template>
  <div>
    <div v-if="!loading" class="flex h-100 flex-col flex-1">
      <FlotoCrudContainer
        ref="logListRef"
        as-table
        :fetch-fn="fetchWorkflowExecutionLog"
        sortable
        :columns="tableColumns"
      >
        <template #add-controls="{ refreshList }">
          <FlotoPageHeader :use-padding="false" :back-link="backRoute" use-divider>
            <template #title>
              {{ tc('workflow_execution_log') }}
            </template>
          </FlotoPageHeader>
          <MRow :gutter="0" class="mb-2">
            <MCol class="flex items-center">
              <div class="flex-1">
                <FlotoSearchBar
                  ref="searchBarRef"
                  :allow-keywords="false"
                  :allow-save-search="false"
                  :persist-criteria="false"
                  prevent-supported-api
                  :module-name="constants.WORKFLOW_EXECUTION_LOG"
                  @change="applyCriteria($event, refreshList)"
                />
              </div>
              <MTooltip>
                <template #trigger>
                  <MButton
                    id="refresh-btn"
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    class="mx-1"
                    :aria-label="t('refresh')"
                    @click="refreshList"
                  >
                    <MIcon name="sync" size="md" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
            </MCol>
          </MRow>
        </template>
        <template #name="{ item }">
          <td class="resource-link">
            <FlotoLink
              :to="
                getModuleRoute('advanced-workflow', 'execution-log-view', {
                  params: {
                    moduleName: route.params.moduleName,
                    id: route.params.id,
                    logId: item.id,
                  },
                })
              "
            >
              {{ item.name || '---' }}
            </FlotoLink>
          </td>
        </template>
        <template #endTime="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.endTime">
              {{ formatDateTime(item.endTime) }}
            </span>
            <span v-else>---</span>
          </td>
        </template>
        <template #executedBy="{ item }">
          <td class="text-ellipsis">
            <FlotoUserDrawer :user-id="item.executedBy" />
          </td>
        </template>
        <template #startTime="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.startTime">
              {{ formatDateTime(item.startTime) }}
            </span>
            <span v-else>---</span>
          </td>
        </template>
        <template #duration="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.duration">
              {{ formatDuration(item.duration) }}
            </span>
            <span v-else>---</span>
          </td>
        </template>
        <template #status="{ item }">
          <td>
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
          </td>
        </template>
        <template #targetName="{ item }">
          <td class="text-ellipsis">
            {{ item.targetName || '---' }}
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
    <FlotoTableSkeleton v-else />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@utils/color'
import { formatDateTime } from '@utils/date'
import { buildRelationalQualificationStructure } from '@data/qualification'
import CloneDeep from 'lodash/cloneDeep'
import { formatDuration } from '../../utils'
import { getWorkflowExecutionLogSearchbyQualApi, getWorkflowApi } from '../../advanced-workflow-api'

defineOptions({ name: 'WorkflowExecutionLog' })

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { theme } = usePreferenceComputed()

const workflow = ref({})
const loading = ref(true)
const searchCriterias = ref({ quals: [] })
const logListRef = ref(null)
const searchBarRef = ref(null)

const tableColumns = [
  { name: t('execution_id'), key: 'name', sortable: true },
  { name: t('start_time'), key: 'startTime' },
  { name: t('executed_by'), key: 'executedBy' },
  { name: t('end_time'), key: 'endTime' },
  { name: t('duration'), key: 'duration' },
  { name: t('version'), key: 'workflowVersion' },
  { name: t('status'), key: 'status' },
  { name: t('source'), key: 'targetName' },
]

const backRoute = computed(() => {
  if (route.params.moduleName === constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: workflow.value.parentId },
    })
  }
  return getModuleRoute('advanced-workflow', '')
})

const executionResults = computed(() => ({
  running: {
    style: getTagStyleFromColor(colors['primary-alt'], theme.value),
    label: t('running'),
  },
  partial_completed: {
    style: getTagStyleFromColor(colors['success-partial'], theme.value),
    label: t('partial_completed'),
  },
  initiated: {
    style: getTagStyleFromColor(colors['warning-light'], theme.value),
    label: t('initiated'),
  },
  completed: {
    style: getTagStyleFromColor(colors.success, theme.value),
    label: t('completed'),
  },
  cancelled: {
    style: getTagStyleFromColor(colors['neutral-regular'], theme.value),
    label: t('cancelled'),
  },
  failed: {
    style: getTagStyleFromColor(colors.error, theme.value),
    label: t('failed'),
  },
}))

// created() logic
fetchWorkflow()

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function fetchWorkflow() {
  getWorkflowApi(route.params.moduleName, route.params.id).then(
    (wf) => {
      workflow.value = { ...wf }
      loading.value = false
    },
    () => router.replace({ name: '404' })
  )
}

function fetchWorkflowExecutionLog(limit, offset, sort) {
  const searchCriteriasClone = CloneDeep(searchCriterias.value)

  const q1 = buildRelationalQualificationStructure(
    'workflowUuid',
    'equal',
    workflow.value.uuid,
    'string',
    'db'
  )

  searchCriteriasClone.quals.push(q1)

  return getWorkflowExecutionLogSearchbyQualApi(
    route.params.moduleName,
    searchCriteriasClone,
    limit,
    offset,
    sort
  )
}
</script>
