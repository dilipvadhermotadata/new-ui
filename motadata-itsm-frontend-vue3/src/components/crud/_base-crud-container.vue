<template>
  <FlotoFixedView :gutter="0" :no-height="scrollable">
    <FlotoPaginatedList
      v-slot="{
        loading,
        loadingMore,
        items,
        removeItem,
        appendItem,
        replaceItem,
        reset,
        prependItem,
        loadMoreItems,
        shouldRenderPagination,
        paginationMode,
        nextPage,
        navigateToPage,
        previousPage,
        pageInfo,
        error,
        replaceAllItems,
        toggleSelectItem,
        toggleSelectAll,
        selectedItemIds,
        selectedItemFullDetails,
        currentPageSelectedItemIds,
        sortedColumn,
        applySort,
        changePageSize,
        currentCursorPosition,
        currentOffset,
      }"
      ref="list"
      :allow-keyboard-navigation="allowKeyboardNavigation"
      :immediate="immediate"
      :default-sort="defaultSort"
      :fetch-fn="fetchFn"
      :page-size="currentPageSize"
      :page="page"
      :restore-through-refresh="restoreThroughRefresh"
      :paging="paging"
      :item-key-prop="itemKeyProp"
      :max-allowed-selection="maxAllowedSelection"
      :default-selected-item-ids="defaultSelectedItemIds"
      @items-received="handleNewItemsReceived"
      @selection-change="$emit('selection-change', $event)"
      @select-item="$emit('select-item', $event)"
    >
      <!-- Update currentItems when items change -->
      <div v-if="items" style="display: none" @vue:mounted="currentItems = items"></div>
      <div v-if="items" style="display: none" @vue:updated="currentItems = items"></div>

      <div class="flex flex-col min-w-0 w-full min-h-0" style="flex: 1">
        <FlotoCrud
          ref="crud"
          v-slot="{
            activateItem,
            editingItem,
            create,
            edit,
            submitForm,
            remove,
            hideForm,
            processing,
            activeItem,
            resetActiveItem,
            setProcessing,
            resetForm,
          }"
          :update-fn="updateFn"
          :create-fn="createFn"
          :delete-fn="deleteFn"
          :get-fn="getFn"
          :default-item="defaultItem"
          @form-hide="$emit('form-hide')"
        >
          <div class="flex flex-col h-full">
            <div :class="{ 'px-4': scrollable && usePadding }">
              <slot
                name="add-controls"
                :create="create"
                :loading="loading"
                :append-item="appendItem"
                :refresh-list="reset"
                :activate-item="activateItem"
                :active-item="activeItem"
                :sorted-column="sortedColumn"
                :apply-sort="applySort"
                :items="items"
                :reset-active-item="resetActiveItem"
              ></slot>
            </div>

            <!-- Form slot -->
            <slot
              name="form"
              :editing-item="editingItem"
              :submit="
                getSubmitEditingItemFormHandler(
                  submitForm,
                  editingItem,
                  hideForm,
                  replaceItem,
                  prependItem,
                  appendItem
                )
              "
              :cancel="hideForm"
              :default-item="defaultItem"
            >
              <!-- Default form as drawer -->
              <FlotoDrawerForm
                ref="drawerFormRef"
                :width="formWidth"
                :open="editingItem !== null"
                @show="setProcessing(false)"
                @submit="
                  handleFormSubmit(
                    submitForm,
                    editingItem,
                    hideForm,
                    editingItem.id ? replaceItem : prependNewItem ? prependItem : appendItem
                  )
                "
                @cancel="hideForm"
              >
                <template v-if="editingItem" v-slot:header>
                  <slot name="form-header" :item="editingItem"></slot>
                </template>
                <slot
                  v-if="editingItem"
                  name="form-items"
                  :item="editingItem"
                  :reset-form="
                    getResetFormHandler(
                      resetForm,
                      items.find((i) => i.id === editingItem.id)
                    )
                  "
                ></slot>
                <template v-if="editingItem" v-slot:actions="{ hide, submit, ...formSlotData }">
                  <slot
                    name="form-actions"
                    :processing="processing"
                    :item="editingItem"
                    :cancel="hide"
                    :submit="submit"
                    :reset-form="
                      getResetFormHandler(
                        resetForm,
                        items.find((i) => i.id === editingItem.id)
                      )
                    "
                    v-bind="formSlotData"
                  ></slot>
                </template>
              </FlotoDrawerForm>
            </slot>

            <slot name="before-list"></slot>

            <!-- Bulk action section -->
            <!-- Bulk actions get refreshCurrentPage, not reset: acting on page N
                 must leave the user on page N. reset() re-reads the `page` prop,
                 which holds the page restored at setup, so it would jump back.
                 refreshCurrentPage still clears the FULL selection (all pages),
                 so the bulk-action bar drops and no stale ids survive. -->
            <slot
              name="bulk-action-section"
              :refresh-list="refreshCurrentPage"
              :toggle-select-all="toggleSelectAll"
              :selected-item-ids="selectedItemIds"
              :items="items"
            >
              <div
                v-if="selectedItemIds.length && slots['bulk-actions']"
                :class="{ 'px-4': scrollable && usePadding }"
              >
                <div class="p-3 flex items-center bulk-action-header">
                  <MTooltip v-if="currentPageSelectedItemIds.length">
                    <template v-slot:trigger>
                      <FlotoAnchorLink
                        :aria-label="$t('unselect')"
                        class="mr-2"
                        @click="toggleSelectAll(false)"
                      >
                        <MIcon name="minus-square" size="lg" />
                      </FlotoAnchorLink>
                    </template>
                    {{ t('unselect') }}
                  </MTooltip>
                  <MCheckbox
                    v-else-if="maxAllowedSelection === 0 && items.length > 0"
                    class="!mr-2"
                    :checked="
                      currentPageSelectedItemIds.length === items.length && items.length > 0
                    "
                    @change="toggleSelectAll"
                  />
                  <!-- refreshCurrentPage, not reset — see bulk-action-section above. -->
                  <slot
                    name="bulk-actions"
                    :refresh-list="refreshCurrentPage"
                    :toggle-select-all="toggleSelectAll"
                    :selected-item-ids="selectedItemIds"
                    :selected-item-full-details="selectedItemFullDetails"
                    :items="items"
                  />
                  <span
                    class="mx-1 justify-self-end"
                    :class="{
                      'text-secondary-yellow': selectedItemIds.length > 100,
                    }"
                  >
                    (Total {{ selectedItemIds.length }} records selected.
                    {{
                      selectedItemIds.length > 100
                        ? 'At a time, the selection of a maximum of 100 records is allowed'
                        : ''
                    }}
                    <FlotoAnchorLink aria-label="Unselect All" @click="toggleSelectAll(false, true)"
                      >Unselect All</FlotoAnchorLink
                    >)
                  </span>
                </div>
              </div>
            </slot>

            <!-- Main content area -->
            <div class="flex flex-1 flex-col min-h-0" :class="{ 'h-full': asTable }">
              <FlotoContentLoader :loading="loading" :skeleton="skeleton">
                <template v-if="slots.waiting" #waiting>
                  <slot name="waiting" />
                </template>
                <MRow
                  class="flex-1 flex-no-wrap overflow-hidden min-h-0"
                  :class="{ 'h-full': asTable }"
                  :gutter="0"
                >
                  <MCol class="min-w-0 h-full" :class="{ 'flex flex-col': asTable }">
                    <component
                      :is="scrollable ? 'FlotoScrollView' : 'div'"
                      ref="internalScrollView"
                      :show-duration="$attrs['scroll-show-duration']"
                      :suppress-x="$attrs['scroll-suppress-x']"
                      class="h-full crud-scroll-view"
                      :class="{ 'flex flex-col': asTable && !scrollable }"
                    >
                      <div
                        class="flex flex-1 flex-col h-full"
                        :class="{
                          'px-4': scrollable && usePadding,
                          'min-h-0': asTable,
                        }"
                      >
                        <!-- List items slot -->
                        <slot
                          v-if="!loading && !error"
                          name="list-items"
                          v-bind="{
                            submit: getSubmitEditingItemFormHandler(
                              submitForm,
                              editingItem,
                              hideForm,
                              replaceItem,
                              prependItem,
                              appendItem
                            ),
                            items,
                            edit,
                            create,
                            activeItem,
                            activateItem,
                            sortedColumn,
                            applySort,
                            update: (payload, item) => {
                              return submitForm(payload, item).then((response) => {
                                replaceItem(response, item)
                                if (response.id === (activeItem || {}).id) {
                                  activateItem(response, item)
                                }
                              })
                            },
                            appendItem,
                            prependItem,
                            replaceItem,
                            removeItem,
                            remove: (x) => remove(x).then(() => removeItem(x)),
                            reset,
                            replaceAllItems,
                            resetActiveItem,
                            toggleSelectItem,
                            toggleSelectAll,
                            selectedItemIds,
                            selectedItemFullDetails,
                            navigateToPage,
                            changePageSize,
                            pageInfo,
                            currentCursorPosition,
                            currentOffset,
                          }"
                        >
                          <!-- Table mode -->
                          <span
                            v-if="selectedItemIds.length && !slots['bulk-actions']"
                            class="py-1"
                            :class="{
                              'text-secondary-yellow': selectedItemIds.length > 100,
                            }"
                          >
                            Total {{ selectedItemIds.length }} records selected.
                            {{
                              selectedItemIds.length > 100
                                ? 'At a time, the selection of a maximum of 100 records is allowed'
                                : ''
                            }}
                            <FlotoAnchorLink @click="() => toggleSelectAll(false, true)">
                              Unselect All
                            </FlotoAnchorLink>
                          </span>
                          <ResizableTable
                            v-if="asTable"
                            :use-scroll="!scrollable"
                            :disabled="isDisabled(selectedItemIds)"
                            sticky-headers
                            v-bind="
                              items.length === 0 ? { minHeight: 0 } : { minHeight: tableMinHeight }
                            "
                          >
                            <table
                              key="tabular-list"
                              class="item-list-table w-full"
                              :style="{ minWidth: tableMinWidth }"
                            >
                              <thead
                                v-if="
                                  !(selectedItemIds.length && slots['bulk-actions']) &&
                                  hideTableHeaders !== true
                                "
                              >
                                <tr>
                                  <td v-if="selectable" class="checkbox sticky">
                                    <MTooltip v-if="currentPageSelectedItemIds.length">
                                      <template v-slot:trigger>
                                        <a class="mr-2" @click="toggleSelectAll(false)">
                                          <MIcon name="minus-square" size="lg" />
                                        </a>
                                      </template>
                                      {{ t('unselect') }}
                                    </MTooltip>
                                    <MCheckbox
                                      v-else-if="maxAllowedSelection === 0 && items.length > 0"
                                      :checked="
                                        currentPageSelectedItemIds.length === items.length &&
                                        items.length > 0
                                      "
                                      @change="toggleSelectAll"
                                    />
                                  </td>
                                  <td
                                    v-for="column in columns"
                                    :key="column.key"
                                    class="text-ellipsis sticky"
                                    :class="{
                                      [column.class || '']: true,
                                      'non-resizable': column.resizable === false,
                                    }"
                                    :style="columnStyle(column)"
                                    :data-initial-width="column.width"
                                    :align="column.align ? column.align : undefined"
                                  >
                                    <div class="flex items-center">
                                      <span class="min-w-0 flex-1 text-ellipsis">
                                        <slot :name="`header-${column.key}`" :column="column">
                                          {{ column.name }}
                                        </slot>
                                      </span>
                                      <MIcon
                                        v-if="column.sortable"
                                        class="cursor-pointer ml-2 mr-2"
                                        :name="
                                          sortedColumn
                                            ? sortedColumn.replace('-', '') === column.key
                                              ? /^-/.test(sortedColumn)
                                                ? 'sort-up'
                                                : 'sort-down'
                                              : 'sort'
                                            : 'sort'
                                        "
                                        @click="applySort(column.key)"
                                      />
                                    </div>
                                  </td>
                                </tr>
                              </thead>
                              <SortableList
                                v-if="items.length"
                                :model-value="items"
                                tag="tbody"
                                :item-key-prop="itemKeyProp"
                                :disabled="!sortable"
                                handle=".drag-handle"
                                @drag-start="(event) => emit('drag-start', event)"
                                @drag-end="(event) => emit('drag-end', event)"
                                @update="handleItemsOrderChange($event, items, replaceAllItems)"
                              >
                                <template #item="{ item, index }">
                                  <td v-if="selectable" class="checkbox">
                                    <MCheckbox
                                      :checked="
                                        selectedItemIds.indexOf(item.id) >= 0 ||
                                        defaultSelected.indexOf(item.id) >= 0
                                      "
                                      :disabled="
                                        (selectedDisabled &&
                                          defaultSelected.indexOf(item.id) >= 0) ||
                                        item.disableSelection
                                      "
                                      @change="toggleSelectItem(item)"
                                    />
                                  </td>
                                  <template v-for="column in columns" :key="column.key">
                                    <slot
                                      :name="column.key"
                                      :activate-item="activateItem"
                                      :index="index"
                                      :edit="() => edit(item)"
                                      :create="(payload) => create(payload)"
                                      :refresh-list="reset"
                                      :active-item="activeItem"
                                      :is-first-item="index === 0"
                                      :is-last-item="index === items.length - 1"
                                      :update="
                                        (payload) =>
                                          submitForm(payload).then((response) =>
                                            replaceItem(response)
                                          )
                                      "
                                      :remove="() => remove(item).then(() => removeItem(item))"
                                      :item="item"
                                      :items="items"
                                      :reset-active-item="resetActiveItem"
                                      :current-cursor-position="currentCursorPosition"
                                      :current-offset="currentOffset"
                                      :toggle-select-all="toggleSelectAll"
                                      :processing="processing"
                                    >
                                      <td class="text-ellipsis">
                                        {{ item[column.key] }}
                                      </td>
                                    </slot>
                                  </template>
                                </template>
                              </SortableList>
                            </table>
                          </ResizableTable>

                          <!-- Non-table mode -->
                          <div v-if="items.length && !asTable && !loading" class="flex-1">
                            <slot
                              v-for="(item, index) in items"
                              :index="index"
                              :is-first-item="index === 0"
                              :is-last-item="index === items.length - 1"
                              :activate-item="activateItem"
                              :edit="() => edit(item)"
                              :create="(payload) => create(payload)"
                              :active-item="activeItem"
                              :reset-active-item="resetActiveItem"
                              :current-cursor-position="currentCursorPosition"
                              :current-offset="currentOffset"
                              :replace-all-items="replaceAllItems"
                              :update="
                                (payload) =>
                                  submitForm(payload).then((response) => {
                                    replaceItem(response)
                                    if (response.id === (activeItem || {}).id) {
                                      activateItem(response)
                                    }
                                  })
                              "
                              :remove="() => remove(item).then(() => removeItem(item))"
                              :replace-item="replaceItem"
                              name="item"
                              :item="item"
                              :sorted-column="sortedColumn"
                              :apply-sort="applySort"
                              :toggle-select-item="() => toggleSelectItem(item)"
                              :is-selected="selectedItemIds.indexOf(item.id) >= 0"
                            >
                            </slot>
                          </div>
                        </slot>

                        <!-- No data slot -->
                        <slot
                          v-if="!items.length && !error && showNoData && !loading"
                          name="no-data"
                        >
                          <FlotoNoData :size="messageSize" />
                        </slot>

                        <!-- Error slot -->
                        <slot v-if="error" name="error" :refresh="reset" :error="error">
                          <FlotoLoadError
                            :size="messageSize"
                            :authorization-error="error.response && error.response.status === 403"
                          >
                            <MButton @click="reset">
                              {{ t('reload') }}
                            </MButton>
                          </FlotoLoadError>
                        </slot>
                      </div>
                    </component>
                  </MCol>
                </MRow>

                <!-- Pagination -->
                <slot
                  v-if="
                    (!perPage || paginationMode === 'loadmore') &&
                    pageInfo.total > 0 &&
                    (paginationMode === 'loadmore'
                      ? shouldRenderPagination
                      : shouldShowPagination(pageInfo.total)) &&
                    !loading
                  "
                  name="pagination"
                  :pagination-mode="paginationMode"
                  :load-more-items="loadMoreItems"
                  :next-page="nextPage"
                  :previous-page="previousPage"
                  :navigate-to-page="navigateToPage"
                  :change-page-size="changePageSize"
                  :page-info="pageInfo"
                >
                  <MRow class="my-1" :class="{ 'px-4': scrollable && usePadding }" :gutter="0">
                    <MCol
                      :class="{
                        'text-center': paginationMode === 'loadmore',
                        'text-right': paginationMode === 'paging',
                      }"
                    >
                      <MButton
                        v-if="
                          shouldRenderPagination && paginationMode === 'loadmore' && !loadingMore
                        "
                        :loading="loading"
                        @click="loadMoreItems"
                      >
                        {{ t('load_more') }}
                      </MButton>
                      <MDivider v-if="paginationMode !== 'loadmore'" class="mt-0 !mb-1" />
                      <MPagination
                        v-if="paginationMode !== 'loadmore'"
                        v-model="pageInfo.current"
                        class="px-4"
                        :hide-on-single-page="false"
                        size="small"
                        :page-size="pageInfo.pageSize"
                        show-size-changer
                        :total="pageInfo.total"
                        :show-total="
                          (total, range) =>
                            $t('pagination_info', {
                              from: range[0],
                              to: range[1],
                              total,
                              item: resourceName || 'items',
                            })
                        "
                        @change="
                          (page, pageSize) => {
                            navigateToPage(page, pageSize)
                            handlePageChange()
                          }
                        "
                        @update:page-size="changePageSize"
                      >
                        <template #buildOptionText="slotData">
                          <!-- slot prop object, not a ref -->
                          <!-- nosemgrep: semgrep.no-value-in-template -->
                          <span>{{ slotData.value }}</span>
                        </template>
                      </MPagination>
                    </MCol>
                  </MRow>
                </slot>

                <slot
                  name="after-list"
                  :selected-item-ids="selectedItemIds"
                  :refresh-list="reset"
                ></slot>

                <!-- Load more loading -->
                <MRow
                  v-if="loadingMore && paginationMode === 'loadmore'"
                  class="w-full mt-4"
                  :class="{ 'px-4': scrollable && usePadding }"
                  :gutter="0"
                >
                  <MCol :xxl="12">
                    <slot name="loading">
                      <MPlaceholder
                        width="100%"
                        :height="200"
                        primary-color="var(--loader-primary-color)"
                        secondary-color="var(--loader-secondary-color)"
                      />
                    </slot>
                  </MCol>
                </MRow>
              </FlotoContentLoader>
            </div>

            <!-- Default slot -->
            <slot
              v-bind="{
                activeItem,
                activateItem,
                resetActiveItem,
                editingItem,
                appendItem,
                prependItem,
                replaceItem,
                removeItem,
                toggleSelectItem: () => toggleSelectItem(item),
                selectedItemIds,
                remove: (item) => remove(item).then(() => removeItem(item)),
                reset,
                items,
                update: (payload) =>
                  submitForm(payload).then((response) => {
                    replaceItem(response)
                    if (response.id === (activeItem || {}).id) {
                      activateItem(response)
                    }
                  }),
                loading,
              }"
            />
          </div>
        </FlotoCrud>
      </div>
    </FlotoPaginatedList>
  </FlotoFixedView>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, useSlots, defineProps, defineEmits, defineExpose, inject } from 'vue'
import Pick from 'lodash/pick'
import ResizableTable from '../table/resizable-table.vue'
import SortableList from '../sortable/sortable-list.vue'
import CloneDeep from 'lodash/cloneDeep'
import { usePreferenceComputed } from '@state/preference/helpers'
import { shouldShowPagination } from '@utils/pagination'
const { t, tc } = useI18n()
defineOptions({
  name: 'FlotoCrudContainer',
})

// Composables
const { userPreferences } = usePreferenceComputed()

// Props
const props = defineProps({
  moduleName: { type: String, default: undefined },
  allowKeyboardNavigation: { type: Boolean, default: false },
  allAvailableColumns: { type: Array, default: undefined },
  columns: { type: Array, required: false, default: undefined },
  hideTableHeaders: { type: Boolean, default: false },
  //eslint-disable-next-line
  paging: { type: Boolean, default: true },
  asTable: { type: Boolean, default: false },
  // Reserved height under the rows. 0 lets the table size to its content.
  tableMinHeight: { type: Number, default: 150 },
  //eslint-disable-next-line
  immediate: { type: Boolean, default: true },
  selectable: { type: Boolean, default: false },
  descendingSorting: { type: Boolean, default: false },
  //eslint-disable-next-line
  scrollable: { type: Boolean, default: false },
  perPage: { type: Number, default: undefined },
  defaultSort: { type: String, default: undefined },
  fetchFn: { type: Function, required: true },
  updateFn: { type: Function, required: false, default: undefined },
  createFn: { type: Function, required: false, default: undefined },
  deleteFn: { type: Function, required: false, default: undefined },
  getFn: { type: Function, required: false, default: undefined },
  bulkUpdateFn: { type: Function, required: false, default: undefined },
  //eslint-disable-next-line
  showNoData: { type: Boolean, default: true },
  defaultItem: {
    type: Object,
    default: undefined,
  },
  prependNewItem: {
    type: Boolean,
    default: false,
  },
  resourceName: { type: String, default: undefined },
  sortable: { type: Boolean, default: false },
  maxAllowedSelection: { type: Number, default: 0 },
  formWidth: { type: [Number, String], default: undefined },
  messageSize: { type: String, default: undefined },
  defaultSelected: {
    type: Array,
    default() {
      return []
    },
  },
  itemKeyProp: { type: String, default: 'id' },
  defaultSelectedItemIds: {
    type: Array,
    default() {
      return []
    },
  },
  selectedDisabled: { type: Boolean, default: false },
  page: { type: Number, default: 1 },
  // Forwarded to FlotoPaginatedList — see refresh() there.
  restoreThroughRefresh: { type: Boolean, default: true },
  //eslint-disable-next-line
  usePadding: { type: Boolean, default: true },
  skeleton: { type: String, default: 'table' },
})

// Emits
const emit = defineEmits([
  'items-received',
  'selection-change',
  'select-item',
  'form-hide',
  'submitted',
  'drag-start',
  'drag-end',
])

// Refs
const list = ref(null)
const crud = ref(null)
const drawerFormRef = ref(null)
const internalScrollView = ref(null)
const scrollContext = inject('floto-scroll-context', null)

// Add a ref to store items from FlotoPaginatedList
const currentItems = ref([])

// Slots
const slots = useSlots()

// Computed
const currentPageSize = computed(() => {
  // This would need to be connected to your preference system
  return props.perPage || userPreferences.value.pageSize
})

// Add computed property to expose items
const items = computed(() => currentItems.value)

// Methods
const getSubmitEditingItemFormHandler = (
  submitFn,
  editingItem,
  hideForm,
  replaceItem,
  prependItem,
  appendItem
) => {
  return (payload) =>
    handleFormSubmit(
      submitFn,
      payload || editingItem,
      hideForm,
      editingItem && editingItem.id ? replaceItem : props.prependNewItem ? prependItem : appendItem
    )
}

const getResetFormHandler = (resetFormFn, editingItem) => {
  return (payload) => resetFormFn(payload || editingItem)
}

const columnStyle = (column) => {
  return Pick(column, ['width', 'minWidth'])
}

// fixed layout gives width-less columns only leftover space; a floor makes it scroll instead
const tableMinWidth = computed(() =>
  props.columns?.length
    ? `${props.columns.reduce(
        (sum, column) => {
          const width = column.width || column.minWidth
          return sum + (/^\d+px$/.test(width) ? parseInt(width, 10) : 120)
        },
        props.selectable ? 40 : 0
      )}px`
    : undefined
)

const handleNewItemsReceived = (items) => {
  // Update currentItems when new items are received
  currentItems.value = items
  emit('items-received', items)
  if (crud.value) {
    const i = crud.value.getCurrentActiveItem()
    if (i && i.id) {
      const foundItem = items.find(({ id }) => id === i.id)
      if (!foundItem) {
        crud.value.resetActiveItem()
      }
    }
  }
}

const handleFormSubmit = (submitFn, updatedItem, hideForm, resultActionFn) => {
  return submitFn(updatedItem).then((response) => {
    hideForm()
    if (response) {
      emit('submitted', response)
      resultActionFn(response)
    }
  })
}

const handleItemsOrderChange = (event, items, replaceAllFn) => {
  const untouchedItems = CloneDeep(items)
  if (!props.bulkUpdateFn) {
    throw new Error('Bulk Update function is not defined')
  }
  let sortedItems = CloneDeep(event.items)
  let allItems = CloneDeep(event.items)
  if (props.descendingSorting) {
    sortedItems = sortedItems.reverse()
    allItems = allItems.reverse()
  }
  const updatedItems = sortedItems.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  replaceAllFn(event.items)
  const idsToUpdate = event.updatedItems.map((i) => i.id)
  const itemsToUpdate = idsToUpdate.map((id) => updatedItems.find((i) => i.id === id))
  props.bulkUpdateFn(itemsToUpdate, allItems).catch(() => {
    replaceAllFn(untouchedItems)
  })
}

const refresh = () => {
  list.value?.refresh()
}

// Arg-less on purpose: this is bound straight into slots as `refresh-list`, so
// a consumer using it as an event handler would otherwise pass a truthy Event.
const refreshCurrentPage = () => {
  list.value?.refreshCurrentPage()
}

// For auto-refresh timers — refreshes in place without touching selection.
const backgroundRefresh = () => {
  list.value?.refreshCurrentPage(true)
}

const startLoading = () => {
  list.value?.startLoading()
}

const showCreateForm = (defaultValue) => {
  crud.value.showForm(defaultValue)
}

const editItem = (item) => {
  crud.value.editItem(item)
}

const setActiveItem = (item) => {
  crud.value.markItemAsActive(item)
}

const deleteItem = (item) => {
  list.value.remove(item)
}

const addItem = (item, prepend = false) => {
  list.value[prepend ? 'prepend' : 'append'](item)
}

const isDisabled = (selectedItemIds) => {
  if ((selectedItemIds.length && slots['bulk-actions']) || props.hideTableHeaders) {
    return true
  }
  return false
}

const handlePageChange = () => {
  if (props.scrollable && internalScrollView.value && internalScrollView.value.scrollToTop) {
    internalScrollView.value.scrollToTop()
  } else if (scrollContext && scrollContext.scrollToTop) {
    scrollContext.scrollToTop()
  }
}

// Expose methods for parent components
defineExpose({
  refresh,
  refreshCurrentPage,
  backgroundRefresh,
  startLoading,
  showCreateForm,
  editItem,
  setActiveItem,
  deleteItem,
  addItem,
  items,
})
</script>
