<template>
  <AdminPage>
    <FlotoContentLoader :loading="loading" skeleton="list">
      <MRow :gutter="0" class="px-4">
        <MCol :sm="6" :size="12">
          <HierarchyExplorer
            :sortable="sortable"
            :default-value="data"
            :add-fn="addFn"
            :remove-fn="removeFn"
            :bulk-update-fn="bulkUpdateFn"
            :update-fn="updateFn"
            :sync-data="false"
          >
            <template v-slot:add-action="{ add }">
              <AddForm type="source" :api-fn="createFn" @submit="add">
                <template v-slot:heading>
                  {{ t('add_source') }}
                </template>
                <template v-slot:trigger>
                  <a class="flex items-center">
                    <MIcon name="plus-circle" size="lg" class="mx-1"></MIcon>
                    {{ t('add_source') }}
                  </a>
                </template>
              </AddForm>
            </template>
            <template v-slot="{ item, update, remove }">
              <Item
                :item="item"
                type="source"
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
import { useI18n } from '@/composables/useI18n'
import { useSourceMethods } from '@/state/source/helpers'
import HierarchyExplorer from '@/components/sortable/hierarchy-explorer.vue'
import { createSourcesApi, removeSourceApi, updateSourcesApi, updateSourceApi } from '../source-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/asset-management/components/software-list-category-form.vue'
import { getSourceApi } from '@/state/source'

defineOptions({ name: 'SourceList' })

const { t } = useI18n()
const { fetchSource } = useSourceMethods()

const loading = ref(true)
const sortable = ref(true)
const data = ref([])

function getSources() {
  loading.value = true
  getSourceApi().then((response) => {
    data.value = response
    loading.value = false
  })
}

function addFn(item) {
  fetchSource({ force: true })
  return Promise.resolve(item)
}

function createFn(item) {
  return createSourcesApi(item)
}

function bulkUpdateFn(children) {
  return updateSourcesApi(children)
}

function updateFn(source, currentList) {
  return updateSourceApi(source).then((response) => {
    if ('default' in source && source.default === true) {
      currentList = currentList.map((c) => ({
        ...c,
        default: c.id === source.id,
      }))
    }
    const i = currentList.map(({ id }) => id).indexOf(source.id)
    data.value = [...currentList.slice(0, i), response, ...currentList.slice(i + 1)]
    fetchSource({ force: true })
  })
}

function removeFn(source) {
  return removeSourceApi(source).then((response) => {
    fetchSource({ force: true })
    return response
  })
}

// created logic
getSources()
</script>
