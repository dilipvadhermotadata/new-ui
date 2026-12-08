<template>
  <FlotoCrudContainer
    ref="manageDashboardListRef"
    :fetch-fn="getManagedDashboard"
    :delete-fn="deleteDashboard"
    :update-fn="updateManagedDashboard"
    selectable
    :show-no-data="false"
    :per-page="1000"
    class="!h-full px-4"
  >
    <template #add-controls="{ refreshList }">
      <FlotoPageHeader
        :back-link="getModuleRoute('dashboard')"
        use-divider
        :use-padding="false"
        :title="`${t('manage_dashboard')}`"
      >
        <template #after-title>
          <CreateDashboardDrawer
            v-if="iscustomDashboardAccess && dashboardCanCreate"
            :cxo-users="cxoUsers"
            @refresh="refresh"
          >
            <template #trigger>
              <MButton variant="primary">
                <MIcon name="plus" size="sm" class="mr-1" />
                {{ __t('create_dashboard') }}
              </MButton>
            </template>
          </CreateDashboardDrawer>
        </template>
      </FlotoPageHeader>
      <div class="flex flex-col gap-3 my-3">
        <MTab v-model:activeKey="tab" @change="refreshList()">
          <MTabPane
            v-for="option in tabOptions"
            :key="option.key"
            :tab="option.count === undefined ? option.label : `${option.label} (${option.count})`"
          />
        </MTab>
        <FlotoSearchBar
          :module-name="Constants.DASHBOARD"
          :allow-save-search="false"
          :persist-criteria="false"
          @change="applyCriteria($event, refreshList)"
        />
      </div>
    </template>
    <!-- own section, not the default #bulk-actions bar: that one replaces the table
         header while a selection is live, and the prototype keeps both on screen -->
    <template #bulk-action-section="{ selectedItemIds, toggleSelectAll, refreshList, items }">
      <div
        v-if="selectedItemIds.length && iscustomDashboardAccess && dashboardCanOpenManagement"
        class="flex items-center gap-2 px-3 py-2 mb-2 rounded-lg bg-[var(--nav-hover-bg)]"
      >
        <span class="mr-auto font-medium">
          {{ t('selected_count', { count: selectedItemIds.length }) }}
        </span>
        <MButton
          v-if="isArchiveTab"
          variant="default"
          @click="restoreDashboards(selectedItemIds, toggleSelectAll)"
        >
          <MIcon name="archive-restore" size="xs" class="mr-1" />
          {{ t('restore') }}
        </MButton>
        <template v-else>
          <MButton
            variant="default"
            :disabled="!selectionOf(items, selectedItemIds).some((i) => i.enabled)"
            @click="disableSelected(items, selectedItemIds, toggleSelectAll, refreshList)"
          >
            <MIcon name="ban" size="xs" class="mr-1" />
            {{ t('disable_all') }}
          </MButton>
          <MButton
            variant="default"
            class="text-secondary-red"
            :disabled="!selectionOf(items, selectedItemIds).some((i) => i.canDelete)"
            @click="
              triggerBulkDelete(selectionOf(items, selectedItemIds), toggleSelectAll, refreshList)
            "
          >
            <MIcon name="archive" size="xs" class="mr-1" />
            {{ t('archive') }}
          </MButton>
        </template>
        <MButton variant="transparent" @click="toggleSelectAll(false, true)">
          {{ t('clear') }}
        </MButton>
      </div>
    </template>
    <template
      #list-items="{
        items,
        selectedItemIds,
        toggleSelectItem,
        toggleSelectAll,
        update,
        remove,
        replaceAllItems,
      }"
    >
      <div class="w-full flex flex-col flex-1">
        <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
          <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
            <FlotoFixedView :no-height="items.length !== 0">
              <div
                :class="rowGrid"
                class="text-sm font-medium text-[var(--neutral-dark)] border-b border-[var(--border-color)]"
              >
                <MCheckbox
                  :checked="items.length > 0 && selectedItemIds.length === items.length"
                  @change="toggleSelectAll"
                />
                <div v-for="column in tableColumns" :key="column.key" class="text-ellipsis">
                  {{ column.name }}
                </div>
              </div>
              <FlotoNoData v-if="!items.length" />
              <VirtualSortableList
                v-else
                :model-value="items"
                tag="div"
                handle=".drag-handle"
                key-field="id"
                :row-height="ROW_HEIGHT"
                :overscan="6"
                :disabled="isFiltered"
                class="flex-1 min-h-0 !max-h-none"
                @update:model-value="handleReorder($event, replaceAllItems)"
              >
                <template #item="{ item }">
                  <div
                    :class="rowGrid"
                    class="group w-full h-full border-b border-[var(--border-color)]"
                  >
                    <MCheckbox
                      :checked="selectedItemIds.includes(item.id)"
                      @change="toggleSelectItem(item)"
                    />
                    <div class="text-ellipsis">
                      <span class="flex items-center gap-1.5">
                        <span class="min-w-0 text-ellipsis font-medium">{{ item.name }}</span>
                        <FlotoAnchorLink
                          :aria-label="t('favourite')"
                          @click.stop="toggleFavourite(item)"
                        >
                          <MIcon
                            name="star"
                            :type="favouriteIdSet.has(item.id) ? 'fas' : 'fal'"
                            size="sm"
                            :class="
                              favouriteIdSet.has(item.id)
                                ? 'text-secondary-yellow!'
                                : 'text-(--neutral-light)! opacity-[0] group-hover:opacity-100 group-focus-within:opacity-100'
                            "
                          />
                        </FlotoAnchorLink>
                        <LazyTooltip v-if="item.id === defaultDashboardId">
                          <template #trigger>
                            <MIcon name="house" size="sm" class="text-[var(--neutral-light)]" />
                          </template>
                          {{ t('default') }}
                        </LazyTooltip>
                      </span>
                    </div>
                    <div class="text-ellipsis">
                      <MTag v-if="categoryName(item.categoryId)" :closable="false">
                        {{ categoryName(item.categoryId) }}
                      </MTag>
                      <span v-else>&mdash;</span>
                    </div>
                    <div class="text-ellipsis">
                      <MTag v-if="item.dashboardAccessLevel === 'public'" :closable="false">
                        {{ t('all_technicians') }}
                      </MTag>
                      <template v-else-if="accessNames(item).length">
                        <MTag :closable="false">{{ accessNames(item)[0] }}</MTag>
                        <MTag v-if="accessNames(item).length > 1" :closable="false">
                          +{{ accessNames(item).length - 1 }}
                        </MTag>
                      </template>
                      <span v-else>&mdash;</span>
                    </div>
                    <div>
                      <MSwitch
                        :disabled="!iscustomDashboardAccess || isArchiveTab"
                        :checked="item.enabled"
                        size="small"
                        class="mr-2"
                        @change="
                          updateManageDashboardList({ ...item, enabled: $event }, items, update)
                        "
                      />
                    </div>
                    <div class="text-ellipsis text-[var(--neutral-light)]">
                      <span v-if="item.updatedTime">{{ timeago(item.updatedTime) }}</span>
                      <span v-else>&mdash;</span>
                    </div>
                    <div class="flex items-center">
                      <LazyTooltip v-if="!isFiltered">
                        <template #trigger>
                          <MButton
                            variant="transparent"
                            :shadow="false"
                            class="small-icon-button cursor-grab! active:cursor-grabbing! drag-handle"
                          >
                            <MIcon name="grip-vertical" />
                          </MButton>
                        </template>
                        {{ t('move') }}
                      </LazyTooltip>
                      <DeferredMount>
                        <template #placeholder>
                          <span class="flex items-center">
                            <span
                              v-for="icon in rowActionIcons(item)"
                              :key="icon"
                              class="flex items-center justify-center shrink-0 w-[var(--icon-size-sm)] h-[var(--icon-size-sm)]"
                              :class="icon === 'trash-alt' && 'ml-1'"
                            >
                              <MIcon
                                :name="icon"
                                :class="
                                  icon === 'trash-alt'
                                    ? '!text-[var(--secondary-red)]'
                                    : '!text-[var(--neutral-regular)]'
                                "
                              />
                            </span>
                          </span>
                        </template>
                        <span v-if="isArchiveTab" class="flex items-center">
                          <template v-if="iscustomDashboardAccess">
                            <LazyTooltip v-if="item.canDelete">
                              <template #trigger>
                                <MButton
                                  variant="transparent"
                                  :shadow="false"
                                  class="small-icon-button"
                                  @click="restoreDashboards([item.id])"
                                >
                                  <MIcon name="archive-restore" />
                                </MButton>
                              </template>
                              {{ t('restore') }}
                            </LazyTooltip>
                            <FlotoDeleteBtn
                              v-if="item.canDelete"
                              only-icon
                              size="lg"
                              :message="
                                t('confirm_delete_permanently_item', { item: tc('dashboard') })
                              "
                              @confirm="remove(item)"
                            />
                          </template>
                        </span>
                        <span v-else class="flex items-center">
                          <LazyTooltip>
                            <template #trigger>
                              <MButton
                                variant="transparent"
                                :shadow="false"
                                class="small-icon-button"
                                @click="currentSelectedDashboard = item"
                              >
                                <MIcon name="calendar" />
                              </MButton>
                            </template>
                            {{ t('schedule_dashboard') }}
                          </LazyTooltip>
                          <LazyTooltip v-if="iscustomDashboardAccess && dashboardCanCreate">
                            <template #trigger>
                              <MButton
                                variant="transparent"
                                :shadow="false"
                                class="small-icon-button"
                                @click="copyManagedDashboard(item)"
                              >
                                <MIcon name="copy" />
                              </MButton>
                            </template>
                            {{ t('duplicate') }}
                          </LazyTooltip>
                          <LazyTooltip v-if="dashboardHasAnyWrite">
                            <template #trigger>
                              <MButton
                                variant="transparent"
                                :shadow="false"
                                class="small-icon-button"
                                @click="openHistory(item)"
                              >
                                <MIcon name="history" />
                              </MButton>
                            </template>
                            {{ t('history') }}
                          </LazyTooltip>
                          <FlotoLink
                            v-if="iscustomDashboardAccess && item.canEdit"
                            :to="
                              getModuleRoute('dashboard', 'edit', {
                                params: { id: item.id },
                                query: {
                                  showManagedDashboard: true,
                                },
                              })
                            "
                            :class="{ invisible: !item.canEdit }"
                          >
                            <LazyTooltip>
                              <template #trigger>
                                <MButton
                                  variant="transparent"
                                  :shadow="false"
                                  class="small-icon-button"
                                >
                                  <MIcon name="pencil" />
                                </MButton>
                              </template>
                              {{ t('edit') }}
                            </LazyTooltip>
                          </FlotoLink>
                          <LazyTooltip
                            v-if="
                              iscustomDashboardAccess &&
                              !item.canEdit &&
                              (user.isSuperAdmin || user.superAdminRole)
                            "
                          >
                            <template #trigger>
                              <MButton
                                variant="transparent"
                                class="small-icon-button"
                                :shadow="false"
                                @click="openEdit(item)"
                              >
                                <MIcon name="pencil" />
                              </MButton>
                            </template>
                            {{ t('edit') }}
                          </LazyTooltip>
                          <FlotoDeleteBtn
                            v-if="iscustomDashboardAccess && item.canDelete"
                            only-icon
                            size="lg"
                            :message="t('confirm_archive_item', { item: tc('dashboard') })"
                            @confirm="remove(item)"
                          />
                        </span>
                      </DeferredMount>
                    </div>
                  </div>
                </template>
              </VirtualSortableList>
            </FlotoFixedView>
          </MCol>
        </MRow>
      </div>
    </template>
    <!-- one history drawer for the whole list: a drawer (form, date pickers, table) per row
         is what made 400+ dashboards heavy to mount and scroll -->
    <AdminAuditDrawer
      v-if="historyItem && dashboardHasAnyWrite"
      ref="historyDrawerRef"
      :module-name="Constants.DASHBOARD"
      :resource-id="historyItem.id"
      :hidden-columns="['ipAddress']"
      :fetch-fn="fetchDashboardHistory"
    >
      <template #trigger><span /></template>
      <template #title>
        {{ t('history_title_with_name', { name: historyItem.name }) }}
      </template>
    </AdminAuditDrawer>
    <CreateDashboardDrawer
      v-if="editItem"
      :open="editOpen"
      :cxo-users="cxoUsers"
      :default-data="editItem"
      @update:open="editOpen = $event"
      @refresh="refresh"
    />
    <FlotoDrawer
      :open="Boolean(currentSelectedDashboard)"
      width="50%"
      @hide="currentSelectedDashboard = null"
    >
      <template v-if="currentSelectedDashboard" #title>
        {{ tc('schedule') }}: {{ currentSelectedDashboard.name }}
      </template>
      <ScheduleContainer
        :report="currentSelectedDashboard || {}"
        :module-name="Constants.DASHBOARD"
        :fetch-fn="getDashboardSchedules"
        :create-fn="createDashboardSchedule"
        :update-fn="updateDashboardSchedule"
        :delete-fn="deleteDashboardSchedule"
      />
      <template v-if="currentSelectedDashboard" #actions="{ hide }">
        <MButton variant="default" @click="hide">{{ t('close') }}</MButton>
      </template>
    </FlotoDrawer>
    <FlotoConfirmModal
      :open="showBulkDeleteConfirm"
      :processing="bulkDeleteProcessing"
      @cancel="showBulkDeleteConfirm = false"
      @confirm="confirmBulkDelete"
    >
      <template #icon>
        <MIcon name="archive" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{ t('confirm_archive_item', { item: tc('dashboard', 2) }) }}
      </template>
    </FlotoConfirmModal>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import timeago from '@/filters/timeago'
import { useModules } from '@/composables/useModules'
import Constants from '@constants'
import { isCxoTechnician } from '@/utils/auth'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useDashboardPermissions } from '../composables/useDashboardPermissions'
import { useDashboardApi } from '../composables/useDashboardApi'
import { useDefaultDashboard } from '../composables/useDefaultDashboard'
import { useDashboardCategories } from '../composables/useDashboardCategories'
import { getUsersApi } from '@/modules/users/users-api'
import { getTechnicianGroupsApi } from '@/modules/user-groups/user-groups-api'
import { transformTechnicianPickerOptions } from '@/data/user'
import { transformTechnicianGroupPickerOptions } from '@/data/user-group'
import CreateDashboardDrawer from './create-dashboard-drawer.vue'
import LazyTooltip from '../components/lazy-tooltip.vue'
import DeferredMount from '../components/deferred-mount.vue'
import AdminAuditDrawer from '@/modules/organization/components/admin-audit/admin-audit-drawer.vue'
import ScheduleContainer from '@/modules/reports/components/schedule/schedule-container.vue'
import VirtualSortableList from '@components/sortable/virtual-sortable-list.vue'

defineOptions({
  name: 'ManagedDashboard',
})

// VirtualSortableList windows on a fixed row height; every cell must fit in it
const ROW_HEIGHT = 44
// checkbox + the six table columns, header and rows share it so they line up
const rowGrid =
  'grid grid-cols-[32px_minmax(0,1fr)_180px_220px_100px_120px_180px] items-center gap-2 px-2'

// Composables
const router = useRouter()
const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const { user } = useAuthComputed()
const currentUserId = computed(() => user.value?.id)
const { availableModules } = useLicenseComputed()
const { dashboardPreferenceForUser, favouriteItems } = usePreferenceComputed()
const { updatePreference, updateModulePreference, fetchPreferences } = usePreferenceMethods()

const favouriteIds = computed(() => favouriteItems.value(Constants.DASHBOARD))
// Set, not the array: every row asks the same question, so `includes` here is O(n²) per render
const favouriteIdSet = computed(() => new Set(favouriteIds.value))
const { defaultDashboardId } = useDefaultDashboard()
const { categoryName, load: loadCategories } = useDashboardCategories()
loadCategories()

const {
  getManagedDashboardApi,
  updateManagedDashboardApi,
  toggleEnableApi,
  copyManagedDashboardApi,
  bulkUpdateManagedDashboardApi: bulkUpdateApi,
  dashboardRemoveSearchApi,
  restoreDashboardsApi,
  deleteDashboardForeverApi,
  getDashboardHistoryApi,
  getDashboardSchedulesApi,
  createDashboardScheduleApi,
  updateDashboardScheduleApi,
  deleteDashboardScheduleApi,
} = useDashboardApi()

// Template refs
const manageDashboardListRef = ref(null)

// Reactive data
const searchCriteria = ref({ quals: [], type: 'FlatQualificationRest' })
const tab = ref('all')
const isFiltered = computed(() => searchCriteria.value.quals.length > 0 || tab.value !== 'all')
const isArchiveTab = computed(() => tab.value === 'archive')
// `created by me` / `shared with me` carry no badge, as in the prototype
const counts = ref({ all: undefined, archive: undefined })
const technicianOptions = ref([])
const technicianGroupsOptions = ref([])
const cxoUsers = ref([])
const currentSelectedDashboard = ref(null)
const showBulkDeleteConfirm = ref(false)
const bulkDeleteProcessing = ref(false)
const pendingBulkDelete = ref(null)

// Computed
const iscustomDashboardAccess = computed(() => {
  return (availableModules.value || []).indexOf('customDashboard') >= 0 && !isCxoTechnician()
})

const { dashboardCanCreate, dashboardHasAnyWrite, dashboardCanOpenManagement } =
  useDashboardPermissions()

const tableColumns = computed(() => [
  { name: tc('dashboard'), key: 'name' },
  { name: tc('category'), key: 'category', width: '180px' },
  { name: t('technician_access_level'), key: 'access', width: '220px' },
  { name: t('status'), key: 'enabled', width: '100px' },
  { name: t('updated'), key: 'updatedTime', width: '120px' },
  { name: tc('action', 2), key: 'actions', width: '180px' },
])

const tabOptions = computed(() => [
  { key: 'all', label: t('all'), count: counts.value.all },
  { key: 'mine', label: t('created_by_me') },
  { key: 'shared', label: t('shared_with_me') },
  { key: 'archive', label: t('archive'), count: counts.value.archive },
])

// Methods
// indexed once: rows resolve names several times per render, and a find() over every
// technician for each of them is what made scrolling this list stutter
const userNameById = computed(() => new Map(technicianOptions.value.map((t) => [t.id, t.name])))
const groupNameByKey = computed(
  () => new Map(technicianGroupsOptions.value.map((t) => [t.key, t.text]))
)
const userName = (id) => userNameById.value.get(id)
const groupName = (id) => groupNameByKey.value.get(id)

// one column for both audiences, the way the board picker shows them
const accessNames = (item) =>
  [...(item.userIds || []).map(userName), ...(item.groupIds || []).map(groupName)].filter(Boolean)

const toggleFavourite = (item) => {
  const ids = favouriteIds.value
  return updateModulePreference({
    moduleName: Constants.DASHBOARD,
    favouriteItems: ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id],
  }).then(fetchPreferences)
}

const selectionOf = (items, selectedItemIds) => items.filter((i) => selectedItemIds.includes(i.id))

const disableSelected = (items, selectedItemIds, toggleSelectAll, refreshList) => {
  const disabled = items.map((item) =>
    selectedItemIds.includes(item.id) ? { ...item, enabled: false } : item
  )
  return updatePreference({ dashboardPreferenceForUser: getPreparedDashboardData(disabled) }).then(
    () => {
      toggleSelectAll(false, true)
      refreshList()
    }
  )
}

const triggerBulkDelete = (selectedItemFullDetails, toggleSelectAll, refreshList) => {
  pendingBulkDelete.value = { selectedItemFullDetails, toggleSelectAll, refreshList }
  showBulkDeleteConfirm.value = true
}

const confirmBulkDelete = () => {
  const { selectedItemFullDetails, toggleSelectAll, refreshList } = pendingBulkDelete.value
  bulkDeleteProcessing.value = true
  return Promise.all(
    selectedItemFullDetails
      .filter((item) => item.canDelete)
      .map((item) => dashboardRemoveSearchApi(item.id))
  )
    .then(() => {
      toggleSelectAll()
      refreshList()
    })
    .finally(() => {
      bulkDeleteProcessing.value = false
      showBulkDeleteConfirm.value = false
    })
}

// Same ownership split the listing sidebar uses: out-of-box boards carry the system
// sentinel as author, so createdById alone separates the tabs.
const kindOf = (item) => (item.createdById === currentUserId.value ? 'mine' : 'shared')

// silent: a server without archive support rejects the `removed` qual on every page load
const refreshArchiveCount = () =>
  getManagedDashboardApi({ archived: true }, undefined, 0, undefined, { notify: false })
    .then((data) => data.items.filter((i) => i.archived).length)
    .catch(() => 0)
    .then((count) => {
      counts.value.archive = count
    })

const getManagedDashboard = (limit, offset) => {
  const archived = isArchiveTab.value
  if (!archived) refreshArchiveCount()
  return getManagedDashboardApi({ archived }, limit, offset, searchCriteria.value).then((data) => {
    // Never trust the server to have applied the `removed` qual: an unfiltered reply would
    // list live boards under "delete permanently".
    const scoped = data.items.filter((i) => i.archived === archived)
    counts.value[archived ? 'archive' : 'all'] = scoped.length
    const byOwner = ['mine', 'shared'].includes(tab.value)
    return { ...data, items: byOwner ? scoped.filter((i) => kindOf(i) === tab.value) : scoped }
  })
}

const restoreDashboards = (ids, toggleSelectAll) =>
  restoreDashboardsApi(ids).then(() => {
    if (toggleSelectAll) toggleSelectAll(false, true)
    refresh()
  })

// manual ordering is meaningless over a filtered subset, so the drag handles drop out
const applyCriteria = (criteria, refreshList) => {
  searchCriteria.value = criteria
  refreshList()
}

// the server soft-deletes, so a plain delete is the archive action
const deleteDashboard = (item) => {
  const archived = isArchiveTab.value
  const request = archived ? deleteDashboardForeverApi(item.id) : dashboardRemoveSearchApi(item.id)
  return request.then((response) => {
    counts.value[archived ? 'archive' : 'all'] -= 1
    if (!archived) counts.value.archive += 1
    return response
  })
}

const updateManagedDashboard = (item) => {
  return Promise.resolve(item)
}

const getPreparedDashboardData = (items) => {
  const prefsById = new Map(
    dashboardPreferenceForUser.value.map((pref) => [pref.dashboardId, pref])
  )
  return items.map((item, index) => {
    const original = prefsById.get(item.id)

    return {
      ...original,
      dashboardId: item.id,
      objOrder: index + 1,
      disabled: !item.enabled,
    }
  })
}

const updateManageDashboardList = (item, items, updateFn) => {
  const uIndex = items.map((i) => i.id).indexOf(item.id)
  if (uIndex >= 0) {
    const updatedItems = [...items.slice(0, uIndex), item, ...items.slice(uIndex + 1)]

    return updatePreference({
      dashboardPreferenceForUser: getPreparedDashboardData(updatedItems),
    }).then(() => {
      return updateFn(item)
    })
  }
}

const refresh = () => {
  manageDashboardListRef.value?.refresh()
}

const copyManagedDashboard = (item) => {
  return copyManagedDashboardApi(item).then((response) => {
    router.push(
      getModuleRoute('dashboard', 'edit', {
        params: { id: response.id },
        query: {
          showManagedDashboard: true,
        },
      })
    )
  })
}

const handleReorder = (reordered, replaceAllItems) => {
  replaceAllItems(reordered)
  return updatePreference({
    dashboardPreferenceForUser: getPreparedDashboardData(reordered),
  }).then(refresh)
}

const editItem = ref(null)
const editOpen = ref(false)
const openEdit = (item) => {
  editItem.value = item
  editOpen.value = true
}

// mirrors the row's own v-if chain, so the placeholder shows the same set of icons
const rowActionIcons = (item) => {
  const custom = iscustomDashboardAccess.value
  if (isArchiveTab.value) {
    return custom && item.canDelete ? ['archive-restore', 'trash-alt'] : []
  }
  const canEdit = custom && (item.canEdit || user.value.isSuperAdmin || user.value.superAdminRole)
  return [
    'calendar',
    custom && dashboardCanCreate.value && 'copy',
    dashboardHasAnyWrite.value && 'history',
    canEdit && 'pencil',
    custom && item.canDelete && 'trash-alt',
  ].filter(Boolean)
}

const historyItem = ref(null)
const historyDrawerRef = ref(null)
const openHistory = (item) => {
  historyItem.value = item
  nextTick(() => historyDrawerRef.value?.open())
}

const fetchDashboardHistory = (filters, limit, offset) => {
  return getDashboardHistoryApi(filters, limit, offset)
}

const getDashboardSchedules = (filters, limit, offset) => {
  return getDashboardSchedulesApi(filters, currentSelectedDashboard.value.id, limit, offset)
}

const createDashboardSchedule = (data) => {
  return createDashboardScheduleApi(currentSelectedDashboard.value.id, data)
}

const updateDashboardSchedule = (data) => {
  return updateDashboardScheduleApi(currentSelectedDashboard.value.id, data)
}

const deleteDashboardSchedule = (data) => {
  return deleteDashboardScheduleApi(currentSelectedDashboard.value.id, data.id)
}

const getTechnicians = () => {
  getUsersApi('technician', {}, {}, undefined, undefined).then((data) => {
    technicianOptions.value = (data.items || []).map(transformTechnicianPickerOptions)
  })
}

const getTechnicianGroups = () => {
  getTechnicianGroupsApi([], undefined, undefined).then((data) => {
    technicianGroupsOptions.value = (data.items || []).map(transformTechnicianGroupPickerOptions)
  })
}

const getUsers = () => {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    const users = (data.items || []).map(transformTechnicianPickerOptions)
    cxoUsers.value = users
  })
}

// Lifecycle
onMounted(() => {
  getTechnicians()
  getTechnicianGroups()
  getUsers()
})
</script>
