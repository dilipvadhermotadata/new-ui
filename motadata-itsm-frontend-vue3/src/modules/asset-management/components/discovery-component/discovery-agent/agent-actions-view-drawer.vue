<template>
  <a @click="triggerAction">
    <slot>
      <MTooltip>
        <template v-slot:trigger>
          <MButton
            variant="transparent"
            class="small-icon-button"
            @click="currentSelectedItemId = resource.id"
          >
            <MIcon name="eye" size="lg" />
          </MButton>
        </template>
        {{ tc('view') }}
      </MTooltip>
    </slot>
    <FlotoDrawer :open="showDrawer" width="55%" @hide="hideDrawer">
      <template v-slot:title>
        <ResourceListTitle :name="resource.name" :subject="resource.displayName" />
      </template>
      <template #default>
        <div class="!flex flex-1 flex-col">
          <div class="bg-gradient rounded p-4 border border-solid border-neutral-lighter mb-4">
            <MRow :gutter="16">
              <MCol :size="6">
                <div class="!flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('action_type') }}:</span>
                  <span class="text-neutral font-semibold ml-3">{{
                    __t(resource.agentActionType) || '---'
                  }}</span>
                </div>
              </MCol>
              <MCol :size="6">
                <div class="!flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('total_installations') }}:</span>
                  <span class="text-neutral font-semibold ml-3">{{
                    hasRun(resource) ? resource.totalInstallations : '---'
                  }}</span>
                </div>
              </MCol>
              <MCol
                v-if="resource.agentActionType === 'update_credential_profile'"
                :size="6"
                class="mt-2"
              >
                <div class="!flex items-center">
                  <span class="text-light inline-block w-40"
                    >{{ tc('agent_credential_profile') }}:</span
                  >
                  <span class="text-neutral font-semibold ml-3">
                    <span v-if="resource.configId">
                      {{ getCredentialProfileName(resource.configId) }}</span
                    >
                    <span v-else>---</span>
                  </span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('status') }}:</span>
                  <span class="text-neutral font-semibold ml-3">
                    <AgentActionStatusTag :status="resource.remoteDeployStage" />
                  </span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('start_date') }}:</span>
                  <span class="text-neutral font-semibold ml-3">
                    <span v-if="resource.installAfterTime">{{
                      datetime(resource.installAfterTime)
                    }}</span>
                    <span v-else>---</span>
                  </span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('end_date') }}:</span>
                  <span class="text-neutral font-semibold ml-3">
                    <span v-if="resource.expireTime">{{ datetime(resource.expireTime) }}</span>
                    <span v-else>---</span>
                  </span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('created_by') }}:</span>
                  <span class="text-neutral font-semibold ml-3">
                    <FlotoUserDrawer :user-id="resource.createdById" />
                  </span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40"
                    >{{ tc('success') }} / {{ tc('failed') }}:</span
                  >
                  <span v-if="!hasRun(resource)" class="text-neutral font-semibold ml-3">---</span>
                  <span v-else class="font-semibold ml-3">
                    <span class="text-success">{{ resource.totalSuccessfulAgentTasks || 0 }}</span>
                    /
                    <span
                      :class="
                        resource.totalFailedAgentTasks ? 'text-secondary-red' : 'text-neutral'
                      "
                      >{{ resource.totalFailedAgentTasks || 0 }}</span
                    >
                  </span>
                </div>
              </MCol>
              <MCol :size="6" class="mt-2">
                <div class="flex items-center">
                  <span class="text-light inline-block w-40">{{ tc('notify_to') }}:</span>
                  <span class="text-neutral font-semibold ml-3 flex flex-wrap items-center">
                    <template v-if="notifyToCount">
                      <FlotoUserDrawer
                        v-for="technicianId in resource.notifiedTechnicians || []"
                        :key="technicianId"
                        :user-id="technicianId"
                        class="mr-2"
                      />
                      <span v-if="(resource.notifyEmails || []).length">{{
                        resource.notifyEmails.join(', ')
                      }}</span>
                    </template>
                    <span v-else>---</span>
                  </span>
                </div>
              </MCol>
            </MRow>
            <MRow>
              <MCol :size="12" class="mt-2">
                <div class="flex items-start">
                  <span class="text-light inline-block w-40">{{ tc('description') }}:</span>
                  <div class="flex-1 ml-3">
                    <MTooltip>
                      <template v-slot:trigger>
                        <span v-if="resource.description" class="text-neutral font-semibold">{{
                          resource.description.slice(0, 200) + '...'
                        }}</span>
                        <span v-else>---</span>
                      </template>
                      {{ resource.description }}
                    </MTooltip>
                  </div>
                </div>
              </MCol>
            </MRow>
          </div>
          <template v-if="isPowerAction">
            <div class="h3-div text-primary font-semibold mb-2">{{ tc('configuration') }}</div>
            <div
              id="power-action-configuration"
              class="bg-gradient rounded p-4 border border-solid border-neutral-lighter mb-4"
            >
              <MRow :gutter="16">
                <MCol :size="6">
                  <div class="flex items-center">
                    <span class="text-light inline-block w-40">{{ t('shutdown_mode') }}:</span>
                    <span class="text-neutral font-semibold ml-3">{{
                      resource.shutdownMode ? t(shutdownModeLabels[resource.shutdownMode]) : '---'
                    }}</span>
                  </div>
                </MCol>
                <MCol v-if="!isSkipOrPostpone" :size="6">
                  <div class="flex items-center">
                    <span class="text-light inline-block w-40">{{ t('notification') }}:</span>
                    <span class="text-light ml-3">{{
                      t('power_action_nothing_shown_to_user')
                    }}</span>
                  </div>
                </MCol>
                <template v-else>
                  <MCol :size="6">
                    <div class="flex items-center">
                      <span class="text-light inline-block w-40">{{ t('skip_allowed') }}:</span>
                      <span id="skip-allowed-value" class="text-neutral font-semibold ml-3">{{
                        resource.allowSkip ? t('yes') : t('no')
                      }}</span>
                    </div>
                  </MCol>
                  <MCol :size="6" class="mt-2">
                    <div class="flex items-center">
                      <span class="text-light inline-block w-40"
                        >{{ t('allowed_postpone_intervals') }}:</span
                      >
                      <span class="text-neutral font-semibold ml-3">{{
                        resource.allowUserToPostpone ? postponeIntervals : '---'
                      }}</span>
                    </div>
                  </MCol>
                  <MCol :size="6" class="mt-2">
                    <div class="flex items-center">
                      <span class="text-light inline-block w-40"
                        >{{ t('postpone_allowed_and_up_to_how_many_times') }}:</span
                      >
                      <span id="postpone-allowed-value" class="text-neutral font-semibold ml-3">{{
                        resource.allowUserToPostpone
                          ? t('count_times', { count: resource.maxPostponeCount })
                          : t('no')
                      }}</span>
                    </div>
                  </MCol>
                  <MCol :size="6" class="mt-2">
                    <div class="flex items-start">
                      <span class="text-light inline-block w-40">{{ t('description') }}:</span>
                      <span class="text-neutral font-semibold ml-3 flex-1">{{
                        resource.notificationMessage || '---'
                      }}</span>
                    </div>
                  </MCol>
                  <MCol :size="6" class="mt-2">
                    <div class="flex items-center">
                      <span class="text-light inline-block w-40"
                        >{{ t('remind_user_before_task_and_frequency') }}:</span
                      >
                      <span
                        id="reminder-and-frequency-value"
                        class="text-neutral font-semibold ml-3"
                        >{{ reminderAndFrequency }}</span
                      >
                    </div>
                  </MCol>
                </template>
              </MRow>
            </div>
          </template>
          <template v-if="isAnnouncement">
            <div class="h3-div text-primary font-semibold mb-2">{{ tc('configuration') }}</div>
            <div
              id="announcement-configuration"
              class="bg-gradient rounded p-4 border border-solid border-neutral-lighter mb-4"
            >
              <MRow :gutter="16">
                <MCol :size="6">
                  <div class="flex items-start">
                    <span class="text-light inline-block w-40 shrink-0">{{ t('title') }}:</span>
                    <span
                      id="announcement-title-value"
                      class="text-neutral font-semibold ml-3 break-words min-w-0"
                      >{{ announcementConfig.title || '---' }}</span
                    >
                  </div>
                </MCol>
                <MCol :size="6">
                  <div class="flex items-center">
                    <span class="text-light inline-block w-40">{{ t('show') }}:</span>
                    <span id="announcement-show-value" class="text-neutral font-semibold ml-3">{{
                      announcementShowText
                    }}</span>
                  </div>
                </MCol>
                <MCol :size="6" class="mt-2">
                  <div class="flex items-start">
                    <span class="text-light inline-block w-40 shrink-0">{{ tc('message') }}:</span>
                    <span
                      id="announcement-message-value"
                      class="text-neutral font-semibold ml-3 whitespace-pre-line break-words min-w-0"
                      >{{ announcementConfig.message || '---' }}</span
                    >
                  </div>
                </MCol>
                <MCol v-if="announcementConfig.showMode === 'repeat'" :size="6" class="mt-2">
                  <div class="flex items-center">
                    <span class="text-light inline-block w-40">{{ t('dont_show_again') }}:</span>
                    <span
                      id="announcement-dont-show-again-value"
                      class="text-neutral font-semibold ml-3"
                      >{{
                        announcementConfig.allowDontShowAgain ? t('allowed') : t('not_allowed')
                      }}</span
                    >
                  </div>
                </MCol>
              </MRow>
            </div>
          </template>
          <FlotoCrudContainer
            ref="listRef"
            as-table
            prepend-new-item
            :columns="tableColumns"
            :fetch-fn="getAgentActions"
            form-width="50%"
          >
            <template v-slot:add-controls="{ refreshList, create }">
              <MRow :gutter="0">
                <MCol :size="12" class="!flex items-center justify-between w-full">
                  <div class="flex-1 mr-2">
                    <FlotoSearchBar
                      ref="searchBarRef"
                      :module-name="Constants.AGENT_ACTIONS_HISTORY"
                      :allow-save-search="false"
                      :allow-keywords="false"
                      :persist-criteria="false"
                      prevent-supported-api
                      @change="applyCriteria($event, refreshList)"
                    />
                  </div>
                  <FlotoDropdownPicker
                    :options="filterOptions"
                    :model-value="filterType || 'all'"
                    class="mx-1"
                    @update:model-value="handleFilterChange($event, refreshList)"
                  >
                    <template v-slot:trigger>
                      <MButton
                        id="all-btn"
                        ref="buttonRef"
                        tabindex="0"
                        role="button"
                        class="pr-0 !flex items-center"
                        variant="neutral-lighter"
                        :shadow="false"
                        @keydown="handleKeyDown"
                      >
                        {{ filterType ? t(filterType) : t('all') }}
                        <MIcon name="filter" size="lg" />
                      </MButton>
                    </template>
                  </FlotoDropdownPicker>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        id="refresh-btn"
                        shape="circle"
                        variant="neutral-lighter"
                        :shadow="false"
                        class="mx-1"
                        :aria-label="t('refresh')"
                        @click="refreshList"
                      >
                        <MIcon name="sync" size="md" />
                      </MButton>
                    </template>
                    {{ tc('refresh') }}
                  </MTooltip>
                  <ExportButton
                    :button-text="t('download')"
                    class="mx-1"
                    :header="`${t('download')}`"
                    :file-name="tc(exportModuleName, 2)"
                    allow-pdf
                    :options="[
                      { text: t('excel'), value: 'excel' },
                      { text: t('csv'), value: 'csv' },
                    ]"
                    :default-data="{ exportFormat: 'excel' }"
                    :download-fn="handleDownloadAssetDepreciationDetails"
                  />
                </MCol>
              </MRow>
            </template>
            <template v-slot:name="{ item }">
              <td class="text-ellipsis">
                <ResourceListTitle v-if="item.name" :name="item.name" />
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:hostName="{ item }">
              <td class="text-ellipsis">
                <span v-if="item.hostName" :title="item.hostName">{{ item.hostName }}</span>
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:ipAddress="{ item }">
              <td class="text-ellipsis" :title="item.ipAddress">
                <span v-if="item.ipAddress">{{ item.ipAddress }}</span>
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:osName="{ item }">
              <td class="text-ellipsis">
                <span v-if="item.osName" :title="item.osName">{{ item.osName }}</span>
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:oldVersion="{ item }">
              <td class="text-ellipsis">
                <span v-if="item.oldVersion">{{ item.oldVersion }}</span>
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:upgradedVersion="{ item }">
              <td class="text-ellipsis">
                <span v-if="item.upgradedVersion">{{ item.upgradedVersion }}</span>
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:executionStatus="{ item }">
              <td class="text-ellipsis">
                <ExecutionStatusCell :status="item.executionStatus" />
              </td>
            </template>
            <template v-slot:remark="{ item }">
              <td class="text-ellipsis">
                <span v-if="remarkOf(item)" :title="remarkOf(item)">{{ remarkOf(item) }}</span>
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:previousCredentialProfile="{ item }">
              <td class="text-ellipsis">
                <div class="flex">
                  {{ getCredentialProfileName(item.previousCredentialProfile) }}
                </div>
              </td>
            </template>
            <template v-slot:updateCredentialProfile="{ item }">
              <td class="text-ellipsis">
                <div class="flex">
                  {{ getCredentialProfileName(item.updateCredentialProfile) }}
                </div>
              </td>
            </template>
            <template v-slot:lastStateChangeTime="{ item }">
              <td class="text-ellipsis">
                <span v-if="item.lastStateChangeTime">{{
                  datetime(item.lastStateChangeTime)
                }}</span>
                <span v-else>---</span>
              </td>
            </template>
            <template v-slot:result="{ item }">
              <td class="text-ellipsis">
                <span v-if="item.result" :title="item.result">{{ item.result }}</span>
                <span v-else>---</span>
              </td>
            </template>
          </FlotoCrudContainer>
        </div>
      </template>
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>
<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import UniqBy from 'lodash/uniqBy'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import datetime from '@/filters/datetime.js'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ExecutionStatusCell from '@/components/item-selection-list/execution-status-cell.vue'
import AgentActionStatusTag from './agent-action-status-tag.vue'
import {
  POWER_ACTION_TYPES,
  ANNOUNCEMENT_ACTION_TYPE,
  STAGES_WITHOUT_AGENT_TASKS,
} from '@/data/remote-deployment'
import {
  searchAgentActionsInstallationsApi,
  exportAgentActionHistoryApi,
  getCredentialProfileApi,
} from '@/modules/asset-management/api/discovery-agents-api'
import { keyEvents } from '@/utils/keyevents'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { getEncryptedPassword } from '@/utils/password'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'

defineOptions({ name: 'AgentActionsViewDrawer' })

const { t, tc, __t } = useI18n()
const preferenceComputed = usePreferenceComputed()
const { attachmentPassword } = preferenceComputed

const props = defineProps({
  resource: { type: Object, required: true },
})

const emit = defineEmits(['trigger'])

const exportModuleName = 'remote_agent_actions'

const isPowerAction = POWER_ACTION_TYPES.includes(props.resource.agentActionType)

const isAnnouncement = props.resource.agentActionType === ANNOUNCEMENT_ACTION_TYPE

const announcementConfig = computed(() => props.resource.announcementConfig || {})

// "Once", or "Every 2 Hour(s) · 5 times" as the spec words it.
const announcementShowText = computed(() => {
  const config = announcementConfig.value
  if (!config.showMode) {
    return '---'
  }
  if (config.showMode !== 'repeat') {
    return t('once')
  }
  return t('announcement_repeat_summary', {
    every: config.repeatEvery,
    // Same unit labels as FlotoEstimatedTimePicker in the form.
    unit: tc(config.repeatUnit || 'hours', 3),
    count: config.numberOfTimes,
  })
})

const isSkipOrPostpone = computed(() => props.resource.shutdownMode === 'allow_skip_or_postpone')

const shutdownModeLabels = {
  do_not_disturb: 'do_not_disturb_if_user_logged_in',
  allow_skip_or_postpone: 'allow_user_to_skip_postpone_operation',
  force: 'force_shutdown_reboot',
}

const notifyToCount = computed(
  () =>
    (props.resource.notifiedTechnicians || []).length + (props.resource.notifyEmails || []).length
)

const timeFrameUnitKeys = {
  minutes: 'minutes_count',
  hours: 'hours_count',
  days: 'count_days',
}

const postponeIntervals = computed(() =>
  (props.resource.timeFrameSet || [])
    .map((timeFrame) =>
      t(timeFrameUnitKeys[timeFrame.unit] || 'minutes_count', { count: timeFrame.time })
    )
    .join(', ')
)

// The detail view shows the lead time and how often it repeats as one line, as the doc lists them.
const reminderAndFrequency = computed(() => {
  const lead = props.resource.reminderBeforeMinutes
  const frequency = props.resource.notifyEveryMinutes
  if (!lead) {
    return '---'
  }
  const leadText = t('minutes_count', { count: lead })
  if (!frequency) {
    return leadText
  }
  return t('reminder_lead_every_frequency', {
    lead: leadText,
    frequency: t('minutes_count', { count: frequency }),
  })
})

// A task that has not run yet has no agent rows to count, so its totals read "---", never 0.
function hasRun(resource) {
  return !STAGES_WITHOUT_AGENT_TASKS.includes(resource.remoteDeployStage)
}

const AGENT_STATUS_FILTERS = [
  'awaiting_endpoint_delivery',
  'queued_on_endpoint',
  'installing',
  'successful',
  'failed',
  'cancelled',
]

const filterOptions = [
  { text: tc('all'), key: 'all' },
  ...AGENT_STATUS_FILTERS.map((key) => ({ text: tc(key), key })),
]

const showDrawer = ref(false)
const listRef = ref(null)
const searchBarRef = ref(null)
const buttonRef = ref(null)
const currentSelectedItemId = ref(null)

const searchCriterias = ref({
  quals: [],
  type: 'FlatQualificationRest',
})

const filterType = ref(undefined)
const loadedCredentialProfile = ref([])

const powerActionTableColumns = [
  { name: `${tc('agent_id')}`, key: 'agentName' },
  { name: `${tc('host_name')}`, key: 'hostName' },
  { name: `${tc('ip_address')}`, key: 'ipAddress' },
  { name: `${tc('os')}`, key: 'osName' },
  { name: `${tc('last_updated')}`, key: 'lastStateChangeTime' },
  { name: `${tc('status')}`, key: 'executionStatus' },
  { name: `${tc('remark')}`, key: 'remark' },
]

const announcementTableColumns = [{ name: `${tc('id')}`, key: 'name' }, ...powerActionTableColumns]

const actionTableColumns = isPowerAction
  ? powerActionTableColumns
  : [
      {
        name: `${tc('id')}`,
        key: 'name',
      },
      {
        name: `${tc('agent_id')}`,
        key: 'agentName',
      },
      {
        name: `${tc('host_name')}`,
        key: 'hostName',
      },
      {
        name: `${tc('ip_address')}`,
        key: 'ipAddress',
      },
      {
        name: `${tc('os')}`,
        key: 'osName',
      },
      ...(props.resource.agentActionType === 'upgrade_agent'
        ? [
            {
              name: `${tc('old_version')}`,
              key: 'oldVersion',
            },
            {
              name: `${tc('upgrade_version')}`,
              key: 'upgradedVersion',
            },
          ]
        : []),
      ...(props.resource.agentActionType === 'update_credential_profile'
        ? [
            {
              name: `${tc('old_credential_profile')}`,
              key: 'previousCredentialProfile',
            },
          ]
        : []),
      {
        name: `${tc('last_updated_date')}`,
        key: 'lastStateChangeTime',
      },
      {
        name: `${tc('status')}`,
        key: 'executionStatus',
      },
      {
        name: `${tc('result')}`,
        key: 'result',
      },
    ]

const tableColumns = isAnnouncement ? announcementTableColumns : actionTableColumns

watch(showDrawer, (newValue) => {
  if (newValue && props.resource.configId) {
    const existingIds = loadedCredentialProfile.value.map((profile) => profile.id)
    if (existingIds.indexOf(props.resource.configId) === -1) {
      getAgentCredentialProfiles([props.resource.configId])
    }
  }
})

// The agent writes its remark on the first line of the result; later lines are execution log.
function remarkOf(item) {
  return (item.result || '').split('\n')[0]
}

function buildStatusFilterQual() {
  return buildRelationalQualificationStructure(
    'executionStatus',
    'in',
    filterType.value,
    'enum',
    'db'
  )
}

function getSearchQuals() {
  return (searchCriterias.value.quals || []).filter(Boolean)
}

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function handleKeyDown($event) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

function handleFilterChange(key, refreshList) {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

function hideDrawer() {
  showDrawer.value = false
  searchCriterias.value = {
    quals: [],
    type: 'FlatQualificationRest',
  }
  filterType.value = undefined
  nextTick(() => {
    if (searchBarRef.value && searchBarRef.value.$refs.searchRef) {
      searchBarRef.value.$refs.searchRef.resetSearch(false)
    }
  })
}

function handleGetCredentialProfiles(agentActionsList) {
  const credentialProfileIds = UniqBy(
    agentActionsList.items
      .map((item) => [item.previousCredentialProfile, item.updateCredentialProfile])
      .flat()
      .filter(Boolean)
  )

  const existingIds = loadedCredentialProfile.value.map((profile) => profile.id)

  const profilesToFetch = credentialProfileIds.filter((id) => existingIds.indexOf(id) === -1)

  if (profilesToFetch.length) {
    getAgentCredentialProfiles(profilesToFetch)
  }
}

function getAgentCredentialProfiles(ids) {
  getCredentialProfileApi({ ids }, Constants.AGENT).then(
    ({ items }) =>
      (loadedCredentialProfile.value = [
        ...loadedCredentialProfile.value,
        ...items.map((t) => ({
          ...t,
          text: t.text || t.name,
          key: t.id,
        })),
      ])
  )
}

function getCredentialProfileName(item) {
  if (!item) {
    return '---'
  }
  if (loadedCredentialProfile.value.length) {
    const profile = loadedCredentialProfile.value.find((t) => String(t.id) === String(item))
    return profile ? profile.name || profile.text || '---' : '---'
  }
  return '---'
}

function getAgentActions(limit, offset) {
  const allQuals = []

  if (filterType.value && filterType.value !== 'all') {
    allQuals.push(buildStatusFilterQual())
  }

  allQuals.push(...getSearchQuals())

  const qualification = allQuals.length > 0 ? buildFlatQualificationStructure(allQuals) : {}

  return searchAgentActionsInstallationsApi(props.resource.id, qualification, limit, offset).then(
    (data) => {
      handleGetCredentialProfiles(data)
      return data
    }
  )
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleDownloadAssetDepreciationDetails(data) {
  const requestData = {}
  requestData.model = exportModuleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const exportColumns = [
    'agentTaskId',
    'agentTaskStatus',
    'patchResult',
    'patchAgentId',
    'patchHostName',
    'patchIpAddress',
    'agentTaskOs',
    ...(props.resource.agentActionType === 'update_credential_profile'
      ? ['previousCredentialProfile', 'updatedCredentialProfile']
      : []),
    ...(props.resource.agentActionType === 'upgrade_agent'
      ? ['oldVersion', 'upgradedVersion']
      : []),
    'agentTaskUpdatedDate',
  ]
  const requestedColumns = exportColumns.map((c, i) => ({
    propKey: c,
    orderNumber: i + 1,
  }))
  const refIdQual = buildRelationalQualificationStructure(
    'commandview.refId',
    'equal',
    props.resource.id,
    'long',
    'property'
  )
  const allQuals = [refIdQual, ...getSearchQuals()]

  if (filterType.value && filterType.value !== 'all') {
    allQuals.push(buildStatusFilterQual())
  }

  requestData.qualification = buildFlatQualificationStructure(allQuals)
  requestData.columns = requestedColumns
  requestData.type = 'ExportGridDataRest'
  return exportAgentActionHistoryApi(exportModuleName, requestData).catch((e) => e)
}
</script>
