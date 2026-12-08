<template>
  <FlotoFixedView :gutter="0">
    <div class="flex min-h-0 flex-col flex-1 pb-4 min-w-0">
      <div class="flex flex-col min-w-0">
        <FlotoPageHeader :back-link="backLink">
          <template #title>
            {{ tc(moduleName, 2) }}
          </template>
          <template #title-append>
            <FlotoSearchSelector
              v-if="!searchTitle"
              id="search-selector"
              :module-name="moduleName"
              allow-pin
              persist-search
              @change="handleSearchChange($event)"
            />
            <div v-else class="inline-block ml-4 text-neutral cursor-pointer md-text-base flex-1">
              {{ searchTitle }}
            </div>
          </template>
          <template #after-title>
            <KanbanColumnSelector
              class="mx-1"
              :available-columns="columns"
              :module-name="moduleName"
              @refresh="refreshList"
            />
            <MCol auto-size class="flex items-center text-right justify-end">
              <MTooltip>
                <template #trigger>
                  <MButton
                    id="refresh-btn"
                    shape="circle"
                    class="!mx-1"
                    variant="neutral-lighter"
                    :shadow="false"
                    :aria-label="t('refresh')"
                    @click="refreshList"
                  >
                    <MIcon name="sync" size="md" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
            </MCol>
            <MTooltip placement="topRight">
              <template #trigger>
                <MButton
                  id="list-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  class="mx-1"
                  :shadow="false"
                  :aria-label="t('list_view')"
                  @click="
                    (e) => {
                      emit('viewChange', 'list')
                      e.target.blur()
                    }
                  "
                >
                  <MIcon name="list" size="md" />
                </MButton>
              </template>
              {{ t('list_view') }}
            </MTooltip>
          </template>
        </FlotoPageHeader>
      </div>
      <MRow v-if="!searchTitle" class="mb-2 !mx-1 flex flex-col min-w-0">
        <MCol
          :class="{
            invisible:
              isSpamQualExist(currentSelectedSearch.qualifications || []) ||
              isArchivedQualExist(currentSelectedSearch.qualifications || []) ||
              (currentSelectedSearch.systemName || '') === 'requests watched by me',
          }"
        >
          <slot name="search" :refresh-list="refreshList">
            <FlotoSearchBar
              id="search-bar"
              :module-name="moduleName"
              :persist-criteria="true"
              :default-value="currentSelectedSearch.qualifications"
              @change="refreshList"
            />
          </slot>
        </MCol>
      </MRow>
      <div class="flex flex-col flex-1 min-h-0">
        <KanbanCore
          :key="kanbanCoreKey"
          :module-name="moduleName"
          :fetch-fn="getItems"
          :update-fn="updateFn"
        />
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@/data/search'
import { usePageComputed } from '@state/page/helpers'
import { useStatusComputed } from '@state/status/helpers'
import KanbanCore from './kanban-core.vue'
import KanbanColumnSelector from './kanban-column-selector.vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { getCurrentInstance } from 'vue'

const props = defineProps({
  moduleName: { type: String, required: true },
  fetchFn: { type: Function, required: true },
  updateFn: { type: Function, required: true },
  searchTitle: { type: String, default: null },
  backLink: { type: Object, default: undefined },
})

const emit = defineEmits(['viewChange'])

const { t, tc } = useI18n()
const instance = getCurrentInstance()

const pageComputed = usePageComputed()
const statusComputed = useStatusComputed()
const kanbanCoreKey = ref(1)

const columns = computed(() => {
  // Use status computed from Pinia helpers
  let statuses = statusComputed[`${props.moduleName}Status`]?.value || []

  // Filter out archived statuses
  statuses = statuses.filter((i) => !i.archived)

  if (props.moduleName === Constants.TASK) {
    statuses = statuses.filter((s) => (s.systemName || '').toLowerCase() !== 'cancelled')
  }

  return statuses
})

const searchCriterias = computed(() => {
  const getter = pageComputed[`${props.moduleName}SearchCriterias`]
  return typeof getter === 'function' ? getter() : []
})

const isSearchDirty = computed(() => {
  const getter = pageComputed[`${props.moduleName}SearchDirty`]
  return typeof getter === 'function' ? getter() : false
})

const currentSelectedSearch = computed(() => {
  const getter = pageComputed[`${props.moduleName}SelectedSearch`]
  return (typeof getter === 'function' ? getter() : {}) || {}
})

const ticketPageData = computed(() => {
  const getter = pageComputed[`${props.moduleName}PageData`]
  return (typeof getter === 'function' ? getter() : {}) || {}
})

const getItems = (statusId, limit, offset) => {
  const qualifications = transformSearchCriteriasForServer(
    props.moduleName,
    searchCriterias.value || []
  )
  return props.fetchFn(statusId, qualifications, limit, offset)
}

const handleSearchChange = (search) => {
  refreshList()
}

const refreshList = () => {
  kanbanCoreKey.value++
}
</script>
