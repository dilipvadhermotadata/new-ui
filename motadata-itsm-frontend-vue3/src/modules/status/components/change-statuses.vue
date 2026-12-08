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
        <template #form> </template>
        <template #list-items="{ items, update, remove, replaceAllItems, replaceItem, submit }">
          <MCollapse
            default-active-key="submitted"
            :bordered="false"
            class="flex-1 size-large collapse-menu"
          >
            <MCollapsePanel v-for="stage in availableStages" :key="stage.key">
              <template #header>
                <h6 class="mb-0 text-primary">
                  {{ stage.text }}
                </h6>
              </template>
              <MRow>
                <MCol :size="12">
                  <StatusForm
                    v-if="stage.key !== 'approval' && stage.key !== 'close'"
                    :module-name="moduleName"
                    @submit="handleCreateStatus($event, stage.key, submit)"
                  />
                  <DisabledItemList
                    hide-default-action
                    use-sla
                    :module-name="moduleName"
                    :items="getTopDisabledItems(stage, items)"
                    @update="update($event)"
                  />
                  <SortableList
                    :key="moduleName"
                    :allow-drop="false"
                    :disabled="!sortable"
                    :model-value="getSortableItems(stage, items)"
                    class="flex flex-col flex-1"
                    tag="div"
                    @update="handleBulkUpdate($event, replaceItem, items, stage)"
                  >
                    <template #item="{ item }">
                      <SortableListItem
                        :disabled="!sortable"
                        use-margin
                        :use-seperator="false"
                        use-bg
                      >
                        <StatusItem
                          :status="item"
                          :module-name="moduleName"
                          hide-default-action
                          use-sla
                          :disabled="!sortable"
                          @update="update($event)"
                          @remove="handleRemoveStatus(item, remove)"
                          @current-editing="sortable = !$event"
                        />
                      </SortableListItem>
                    </template>
                  </SortableList>
                  <DisabledItemList
                    hide-default-action
                    :module-name="moduleName"
                    :decide-use-sla-fn="
                      (index) => getBottomDisabledItems(stage, items).length - 1 !== index
                    "
                    :items="getBottomDisabledItems(stage, items)"
                    @update="update($event)"
                  />
                </MCol>
              </MRow>
            </MCollapsePanel>
          </MCollapse>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import SortBy from 'lodash/sortBy'
import Constants from '@constants'
import { changeStages, releaseStages } from '@/utils/status'
import { useStatusMethods } from '@/state/status/helpers'
import { getStatusesApi } from '@/state/status/api'
import SortableList from '@/components/sortable/sortable-list.vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import { removeStatusApi, updateStatusesApi, updateStatusApi, createStatusApi } from '../status-api'
import StatusItem from './status-item.vue'
import StatusForm from './status-form.vue'
import DisabledItemList from './disabled-item-list.vue'

defineOptions({
  name: 'ChangeStatuses',
})

const props = defineProps({
  moduleName: { type: String, required: true },
})
const { fetch: fetchStatuses } = useStatusMethods()
const crudContainerRef = ref(null)
const sortable = ref(true)

const availableStages = computed(() => {
  if (props.moduleName === Constants.RELEASE) {
    return releaseStages()
  }
  return changeStages()
})

watch(
  () => props.moduleName,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      refresh()
    }
  }
)

function getTopDisabledItems(stage, items) {
  const stageItems = items.filter((i) => i.stage === stage.key && i.order === -1 && !i.canDelete)
  return stageItems
}

function getSortableItems(stage, items) {
  const stageItems = SortBy(
    items.filter((i) => i.stage === stage.key && i.order >= 0 && i.canDelete),
    'order'
  )
  return stageItems
}

function getBottomDisabledItems(stage, items) {
  const stageItems = items.filter((i) => i.stage === stage.key && i.order !== -1 && !i.canDelete)
  return stageItems
}

function handleBulkUpdate(event, replaceItem, allItems, stage) {
  const newData = event.items.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  newData.forEach(replaceItem)
  const updatedIds = event.updatedItems.map(({ id }) => id)
  const updatedData = newData.filter((i) => updatedIds.indexOf(i.id) >= 0)
  updateStatusesApi(props.moduleName, updatedData).catch((e) => {
    event.oldData.map(replaceItem)
  })
}

function handleRemoveStatus(item, removeFn) {
  return removeFn(item)
}

function getStatuses() {
  return getStatusesApi(props.moduleName).then((data) => ({
    items: data,
  }))
}

function handleCreateStatus(data, stage, submit) {
  return submit({ ...data, stage })
}

function creatFn(data) {
  return createStatusApi(props.moduleName, data).then((response) => {
    fetchStatuses(props.moduleName, { force: true })
    return response
  })
}

function updateFn(data) {
  return updateStatusApi(props.moduleName, data).then((response) => {
    fetchStatuses(props.moduleName, { force: true })
    return response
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
