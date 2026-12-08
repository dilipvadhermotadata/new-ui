<template>
  <div class="flex flex-col !h-full">
    <FlotoCrudContainer
      ref="categoryListRef"
      :fetch-fn="getCategories"
      :paging="false"
      :update-fn="updateFn"
      :delete-fn="removeFn"
      :create-fn="createFn"
      :as-table="false"
      :scrollable="true"
      scroll-suppress-x
      :use-padding="true"
      skeleton="list"
    >
      <template #add-controls="{ create, refreshList }">
        <div class="flex flex-col">
          <div class="flex">
            <h5 class="text-primary flex-1">
              {{ t('service_category', 2) }}
            </h5>
            <div v-if="!disabled">
              <MTooltip>
                <template #trigger>
                  <MButton
                    id="add-category-btn"
                    shape="circle"
                    variant="transparent"
                    :shadow="false"
                    @click="create"
                  >
                    <MIcon name="plus-circle" class="text-primary" />
                  </MButton>
                </template>
                {{ t('add_service_category') }}
              </MTooltip>
            </div>
          </div>
          <div class="mb-3 flex items-center">
            <MInput
              id="search-box"
              v-model="query"
              class="search-box-full-width flex-1"
              :placeholder="t('search')"
              @change="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
            <FlotoDropdownPicker
              :options="sortOptions"
              :model-value="sortType"
              @update:model-value="(key) => handleSortChange(key, refreshList)"
            >
              <template #trigger>
                <MButton
                  id="category-sort-btn"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="ml-2 pr-1 !flex items-center"
                >
                  <MIcon name="sort" size="lg" />
                </MButton>
              </template>
            </FlotoDropdownPicker>
          </div>
        </div>
      </template>
      <template v-if="!disabled" #form-header="{ item }">
        {{ t(item.id ? 'edit_service_category' : 'add_service_category') }}
      </template>
      <template #form-items="{ item: folder, resetForm }">
        <ServiceCategoryForm
          :tabindex="disabled ? -1 : 0"
          :folder="folder"
          :reset-form="resetForm"
          :available-keywords="supportedData"
          :module-name="moduleName"
        />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="add-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #list-items="{ items, edit, remove, replaceAllItems, replaceItem }">
        <div role="tree" class="flex flex-col !hierarchy-explorer flex-1 min-w-0">
          <ServiceCategoryItem
            :active="(modelValue || {}).id === 0"
            :folder="{
              id: 0,
              name: `${t('all_service_category')}`,
            }"
            :disabled="disabled"
            @click="setActiveFolder({ id: 0 })"
            @keydown="($event) => handleKeyDown($event, () => setActiveFolder({ id: 0 }))"
          />
          <SortableList
            :model-value="sortItems(items)"
            :disabled="disabled || sortType !== SORT_TYPE.DEFAULT"
            tag="ul"
            filter=".sort-disabled"
            @update="handleBulkUpdate($event, replaceAllItems)"
          >
            <template #item="{ item }">
              <ServiceCategoryItem
                :key="item.id"
                :disabled="disabled"
                :active="(modelValue || {}).id === item.id"
                :folder="item"
                @click="setActiveFolder(item)"
                @edit="handleEdit(item, edit)"
                @remove="handleRemoveFolder(item, remove, replaceItem)"
                @keydown="($event) => handleKeyDown($event, () => setActiveFolder(item))"
              />
            </template>
          </SortableList>
        </div>
      </template>
      <template #pagination="{ loadMoreItems }">
        <MRow>
          <MCol class="text-right">
            <FlotoAnchorLink @click.prevent="loadMoreItems">
              {{ t('load_more') }}
            </FlotoAnchorLink>
          </MCol>
        </MRow>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
defineOptions({ name: 'CategorySelector' })

import { ref, onMounted } from 'vue'
import {
  removeCategoryApi,
  updateCategoriesApi,
  updateCategoryApi,
  createCategoryApi,
  getCategoryApi,
  searchCategoriesApi,
  getCategoryKeywordsApi,
} from '@/modules/category/category-api'
import SortableList from '@/components/sortable/sortable-list.vue'
import ServiceCategoryItem from './service-category-item.vue'
import ServiceCategoryForm from './service-category-form.vue'
import { keyEvents } from '@/utils/keyevents'
import { useAuthComputed } from '@/state/auth/helpers'
import { useCategoryMethods } from '@/state/category'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useSortOptions, SORT_TYPE } from '@/composables/useSortOptions'

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'categories-loaded'])

const query = ref('')
const supportedData = ref(null)
const categoryListRef = ref(null)
const sortType = ref(SORT_TYPE.DEFAULT)
const moduleName = constants.SERVICE_CATALOG

const { isPortalLogin } = useAuthComputed()
const categoryMethods = useCategoryMethods()
const { t } = useI18n()
const { sortOptions, getSortBy } = useSortOptions()

const sortItems = (items) => items || []

const handleSortChange = (key, refreshFn) => {
  sortType.value = key
  refreshFn?.()
}

// Methods
const setActiveFolder = (category) => {
  emit('update:modelValue', category)
}

const handleKeyDown = ($event, callback = () => {}) => {
  if ($event instanceof KeyboardEvent && $event.key === keyEvents.ENTER) {
    $event.preventDefault()
    callback()
  }
}

const getCategories = (limit, offset) => {
  const sortBy = getSortBy(sortType.value)
  const sortParams = sortBy ? { sort_by: sortBy } : {}

  return searchCategoriesApi(
    moduleName,
    { name: query.value, isPublic: isPortalLogin.value },
    limit,
    offset,
    sortParams
  ).then((data) => {
    emit('categories-loaded', data)
    return data
  })
}

const createFn = (data) => {
  return createCategoryApi(moduleName, data).then((data) => {
    categoryMethods.fetchCategories(constants.SERVICE_CATALOG)
    return data
  })
}

const handleBulkUpdate = (event, replaceAllItems) => {
  replaceAllItems(event.items)
  const newData = event.items.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  const updatedIds = event.updatedItems.map(({ id }) => id)
  const updatedData = newData.filter((i) => updatedIds.indexOf(i.id) >= 0)
  updateCategoriesApi(moduleName, updatedData).catch(() => {
    replaceAllItems(event.oldData)
  })
}

const updateFn = (category) => {
  return updateCategoryApi(moduleName, category).then((data) => {
    categoryMethods.fetchCategories(constants.SERVICE_CATALOG)
    return data
  })
}

// The list row can be stale, and update PATCHes every field, so edit from a fresh copy.
const handleEdit = (item, edit) => {
  return getCategoryApi(moduleName, item.id).then(edit)
}

const removeFn = (category) => {
  return removeCategoryApi(moduleName, category).then((data) => {
    categoryMethods.fetchCategories(constants.SERVICE_CATALOG)
    return data
  })
}

const handleRemoveFolder = (item, removeFn, replaceFn) => {
  return removeFn(item).then(() => {
    searchCategoriesApi(moduleName, {}, 1).then((data) => {
      const trashFolder = data.items.find((f) => f.isTrash)
      if (trashFolder) {
        replaceFn(trashFolder)
      }
    })
  })
}

const handleNewItemsAdded = (items, addFn) => {
  items.forEach((i) => addFn(i))
}

// Lifecycle hook
onMounted(() => {
  if (moduleName === constants.SERVICE_CATALOG) {
    getCategoryKeywordsApi(constants.CATEGORY).then((data) => {
      supportedData.value = data
    })
  }
})
</script>
