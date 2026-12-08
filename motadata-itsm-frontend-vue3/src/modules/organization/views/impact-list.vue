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
                type="impact"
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
import { useImpactMethods } from '@/state/impact/helpers'
import { getImpactsApi } from '@/state/impact/api'
import HierarchyExplorer from '@components/sortable/hierarchy-explorer.vue'
import { removeImpactApi, updateImpactsApi, updateImpactApi } from '../impact-api'
import Item from '../components/single-item.vue'

defineOptions({ name: 'ImpactList' })

const { fetchImpact } = useImpactMethods()

const loading = ref(true)
const sortable = ref(true)
const data = ref([])

// equivalent of created()
getImpacts()

function getImpacts() {
  loading.value = true
  getImpactsApi().then((result) => {
    data.value = result
    loading.value = false
  })
}

function bulkUpdateFn(children) {
  return updateImpactsApi(children)
}

function updateFn(impact, currentList) {
  return updateImpactApi(impact).then((response) => {
    if ('default' in impact && impact.default === true) {
      currentList = currentList.map((c) => ({
        ...c,
        default: c.id === impact.id,
      }))
    }
    const i = currentList.map(({ id }) => id).indexOf(impact.id)
    data.value = [...currentList.slice(0, i), response, ...currentList.slice(i + 1)]
    fetchImpact({ force: true })
  })
}

function removeFn(impact) {
  return removeImpactApi(impact).then((response) => {
    fetchImpact({ force: true })
    return response
  })
}
</script>
