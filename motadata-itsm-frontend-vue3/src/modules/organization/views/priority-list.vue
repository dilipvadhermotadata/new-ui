<template>
  <AdminPage :remove-scroll="true">
    <FlotoContentLoader :loading="loading" skeleton="list">
      <MRow :gutter="0" class="px-4">
        <MCol :size="6">
          <HierarchyExplorer
            :sortable="sortable"
            :default-value="data"
            :bulk-update-fn="bulkUpdateFn"
            :update-fn="updateFn"
            :remove-fn="removeFn"
            :max-level="1"
            :sync-data="false"
          >
            <template v-slot="{ item, update, remove }">
              <Item
                :item="item"
                :use-color="true"
                :disabled="!sortable"
                @update="update"
                @remove="remove(item)"
                @current-editing="sortable = !$event"
              />
            </template>
          </HierarchyExplorer>
        </MCol>
      </MRow>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { usePriorityMethods } from '@/state/priority/helpers'
import { getPrioritiesApi } from '@/state/priority/api'
import HierarchyExplorer from '@components/sortable/hierarchy-explorer.vue'
import { removePriorityApi, updatePrioritiesApi, updatePriorityApi } from '../priority-api'
import Item from '../components/single-item.vue'

defineOptions({ name: 'PriorityList' })

const { fetchPriorities } = usePriorityMethods()

const loading = ref(true)
const sortable = ref(true)
const data = ref([])

// equivalent of created()
getPriorities()

function getPriorities() {
  loading.value = true
  getPrioritiesApi().then((result) => {
    data.value = result
    loading.value = false
  })
}

function bulkUpdateFn(children) {
  return updatePrioritiesApi(children)
}

function updateFn(priority, currentList) {
  return updatePriorityApi(priority).then((response) => {
    if ('default' in priority && priority.default === true) {
      currentList = currentList.map((c) => ({
        ...c,
        default: c.id === priority.id,
      }))
    }
    const i = currentList.map(({ id }) => id).indexOf(priority.id)
    data.value = [...currentList.slice(0, i), response, ...currentList.slice(i + 1)]
    fetchPriorities({ force: true })
  })
}

function removeFn(priority) {
  return removePriorityApi(priority).then((response) => {
    fetchPriorities({ force: true })
    return response
  })
}
</script>
