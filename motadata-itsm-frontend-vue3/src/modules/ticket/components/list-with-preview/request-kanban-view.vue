<template>
  <FormRulesProvider :module-name="moduleName">
    <KanbanView
      :module-name="moduleName"
      :search-title="searchTitle"
      :fetch-fn="getTicketsByStatusId"
      :update-fn="handleUpdate"
      :back-link="backLink"
      @viewChange="emit('viewChange', $event)"
    />
  </FormRulesProvider>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getTicketsByStatusIdApi } from '../../ticket-api'
import KanbanView from '@/components/kanban-view/kanban-view.vue'
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'

defineOptions({
  name: 'RequestKanbanView',
})

// Props
const props = defineProps({
  dashboardModuleName: { type: String, default: undefined },
  defaultQualifications: { type: Object, default: null },
  searchTitle: { type: String, default: null },
  backLink: { type: Object, default: undefined },
})

// Emits
const emit = defineEmits(['viewChange'])

// Route
const route = useRoute()

// Computed
const moduleName = computed(() => props.dashboardModuleName || route.params.ticketType)

// Methods
const getTicketsByStatusId = (statusId, qualifications, limit, offset, sortcolumn) => {
  // Match Vue 2 exactly - pass parameters in same order and format
  return getTicketsByStatusIdApi(
    statusId,
    moduleName.value,
    props.defaultQualifications || qualifications,
    limit,
    offset,
    sortcolumn
  )
}

const handleUpdate = (item) => {
  return Promise.resolve(item)
}
</script>
