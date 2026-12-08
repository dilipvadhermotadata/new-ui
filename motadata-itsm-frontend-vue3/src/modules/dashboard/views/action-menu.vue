<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown :open="dropdownOpen" @show="handleShow" @openChange="handleDropdownVisibleChange">
      <template #trigger>
        <MButton id="action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="dashboard?.canEdit"
            id="edit-dashboard"
            @click="handleMenuClick(() => openForm('edit'))"
          >
            <span class="action-menu-item">
              <MIcon name="pencil" size="md" class="action-menu-item__icon" />
              <span class="action-menu-text">{{ tc('edit') }}</span>
            </span>
          </MMenuItem>
          <MMenuItem
            v-if="dashboardCanCreate"
            id="clone-dashboard"
            @click="handleMenuClick(() => openForm('clone'))"
          >
            <span class="action-menu-item">
              <MIcon name="copy" size="md" class="action-menu-item__icon" />
              <span class="action-menu-text">{{ t('clone_dashboard') }}</span>
            </span>
          </MMenuItem>
          <MMenuItem id="present-dashboard" @click="handleMenuClick(togglePresent)">
            <span class="action-menu-item">
              <MIcon
                :name="isFullscreen ? 'compress-alt' : 'expand'"
                size="md"
                class="action-menu-item__icon"
              />
              <span class="action-menu-text">{{ presentModeLabel }}</span>
            </span>
          </MMenuItem>
          <MMenuItem
            v-if="dashboardHasAnyWrite"
            id="schedule-dashboard"
            @click="handleMenuClick(() => (showSchedule = true))"
          >
            <span class="action-menu-item">
              <MIcon name="calendar" size="md" class="action-menu-item__icon" />
              <span class="action-menu-text">{{ t('schedule_dashboard') }}</span>
            </span>
          </MMenuItem>
          <MMenuItem
            v-if="dashboardHasAnyWrite"
            id="version-history"
            @click="handleMenuClick(() => historyDrawerRef?.open())"
          >
            <span class="action-menu-item">
              <MIcon name="history" size="md" class="action-menu-item__icon" />
              <span class="action-menu-text">{{ t('version_history') }}</span>
            </span>
          </MMenuItem>
          <MMenuItem
            v-if="!isDefault"
            id="default-dashboard"
            @click="handleMenuClick(handleSetDefault)"
          >
            <span class="action-menu-item">
              <MIcon name="thumbtack" size="md" class="action-menu-item__icon" />
              <span class="action-menu-text">{{ t('set_as_default_dashboard') }}</span>
            </span>
          </MMenuItem>
          <!-- Ant's default divider colour is a near-transparent black, lost on the dark menu -->
          <MMenuDivider class="bg-(--field-border-color)!" />
          <MMenuItem id="layout-settings" @click="handleMenuClick(() => (showLayout = true))">
            <span class="action-menu-item">
              <MIcon name="sliders-h" size="md" class="action-menu-item__icon" />
              <span class="action-menu-text">{{ t('layout_settings') }}</span>
            </span>
          </MMenuItem>
          <!-- the default board is where an archive lands the user, so it cannot archive itself -->
          <template v-if="canArchive">
            <MMenuDivider class="bg-(--field-border-color)!" />
            <MMenuItem id="archive-dashboard">
              <FlotoDeleteBtn
                :message="t('confirm_archive_item', { item: tc('dashboard') })"
                @confirm="handleMenuClick(handleArchive)"
              >
                <span class="action-menu-item text-(--secondary-red)">
                  <MIcon name="archive" size="md" class="action-menu-item__icon" />
                  <span class="action-menu-text">{{ t('archive') }}</span>
                </span>
              </FlotoDeleteBtn>
            </MMenuItem>
          </template>
        </MMenu>
      </template>
    </MDropdown>

    <!-- Both reuse what manage-dashboard.vue already wires to these endpoints; only the
         board is fixed to the one on screen. -->
    <FlotoDrawer :open="showSchedule" width="50%" @hide="showSchedule = false">
      <template #title>{{ t('schedule_title_with_name', { name: dashboard?.name }) }}</template>
      <ScheduleContainer
        v-if="showSchedule"
        :report="{}"
        :module-name="moduleName"
        :fetch-fn="getDashboardSchedules"
        :create-fn="createDashboardSchedule"
        :update-fn="updateDashboardSchedule"
        :delete-fn="deleteDashboardSchedule"
      />
      <template #actions="{ hide: hideDrawer }">
        <MButton variant="default" @click="hideDrawer">{{ t('close') }}</MButton>
      </template>
    </FlotoDrawer>

    <!-- Opened via historyDrawerRef.open() rather than its own trigger slot: nested inside
         the dropdown's menu item, its trigger anchor's click gets swallowed by the menu's
         own click handling. Kept mounted here (outside the dropdown) so it isn't torn down
         when the dropdown closes. The menu item is the real trigger, so the slot is filled
         with an empty span -- `<template #trigger />` renders nothing, which makes Vue fall
         back to the slot's default history icon. -->
    <AdminAuditDrawer
      ref="historyDrawerRef"
      :module-name="moduleName"
      :resource-id="dashboard?.id"
      :hidden-columns="['ipAddress']"
      :fetch-fn="fetchDashboardHistory"
    >
      <template #trigger><span /></template>
      <template #title>{{
        t('version_history_title_with_name', { name: dashboard?.name })
      }}</template>
    </AdminAuditDrawer>

    <DashboardLayoutDrawer v-model:open="showLayout" :dashboard-id="dashboard?.id" />

    <CreateDashboardDrawer
      v-model:open="showFormDrawer"
      :mode="formMode"
      :default-data="dashboard"
      :cxo-users="cxoUsers"
      @saved="handleSaved"
    />
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useDashboardPermissions } from '../composables/useDashboardPermissions'
import { useDashboardApi } from '../composables/useDashboardApi'
import { useDefaultDashboard } from '../composables/useDefaultDashboard'
import { useTileFullscreen } from '../composables/useTileFullscreen'
import CreateDashboardDrawer from './create-dashboard-drawer.vue'
import DashboardLayoutDrawer from './dashboard-layout-drawer.vue'
import ScheduleContainer from '@/modules/reports/components/schedule/schedule-container.vue'
import AdminAuditDrawer from '@/modules/organization/components/admin-audit/admin-audit-drawer.vue'
import CONSTANTS from '@/constants'

defineOptions({
  name: 'ActionMenu',
})

const props = defineProps({
  dashboard: { type: Object, default: undefined },
  cxoUsers: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['archive', 'refresh'])

const { t, tc, te } = useI18n()

const hasT = (key) => typeof te === 'function' && te(key)
const { dashboardCanCreate, dashboardHasAnyWrite } = useDashboardPermissions()
const { defaultDashboardId, setDefaultDashboard } = useDefaultDashboard()
const {
  getDashboardHistoryApi,
  getDashboardSchedulesApi,
  createDashboardScheduleApi,
  updateDashboardScheduleApi,
  deleteDashboardScheduleApi,
  dashboardRemoveSearchApi,
} = useDashboardApi()
// Present mode is the whole page full-screened; same native path the tiles use.
const { isFullscreen, toggle: togglePresent } = useTileFullscreen(ref(document.documentElement))

const moduleName = CONSTANTS.DASHBOARD

const actionMenuWrapper = ref(null)
const menuContainerRef = ref(null)
const historyDrawerRef = ref(null)

const dropdownOpen = ref(false)
const showFormDrawer = ref(false)
const formMode = ref('edit')
const showSchedule = ref(false)
const showLayout = ref(false)

const fetchDashboardHistory = (filters, limit, offset) =>
  getDashboardHistoryApi(filters, limit, offset)

const getDashboardSchedules = (filters, limit, offset) =>
  getDashboardSchedulesApi(filters, props.dashboard?.id, limit, offset)

const createDashboardSchedule = (data) => createDashboardScheduleApi(props.dashboard?.id, data)

const updateDashboardSchedule = (data) => updateDashboardScheduleApi(props.dashboard?.id, data)

const deleteDashboardSchedule = (data) => deleteDashboardScheduleApi(props.dashboard?.id, data.id)

// present mode is new copy; fall back to the shipped full-screen label until it lands
const presentModeLabel = computed(() => {
  const key = isFullscreen.value ? 'exit_present_mode' : 'present_mode'
  return hasT(key) ? t(key) : t('full_screen')
})

// the board's own flag covers a default this menu's preference copy has not caught up with
const isDefault = computed(
  () => defaultDashboardId.value === props.dashboard?.id || Boolean(props.dashboard?.defaultLanding)
)

// a predefined board cannot be archived
const canArchive = computed(() => Boolean(props.dashboard?.canDelete) && !isDefault.value)

const handleArchive = () => dashboardRemoveSearchApi(props.dashboard.id).then(() => emit('archive'))

const hide = () => {
  dropdownOpen.value = false
}

const handleShow = () => {
  if (actionMenuWrapper.value) {
    actionMenuWrapper.value.updateMenuItems(menuContainerRef.value)
  }
}

const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}

const handleMenuClick = (fn) => {
  hide()
  fn && fn()
}

const openForm = (mode) => {
  formMode.value = mode
  showFormDrawer.value = true
}

// A clone lands as a new board — hand its id up so the parent selects it after reloading.
// (A router.push cannot: the dashboard route has no id segment, so params are dropped.)
const handleSaved = (data) => emit('refresh', data?.id)

const handleSetDefault = () => setDefaultDashboard(props.dashboard.id)
</script>

<style lang="less" scoped>
.action-menu-item {
  display: flex;
  gap: 10px;
  align-items: center;

  &__icon {
    // fixed column so every label starts on the same x, whatever the glyph's width
    flex: none;
    width: 18px;
    text-align: center;
  }
}
</style>
