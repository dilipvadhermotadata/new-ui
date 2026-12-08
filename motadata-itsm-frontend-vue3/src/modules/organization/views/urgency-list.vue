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
                type="urgency"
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
import { useUrgencyMethods } from '@/state/urgency/helpers'
import { getUrgenciesApi } from '@/state/urgency/api'
import HierarchyExplorer from '@components/sortable/hierarchy-explorer.vue'
import { removeUrgencyApi, updateUrgenciesApi, updateUrgencyApi } from '../urgency-api'
import Item from '../components/single-item.vue'

defineOptions({ name: 'UrgencyList' })

const { fetchUrgencies } = useUrgencyMethods()

const loading = ref(true)
const sortable = ref(true)
const data = ref([])

// equivalent of created()
getUrgencies()

function getUrgencies() {
  loading.value = true
  getUrgenciesApi().then((result) => {
    data.value = result
    loading.value = false
  })
}

function bulkUpdateFn(children) {
  return updateUrgenciesApi(children)
}

function updateFn(urgency, currentList) {
  return updateUrgencyApi(urgency).then((response) => {
    if ('default' in urgency && urgency.default === true) {
      currentList = currentList.map((c) => ({
        ...c,
        default: c.id === urgency.id,
      }))
    }
    const i = currentList.map(({ id }) => id).indexOf(urgency.id)
    data.value = [...currentList.slice(0, i), response, ...currentList.slice(i + 1)]
    fetchUrgencies({ force: true })
  })
}

function removeFn(urgency) {
  return removeUrgencyApi(urgency).then((response) => {
    fetchUrgencies({ force: true })
    return response
  })
}
</script>
