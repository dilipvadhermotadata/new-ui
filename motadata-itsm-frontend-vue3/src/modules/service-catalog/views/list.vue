<template>
  <AdminPage :remove-scroll="true" hide-breadcrumb>
    <FlotoFixedView :no-height="false" class="h-full mobile-tab-panel">
      <MRow class="h-full master-in-box" :gutter="0">
        <MCol class="h-full flex flex-col" :sm="3" :size="12">
          <CategorySelector
            v-model="activeCategory"
            :disabled="disabled"
            @categories-loaded="categories = $event"
          />
        </MCol>
        <MCol :sm="9" :size="12" class="border-left h-full flex flex-col">
          <div class="px-4 mb-2">
            <h5 class="text-primary">
              {{ tc('service', 2) }}
            </h5>
            <MRow v-if="activeCategory" class="mb-2">
              <div class="mx-1 flex items-center flex-1">
                <MInput
                  id="search-box"
                  v-model="searchTerm"
                  class="search-box !mr-2 min-w-60!"
                  :placeholder="t('search')"
                  @update:modelValue="searchServices"
                >
                  <template v-slot:prefix>
                    <MIcon name="search" />
                  </template>
                </MInput>
                <FlotoDropdownPicker
                  v-if="!disabled"
                  :options="filterOptions"
                  :model-value="filterType || 'all'"
                  @update:model-value="handleFilterChange"
                >
                  <template v-slot:trigger>
                    <MButton
                      id="all-btn"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="pr-1 !flex items-center shrink-0 whitespace-nowrap min-w-0"
                    >
                      {{ filterType ? t(filterType) : t('all') }}
                      <MIcon name="filter" size="lg" />
                    </MButton>
                  </template>
                </FlotoDropdownPicker>
                <FlotoDropdownPicker
                  :options="sortOptions"
                  :model-value="sortType"
                  @update:model-value="handleSortChange"
                >
                  <template v-slot:trigger>
                    <MButton
                      id="sort-btn"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="ml-2 pr-1 !flex items-center shrink-0 whitespace-nowrap min-w-0"
                    >
                      {{ activeSortLabel }}
                      <MIcon name="sort" size="lg" />
                    </MButton>
                  </template>
                </FlotoDropdownPicker>
              </div>
              <MCol v-if="!disabled" class="m-align-button">
                <FlotoLink
                  id="add-service-btn"
                  :to="
                    getModuleRoute('service-catalog', 'create', {
                      query: { categoryId: activeCategory.id },
                    })
                  "
                  as-button
                >
                  {{ t('add_service') }}
                </FlotoLink>
              </MCol>
            </MRow>
          </div>
          <template v-if="activeCategory">
            <div style="height: calc(100vh - 210px)">
              <FlotoCrudContainer
                ref="servicesList"
                :key="activeCategory.id"
                :paging="false"
                :fetch-fn="getServices"
                :delete-fn="removeService"
                :scrollable="true"
                scroll-suppress-x
                :use-padding="false"
                skeleton="card"
              >
                <template v-slot:list-items="{ items, remove }">
                  <MRow v-if="items.length" :gutter="0" class="p-4">
                    <MCol :size="12">
                      <MRow class="flex-1">
                        <MCol v-for="item in sortItems(items)" :key="item.id" :size="4">
                          <MRow>
                            <MCol :size="12" class="service-item-list">
                              <ServiceCatalogItem
                                :service="item"
                                :search-term="searchTerm"
                                :filter-type="filterType"
                                :disabled="disabled"
                                :is-favourite="(serviceFavouriteItems || []).indexOf(item.id) >= 0"
                                :is-cloning="isCloning"
                                @clone="handleCloneService(item)"
                                @remove="remove(item)"
                                @favourite="handleFavourite(item.id)"
                              />
                            </MCol>
                          </MRow>
                        </MCol>
                      </MRow>
                    </MCol>
                  </MRow>
                </template>
              </FlotoCrudContainer>
            </div>
          </template>
          <div v-else class="flex-1 items-center justify-center flex italic">
            {{ __t('select_category') }}
          </div>
        </MCol>
      </MRow>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DraftPublishedStatusOptions } from '@/utils/status'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useModules } from '@/composables/useModules'
import { useI18n } from '@/composables/useI18n'
import { useSortOptions, SORT_TYPE } from '@/composables/useSortOptions'
import Constants from '@constants'
import { getServiceCatalogsApi, deleteServiceApi, cloneServiceApi } from '../service-catalog-api'
import CategorySelector from '../components/category-selector.vue'
import ServiceCatalogItem from '../components/service-catalog-item.vue'

defineOptions({
  name: 'ServiceCatalogList',
})

// Composables
const route = useRoute()
const router = useRouter()
const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { isPortalLogin } = useAuthComputed()
const { favouriteItems } = usePreferenceComputed()
const { updateModulePreference, fetchPreferences } = usePreferenceMethods()

// Refs
const servicesList = ref(null)

// Reactive data
const categories = ref([])
const activeCategory = ref(route.query.category ? { id: Number(route.query.category) } : { id: 0 })
const searchTerm = ref(null)
const filterType = ref(undefined)
const sortType = ref(SORT_TYPE.DEFAULT)
const isCloning = ref(false)

// Filter options (computed to ensure reactivity with translations)
const filterOptions = computed(() =>
  [{ text: t('all'), key: 'all' }].concat(DraftPublishedStatusOptions())
)

const { sortOptions, getSortBy } = useSortOptions()

const activeSortLabel = computed(
  () => (sortOptions.value.find((o) => o.key === sortType.value) || {}).text
)

watch(activeCategory, () => {
  sortType.value = SORT_TYPE.DEFAULT
})

// Computed properties
const disabled = computed(() => route.name.indexOf('request') >= 0 || isPortalLogin.value)

const serviceFavouriteItems = computed(() => favouriteItems.value(Constants.SERVICE_CATALOG))

// Methods
const setActiveCategory = (category) => {
  activeCategory.value = category
}

const getServices = (limit, offset) => {
  return getServiceCatalogsApi(
    {
      categoryId: activeCategory.value.id,
      name: searchTerm.value,
      isPublic: isPortalLogin.value,
      sort_by: getSortBy(sortType.value),
      ...(disabled.value ? { status: 'published' } : { status: filterType.value }),
    },
    limit,
    offset
  )
}

const removeService = (service) => {
  return deleteServiceApi(service.id)
}

const searchServices = () => {
  servicesList.value?.refresh()
}

const sortItems = (items) => items || []

const handleSortChange = (key) => {
  sortType.value = key
  searchServices()
}

const handleCloneService = (service) => {
  if (isCloning.value) return
  isCloning.value = true
  cloneServiceApi(service.id)
    .then((data) => {
      router.push(
        getModuleRoute('service-catalog', 'edit', {
          params: { id: data.id },
        })
      )
    })
    .finally(() => {
      isCloning.value = false
    })
}

const handleFilterChange = (key) => {
  filterType.value = key === 'all' ? undefined : key
  searchServices()
}

const handleFavourite = (id) => {
  let favouriteItemsList = serviceFavouriteItems.value
  const index = favouriteItemsList.indexOf(id)
  if (index >= 0) {
    favouriteItemsList = favouriteItemsList.filter((i) => i !== id)
  } else {
    favouriteItemsList = [...favouriteItemsList, id]
  }
  updateModulePreference({
    moduleName: Constants.SERVICE_CATALOG,
    favouriteItems: favouriteItemsList,
  }).then(() => {
    fetchPreferences()
  })
}

// Lifecycle
onMounted(() => {
  if (route.query.searchTerm || route.query.filterType) {
    if (route.query.searchTerm) {
      searchTerm.value = route.query.searchTerm
    }
    if (route.query.filterType) {
      filterType.value = route.query.filterType
    }
    nextTick(() => {
      searchServices()
    })
  }
})
</script>
<style lang="less">
.service-item-list {
  padding: 6px !important;
}
</style>
