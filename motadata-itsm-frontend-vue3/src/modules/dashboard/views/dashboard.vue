<template>
  <ScrollableExport>
    <template #default="{ convertToImage }">
      <DashboardView
        v-if="dashboardList.length && !loading && !error"
        ref="dashboardViewRef"
        :dashboard="dashboard"
        :title="dashboard.name"
        :disabled="!canEditLayout"
        @cxoUsers="cxoUsers = $event"
        @filter-changed="handleFiltersChanged"
        @layout-updated="handleLayoutUpdated"
        @add-widget="openAddWidget"
        @create-group="createGroup"
        @edit="openWidgetModal($event.item, { preview: $event.preview })"
      >
        <template #listing="{ close, collapse, compact }">
          <DashboardListingSidebar
            :model-value="currentSelectedDashboard"
            :dashboards="dashboardList"
            :can-manage="dashboardCanCreate"
            :cxo-users="cxoUsers"
            @update:modelValue="
              (id) => {
                handleSearchChange(id)
                close()
              }
            "
            :show-collapse="compact"
            @refresh="initDashboard"
            @collapse="collapse"
            @created="addWidgetsOnLoadId = $event"
          />
        </template>
        <template #actions="{ dataFilter }">
          <FlotoExportPopover
            ref="exportPopoverRef"
            :title="__t('export_dashboard')"
            :download-fn="($event) => handleDownloadPdf($event, dataFilter)"
            :export-fn="($event) => handleExportDashboard($event, dataFilter)"
            @download-image="convertToImage(dashboardViewRef?.getScrollContainer(), dashboard.name)"
          >
            <template #trigger>
              <MTooltip>
                <template #trigger>
                  <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                    <MIcon name="file-export" size="md" />
                  </MButton>
                </template>
                {{ tc('export') }}
              </MTooltip>
            </template>
          </FlotoExportPopover>
          <ActionMenu
            v-if="iscustomDashboardAccess && dashboardCanOpenManagement"
            :dashboard="dashboard"
            :cxo-users="cxoUsers"
            @refresh="handleActionRefresh"
            @archive="handleArchived"
          />
        </template>
        <template #additional-rows>
          <MRow v-if="(tenantAnnouncements || []).length" class="px-2 m-2">
            <MCol class="mt-2">
              <MAlert
                v-for="announcement in tenantAnnouncements"
                :key="announcement.id"
                type="error"
                banner
              >
                <template #icon><MIcon name="bullhorn" /></template>
                {{ announcement.detail }}
              </MAlert>
            </MCol>
          </MRow>
          <MRow
            v-if="licenseWarningClosed === false && (isTrial || isLicenseExpiring)"
            :gutter="0"
            class="my-2 mb-0"
          >
            <MCol class="px-2">
              <MAlert type="warning" banner @close="licenseWarningClosed = true">
                {{ licenseExpiringNotification }}
              </MAlert>
            </MCol>
          </MRow>
          <MRow
            v-if="
              selfServiceSettingClosed === false &&
              displaySecurityPopup &&
              tenantPrefrences.selfServiceSetting.value
            "
            class="px-2 m-2 mb-0"
          >
            <MCol>
              <MAlert type="info" banner closable @close="handleAlertClose">
                <a>
                  <SecurityQuestionAnswerDrawer @refresh="getUserProfile">
                    <template #trigger>
                      {{ tc('configure_security_question_answer') }}
                    </template>
                  </SecurityQuestionAnswerDrawer>
                </a>
              </MAlert>
            </MCol>
          </MRow>
          <!-- inside the view so the widget forms reach the provided `dashboardContext` -->
          <DashboardCreateMenu
            v-if="iscustomDashboardAccess && dashboardCanCreate"
            @create-dashboard="showCreateDashboard = true"
            @create-widget="openAddWidget()"
          />
          <AddWidgetDrawer
            v-model:open="showAddWidget"
            :placed-keys="placedKeys"
            @select="handleWidgetTypeSelected"
            @add-dashlets="handleAddDashlets"
            @edit="handleEditDashlet"
            @duplicate="handleDuplicateDashlet"
          />
          <WidgetCreateModal
            v-model:open="showCreateWidget"
            :default-type="createType"
            :default-visualization="createVisualization"
            :item="editItem"
            :initial-preview="editPreview"
            @created="handleWidgetCreated"
            @saved="handleWidgetSaved"
          />
        </template>
      </DashboardView>
      <FlotoLoadError v-if="!loading && error">
        <MButton @click="getDashboard(currentSelectedDashboard)">
          {{ t('reload') }}
        </MButton>
      </FlotoLoadError>
      <FlotoNoData v-if="!loading && !dashboardList.length">
        <template #message>
          {{ tc('no_dashboard_found') }}
        </template>
        <template v-if="iscustomDashboardAccess" #action>
          <div
            class="flex text-center font-normal flex justify-center items-center text-neutral-light"
          >
            <CreateDashboardDrawer v-if="dashboardCanCreate" :cxo-users="cxoUsers">
              <template #trigger>
                <MButton class="mx-1">
                  {{ __t('create_dashboard') }}
                </MButton>
              </template>
            </CreateDashboardDrawer>
            <FlotoLink
              v-if="dashboardCanOpenManagement"
              as-button
              class="mx-1"
              :to="getModuleRoute('dashboard', 'managedashboard')"
            >
              {{ __t('manage_dashboard') }}
            </FlotoLink>
          </div>
        </template>
      </FlotoNoData>
      <CreateDashboardDrawer
        v-model:open="showCreateDashboard"
        :cxo-users="cxoUsers"
        @saved="handleCreated"
      />
    </template>
  </ScrollableExport>
</template>

<script setup>
import { ref, computed, watch, onMounted, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import moment from 'moment'
import { maxBy } from 'lodash-es'
import { generateId } from '@/utils/id'
import { isCxoTechnician } from '@/utils/auth'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { getUserProfileApi, updateUserProfileApi } from '@/state/auth/api'
import { getTenentAnnouncementNotificationApi } from '@/modules/organization/announcement-api'
import { useDashboardPermissions } from '../composables/useDashboardPermissions'
import { useDashboardApi } from '../composables/useDashboardApi'
import {
  useDashboardGroups,
  sectionsPayload,
  cancelScheduledGroupsSave,
} from '../composables/useDashboardGroups'
import { useDashboardLayoutSettings } from '../composables/useDashboardLayoutSettings'
import { useDefaultDashboard } from '../composables/useDefaultDashboard'
import DashboardView from '../components/view/dashboard-view.vue'
import DashboardListingSidebar from '../components/dashboard-listing-sidebar.vue'
import SecurityQuestionAnswerDrawer from '@/components/layout/profile/security-question-answer-drawer.vue'
import ScrollableExport from '@/components/scrollable-export.vue'
import ActionMenu from './action-menu.vue'
import CreateDashboardDrawer from './create-dashboard-drawer.vue'
import DashboardCreateMenu from '../components/dashboard-create-menu.vue'
import AddWidgetDrawer from '../components/add-widget-drawer.vue'
import WidgetCreateModal from '../components/widget-create-modal.vue'
import { getEncryptedPassword } from '@/utils/password'
import { attachmentFileGenerationApi } from '@/data/attachment'
import { getDefaultEmailSubject, getDefaultEmailDescription } from '@/data/report-email-defaults'
import CONSTANTS from '@/constants'

defineOptions({ name: 'Dashboard' })

const route = useRoute()
const router = useRouter()
const { t, tc, __t, __tc } = useI18n()
const { getModuleRoute, getCurrentModule } = useModules()

const { user } = useAuthComputed()
const { availableModules, trialExpiresAt, isTrial, isLicenseExpiring } = useLicenseComputed()
const { tenantPrefrences, attachmentPassword } = usePreferenceComputed()
const { fetchPreferences } = usePreferenceMethods()

const {
  getDashboardApi,
  updateDashboardDashlets,
  getManagedDashboardListApi,
  exportDashboardApi,
  updateDashboardPreferenceApi,
  getDashboardPreferenceApi,
} = useDashboardApi()

const dashboard = ref({})
const { addTiles, createGroup } = useDashboardGroups(() => dashboard.value.id)
const { setBoardOverride } = useDashboardLayoutSettings()
const loading = ref(true)
const error = ref(false)
const tenantAnnouncements = ref([])
const displaySecurityPopup = ref(false)
const currentSelectedDashboard = ref(null)
const licenseWarningClosed = ref(false)
const selfServiceSettingClosed = ref(false)
const dashboardList = ref([])
const cxoUsers = ref([])
const showCreateDashboard = ref(false)
const showAddWidget = ref(false)
const showCreateWidget = ref(false)
const createType = ref('widget')
const createVisualization = ref(undefined)
const editItem = ref(undefined)
// what the tile already drew, so an edit opens on it instead of fetching again
const editPreview = ref(undefined)
const dashboardViewRef = ref(null)

const { defaultDashboardId } = useDefaultDashboard(() => dashboardList.value)

const defaultDashboarId = computed(() => {
  if (route.params.previouslySelectedDashboard) {
    return route.params.previouslySelectedDashboard
  }
  return defaultDashboardId.value
})

const trialExpiresAtDiff = computed(() => {
  const now = moment()
  const expiresAt = moment.unix(trialExpiresAt.value / 1000)
  const days = expiresAt.diff(now, 'days')
  return days
})

const checkSuperAdmin = computed(() => {
  return user.value.isSuperAdmin || user.value.superAdminRole
})

const iscustomDashboardAccess = computed(() => {
  return (availableModules.value || []).indexOf('customDashboard') >= 0 && !isCxoTechnician()
})

const licenseExpiringNotification = computed(() => {
  const messageKey = isTrial.value ? 'trial_will_expired_at' : 'license_will_expired_at'
  if (trialExpiresAtDiff.value < 1) {
    return __t(messageKey, { time: __tc('today_lower') })
  }
  return `${__t(messageKey, {
    time: `${__tc('in')} ${trialExpiresAtDiff.value} ${__tc(
      'day_lower',
      trialExpiresAtDiff.value
    )}. `,
  })}`
})

const { dashboardCanCreate, dashboardCanOpenManagement } = useDashboardPermissions()

// The board is edited in place now that Customize is gone — drag/resize save straight
// back, so the separate edit route is only reachable from Manage. A locked layout refuses
// tile and section changes from everyone, owner included.
const canEditLayout = computed(
  () => iscustomDashboardAccess.value && dashboard.value.canEdit && !dashboard.value.layoutLock
)

// `tilesOnly` leaves sections out of the PATCH (and any queued group save alone) for changes
// that touch no group
const handleLayoutUpdated = (layout, { tilesOnly = false } = {}) => {
  const id = dashboard.value.id
  // Bug B3: read-only viewers could save the whole board through this path
  if (!id || !canEditLayout.value) return
  if (!tilesOnly) cancelScheduledGroupsSave(id)
  const { dashlets, sections } = sectionsPayload(id, layout)
  return updateDashboardDashlets(id, dashlets, id, tilesOnly ? undefined : sections)
    .then((data) => {
      // keep the frozen copy in step so a later reload does not resurrect the old layout
      dashboard.value = Object.freeze({ ...dashboard.value, dashlets: data.dashlets })
    })
    .catch(() => {
      // refused (layout locked, duplicate section name…): the server message has shown, so
      // put the board back to what the server holds
      getDashboard(id)
    })
}

const initDashboard = () => {
  currentSelectedDashboard.value =
    route.params.previouslySelectedDashboard ||
    currentSelectedDashboard.value ||
    defaultDashboarId.value

  const currentSelectedDashboardId = currentSelectedDashboard.value || defaultDashboarId.value

  getManagedDashboardListApi()
    .then((data) => {
      const list = data.filter((d) => !d.disabled)
      dashboardList.value = list
      const verifyDashboard = list && list.find((d) => d.id === currentSelectedDashboardId)
      const selectedId = route.params.previouslySelectedDashboard
        ? route.params.previouslySelectedDashboard
        : verifyDashboard
          ? verifyDashboard.id
          : (list[0] || {}).id
      if (selectedId) {
        currentSelectedDashboard.value = selectedId
        getDashboard(selectedId)
      } else {
        loading.value = false
      }
    })
    .catch(() => {
      loading.value = false
    })
}

// The action menu passes the saved dashboard's id so a clone opens instead of the source.
// a board just created is empty: open the widget library straight away once it has loaded
const addWidgetsOnLoadId = ref(null)
const handleCreated = (saved) => {
  addWidgetsOnLoadId.value = saved?.id
  handleActionRefresh(saved?.id)
}

const handleActionRefresh = (selectedId) => {
  if (selectedId) currentSelectedDashboard.value = selectedId
  initDashboard()
}

// the archived board is gone from the list, so land on the user's default one
const handleArchived = () => handleActionRefresh(defaultDashboardId.value)

const handleSearchChange = (search) => {
  getDashboard(search)
}

// A group's own Add Widget opens the same drawer; whatever it adds lands in that group.
const pendingGroupId = ref(null)
const openAddWidget = (groupId = null) => {
  pendingGroupId.value = groupId
  showAddWidget.value = true
}

// `type:id` of what is already on the board — the library greys those rows out
const placedKeys = computed(() => (dashboard.value.dashlets || []).map((d) => `${d.type}:${d.id}`))

const openWidgetModal = (item, { type, visulizationType, preview } = {}) => {
  showAddWidget.value = false
  editItem.value = item
  editPreview.value = preview
  createType.value = type || item?.type || 'widget'
  createVisualization.value = visulizationType
  showCreateWidget.value = true
}

// an empty group has no form: it lands on the board straight away, to be filled from its header
const handleWidgetTypeSelected = ({ tab, visulizationType }) => {
  if (tab === 'group') return createGroup()
  openWidgetModal(undefined, { type: tab, visulizationType })
}

const handleEditDashlet = (item) => openWidgetModal(item)

// no id means the modal opens as a create form pre-filled from the source
const handleDuplicateDashlet = (item) => {
  pendingGroupId.value = null
  openWidgetModal({
    ...item,
    id: undefined,
    canEdit: true,
    canDelete: true,
    name: t('copy_of_name', { name: item.name }),
  })
}

// Same placement rule the edit board uses: each new tile lands on a fresh row below the last one.
const appendDashlets = (type, items) => {
  const dashlets = dashboard.value.dashlets || []
  const lastY = maxBy(dashlets, (d) => d.y)
  const startY = lastY ? lastY.y + 1 : 0
  // the library sends a mixed selection, so each item carries its own type
  const added = items.map((item, index) => {
    const dashletType = item.type || type
    // a header note is one line of text, so it takes a KPI-sized row instead of a chart's
    const isKpi =
      dashletType === 'kpi' || (dashletType === 'free_text' && item.variant === 'header')
    return {
      id: item.id,
      i: generateId(),
      type: dashletType,
      x: 0,
      y: startY + index,
      w: isKpi ? 1 : 3,
      h: isKpi ? 1 : 3,
      ...(dashletType === 'shortcut' ? { shortCutType: item.shortCutType } : {}),
      ...(dashletType === 'free_text'
        ? { content: item.content, variant: item.variant, name: item.name }
        : {}),
    }
  })
  // kept until the drawer is reopened: it stays open, so every add from it targets the group
  if (pendingGroupId.value) {
    addTiles(
      pendingGroupId.value,
      added.map((d) => d.i)
    )
  }
  return handleLayoutUpdated([...dashlets, ...added], { tilesOnly: !pendingGroupId.value })
}

const handleWidgetCreated = ({ type, item, addToDashboard }) => {
  if (!addToDashboard || !item?.id) return
  return appendDashlets(type, [item])
}

const handleAddDashlets = ({ items }) => {
  if (!items.length) return
  return appendDashlets(undefined, items)
}

// an edited dashlet may already be on the board, so re-read it rather than patch in place
const handleWidgetSaved = ({ type, item }) => {
  if (type !== 'free_text') return getDashboard(currentSelectedDashboard.value)
  const dashlets = (dashboard.value.dashlets || []).map((d) =>
    d.type === 'free_text' && d.id === item.id
      ? { ...d, content: item.content, variant: item.variant, name: item.name }
      : d
  )
  return handleLayoutUpdated(dashlets, { tilesOnly: true })
}

const handleFiltersChanged = (updatedFilters) => {
  const dashboardId = currentSelectedDashboard.value || defaultDashboarId.value
  const originalDashboard = (dashboardList.value || []).find((d) => d.id === dashboardId)

  const payload = {
    ...updatedFilters,
    ...(originalDashboard && originalDashboard.objOrder
      ? { objOrder: originalDashboard.objOrder }
      : {}),
  }

  updateDashboardPreferenceApi(dashboard.value.id, payload).then(() => fetchPreferences())
}

const handleAlertClose = () => {
  selfServiceSettingClosed.value = true
  return updateUserProfileApi({ displaySecurityPopup: false })
}

const getUserProfile = () => {
  getUserProfileApi().then((data) => {
    displaySecurityPopup.value = data.displaySecurityPopup
  })
}

const getDashboard = (id) => {
  if (!id) return

  currentSelectedDashboard.value = id
  getDashboardApi(id)
    .then((data) => {
      getDashboardPreferenceApi(id)
        .then((preference) => {
          let dashboardData = data
          const { startDate, endDate, timeType, autorefreshMin } = preference

          if (preference) {
            dashboardData = {
              ...dashboardData,
              ...(autorefreshMin && { autorefreshMin }),
              ...(timeType && { timeType }),
              ...(timeType === 'custom' && { startDate, endDate }),
            }
          }
          setBoardOverride(id, preference.layoutSettings)
          dashboard.value = Object.freeze(dashboardData)
          if (!dashboard.value.canEdit) {
            if (getCurrentModule()?.getRoutePrefix() === 'dashboard') {
              router.push(getModuleRoute('dashboard')).catch(() => {})
            }
          }

          error.value = false
          if (addWidgetsOnLoadId.value === dashboard.value.id) {
            addWidgetsOnLoadId.value = null
            if (!(dashboard.value.dashlets || []).length) openAddWidget()
          }
          const setup = route.query._setup
          if (setup && dashboard.value.id) {
            try {
              const decodedSetup = JSON.parse(atob(decodeURIComponent(setup)))
              if (decodedSetup.defaultData && decodedSetup.defaultData.customize) {
                router.replace(
                  getModuleRoute('dashboard', 'edit', {
                    params: { id: dashboard.value.id },
                    query: route.query,
                  })
                )
              }
            } catch (e) {}
          }
          loading.value = false
        })
        .catch(() => {
          error.value = true
          loading.value = false
        })
    })
    .catch(() => {
      error.value = true
      loading.value = false
    })
}

const getAnnouncementNotifications = () => {
  getTenentAnnouncementNotificationApi().then((list) => (tenantAnnouncements.value = list))
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleDownloadPdf = (data, dataFilter) => {
  const password = btoa(getAvailableAttachmentPassword(data))
  return attachmentFileGenerationApi(
    `/analytics/download/dashboard/print/${dashboard.value.id}?startDate=${dataFilter.startDate}&endDate=${dataFilter.endDate}&attachmentPassword=${password}`,
    `${dashboard.value.name}.pdf`
  )
}

// A widget's "Email as PDF" has no endpoint of its own, so it opens this same form —
// which mails the whole board. Provided, not emitted, to skip the tile-to-board relay.
const exportPopoverRef = ref(null)
provide('emailDashboardAsPdf', () => exportPopoverRef.value?.show('export'))

const handleExportDashboard = (data, dataFilter) => {
  const password = getAvailableAttachmentPassword(data)
  // The popover has no subject/body fields, so send the same defaults master's ExportButton prefilled.
  const { name } = dashboard.value
  return exportDashboardApi(dashboard.value.id, {
    emailSubject: getDefaultEmailSubject('dashboard', name),
    emailDescription: getDefaultEmailDescription('dashboard', name, 'attachment'),
    ...data,
    startDate: dataFilter.startDate,
    endDate: dataFilter.endDate,
    protectedPassword: password,
  })
}

watch(
  () => defaultDashboarId.value,
  (newValue) => {
    if (newValue && newValue === currentSelectedDashboard.value) return
    initDashboard()
  },
  { immediate: true }
)

watch(
  () => route.params.previouslySelectedDashboard,
  (newValue) => {
    currentSelectedDashboard.value = newValue
  },
  { immediate: true }
)

onMounted(() => {
  getAnnouncementNotifications()
  getUserProfile()
})
</script>
