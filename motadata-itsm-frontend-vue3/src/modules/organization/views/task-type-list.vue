<template>
  <AdminPage :remove-scroll="true">
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainer"
          :fetch-fn="fetchTaskTypes"
          :per-page="10000"
          :scrollable="false"
          :update-fn="updateFn"
          :delete-fn="removeFn"
          :create-fn="creatFn"
          :as-table="false"
          skeleton="list"
        >
          <template v-slot:form="{ submit }">
            <TaskTypeForm @submit="submit" />
          </template>
          <template v-slot:list-items="{ items, update, remove, replaceAllItems }">
            <div class="flex flex-1 flex-col">
              <SortableList
                :key="tc('task_type')"
                :disabled="!sortable"
                :model-value="items"
                tag="div"
                @update="handleBulkUpdate($event, replaceAllItems, items)"
              >
                <template #item="{ item }">
                  <SortableListItem :disabled="!sortable" use-margin :use-seperator="false" use-bg>
                    <TaskTypeItem
                      :task-type="item"
                      :disabled="!sortable"
                      @update="update($event)"
                      @remove="handleRemoveTaskType(item, remove)"
                      @current-editing="sortable = !$event"
                    />
                  </SortableListItem>
                </template>
              </SortableList>
            </div>
          </template>
        </FlotoCrudContainer>
      </MCol>
    </MRow>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTaskMethods } from '@/state/task/helpers'
import { getTaskTypes } from '@/state/task/api'
import SortableList from '@components/sortable/sortable-list.vue'
import SortableListItem from '@components/sortable/sortable-list-item.vue'
import { removeTaskType, updateTaskTypes, updateTaskType, createTaskType } from '../task-type-api'
import TaskTypeItem from '../components/task-type-item.vue'
import TaskTypeForm from '../components/task-type-form.vue'

defineOptions({ name: 'TaskTypes' })

const { tc } = useI18n()
const { fetchTaskType } = useTaskMethods()

const sortable = ref(true)

function handleBulkUpdate(event, replaceAllItems, items) {
  replaceAllItems(event.items)
  const newData = event.items.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  const updatedIds = event.updatedItems.map(({ id }) => id)
  const updatedData = newData.filter((i) => updatedIds.indexOf(i.id) >= 0)
  updateTaskTypes(updatedData).catch(() => {
    replaceAllItems(event.oldData)
  })
}

function handleRemoveTaskType(item, removeFn) {
  return removeFn(item)
}

function fetchTaskTypes() {
  return getTaskTypes().then((data) => ({ items: data }))
}

function creatFn(data) {
  return createTaskType(data).then((d) => {
    fetchTaskType({ force: true })
    return d
  })
}

function updateFn(data) {
  return updateTaskType(data).then((data) => {
    fetchTaskType({ force: true })
    return data
  })
}

function removeFn(taskType) {
  return removeTaskType(taskType).then((d) => {
    fetchTaskType({ force: true })
    return d
  })
}
</script>
