<template>
  <AdminPage show-divider>
    <FlotoContentLoader :loading="loading" skeleton="list">
      <MRow :gutter="0" class="px-4">
        <MCol :size="6">
          <HierarchyExplorer
            :max-level="5"
            :sortable="sortable"
            :default-value="data"
            :add-fn="addFn"
            :remove-fn="removeFn"
            :bulk-update-fn="bulkUpdateFn"
            :update-fn="updateFn"
          >
            <template #add-action="{ add }">
              <SoftwareListCategoryForm :api-fn="createFn" @submit="add">
                <template #heading>
                  {{ t('add_category') }}
                </template>
                <template #trigger>
                  <a class="flex items-center">
                    <MTooltip>
                      <template #trigger>
                        <MIcon name="plus-circle" size="lg" class="mr-1"></MIcon>
                        {{ t('add_category') }}
                      </template>
                      {{ t('add_category') }}
                    </MTooltip>
                  </a>
                </template>
              </SoftwareListCategoryForm>
            </template>
            <template
              #default="{ item, canAdd, toggle, update, addChildren, replaceChildren, remove }"
            >
              <SoftwareCategoryItem
                :category="item"
                :can-add="canAdd"
                :toggle-expand="toggle"
                :disabled="!sortable"
                @update="update"
                @add-children="addChildren"
                @remove="remove(item)"
                @current-editing="sortable = !$event"
              />
            </template>
            <template #item-add-action="{ canAdd, addChildren, item }">
              <SoftwareListCategoryForm :parent="item" :api-fn="createFn" @submit="addChildren">
                <template #heading>
                  {{ t('add_sub_category_for_item', { item: item.name }) }}
                </template>
                <template #trigger>
                  <a :class="{ invisible: !canAdd }" class="text-neutral-light">
                    <MTooltip>
                      <template #trigger>
                        <MIcon name="plus-circle" size="lg" class="mr-1"></MIcon>
                      </template>
                      {{ t('add_sub_category_for_item', { item: item.name }) }}
                    </MTooltip>
                  </a>
                </template>
              </SoftwareListCategoryForm>
            </template>
          </HierarchyExplorer>
        </MCol>
      </MRow>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref, onMounted } from 'vue'

import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { getCategoriesApi } from '@/state/category/api'
import { useCategoryMethods } from '@/state/category/helpers'
import HierarchyExplorer from '@/components/sortable/hierarchy-explorer.vue'
import {
  removeCategoryApi,
  updateCategoriesApi,
  updateCategoryApi,
  createCategoriesApi,
} from '@/modules/category/category-api'
import SoftwareCategoryItem from '../components/software-category-list-item.vue'
import SoftwareListCategoryForm from '../components/software-list-category-form.vue'

defineOptions({ name: 'SoftwareCategoryList' })

const { t } = useI18n()
const { fetchCategories } = useCategoryMethods()

const loading = ref(true)
const sortable = ref(true)
const data = ref([])
const moduleName = Constants.ASSET_SOFTWARE

// Software/asset categories have no socket invalidation; force-refresh the
// store cache after mutations so pickers elsewhere don't go stale.
function refreshCategoryCache() {
  fetchCategories(moduleName, { force: true })
}

onMounted(() => {
  getCategories(moduleName)
})

function getCategories(modName) {
  loading.value = true
  getCategoriesApi(modName).then((result) => {
    data.value = result
    loading.value = false
  })
}

function addFn(items) {
  // HierarchyExplorer applies the (already transformed) response to local
  // state surgically, preserving each node's `expanded` flag. A full refetch
  // here would replace every node object and collapse the tree.
  return Promise.resolve(items)
}

function createFn(items) {
  return createCategoriesApi(moduleName, items).then((res) => {
    refreshCategoryCache()
    return res
  })
}

function bulkUpdateFn(children) {
  const newData = children.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  return updateCategoriesApi(moduleName, newData).then((res) => {
    refreshCategoryCache()
    return res
  })
}

function updateFn(category) {
  return updateCategoryApi(moduleName, category).then((res) => {
    refreshCategoryCache()
    return res
  })
}

function removeFn(category) {
  return removeCategoryApi(moduleName, category).then((res) => {
    refreshCategoryCache()
    return res
  })
}
</script>
