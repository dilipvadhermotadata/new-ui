<template>
  <div class="flex flex-1 justify-start kanban-view min-h-0">
    <div class="flex-1 flex min-h-0 h-full overflow-x-auto">
      <div
        v-for="(column, index) in columns"
        :key="column.title"
        class="px-2 py-2 column rounded mx-1 flex flex-col flex-1 min-h-0"
        :class="{ 'ml-0': index === 0, 'mr-0': columns.length === index + 1 }"
      >
        <small class="flex items-center mb-2">
          <div class="flex items-center mr-1">
            <FlotoDot v-if="column.color" :bg="column.color" />
          </div>
          <small class="text-ellipsis">{{ column.text }}</small>
          <small class="flex flex-1 mx-1 justify-between">
            <div class="flex items-center">
              <span
                v-if="totalItemsData[column.key]"
                class="px-1 bg-primary rounded"
                :style="currentStyle"
              >
                {{ totalItemsData[column.key] }}
              </span>
            </div>
            <MTooltip>
              <template #trigger>
                <MButton
                  class="small-icon-button"
                  variant="transparent"
                  @click="refreshColumn(column.key)"
                >
                  <MIcon name="sync" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
          </small>
        </small>
        <FlotoScrollView :key="`scroll-${statusUpdateCounts[column.key] || 1}`">
          <KanbanColumn
            :key="statusUpdateCounts[column.key] || 1"
            :module-name="moduleName"
            :column-key="column.key"
            :fetch-fn="(limit, offset) => getColumnItems(column.key, limit, offset)"
            :update-fn="updateFn"
            @start-dragging="emit('start-dragging')"
            @stop-dragging="emit('stop-dragging')"
            @total-items="countTotalItems"
            @refresh-column="refreshColumn"
          />
        </FlotoScrollView>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import KanbanColumn from './kanban-column.vue'
import { getTagStyleFromColor } from '@/utils/color'
import Constants from '@constants'
// No need to import Floto components - they are globally registered
// No need to import M components - they are from UI library

const props = defineProps({
  moduleName: { type: String, required: true },
  fetchFn: { type: Function, required: true },
  updateFn: { type: Function, required: true },
})

const emit = defineEmits(['start-dragging', 'stop-dragging'])

const { t } = useI18n()
const statusComputed = useStatusComputed()
const preferenceComputed = usePreferenceComputed()

const totalItemsData = ref({})
const statusUpdateCounts = ref({})

const columns = computed(() => {
  // Use status computed from Pinia helpers
  let statuses = statusComputed[`${props.moduleName}Status`]?.value || []

  // Filter out archived statuses
  statuses = statuses.filter((i) => !i.archived)

  if (props.moduleName === Constants.TASK) {
    statuses = statuses.filter((s) => (s.systemName || '').toLowerCase() !== 'cancelled')
  }

  const kanbanColumns = preferenceComputed.defaultKanbanStatusColumns.value(props.moduleName)
  if ((kanbanColumns || []).length) {
    return statuses.filter((status) => {
      return kanbanColumns.indexOf(status.key) >= 0
    })
  }

  return statuses
})

const currentStyle = computed(() => {
  const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--primary')
  return getTagStyleFromColor(primaryColor, preferenceComputed.theme.value)
})

const getColumnItems = (columnKey, limit, offset) => {
  return props.fetchFn(columnKey, limit, offset)
}

const countTotalItems = (event) => {
  totalItemsData.value = {
    ...totalItemsData.value,
    ...event,
  }
}

const refreshColumn = (statusId) => {
  statusUpdateCounts.value = {
    ...statusUpdateCounts.value,
    ...(statusUpdateCounts.value[statusId]
      ? {
          [statusId]: statusUpdateCounts.value[statusId] + 1,
        }
      : { [statusId]: 2 }),
  }
}
</script>

<style lang="less" scoped>
.kanban-view {
  .column {
    width: 420px;
    min-width: 420px;
    background-color: var(--background-color);
    // border: 1px solid var(--border-color);
  }

  .small-icon-button {
    padding: 2px;
    font-size: 12px;
    height: auto;
    width: auto;
    line-height: 1;
    min-height: auto;
    border: none;
    background: transparent;

    &:hover {
      background: transparent;
    }
  }
}
</style>
