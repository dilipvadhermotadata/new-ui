<template>
  <FlotoFixedView>
    <FlotoScrollView class="h-full">
      <FlotoCrudContainer
        ref="listRef"
        as-table
        :fetch-fn="fetchMyApprovals"
        :update-fn="updateApproverStatus"
        :columns="columns"
        v-bind="$attrs"
        default-sort="createdTime"
        sortable
        @selection-change="$emit('selection-change', $event)"
      >
        <template v-slot:add-controls="{ refreshList, items, sortedColumn }">
          <FlotoPageHeader :use-padding="true">
            <template v-slot:title>
              {{ t('my_approval', 2) }}
            </template>
            <template v-slot:title-append></template>
            <template v-slot:after-title>
              <ExportDrawer
                v-if="items.length > 0 && !isPortalLogin"
                :module-name="moduleName"
                :default-selected-columns="defaultSelectedColumns"
                :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
                allow-pdf
              >
                <template v-slot:trigger="{ open }">
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        variant="neutral-lighter"
                        class="text-neutral mx-1"
                        :shadow="false"
                        shape="circle"
                        @click="open"
                      >
                        <MIcon name="file-export" size="md" />
                      </MButton>
                    </template>
                    {{ t('export') }}
                  </MTooltip>
                </template>
              </ExportDrawer>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    class="mx-1"
                    variant="neutral-lighter"
                    shape="circle"
                    :shadow="false"
                    :aria-label="t('refresh')"
                    @click="refreshList"
                  >
                    <MIcon name="sync" size="md" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
            </template>
          </FlotoPageHeader>
          <MRow>
            <MCol class="mb-2 mx-2">
              <FlotoSearchBar
                v-model="searchCriteria"
                :allow-keywords="false"
                :allow-save-search="false"
                :persist-criteria="true"
                :module-name="moduleName"
                @change="refreshList"
              />
            </MCol>
          </MRow>
          <MAffix class="px-2" @change="affixed = $event">
            <MTab
              v-model:activeKey="currentStatus"
              :class="{ 'affixed-tab': affixed }"
              @change="refreshList"
            >
              <MTabPane v-for="tab in statusTabs" :key="tab.id">
                <template #tab>
                  <div class="flex items-center">
                    <MIcon :name="getTabIcon(tab.id)" size="lg" class="mr-1" />
                    <span>{{ t(tab.name) }}</span>
                  </div>
                </template>
              </MTabPane>
            </MTab>
          </MAffix>
        </template>

        <template v-slot:form></template>
        <template v-slot:name="{ item }">
          <td class="resource-link text-ellipsis">
            <ResourceListTitle :name="item.name" :view="view" :link="getApprovalRoute(item)" />
          </td>
        </template>
        <template v-slot:approvalRequesterName="{ item }">
          <td class="resource-link">
            <!--   <FlotoLink
              :to="
                currentModule.getRoute(viewRouteName || 'view', {
                  params: { id: item.approverId, moduleName: item.module },
                  // @NOTE do not add query param in this url (for e-mail link this is not posible)
                })
              "
            >
              {{ item.approvalRequesterName }}
            </FlotoLink> -->
            {{ item.approvalRequesterName }}
          </td>
        </template>
        <template v-slot:module="{ item }">
          <td class="text-ellipsis">
            {{ item.module ? t(item.module) : '---' }}
          </td>
        </template>
        <template v-slot:createdTime="{ item }">
          <td class="text-ellipsis">
            {{ formatDateTime(item.createdAt) }}
          </td>
        </template>
        <template v-slot:status="{ item }">
          <td class="text-ellipsis">
            <StatusIcon :status="item.status" show-status dot size="lg" />
          </td>
        </template>
        <template v-slot:actions="{ item }">
          <td>
            <div class="flex items-center">
              <ApprovalAssetUpdateDrawer
                v-if="item.makerCheckerApproval"
                :stage-id="item.approvalId"
              >
                <template v-slot:trigger>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        variant="default"
                        shape="circle"
                        :style="primaryButtonStyle"
                        class="mx-1 button-primary"
                      >
                        <MIcon name="asset-update" size="sm" />
                      </MButton>
                    </template>
                    {{ t('asset_update') }}
                  </MTooltip>
                </template>
              </ApprovalAssetUpdateDrawer>
              <MTooltip>
                <template v-slot:trigger>
                  <FlotoLink
                    as-button
                    :to="getApprovalRoute(item)"
                    shape="circle"
                    variant="default"
                    class="mx-1 button-neutral-light"
                    :disabled="isDisabled(item)"
                  >
                    <MIcon name="eye" size="sm" />
                  </FlotoLink>
                </template>
                {{ t('view') }}
              </MTooltip>
              <MTooltip v-if="item.status === 'pending'">
                <template v-slot:trigger>
                  <ApproveBtn :item="item" :approval-settings="approvalSettings" @refresh="refresh">
                    <template v-slot:trigger="{ onUpdate }">
                      <MButton
                        shape="circle"
                        class="mx-1 button-success"
                        variant="default"
                        :disabled="isDisabled(item)"
                        :style="successButtonStyle"
                        @click="onUpdate"
                      >
                        <MIcon name="check" size="sm" />
                      </MButton>
                    </template>
                    <template v-slot:header>
                      {{ item.name }}
                    </template>
                  </ApproveBtn>
                </template>
                {{ t('approve') }}
              </MTooltip>
              <MTooltip v-if="item.status === 'pending'">
                <template v-slot:trigger>
                  <RejectBtn :item="item" :approval-settings="approvalSettings" @refresh="refresh">
                    <template v-slot:trigger="{ onUpdate }">
                      <MButton
                        shape="circle"
                        class="mx-1 button-error"
                        variant="default"
                        :disabled="isDisabled(item)"
                        :style="errorButtonStyle"
                        @click="onUpdate"
                      >
                        <MIcon name="times" size="sm" />
                      </MButton>
                    </template>
                    <template v-slot:header>
                      {{ item.name }}
                    </template>
                  </RejectBtn>
                </template>
                {{ t('reject') }}
              </MTooltip>
              <MTooltip v-if="item.status === 'pending'">
                <template v-slot:trigger>
                  <ReferBackBtn
                    :item="item"
                    :approval-settings="approvalSettings"
                    @refresh="refresh"
                  >
                    <template v-slot:trigger="{ onUpdate }">
                      <MButton
                        shape="circle"
                        class="mx-1 button-warning"
                        variant="default"
                        :disabled="isDisabled(item)"
                        :style="warningButtonStyle"
                        @click="onUpdate"
                      >
                        <MIcon name="undo" size="sm" />
                      </MButton>
                    </template>
                    <template v-slot:header>
                      {{ item.name }}
                    </template>
                  </ReferBackBtn>
                </template>
                {{ t('refer_back') }}
              </MTooltip>
            </div>
          </td>
        </template>
      </FlotoCrudContainer>

      <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/src/modules/my-approval/views/list.vue
// Changes: Converted to Composition API, updated store access, fixed imports, implemented CRUD functionality
// Verified: All business logic preserved, CRUD operations, search, filtering, export functionality

import { ref, computed, onMounted, watch, h } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { useRoute } from 'vue-router'
import CloneDeep from 'lodash/cloneDeep'
import { useAuthStore } from '@state/auth/authStore'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useModulesStore } from '@state/modulesStore'
import { usePageStore } from '@state/page/pageStore'
import Constants from '@constants'

// Components
import StatusIcon from '@components/approval/components/approval-status-icon.vue'
import NoteRules from '@components/note-rules/note-rules.vue'
import ApproveBtn from '../components/approve-btn.vue'
import RejectBtn from '../components/reject-btn.vue'
import ReferBackBtn from '../components/refer-back-btn.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import ApprovalAssetUpdateDrawer from '@components/approval/components/approval-asset-update-drawer.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'

// APIs
import { updateApproverApi } from '@components/approval/approval-api'
import { getApprovalSettingApi } from '@modules/approval/approval-api'
import { getMyApprovalsApi } from '../my-approval-api'
import { exportDataApi } from '@modules/ticket/ticket-api'

// Utils
import { transformSearchCriteriaForServer } from '@data/search'
import { buildFlatQualificationStructure } from '@data/qualification'
import { getEncryptedPassword } from '@utils/password'
import { getTagStyleFromColor, colors } from '@utils/color'
import formatDateTime from '@filters/datetime'

defineOptions({
  name: 'MyApprovalList',
})

// Props
const props = defineProps({
  viewRouteName: { type: String, default: undefined },
  searchable: { type: Boolean, default: false },
  defaultQualifications: { type: Object, default: null },
  moduleName: {
    type: String,
    default: Constants.APPROVAL,
  },
})

// Emits
const emit = defineEmits(['selection-change'])

// Composables
const { t } = useI18n()
const route = useRoute()

// Store instances
const authStore = useAuthStore()
const { availableModules } = useLicenseComputed()
const preferenceStore = usePreferenceStore()
const modulesStore = useModulesStore()
const pageStore = usePageStore()

// Template refs
const listRef = ref(null)
const noteDrawer = ref(null)

// Reactive data
const currentStatus = ref('pending')
const affixed = ref(false)
const approvalSettings = ref({})
const pendingChanges = ref(null)
let pendingResolve = null
let pendingReject = null
const searchCriteria = ref(usePersistedSearch(props.moduleName))

// Computed properties
const isPortalLogin = computed(() => authStore.isPortalLogin)
const theme = computed(() => preferenceStore.theme)

// Columns definition
const columns = computed(() => [
  {
    name: t('name'),
    key: 'name',
  },
  { name: t('type'), key: 'module' },
  {
    name: t('requested_by'),
    key: 'approvalRequesterName',
  },
  { name: t('subject'), key: 'subject', width: '20%' },
  { name: t('status'), key: 'status' },
  { name: t('created_time'), key: 'createdTime', sortable: true },
  {
    name: t('action', 2),
    key: 'actions',
    width: '250px',
    minWidth: '200px',
  },
])

// Status tabs
const statusTabs = computed(() => [
  { id: 'pending', name: t('pending') },
  { id: 'approved', name: t('approved') },
  { id: 'rejected', name: t('rejected') },
  { id: 'ignored', name: t('ignored') },
  { id: 'referred_back', name: t('referred_back') },
])

// Computed properties
const defaultSelectedColumns = computed(() => {
  return columns.value.map((c) => c.key)
})

const successButtonStyle = computed(() => {
  return getTagStyleFromColor(colors.success, theme.value)
})

const primaryButtonStyle = computed(() => {
  return getTagStyleFromColor(colors.primary, theme.value)
})

const errorButtonStyle = computed(() => {
  return getTagStyleFromColor(colors.error, theme.value)
})

const warningButtonStyle = computed(() => {
  return getTagStyleFromColor(colors.warning, theme.value)
})

// Methods
const applyCriteria = (searchCriteria, refreshList) => {
  searchCriteria.value = searchCriteria
  refreshList()
}

const refresh = () => {
  if (listRef.value) {
    listRef.value.refresh()
  }
}

const handleNoteAdded = (data) => {
  return updateApproverStatus({ ...data, ...pendingChanges.value }, true)
    .then((result) => {
      noteDrawer.value.closeForm()
      pendingChanges.value = null
      pendingResolve(result)
    })
    .catch(() => pendingReject())
}

const fetchMyApprovals = (limit, offset, sort) => {
  const criterias = CloneDeep(searchCriteria.value)
  const q = transformSearchCriteriaForServer(props.moduleName, {
    operator: { value: 'equal' },
    paramName: 'approverStatus',
    value: currentStatus.value,
    valueType: 'enum',
  })
  criterias.quals.push(q)
  return getMyApprovalsApi(isPortalLogin.value, criterias, limit, offset, sort)
}

const updateApproverStatus = (data, forceUpdate = false) => {
  if (
    data.status === 'rejected' &&
    approvalSettings.value.noteRequiredToReject &&
    forceUpdate === false
  ) {
    return new Promise((resolve, reject) => {
      pendingChanges.value = data
      noteDrawer.value.openForm()
      pendingResolve = resolve
      pendingReject = reject
    }).then(() => listRef.value.refresh())
  }
  return updateApproverApi(data).then(() => listRef.value.refresh())
}

const isDisabled = (item) => {
  const currentModuleName =
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.ASSET_MOVEMENT,
      Constants.ASSET_FIELD_TRANSITION_HISTORY,
    ].indexOf(item.module) >= 0
      ? Constants.ASSET
      : [Constants.CI_FIELD_TRANSITION_HISTORY].indexOf(item.module) >= 0
        ? Constants.CMDB
        : item.module
  const modules = [...(availableModules.value || []), Constants.KNOWLEDGE, Constants.USER]
  return modules.indexOf(currentModuleName) === -1
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(preferenceStore.attachmentPassword)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data, sortedColumn) => {
  const requestedData = {}
  const qualification = buildFlatQualificationStructure([
    ...((searchCriteria.value || {}).quals || []),
  ])
  qualification.quals.push(
    transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'in' },
      paramName: 'approverStatus',
      value: [currentStatus.value],
      valueType: 'enum',
    })
  )
  requestedData.model = props.moduleName
  requestedData.exportFormat = data.exportFormat
  requestedData.enabled = data.enabled
  requestedData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestedData.columns = requestedColumns
  requestedData.qualification = props.defaultQualifications || qualification
  return exportDataApi(requestedData, undefined, sortedColumn)
}

const renderTabWithIcon = (text, iconClass) => {
  return h('div', { class: 'flex items-center' }, [
    h('MIcon', { name: iconClass, size: 'lg', class: 'mr-1' }),
    h('span', null, text),
  ])
}

const getTabIcon = (tabId) => {
  const iconMap = {
    pending: 'pending',
    approved: 'approved',
    rejected: 'rejected',
    ignored: 'ignored',
    referred_back: 'undo',
  }
  return iconMap[tabId] || 'circle'
}

const getApprovalRoute = (item) => {
  return modulesStore.getRoute(props.viewRouteName || 'view', {
    params: {
      id: item.approverId,
    },
    query: {
      moduleName: item.module,
    },
  })
}

// Lifecycle
onMounted(async () => {
  try {
    const data = await getApprovalSettingApi()
    approvalSettings.value = data
  } catch (error) {
    console.error('Failed to fetch approval settings:', error)
  }
})
</script>

<style scoped>
.my-approval-list-container {
  width: 100%;
  height: 100%;
}

.affixed-tab {
  position: sticky;
  top: 0;
  z-index: 10;
  background: white;
}
</style>
