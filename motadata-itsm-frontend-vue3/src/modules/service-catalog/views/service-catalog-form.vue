<template>
  <!-- <FlotoFixedView :no-height="true" class="min-h-0 mobile-tab-panel"> -->
  <FlotoContentLoader :loading="!localeLoaded" skeleton="form">
    <MRow v-if="!selectedService" class="!h-full master-in-box" :gutter="0">
      <MCol class="!h-full flex flex-col" :sm="4" :size="12">
        <CategorySelector
          v-model="activeCategory"
          :module-name="constants.SERVICE_CATALOG"
          disabled
          @categories-loaded="categories = $event"
        />
      </MCol>
      <MCol :sm="8" :size="12" class="border-left !h-full flex flex-col">
        <div class="!px-4 !mb-4">
          <h5 class="text-primary">
            {{ t('service', 2) }}
          </h5>
          <MRow v-if="activeCategory">
            <MCol>
              <MInput
                v-model="searchTerm"
                class="search-box"
                :placeholder="t('search')"
                @change="searchServices"
              >
                <template #prefix>
                  <MIcon name="search" />
                </template>
              </MInput>
            </MCol>
          </MRow>
        </div>
        <template v-if="activeCategory">
          <FlotoCrudContainer
            ref="servicesList"
            :key="activeCategory.id"
            :paging="false"
            :fetch-fn="getServices"
          >
            <template #list-items="{ items }">
              <div
                v-if="items.length"
                class="flex-1 !px-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
                style="grid-auto-rows: min-content"
              >
                <ServiceCatalogItem
                  v-for="item in items"
                  :key="item.id"
                  :service="item"
                  disabled
                  :avoid-redirection="true"
                  @service-click="setActiveService(item)"
                />
              </div>
            </template>
          </FlotoCrudContainer>
        </template>
        <div v-else class="flex-1 items-center justify-center flex italic">
          {{ t('select_category') }}
        </div>
      </MCol>
    </MRow>
    <RequestService
      v-else
      v-model="request"
      :with-submit="false"
      :service-id="selectedService?.id"
      :back-link="null"
      @change="$emit('change', $event)"
    >
      <template #back-button>
        <a
          class="text-neutral-light mr-2 router-link-active cursor-pointer"
          @click="handleBackNavigation"
        >
          <MIcon name="long-arrow-left" />
        </a>
      </template>
    </RequestService>
  </FlotoContentLoader>
  <!-- </FlotoFixedView> -->
</template>

<script setup>
defineOptions({ name: 'ServiceCatalogFormView' })

import { ref } from 'vue'
import { DraftPublishedStatusOptions } from '@/utils/status'
import { getServiceCatalogsApi } from '../service-catalog-api'
import CategorySelector from '../components/category-selector.vue'
import ServiceCatalogItem from '../components/service-catalog-item.vue'
import RequestService from './request-service.vue'
import { useAuthComputed } from '@/state/auth'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

// Define reactive state
const categories = ref([])
const activeCategory = ref({ id: 0 })
const searchTerm = ref(null)
const filterType = ref(undefined)
const localeLoaded = ref(true)
const selectedService = ref(undefined)
const request = ref({})
const servicesList = ref(null)

const { isPortalLogin } = useAuthComputed()
const { t } = useI18n()

const filterOptions = [{ text: 'all', key: 'all' }, ...DraftPublishedStatusOptions()]

// Methods
const handleBackNavigation = () => {
  selectedService.value = undefined
  emit('reset-form', false)
}

const setActiveCategory = (category) => {
  activeCategory.value = category
}

const getServices = (limit, offset) => {
  return getServiceCatalogsApi(
    {
      categoryId: activeCategory.value.id,
      name: searchTerm.value,
      isPublic: isPortalLogin.value,
      status: 'published',
    },
    limit,
    offset
  )
}

const searchServices = () => {
  servicesList.value?.refresh()
}

const setActiveService = (service) => {
  request.value = {
    serviceId: service.id,
  }
  emit('change', request.value)
  selectedService.value = service
}

// Define emits
const emit = defineEmits(['change', 'reset-form'])

// Note: The commented-out created() lifecycle hook is not included as it requires
// access to external module logic that isn't provided. If needed, it can be
// implemented using onMounted or similar Vue 3 lifecycle hooks.
</script>
