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
          <MRow>
            <MCol :size="6">
              <StatusForm :module-name="moduleName" @submit="submit" />
            </MCol>
            <MCol :size="6" class="!flex !justify-end">
              <AssetCIStatusMappingDrawer
                v-if="hasAssetModule && hasCmdbModule"
                :module-name="moduleName"
              />
            </MCol>
          </MRow>
        </template>
        <template #list-items="{ items, update, remove, replaceAllItems }">
          <div class="flex flex-1 flex-col">
            <SortableList
              :key="moduleName"
              :disabled="!sortable"
              :model-value="items"
              tag="div"
              @update="handleBulkUpdate($event, replaceAllItems, items)"
            >
              <template #item="{ item }">
                <SortableListItem :disabled="!sortable" use-margin :use-seperator="false" use-bg>
                  <StatusItem
                    :status="item"
                    :module-name="moduleName"
                    :use-sla="moduleName === Constants.REQUEST"
                    :disabled="!sortable"
                    @update="update($event)"
                    @remove="handleRemoveStatus(item, remove)"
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
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { getStatusesApi } from '@/state/status/api'
import SortableList from '@/components/sortable/sortable-list.vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import { removeStatusApi, updateStatusesApi, updateStatusApi, createStatusApi } from '../status-api'
import StatusItem from './status-item.vue'
import StatusForm from './status-form.vue'
import AssetCIStatusMappingDrawer from './asset-ci-status-mapping-drawer.vue'

defineOptions({
  name: 'AssetStatuses',
})

const props = defineProps({
  moduleName: { type: String, required: true },
})
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { fetch: fetchStatuses } = useStatusMethods()

const crudContainerRef = ref(null)
const sortable = ref(true)

const hasAssetModule = computed(() => {
  return availableModulesInLicense.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModulesInLicense.value.indexOf(Constants.CMDB) >= 0
})

watch(
  () => props.moduleName,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      refresh()
    }
  }
)

function handleBulkUpdate(event, replaceAllItems, items) {
  replaceAllItems([...event.items])
  const newData = event.items.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  const updatedIds = event.updatedItems.map(({ id }) => id)
  const updatedData = newData.filter((i) => updatedIds.indexOf(i.id) >= 0)
  updateStatusesApi(props.moduleName, updatedData).catch(() => {
    replaceAllItems([...event.oldData])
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
      return refresh()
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
