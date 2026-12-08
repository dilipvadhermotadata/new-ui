<template>
  <div v-if="shouldShowRecursive" class="execution-log-recursive">
    <FlotoContentLoader :loading="loading">
      <MCollapse :bordered="false" class="nested-collapse">
        <MCollapsePanel
          v-for="item in childItems"
          :key="item.id"
          class="border rounded border-solid border-neutral-lighter w-full nested-panel"
          @change="handlePanelChange(item, $event)"
        >
          <template #header>
            <div class="flex items-center justify-between">
              <div class="text-xs flex flex-col">
                <span>{{ item.nodeName || 'Unknown Node' }}</span>
                <span class="text-neutral-darker">{{ getNodeTypeDisplay(item) }}</span>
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
                  <span class="mx-1">{{
                    formatDuration(item.duration || item.executionDuration)
                  }}</span>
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

          <div class="nested-content">
            <ExecutionLogViewInputOutputData :item="item" />

            <ExecutionLogRecursive
              :parent-item="item"
              :workflow-instance-id="workflowInstanceId"
              :execution-results="executionResults"
              :format-duration="formatDuration"
              :level="level + 1"
            />
          </div>
        </MCollapsePanel>
      </MCollapse>
    </FlotoContentLoader>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { formatDateTime } from '@utils/date'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { getWorkflowExecutionLogDetailApi } from '../../advanced-workflow-api'
import ExecutionLogViewInputOutputData from './view-input-output-data.vue'
import ExecutionLogRecursive from './execution-log-recursive.vue'

defineOptions({ name: 'ExecutionLogRecursive' })

const props = defineProps({
  parentItem: {
    type: Object,
    required: true,
  },
  workflowInstanceId: {
    type: [String, Number],
    required: true,
  },
  executionResults: {
    type: Object,
    required: true,
  },
  formatDuration: {
    type: Function,
    required: true,
  },
  level: {
    type: Number,
    default: 0,
  },
})

const { t } = useI18n()

const loading = ref(false)
const childItems = ref([])
const loadedPanels = ref(new Set())

const shouldShowRecursive = computed(() => {
  if (!props.parentItem) return false
  if (props.parentItem.nodeType === 'loop') return true
  if (props.parentItem.executionHistoryType === 'iteration') return true
  return false
})

onMounted(() => {
  if (shouldShowRecursive.value) {
    loading.value = true
    loadChildItems().finally(() => {
      loading.value = false
    })
  }
})

function getNodeTypeDisplay(item) {
  if (!item) return 'Unknown'
  if (item.executionHistoryType === 'iteration') {
    return `Iteration ${item.currentIteration || 0}`
  }
  return item.nodeType || item.executionHistoryType || 'Unknown'
}

async function handlePanelChange(item, isOpen) {
  if (!isOpen || loadedPanels.value.has(item.id)) return

  loading.value = true
  try {
    await loadChildItems()
    loadedPanels.value.add(item.id)
  } finally {
    loading.value = false
  }
}

async function loadChildItems() {
  try {
    const qualifications = buildQualifications()
    const response = await getWorkflowExecutionLogDetailApi(qualifications)
    childItems.value = response.items || []
  } catch (error) {
    console.error('Error loading child items:', error)
  }
}

function buildQualifications() {
  const quals = []

  quals.push(
    buildRelationalQualificationStructure(
      'workflowInstanceId',
      'equal',
      Number(props.workflowInstanceId),
      'long',
      'db'
    )
  )

  if (
    props.parentItem.nodeType === 'loop' ||
    props.parentItem.executionHistoryType === 'iteration'
  ) {
    quals.push(
      buildRelationalQualificationStructure(
        'parentHistoryId',
        'equal',
        props.parentItem.id,
        'long',
        'db'
      )
    )
  }

  return { quals }
}
</script>

<style lang="less" scoped>
.execution-log-recursive {
  margin-block: 0.5rem;
  margin-left: 0.25rem;
  border-left: 2px solid var(--border-color);

  border-radius: 0.25rem;
  padding-left: 0.75rem;

  .nested-collapse {
    > div {
      position: relative;
    }

    > div::before {
      position: absolute;
      top: 26px;
      left: -12px;
      width: 12px;
      height: 2px;
      content: '';
      background-color: var(--border-color);
    }
  }
}

.nested-collapse {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;

  .nested-panel {
    margin-left: 0;
    border-radius: 8px !important;

    :deep(.ant-collapse-header) {
      border-radius: 8px 8px 0 0 !important;
    }

    :deep(.ant-collapse-content) {
      border-radius: 0 0 8px 8px !important;
    }

    &:not(.ant-collapse-item-active) {
      :deep(.ant-collapse-header) {
        border-radius: 8px !important;
      }
    }
  }
}

.nested-content {
  padding-top: 0.5rem;
}
</style>
