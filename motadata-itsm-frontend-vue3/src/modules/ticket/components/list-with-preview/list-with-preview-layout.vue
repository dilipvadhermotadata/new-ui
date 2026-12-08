<template>
  <!-- Kanban View -->
  <RequestKanbanView
    v-if="view === 'kanban'"
    :dashboard-module-name="dashboardModuleName"
    :default-qualifications="defaultQualifications"
    :search-title="searchTitle"
    :back-link="backLink"
    @viewChange="emit('viewChange', $event)"
  />

  <!-- List/Split View -->
  <FlotoCrudContainer
    v-else
    ref="crudContainerRef"
    :fetch-fn="fetchResources"
    :update-fn="updateFn"
    :show-no-data="false"
    :delete-fn="deleteFn"
    :immediate="fetchImmediate"
    :module-name="moduleName"
    :resource-name="resourceName"
    :create-fn="createFn"
    :page="currentPage"
    :default-sort="defaultSort"
    v-bind="attrs"
    class="h-100 d-flex flex-column resource-list-table-layout"
    @select-item="handleItemSelected"
    @pageChange="emit('pageChange', $event)"
    @items-received="handleNewItemsReceived"
  >
    <template
      #add-controls="{ refreshList, create, activeItem, items, resetActiveItem, sortedColumn }"
    >
      <FlotoPageHeader :use-padding="true" :back-link="backLink">
        <template #title>
          <slot name="title"></slot>
        </template>
        <template #title-append>
          <slot name="search-selector" :refresh-list="refreshList">
            <FlotoSearchSelector
              id="search-selector"
              :module-name="moduleName"
              allow-pin
              persist-search
              @change="handleSearchChange($event, refreshList)"
            />
          </slot>
        </template>
        <template #after-title>
          <slot name="actions" :create="create" :refresh-list="refreshList" />
          <MCol auto-size class="flex items-center text-right justify-end">
            <slot
              name="grid-actions-before"
              :create="create"
              :refresh-list="refreshList"
              :items-length="items.length > 0"
              :sorted-column="sortedColumn"
            />
            <MTooltip
              v-if="allowSplitView && !isArchivedQualExist(currentSelectedSearch?.qualifications)"
              placement="topRight"
            >
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="!mx-1"
                  :aria-label="t(view === 'split' ? 'list_view' : 'split_view')"
                  @click="
                    (e) => {
                      emit('viewChange', view === 'split' ? 'list' : 'split')
                      e.target.blur()
                      nextTick(() => {
                        if (activeItem && view === 'list') {
                          resetActiveItem()
                        }
                      })
                    }
                  "
                >
                  <MIcon :name="view === 'split' ? 'listView' : 'splitView'" size="md" />
                </MButton>
              </template>
              {{ t(view === 'split' ? 'list_view' : 'split_view') }}
            </MTooltip>
            <MTooltip
              v-if="
                allowCalendarView && !isArchivedQualExist(currentSelectedSearch?.qualifications)
              "
              placement="topRight"
            >
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="!mx-1"
                  :aria-label="t(view === 'calendar' ? 'list_view' : 'calendar_view')"
                  @click="
                    (e) => {
                      emit('viewChange', view === 'calendar' ? 'list' : 'calendar')
                      e.target.blur()
                      nextTick(() => {
                        if (activeItem && view === 'list') {
                          resetActiveItem()
                        }
                      })
                    }
                  "
                >
                  <MIcon :name="view === 'calendar' ? 'listView' : 'calendar-alt'" size="md" />
                </MButton>
              </template>
              {{ t(view === 'calendar' ? 'list_view' : 'calendar_view') }}
            </MTooltip>
            <MTooltip v-if="allowKanbanView" placement="topRight">
              <template #trigger>
                <MButton
                  id="kanban-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="!mx-1"
                  :aria-label="`${t('kanban_view')}`"
                  @click="
                    (e) => {
                      emit('viewChange', 'kanban')
                      e.target.blur()
                    }
                  "
                >
                  <MIcon name="columns" size="md" />
                </MButton>
              </template>
              {{ t('kanban_view') }}
            </MTooltip>
            <slot name="grid-actions-after" :create="create" />
          </MCol>
        </template>
      </FlotoPageHeader>
      <MRow>
        <MCol class="mb-2 mx-2">
          <slot name="search" :refresh-list="refreshList">
            <FlotoSearchBar
              id="search-bar"
              :module-name="moduleName"
              :persist-criteria="true"
              :default-value="currentSelectedSearch?.qualifications"
              :exclude-search-params="!hasAiLicense ? ['sentiment'] : []"
              @change="refreshList"
            />
          </slot>
        </MCol>
      </MRow>
    </template>
    <template #form>
      <span />
    </template>
    <template #before-list>
      <slot name="bulk-update-error" />
    </template>
    <template #list-items="listSlotData">
      <div v-if="view !== 'calendar'" class="w-full flex flex-col flex-1">
        <MRow class="flex-grow-1 flex-nowrap h-100" :gutter="0">
          <MCol
            v-bind="view === 'split' ? { span: 6 } : { size: 12 }"
            class="flex flex-col h-full"
            :class="{ 'pr-2': view === 'split' }"
          >
            <FlotoFixedView :no-height="listSlotData.items.length !== 0">
              <div v-if="view === 'split'">
                <div
                  class="py-3 flex items-center"
                  :class="{
                    'bulk-action-header px-2': listSlotData.selectedItemIds.length,
                  }"
                >
                  <MTooltip v-if="listSlotData.selectedItemIds.length">
                    <template #trigger>
                      <a class="mr-2" @click="listSlotData.toggleSelectAll(false)">
                        <MIcon name="minus-square" size="lg" />
                      </a>
                    </template>
                    {{ t('unselect_all') }}
                  </MTooltip>
                  <slot
                    :name="listSlotData.selectedItemIds.length ? 'bulk-actions' : 'sort-controls'"
                    :sorted-column="listSlotData.sortedColumn"
                    :apply-sort="listSlotData.applySort"
                    :refresh-list="listSlotData.reset"
                    :toggle-select-all="listSlotData.toggleSelectAll"
                    :selected-item-ids="listSlotData.selectedItemIds"
                    :selected-item-full-details="listSlotData.selectedItemFullDetails"
                    :items="listSlotData.items"
                  >
                  </slot>
                </div>
              </div>
              <FlotoScrollView class="flex-grow-1 position-relative d-flex flex-column">
                <div
                  class="flex flex-col min-w-0"
                  :class="{
                    'flex-1 h-full': listSlotData.items.length === 0,
                  }"
                >
                  <ActiveTechniciansProvider>
                    <SuggestedFieldValuesProvider
                      :module-name="moduleName"
                      :resource-list="listSlotData.items"
                      check-listing-columns-condition
                    >
                      <ListTable
                        v-if="listSlotData.items.length >= 0 || view === 'list'"
                        :key="`${columns.length}`"
                        :shrink-table="false"
                        :selectable="selectable"
                        :resource-name="resourceName"
                        :columns="columns"
                        :view="view"
                        :show-no-data="view !== 'split'"
                        v-bind="listSlotData"
                        @update="listSlotData.update"
                        @item-click="listSlotData.activateItem"
                      >
                        <template #row="rowSlotData">
                          <slot name="row" v-bind="rowSlotData" />
                        </template>
                      </ListTable>
                    </SuggestedFieldValuesProvider>
                  </ActiveTechniciansProvider>
                  <FlotoNoData v-if="listSlotData.items.length === 0 && view === 'split'" />
                </div>
              </FlotoScrollView>
              <template
                v-if="
                  view === 'split' &&
                  listSlotData.items.length !== 0 &&
                  shouldShowPagination(listSlotData.pageInfo.total)
                "
              >
                <MDivider class="my-1" />
                <div class="text-right mb-1">
                  <div class="inline-flex">
                    <MPagination
                      v-model="listSlotData.pageInfo.current"
                      :hide-on-single-page="false"
                      size="small"
                      :page-size="listSlotData.pageInfo.pageSize"
                      show-size-changer
                      :total="listSlotData.pageInfo.total"
                      @change="listSlotData.navigateToPage"
                      @update:page-size="listSlotData.changePageSize"
                    >
                      <template #buildOptionText="slotData">
                        <!-- slot prop object, not a ref -->
                        <!-- nosemgrep: semgrep.no-value-in-template -->
                        <span>{{ slotData.value }}</span>
                      </template>
                    </MPagination>
                  </div>
                </div>
              </template>
            </FlotoFixedView>
          </MCol>
          <MCol
            v-if="view === 'split'"
            v-bind="view === 'split' ? { span: 18 } : { size: 12 }"
            class="flex flex-col flex-1 overflow-hidden left-shadow-only"
          >
            <FlotoFixedView class="h-full">
              <slot
                v-if="listSlotData.activeItem"
                name="detail"
                :replace-item="listSlotData.replaceItem"
                :item="listSlotData.activeItem"
              />
              <div v-else class="h-full flex items-center justify-center">
                <FlotoNoData
                  :message="t('select_item_to_view_details') || 'Select an item to view details'"
                />
              </div>
            </FlotoFixedView>
          </MCol>
        </MRow>
      </div>
      <div v-else class="w-full flex flex-col flex-1 mt-4 pb-8 h-full">
        <FlotoScrollView class="h-full">
          <div class="h-full mx-3">
            <ChangeCalendarView v-bind="listSlotData" />
          </div>
        </FlotoScrollView>
      </div>
    </template>

    <template #pagination>
      <span v-if="view === 'split' || view === 'calendar'" />
    </template>

    <template v-for="(_, name) in availableScopedSlots" :key="name" #[name]="nestedSlot">
      <slot :name="name" v-bind="nestedSlot" />
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, nextTick, useSlots, useAttrs, getCurrentInstance, watch } from 'vue'
import Omit from 'lodash/omit'
import { transformSearchCriteriasForServer, isArchivedQualExist } from '@data/search'
import { usePageComputed, usePageMethods } from '@state/page'
import { shouldShowPagination } from '@utils/pagination'
import ListTable from '@components/table/list-table.vue'
import ChangeCalendarView from './change-calendar-view.vue'
import RequestKanbanView from './request-kanban-view.vue'
import ActiveTechniciansProvider from '@components/providers/active-technicians-provider.vue'
import SuggestedFieldValuesProvider from '@components/providers/suggested-field-value-provider.vue'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import constants from '@/constants'
import { restoredPageFrom } from '@utils/restored-page'

// Define component name
defineOptions({
  name: 'ListWithPreviewLayout',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  hideSearchBar: { type: Boolean, default: false },
  fetchImmediate: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  selectable: { type: Boolean, default: true },
  moduleName: { type: String, required: true },
  resourceName: { type: String, required: true },
  fetchFn: { type: Function, required: true },
  updateFn: { type: Function, required: true },
  deleteFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
  columns: { type: Array, required: true },
  view: { type: String, default: 'list' },
  allowSplitView: { type: Boolean, default: true },
  allowCalendarView: { type: Boolean, default: false },
  allowKanbanView: { type: Boolean, default: false },
  defaultQualifications: { type: Object, default: null },
  dashboardModuleName: { type: String, default: null },
  searchTitle: { type: String, default: null },
  defaultSort: { type: String, default: undefined },
})

// Emit
const emit = defineEmits(['viewChange', 'pageChange', 'navigate-to-item'])

// Composables
import { useI18n } from '@/composables/useI18n'
const { t } = useI18n()
const tc = (key) => t(key) // Fallback for tc to t
const slots = useSlots()
const attrs = useAttrs()
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const { hasAiLicense } = useAiTextIntelligenceComputed(constants.AI_SENTIMENT_ANALYSIS)

// Refs
const crudContainerRef = ref(null)
const currentPage = ref(1)

// Computed properties
const availableScopedSlots = computed(() => {
  if (props.view === 'split') {
    return Omit(slots, ['bulk-actions'])
  }
  return slots
})

const searchCriterias = computed(() => {
  const getter = pageComputed[`${props.moduleName}SearchCriterias`]
  return getter ? getter() : {}
})

const isSearchDirty = computed(() => {
  const getter = pageComputed[`${props.moduleName}SearchDirty`]
  return getter ? getter() : false
})

const currentSelectedSearch = computed(() => {
  const getter = pageComputed[`${props.moduleName}SelectedSearch`]
  return getter ? getter() : {}
})

const ticketPageData = computed(() => {
  const getter = pageComputed[`${props.moduleName}PageData`]
  return getter ? getter() : {}
})

currentPage.value = restoredPageFrom(ticketPageData.value)

const listSize = computed(() => {
  if (props.view === 'split') {
    return { xxl: 4, xl: 4, lg: 5, md: 6 }
  }
  return { size: 12 }
})

const previewSize = computed(() => {
  if (props.view === 'split') {
    return { xxl: 8, xl: 8, lg: 7, md: 6 }
  }
  return { size: 0 }
})

// Watchers
watch(
  () => props.view,
  (newView, oldView) => {
    if (newView === 'split' && oldView !== 'split') {
      // When switching to split view, ensure first item is selected
      nextTick(() => {
        const items = crudContainerRef.value?.items || []
        if (items.length > 0 && !crudContainerRef.value?.activeItem) {
          crudContainerRef.value?.activateItem(items[0])
        }
        // Force refresh to ensure proper layout
        if (crudContainerRef.value) {
          crudContainerRef.value.$forceUpdate?.()
        }
      })
    } else if (newView === 'list' && oldView === 'split') {
      // Clear selection when switching to list view
      crudContainerRef.value?.resetActiveItem?.()
    }
  }
)

// Methods
const handleItemClick = (listSlotData, item) => {
  if (props.view === 'split') {
    listSlotData.activateItem(item)
  } else if (props.view === 'list') {
    // In list view, emit navigate-to-item to navigate to detail page
    emit('navigate-to-item', item)
  }
}

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
  // Auto-select first item in split view if no item is selected
  if (props.view === 'split' && items.length > 0 && !crudContainerRef.value?.activeItem) {
    nextTick(() => {
      crudContainerRef.value?.activateItem(items[0])
    })
  }
}

const handleItemSelected = (item) => {
  if (props.view === 'list') {
    emit('navigate-to-item', item)
  } else {
    nextTick(() => {
      crudContainerRef.value?.setActiveItem(item)
    })
  }
}

const handleSearchChange = (search, refreshList) => {
  if (search.systemName && search.systemName.indexOf('archive') >= 0) {
    emit('viewChange', 'list')
  }
  refreshList()
}

const setItemIds = (ids) => {
  if (pageMethods.setPageListIds) {
    pageMethods.setPageListIds(props.moduleName, ids)
  }
}

const fetchResources = (...args) => {
  const transformedCriteria = transformSearchCriteriasForServer(
    props.moduleName,
    searchCriterias.value
  )
  return props.fetchFn(transformedCriteria, ...args).then((data) => {
    const limit = args[0]
    const offSet = args[1]
    const current = offSet / limit + 1
    if (pageMethods.setPageData) {
      pageMethods.setPageData(props.moduleName, {
        current,
      })
    }
    return data
  })
}

const refresh = () => {
  if (crudContainerRef.value) {
    crudContainerRef.value.refresh()
  }
}

// Expose methods for parent component access
defineExpose({
  refresh,
})
</script>

<style lang="less" scoped>
// Minimal required styles for crud container
.resource-list-table-layout {
  /deep/ .crud-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-height: 0;
  }
}

// Fade transition
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
