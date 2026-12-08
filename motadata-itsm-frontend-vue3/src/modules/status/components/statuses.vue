<template>
  <MRow :gutter="0" class="px-4 flex-1">
    <MCol class="flex flex-col" :size="6">
      <FlotoCrudContainer
        ref="crudContainerRef"
        :fetch-fn="getStatuses"
        :per-page="10000"
        :scrollable="false"
        :update-fn="updateFn"
        :delete-fn="removeFn"
        :create-fn="creatFn"
        :as-table="false"
        skeleton="list"
      >
        <template #form="{ submit }">
          <StatusForm :module-name="moduleName" @submit="submit" />
        </template>
        <template #list-items="{ items, update, remove, replaceAllItems }">
          <div class="flex flex-1 flex-col">
            <SortableList
              :key="moduleName"
              :disabled="!sortable"
              :model-value="getSortableItems(items)"
              tag="div"
              @update="handleBulkUpdate($event, replaceAllItems, items)"
            >
              <template #item="{ item }">
                <SortableListItem :disabled="!sortable" use-margin :use-seperator="false" use-bg>
                  <StatusItem
                    :status="item"
                    :use-sla="moduleName !== Constants.TASK"
                    :module-name="moduleName"
                    :disabled="!sortable"
                    @update="update($event)"
                    @remove="handleRemoveStatus(item, remove)"
                    @current-editing="sortable = !$event"
                  />
                </SortableListItem>
              </template>
            </SortableList>
            <DisabledItemList
              :module-name="moduleName"
              :items="getBottomDisabledItems(items)"
              @update="update($event)"
            />
          </div>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, watch } from 'vue'
import Constants from '@constants'
import { useStatusMethods } from '@/state/status/helpers'
import { getStatusesApi } from '@/state/status/api'
import SortableList from '@/components/sortable/sortable-list.vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import { removeStatusApi, updateStatusesApi, updateStatusApi, createStatusApi } from '../status-api'
import StatusItem from './status-item.vue'
import StatusForm from './status-form.vue'
import DisabledItemList from './disabled-item-list.vue'

defineOptions({
  name: 'Statuses',
})

const props = defineProps({
  moduleName: { type: String, required: true },
})
const { fetch: fetchStatuses } = useStatusMethods()
const crudContainerRef = ref(null)
const sortable = ref(true)

watch(
  () => props.moduleName,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      refresh()
    }
  }
)

function getSortableItems(items) {
  const list = items.filter(
    (i) => ['closed', 'resolved'].indexOf((i.systemName || '').toLowerCase()) === -1
  )
  return list
}

function getBottomDisabledItems(items) {
  const list = items.filter(
    (i) => ['closed', 'resolved'].indexOf((i.systemName || '').toLowerCase()) >= 0
  )
  return list
}

function handleBulkUpdate(event, replaceAllItems, items) {
  replaceAllItems([...event.items, ...getBottomDisabledItems(items)])
  const newData = event.items.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  const updatedIds = event.updatedItems.map(({ id }) => id)
  const updatedData = newData.filter((i) => updatedIds.indexOf(i.id) >= 0)
  updateStatusesApi(props.moduleName, updatedData).catch(() => {
    replaceAllItems([...event.oldData, ...getBottomDisabledItems(items)])
  })
}

function handleRemoveStatus(item, removeFn) {
  return removeFn(item)
}

function getStatuses() {
  return getStatusesApi(props.moduleName).then((data) => ({
    items:
      props.moduleName === Constants.TASK
        ? data.filter((s) => ['Not Started', 'Cancelled'].indexOf(s.systemName) === -1)
        : data,
  }))
}

function creatFn(data) {
  return createStatusApi(props.moduleName, data).then((response) => {
    fetchStatuses(props.moduleName, { force: true })
    return response
  })
}

function updateFn(data) {
  return updateStatusApi(props.moduleName, data).then((data) => {
    fetchStatuses(props.moduleName, { force: true })
    if ('default' in data && data.default === true) {
      refresh()
      return data
    }
    return data
  })
}

function removeFn(status) {
  return removeStatusApi(props.moduleName, status).then((response) => {
    fetchStatuses(props.moduleName, { force: true })
    return response
  })
}

function refresh() {
  crudContainerRef.value.refresh()
}
</script>
