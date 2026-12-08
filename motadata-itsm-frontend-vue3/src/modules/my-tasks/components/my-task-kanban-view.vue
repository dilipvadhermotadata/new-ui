<template>
  <KanbanView
    :module-name="moduleName"
    :search-title="searchTitle"
    :fetch-fn="getTasksByStatusId"
    :update-fn="handleUpdate"
    :back-link="backLink"
    @viewChange="emit('viewChange', $event)"
  >
  </KanbanView>
</template>

<script setup>
import { computed } from 'vue'
import { getMyTasksByStatusIdsApi } from '../my-tasks-api'
import KanbanView from '@/components/kanban-view/kanban-view.vue'
import Constants from '@constants'

defineOptions({ name: 'TaskKanbanView' })

// Props
const props = defineProps({
  dashboardModuleName: { type: String, default: undefined },
  defaultQualifications: { type: Object, default: null },
  searchTitle: { type: String, default: null },
  backLink: { type: Object, default: undefined },
})

// Emits
const emit = defineEmits(['viewChange'])

// Computed properties
const moduleName = computed(() => Constants.TASK)

// Methods
const getTasksByStatusId = (statusId, qualifications, limit, offset, sortcolumn) => {
  return getMyTasksByStatusIdsApi(
    statusId,
    props.defaultQualifications || qualifications,
    limit,
    offset,
    sortcolumn
  )
}

const handleUpdate = (item) => {
  return Promise.resolve(item)
  // return getMyTaskupdateApi(item)
}
</script>
