<template>
  <FlotoFixedView class="h-100">
    <FlotoPageHeader :use-padding="false" :title="tc('report', 2)" class="!px-4" use-divider>
      <template #after-title>
        <FlotoLink
          v-if="!isCxoTechnician()"
          variant="neutral-lighter"
          :shadow="false"
          as-button
          outline
          class="!mr-2"
          :to="{
            path: '/reports/report-history',
            query: { selectedModule: currentModule },
            state: { backRoute: route.fullPath },
          }"
        >
          {{ t('view_history') }}
        </FlotoLink>
        <FlotoLink
          v-if="canCreateReport"
          id="create-btn"
          as-button
          class="!mr-2 !ml-0"
          :to="{
            name: 'reports.create',
            state: { selectedModule: currentModule },
          }"
        >
          {{ t('create') }}
        </FlotoLink>
        <ReportSettingBtn v-if="!isCxoTechnician()" />
      </template>
    </FlotoPageHeader>

    <MRow class="h-100" :gutter="0">
      <MCol :size="2" class="h-100 flex flex-col">
        <FlotoScrollView class="h-full">
          <div class="hierarchy-explorer py-4 !px-4">
            <SortableListItem
              v-for="m in availableReportModules"
              :key="m.key"
              use-separator
              :active="m.key === currentModule && currentModule !== constants.ASSET"
              class="cursor-pointer"
              :class="m.key !== constants.ASSET ? 'folder-list-item' : 'report-list-item'"
              disabled
            >
              <div class="flex flex-1 flex-col">
                <div
                  v-if="m.key !== constants.ASSET"
                  class="flex items-center"
                  @click="currentModule = m.key"
                >
                  <MIcon :name="getIconName(m.key)" size="lg" />
                  <small class="font-500 ml-2">{{ m.text }}</small>
                </div>
                <div v-else class="!my-2 flex items-center">
                  <MIcon :name="getIconName(m.key)" size="lg" />
                  <small class="font-500 ml-2">{{ m.text }}</small>
                </div>
                <div v-for="type in assetTypeMap" :key="type.key">
                  <SortableListItem
                    v-if="m.key === 'asset'"
                    :key="type.key"
                    :active="currentModule === type.key"
                    class="cursor-pointer report-nested-list-item"
                    disabled
                    @click="currentModule = type.key"
                  >
                    <div class="flex items-center ml-1">
                      <MIcon :name="getIconName(type.key)" size="lg" />
                      <small class="!ml-2">{{ type.text }}</small>
                    </div>
                  </SortableListItem>
                </div>
              </div>
            </SortableListItem>
          </div>
        </FlotoScrollView>
      </MCol>

      <MCol :size="10" class="border-left h-100 flex flex-col pt-1">
        <FlotoCrudContainer
          ref="crudContainerRef"
          as-table
          :columns="columns"
          :delete-fn="deleteReport"
          :fetch-fn="getReports"
          form-width="50%"
          @items-received="handleItemsReceived"
        >
          <template #add-controls="{ refreshList }">
            <div class="mb-2 !px-4">
              <div class="font-500 text-lg !mb-2 text-primary">
                {{ activeItemName }}
              </div>
              <MRow :gutter="0">
                <MCol>
                  <div class="flex items-center">
                    <div class="flex-1">
                      <FlotoSearchBar
                        :key="currentModule"
                        :allow-keywords="false"
                        :allow-save-search="false"
                        :persist-criteria="true"
                        prevent-supported-api
                        :module-name="constants.REPORT"
                        @change="() => onStateChange(refreshList)"
                      />
                    </div>
                    <FlotoDropdownPicker
                      v-model="oobType"
                      :options="reportFilterOptions"
                      @update:model-value="() => onStateChange(refreshList)"
                    >
                      <template #trigger="{ toggle }">
                        <MButton
                          variant="neutral-lighter"
                          class="mx-1 p-1 !flex"
                          :shadow="false"
                          @click="toggle"
                        >
                          <template v-if="oobType !== 'all'">{{ selectedFilter.text }}</template>
                          <MIcon
                            :class="oobType !== 'all' ? '!ml-1' : ''"
                            name="filter"
                            size="lg"
                          />
                        </MButton>
                      </template>
                    </FlotoDropdownPicker>
                  </div>
                </MCol>
              </MRow>
            </div>
          </template>

          <template #form-header>
            {{ t('schedule_report') }}
          </template>
          <template #form-items="{ item: report, resetForm }">
            <ScheduleContainer
              :report="report"
              :module-name="constants.REPORT"
              :reset-form="resetForm"
            />
          </template>
          <template #form-actions="{ cancel }">
            <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('close') }}</MButton>
          </template>

          <template #name="{ item }">
            <td class="text-ellipsis text-primary font-500" style="padding: 12px !important">
              <FlotoLink
                :to="{
                  name: 'reports.preview',
                  params: { id: item.id, moduleName: currentModule },
                }"
              >
                {{ item.name }}
              </FlotoLink>
            </td>
          </template>
          <template #createdAt="{ item }">
            <td class="text-ellipsis">{{ formatDate(item.createdAt) }}</td>
          </template>
          <template #createdBy="{ item }">
            <td class="text-ellipsis">
              <FlotoUserDrawer :user-id="item.createdBy" :disabled="true" />
            </td>
          </template>
          <template #reportType="{ item }">
            <td class="text-ellipsis">
              {{ tc(`reportModule.type.${item.type}`) }}
            </td>
          </template>
          <template #actions="{ item, remove, edit }">
            <td>
              <FlotoLink
                :to="{
                  name: 'reports.edit',
                  params: { id: item.id, moduleName: currentModule },
                }"
                href="javascript:;"
                class="mx-1"
              >
                <MTooltip>
                  <template #trigger>
                    <MIcon name="pencil" size="lg" class="text-light" />
                  </template>
                  {{ t('edit') }}
                </MTooltip>
              </FlotoLink>
              <MTooltip>
                <template #trigger>
                  <FlotoAnchorLink
                    :aria-label="`${t('schedule_report')}`"
                    href="javascript:;"
                    class="mx-1"
                    @click="edit"
                  >
                    <MIcon name="calendar" size="lg" class="text-light" />
                  </FlotoAnchorLink>
                </template>
                {{ t('schedule_report') }}
              </MTooltip>

              <FlotoLink
                :to="{
                  name: 'reports.create',
                  state: { selectedModule: currentModule, cloningId: item.id },
                }"
                href="javascript:;"
                class="mx-1"
              >
                <MTooltip>
                  <template #trigger>
                    <MIcon name="copy" size="lg" class="text-light" />
                  </template>
                  {{ t('duplicate') }}
                </MTooltip>
              </FlotoLink>
              <ReportHistoryDrawer
                v-if="reportHistoryCanManage"
                class="mx-1"
                :module-name="currentModule"
                :resource-id="item.id"
                :report-name="item.name"
              >
                <template #trigger>
                  <MTooltip>
                    <template #trigger>
                      <MIcon name="history" size="lg" class="text-light" />
                    </template>
                    {{ t('history') }}
                  </MTooltip>
                </template>
              </ReportHistoryDrawer>
              <FlotoDeleteBtn
                only-icon
                class="!mx-1"
                :class="{ invisible: !item.canDelete }"
                :message="t('confirm_delete_item', { item: tc('report') })"
                @confirm="remove"
              >
              </FlotoDeleteBtn>
            </td>
          </template>
        </FlotoCrudContainer>
      </MCol>
    </MRow>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import { isCxoTechnician } from '@/utils/auth'
import IsEqual from 'lodash/isEqual'
import { useLicenseComputed } from '@/state/license/helpers'
import { useTechnicianComputed, useTechnicianMethods } from '@/state/technician/helpers'
import { getUsersSeatchByQualApi } from '@/modules/users/users-api'
import { getIcon } from '@/utils/get-icon'
import { getReportsApi, deleteReportApi } from '@/modules/reports/reports-api'
import ReportSettingBtn from '@/modules/reports/components/report-setting-btn.vue'
import ScheduleContainer from '@/modules/reports/components/schedule/schedule-container.vue'
import ReportHistoryDrawer from '@/modules/reports/components/report-history-drawer.vue'
import datetime from '@/filters/datetime'
import constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { transformSearchCriteriasForServer } from '@data/search'
import { useRoute, onBeforeRouteLeave } from 'vue-router'

defineOptions({ name: 'ReportList' })

const { fetchTechnicians } = useTechnicianMethods()
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const { technician } = useTechnicianComputed()
const { t, tc, __t } = useI18n()
const modulesStore = useModulesStore()
const route = useRoute()
const crudContainerRef = ref(null)
const pageComputed = usePageComputed()
const { reportUpdateSearchCriterias } = usePageMethods()
const oobType = ref((window.history.state || {}).oobType || 'all')
// Held in the page store (persist-criteria) so filters survive list ↔ detail navigation.
const searchCriterias = computed(() => pageComputed.reportSearchCriterias?.() || [])
const currentModule = ref('')
const shouldRestoreScroll = ref(true)

const assetTypeMap = ref([
  { key: 'asset_hardware', text: tc('asset_hardware') },
  { key: 'asset_software', text: tc('asset_software') },
  { key: 'asset_non_it', text: tc('asset_non_it') },
  { key: 'asset_consumable', text: tc('asset_consumable') },
])

const columns = ref([
  { name: `${t('name')}`, key: 'name', width: '350px' },
  { name: `${t('created_date')}`, key: 'createdAt', width: '150px' },
  { name: `${t('created_by')}`, key: 'createdBy', width: '150px' },
  { name: `${t('type')}`, key: 'reportType', width: '150px' },
  ...(!isCxoTechnician() ? [{ name: `${tc('action')}`, key: 'actions', width: '150px' }] : []),
])

const reportFilterOptions = ref([
  { text: `${__t('all_report', 2)}`, key: 'all' },
  { text: `${__t('predefined_report', 2)}`, key: 'is_not_null' },
  { text: `${__t('custom_report', 2)}`, key: 'is_null' },
])

const allModules = ref([
  {
    key: constants.REQUEST,
    text: tc('request'),
    licenseModuleKey: constants.REQUEST,
  },
  {
    key: constants.SERVICE_CATALOG,
    text: tc('service_catalog'),
    licenseModuleKey: constants.SERVICE_CATALOG,
  },
  {
    key: constants.PROBLEM,
    text: tc('problem'),
    licenseModuleKey: constants.PROBLEM,
  },
  {
    key: constants.CHANGE,
    text: tc('change'),
    licenseModuleKey: constants.CHANGE,
  },
  {
    key: constants.RELEASE,
    text: tc('release'),
    licenseModuleKey: constants.RELEASE,
  },
  {
    key: constants.ASSET,
    text: tc('asset'),
    licenseModuleKey: constants.ASSET,
  },
  { key: constants.CMDB, text: tc('cmdb'), licenseModuleKey: constants.CMDB },
  {
    key: constants.CONTRACT,
    text: tc('contract'),
    licenseModuleKey: constants.CONTRACT,
  },
  {
    key: constants.PURCHASE,
    text: tc('purchase'),
    licenseModuleKey: constants.PURCHASE,
  },
  {
    key: constants.PATCH,
    text: tc('patch'),
    licenseModuleKey: constants.PATCH,
  },
  {
    key: constants.REMOTE_DEPLOYMENT,
    text: tc('deployment'),
    licenseModuleKey: constants.DEPLOYMENT,
  },
  {
    key: constants.VULN,
    text: tc('vuln'),
    licenseModuleKey: constants.VULN,
  },
  {
    key: constants.PROJECT,
    text: tc('project'),
    licenseModuleKey: constants.PROJECT,
  },
  {
    key: constants.AGENT,
    text: tc('agent'),
    licenseModuleKey: [constants.ASSET, constants.PATCH],
  },
  { key: constants.TASK, text: tc('task'), licenseModuleKey: constants.TASK },
  {
    key: constants.SOFTWARE_LICENSE,
    text: tc('software_license'),
    licenseModuleKey: constants.ASSET,
  },
  {
    key: constants.OS_DEPLOYMENT,
    text: tc('os_deployment'),
    licenseModuleKey: constants.OS_DEPLOYMENT,
  },
])

const canCreateReport = computed(
  () => availableModules.value.indexOf('customReport') >= 0 && !isCxoTechnician()
)

// Maps a report-list module key to its BE-defined "manage report" permission (data/preference.js).
const moduleReportManagePermissionMap = {
  [constants.REQUEST]: 'request.manage.report',
  [constants.PROBLEM]: 'problem.manage.report',
  [constants.CHANGE]: 'change.manage.report',
  [constants.RELEASE]: 'release.manage.report',
  [constants.CMDB]: 'cmdb.manage.report',
  [constants.CONTRACT]: 'contract.manage.report',
  [constants.PURCHASE]: 'purchase.manage.report',
  [constants.PATCH]: 'patch.manage.report',
  [constants.REMOTE_DEPLOYMENT]: 'deployment.manage.report',
  [constants.VULN]: 'vuln.manage.report',
  [constants.PROJECT]: 'project.manage.report',
  [constants.AGENT]: 'agent.manage.report',
  [constants.TASK]: 'task.manage.report',
  [constants.SOFTWARE_LICENSE]: 'software_license.manage.report',
  [constants.OS_DEPLOYMENT]: 'os_deployment.manage.report',
  asset_hardware: 'hardware_software_asset.manage.report',
  asset_software: 'hardware_software_asset.manage.report',
  asset_non_it: 'non_it_asset.manage.report',
  asset_consumable: 'consumable_asset.manage.report',
}

const reportHistoryCanManage = computed(() => {
  const permission = moduleReportManagePermissionMap[currentModule.value]
  if (!permission) {
    return !isCxoTechnician()
  }
  return (myAllowedModules.value || []).indexOf(permission) >= 0
})

const availableReportModules = computed(() =>
  allModules.value.filter((m) =>
    [].concat(m.licenseModuleKey).some((key) => availableModules.value.includes(key))
  )
)

const selectedFilter = computed(() =>
  reportFilterOptions.value.find((c) => c.key === oobType.value)
)

const activeItemName = computed(() => {
  const assetType = assetTypeMap.value.find((type) => type.key === currentModule.value)
  if (assetType) return assetType.text
  const module = availableReportModules.value.find((m) => m.key === currentModule.value)
  return module ? module.text : ''
})

watch(currentModule, (newModule, oldModule) => {
  // The initial seed comes from history state on a Back navigation — only a real
  // module switch drops the filters the user restored with it.
  if (oldModule) {
    reportUpdateSearchCriterias([])
  }
  crudContainerRef.value && crudContainerRef.value.refresh && crudContainerRef.value.refresh()
})

watch(
  availableReportModules,
  (newValue, oldValue) => {
    if (!IsEqual(newValue, oldValue)) {
      currentModule.value =
        (window.history.state || {}).selectedModule ||
        ((availableReportModules.value || [])[0] || {}).key ||
        constants.REQUEST
    }
  },
  { immediate: true }
)

function getReports(limit, offset) {
  return getReportsApi(
    {
      moduleName: currentModule.value,
      oobType: oobType.value !== 'all' ? oobType.value : undefined,
      quals: transformSearchCriteriasForServer(constants.REPORT, searchCriterias.value).quals,
    },
    limit,
    offset
  ).then(async (data) => {
    if (data.items && data.items.length) {
      await fetchTechnicians()
    }

    return {
      ...data,
      items: (data.items || []).map((x) => ({
        ...x,
        owner: technician.value ? technician.value(x.createdBy) : undefined,
      })),
    }
  })
}

function deleteReport({ id }) {
  return deleteReportApi(currentModule.value, id)
}

function getIconName(name) {
  return getIcon(name)
}

onMounted(() => {
  document.title = tc('report', 2)
})

function onStateChange(refreshList) {
  window.history.replaceState({ ...window.history.state, oobType: oobType.value }, '')
  refreshList()
}

function formatDate(val) {
  return datetime(val)
}

const SCROLL_CONTAINER_SELECTOR = '.resizable-table-scroll-container'

function getScrollElement() {
  return crudContainerRef.value?.$el?.querySelector(SCROLL_CONTAINER_SELECTOR)
}

function handleItemsReceived() {
  if (!shouldRestoreScroll.value) return

  shouldRestoreScroll.value = false
  const { scrollTop } = window.history.state || {}

  if (scrollTop) {
    setTimeout(() => {
      const scrollEl = getScrollElement()
      if (scrollEl) scrollEl.scrollTop = scrollTop
    }, 200)
  }
}

onBeforeRouteLeave((to, from, next) => {
  window.history.replaceState(
    {
      ...window.history.state,
      scrollTop: getScrollElement()?.scrollTop || 0,
      selectedModule: currentModule.value,
      oobType: oobType.value,
    },
    ''
  )
  next()
})
</script>
