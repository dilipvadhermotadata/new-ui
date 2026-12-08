<template>
  <FlotoFixedView>
    <FlotoPageHeader>
      <template #after-title>
        <div class="inline-flex items-center">
          <small class="text-light mx-1">
            {{ formatDate(dataFilter.startDate) }} -
            {{ formatDate(dataFilter.endDate) }}
          </small>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            class="mx-1"
            :shadow="false"
            @click="showTimeFilter = !showTimeFilter"
          >
            <MIcon name="filter" size="md" />
          </MButton>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            class="mx-1"
            :shadow="false"
            @click="refresh"
          >
            <MIcon name="sync" size="md" />
          </MButton>
          <ExportButton
            v-if="(items || []).length > 0"
            :button-text="t('download')"
            class="mx-1"
            :header="`${t('download')}`"
            :file-name="`${tc('operation_activity')} - ${tc(dataFilter.refModel)}`"
            :options="[
              { text: t('pdf'), value: 'pdf' },
              { text: t('excel'), value: 'excel' },
              { text: t('csv'), value: 'csv' },
            ]"
            :default-data="{ exportFormat: 'pdf' }"
            :download-fn="handleDownload"
          >
            <template #trigger>
              <MTooltip>
                <template #trigger>
                  <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                    <MIcon name="download" size="md" />
                  </MButton>
                </template>
                {{ tc('download') }}
              </MTooltip>
            </template>
          </ExportButton>
          <slot name="actions" />
        </div>
      </template>
      <template #additional-rows>
        <FlotoExpand>
          <MCol v-if="showTimeFilter" :size="12" class="mt-1 px-2">
            <AuditFilterPicker
              v-model="dataFilter"
              :available-modules="availableModules"
              :allowed-fields="['refModel', 'technicianIds']"
              @change="filterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>
    <FlotoScrollView class="h-full">
      <FlotoCrudContainer
        ref="listRef"
        :scrollable="true"
        :fetch-fn="getAdminAuditItems"
        :use-padding="false"
        skeleton="audit"
      >
        <template #form><span /></template>
        <template #list-items="{ items: listItems }">
          <MRow :gutter="0">
            <MCol class="my-2">
              <MTimeline mode="left" class="!pl-2">
                <Audit
                  v-for="timeline in listItems"
                  :key="timeline.id"
                  :module-name="dataFilter.refModel"
                  v-bind="timeline"
                  :parent-id="0"
                >
                  <template #action>
                    <FlotoTaskDrawer
                      v-if="dataFilter.refModel === Constants.TASK"
                      :key="timeline.id"
                      :task-id="timeline.resourceId"
                      disabled
                    >
                      <template #trigger="{ open }">
                        <FlotoAnchorLink @click="open">
                          {{ timeline.resourceName }}
                        </FlotoAnchorLink>
                      </template>
                    </FlotoTaskDrawer>
                    <a
                      v-else
                      class="ml-1"
                      :href="
                        router.resolve(
                          getLink(
                            timeline,
                            timeline.model === Constants.USER_SURVEY_SCHEDULE
                              ? Constants.USER_SURVEY_SCHEDULE
                              : dataFilter.refModel
                          )
                        ).href
                      "
                      target="_blank"
                    >
                      {{ timeline.resourceName }}
                    </a>
                  </template>
                </Audit>
              </MTimeline>
            </MCol>
          </MRow>
        </template>
      </FlotoCrudContainer>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModules } from '@/composables/useModules'
import { getOperationActivityApi } from '../../admin-audit-api'
import { downloadApi } from '@modules/reports/reports-api.js'
import { getEncryptedPassword } from '@utils/password'
import datetime from '@/filters/datetime'
import isEqual from 'lodash/isEqual'
import Moment from 'moment'
import Audit from '@components/audit/audit.vue'
import AuditFilterPicker from './audit-filter-picker.vue'
import ExportButton from '@modules/reports/components/export-button.vue'

defineOptions({ name: 'OperationActivity' })

const { t, tc } = useI18n()

const router = useRouter()
const { getModuleRoute } = useModules()
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { myAllowedModules, attachmentPassword } = usePreferenceComputed()

const listRef = ref(null)
const showTimeFilter = ref(false)
const items = ref([])
let dataFilter = reactive({
  refModel: undefined,
  startDate: Moment().subtract(4, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
  userIds: undefined
})

const availableModules = computed(() => {
  const module = [
    ...(availableModulesInLicense.value.indexOf(Constants.REQUEST) >= 0
      ? [
          {
            text: tc('request'),
            value: Constants.REQUEST,
            key: Constants.REQUEST,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.PROBLEM) >= 0
      ? [
          {
            text: tc('problem'),
            value: Constants.PROBLEM,
            key: Constants.PROBLEM,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.CHANGE) >= 0
      ? [
          {
            text: tc('change'),
            value: Constants.CHANGE,
            key: Constants.CHANGE,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.RELEASE) >= 0
      ? [
          {
            text: tc('release'),
            value: Constants.RELEASE,
            key: Constants.RELEASE,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: tc('asset_hardware'),
            value: Constants.ASSET_HARDWARE,
            key: Constants.ASSET_HARDWARE,
          },
          {
            text: tc('asset_software'),
            value: Constants.ASSET_SOFTWARE,
            key: Constants.ASSET_SOFTWARE,
          },
          {
            text: tc('asset_non_it'),
            value: Constants.ASSET_NON_IT,
            key: Constants.ASSET_NON_IT,
          },
          {
            text: tc('asset_consumable'),
            value: Constants.ASSET_CONSUMABLE,
            key: Constants.ASSET_CONSUMABLE,
          },
          {
            text: tc('software_license'),
            value: Constants.SOFTWARE_LICENSE,
            key: Constants.SOFTWARE_LICENSE,
          },
          {
            text: tc('asset_movement'),
            value: Constants.ASSET_MOVEMENT,
            key: Constants.ASSET_MOVEMENT,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.CMDB) >= 0
      ? [
          {
            text: tc('cmdb'),
            value: Constants.CMDB,
            key: Constants.CMDB,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.TASK) >= 0
      ? [
          {
            text: tc('task'),
            value: Constants.TASK,
            key: Constants.TASK,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.CONTRACT) >= 0
      ? [
          {
            text: tc('contract'),
            value: Constants.CONTRACT,
            key: Constants.CONTRACT,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.PURCHASE) >= 0
      ? [
          {
            text: tc('purchase'),
            value: Constants.PURCHASE,
            key: Constants.PURCHASE,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.PATCH) >= 0
      ? [
          {
            text: tc('patch'),
            value: Constants.PATCH,
            key: Constants.PATCH,
          },
        ]
      : []),
    ...(myAllowedModules.value.indexOf('admin.user_survey_management') >= 0
      ? [
          {
            text: tc('user_survey'),
            value: Constants.USER_SURVEY,
            key: Constants.USER_SURVEY,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.PATCH) >= 0
      ? [
          {
            text: tc('patch_remote_deployment'),
            value: Constants.PATCH_REMOTE_DEPLOYMENT,
            key: Constants.PATCH_REMOTE_DEPLOYMENT,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.DEPLOYMENT) >= 0
      ? [
          {
            text: tc('packages_remote_deployment'),
            value: Constants.PACKAGES_REMOTE_DEPLOYMENT,
            key: Constants.PACKAGES_REMOTE_DEPLOYMENT,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.DEPLOYMENT) >= 0
      ? [
          {
            text: tc('registry_remote_deployment'),
            value: Constants.REGISTRY_REMOTE_DEPLOYMENT,
            key: Constants.REGISTRY_REMOTE_DEPLOYMENT,
          },
        ]
      : []),
    {
      text: tc('knowledge'),
      value: Constants.KNOWLEDGE,
      key: Constants.KNOWLEDGE,
    },
    ...(availableModulesInLicense.value.indexOf(Constants.PROJECT) >= 0
      ? [
          {
            text: tc('project'),
            value: Constants.PROJECT,
            key: Constants.PROJECT,
          },
        ]
      : []),
  ]
  return module
})

watch(
  availableModules,
  (newValue, prevValue) => {
    if (!isEqual(newValue, prevValue)) {
      dataFilter.refModel = newValue[0].key
    }
  },
  { immediate: true }
)

function formatDate(timestamp) {
  return datetime(timestamp)
}

function getAdminAuditItems(limit, offset) {
  // AuditFilterPicker (shared with PII Audit, etc.) stores the user-picker
  // selection under `technicianIds`. The /operationalactivity endpoint expects
  // `userIds`, so we rename only at this boundary — picker contract is
  // unchanged for other consumers.
  const payload = {
    refModel: dataFilter.refModel,
    startDate: dataFilter.startDate,
    endDate: dataFilter.endDate,
    userIds: dataFilter.technicianIds,
  }
  return getOperationActivityApi(dataFilter.refModel, payload, limit, offset).then((data) => {
    items.value = data.items
    return data
  })
}

function filterChanged(data) {
  Object.assign(dataFilter, data)
  nextTick(() => {
    listRef.value?.refresh()
  })
}

function getLink(item, moduleName) {
  let link
  if (
    [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
      moduleName
    ) >= 0
  ) {
    link = getModuleRoute('ticket', 'view', {
      params: { id: item.resourceId, ticketType: moduleName },
    })
  }
  if ([Constants.CONTRACT].indexOf(moduleName) >= 0) {
    link = getModuleRoute('contract', 'view', {
      params: { id: item.resourceId },
    })
  }
  if ([Constants.PURCHASE].indexOf(moduleName) >= 0) {
    link = getModuleRoute('purchase', 'view', {
      params: { id: item.resourceId },
    })
  }
  if ([Constants.USER_SURVEY].indexOf(moduleName) >= 0) {
    link = getModuleRoute('user-survey', 'view', {
      params: { id: item.resourceId },
    })
  }
  if ([Constants.USER_SURVEY_SCHEDULE].indexOf(moduleName) >= 0) {
    link = getModuleRoute('user-survey', 'edit-schedule-survey', {
      params: { id: item.resourceId },
    })
  }
  if ([Constants.KNOWLEDGE].indexOf(moduleName) >= 0) {
    link = getModuleRoute('knowledge', 'read', {
      params: { id: item.resourceId },
    })
  }
  if (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
    ].indexOf(moduleName) >= 0
  ) {
    link = getModuleRoute('asset', 'view', {
      params: { id: item.resourceId, assetType: moduleName },
    })
  }
  if ([Constants.CMDB].indexOf(moduleName) >= 0) {
    link = getModuleRoute('cmdb', 'view', {
      params: { id: item.resourceId, ciType: moduleName },
    })
  }
  if ([Constants.SOFTWARE_LICENSE].indexOf(moduleName) >= 0) {
    link = getModuleRoute('software-license', 'view', {
      params: { id: item.resourceId },
    })
  }
  if ([Constants.ASSET_MOVEMENT].indexOf(moduleName) >= 0) {
    link = getModuleRoute('asset-management', 'movement-view', {
      params: { id: item.resourceId },
    })
  }
  if ([Constants.PROJECT].indexOf(moduleName) >= 0) {
    link = getModuleRoute('project', 'view', {
      params: { id: item.resourceId },
    })
  }
  if ([Constants.PATCH_REMOTE_DEPLOYMENT].indexOf(moduleName) >= 0) {
    link = getModuleRoute('remote-deployment', 'view', {
      params: {
        id: item.resourceId,
        configType: Constants.PATCH_REMOTE_DEPLOYMENT,
      },
    })
  }
  if ([Constants.PACKAGES_REMOTE_DEPLOYMENT].indexOf(moduleName) >= 0) {
    link = getModuleRoute('remote-deployment', 'view', {
      params: {
        id: item.resourceId,
        configType: Constants.PACKAGES_REMOTE_DEPLOYMENT,
      },
    })
  }
  if ([Constants.REGISTRY_REMOTE_DEPLOYMENT].indexOf(moduleName) >= 0) {
    link = getModuleRoute('remote-deployment', 'view', {
      params: {
        id: item.resourceId,
        configType: Constants.REGISTRY_REMOTE_DEPLOYMENT,
      },
    })
  }
  if ([Constants.PATCH].indexOf(moduleName) >= 0) {
    link = getModuleRoute('patch', 'view', {
      params: { id: item.resourceId },
    })
  }
  return link
}

function refresh() {
  listRef.value?.refresh()
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleDownload(data) {
  const requestData = {}
  requestData.model = Constants.OPERATION_AUDIT
  requestData.exportFormat = data.exportFormat
  requestData.exportDisplayName = dataFilter.refModel
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  requestData.auditExportDataRest = {
    refModel: dataFilter.refModel,
    startDate: dataFilter.startDate,
    endDate: dataFilter.endDate,
    userIds: dataFilter.technicianIds,
  }
  return downloadApi(dataFilter.refModel, requestData)
}
</script>
