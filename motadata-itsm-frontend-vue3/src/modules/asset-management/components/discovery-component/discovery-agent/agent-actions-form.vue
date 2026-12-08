<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <div class="h3-div text-primary font-semibold mb-2">{{ t('action_configuration') }}</div>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="action-name-input"
            v-model="formData.displayName"
            :label="t('action_name')"
            :placeholder="t('name')"
            rules="required|short_text"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description')"
            :label="t('description')"
            :rows="2"
            type="textarea"
            rules="description"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            :label="t('action_type')"
            v-model="formData.agentActionType"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="formData.agentActionType"
              :options="agentActionTypeOptions"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            v-if="formData.agentActionType === 'update_credential_profile'"
            id="credential-profile-picker"
            :label="`${tc('agent_credential_profile')}`"
            rules="required"
            v-model="formData.configId"
          >
            <CredentialProfilePicker
              v-model="formData.configId"
              mandatory
              as-input
              allow-only-enabled-option
              :allow-clear="false"
              :overlay-style="{ zIndex: 9999 }"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <template v-if="isPowerAction">
        <div class="h3-div text-primary font-semibold mb-2 mt-4">
          {{ t('shutdown_reboot_options') }}
        </div>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="shutdown-mode-picker"
              v-model="formData.shutdownMode"
              rules="required"
            >
              <template v-slot:label>
                <span class="flex items-center text-neutral-light">
                  {{ t('shutdown_mode') }}
                  <MTooltip>
                    <template v-slot:trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" size="small" />
                    </template>
                    {{ shutdownModeHint }}
                  </MTooltip>
                </span>
              </template>
              <FlotoDropdownPicker
                v-model="formData.shutdownMode"
                :options="shutdownModeOptions"
                :allow-clear="false"
                as-input
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template v-if="formData.shutdownMode === 'allow_skip_or_postpone'">
          <MRow>
            <MCol :size="12" class="mb-2">
              <MCheckbox
                id="allow-skip-checkbox"
                :checked="formData.allowSkip"
                @change="formData.allowSkip = $event"
              >
                {{ t('skip_reboot_shutdown_if_not_required') }}
              </MCheckbox>
            </MCol>
            <MCol :size="12" class="mb-2 !flex items-center">
              <MCheckbox
                id="allow-postpone-checkbox"
                :checked="formData.allowUserToPostpone"
                @change="formData.allowUserToPostpone = $event"
              >
                {{ t('allow_user_to_postpone_up_to') }}
              </MCheckbox>
              <FlotoDropdownPicker
                id="max-postpone-count-picker"
                v-model="formData.maxPostponeCount"
                class="mx-2"
                :options="maxPostponeCountOptions"
                :disabled="!formData.allowUserToPostpone"
                :allow-clear="false"
                as-input
              />
              <span class="ml-2">{{ t('time_s') }}</span>
            </MCol>
          </MRow>
          <MRow v-if="formData.allowUserToPostpone">
            <MCol :size="12">
              <FlotoFormItem
                id="allowed-postpone-intervals"
                :label="t('allowed_postpone_intervals')"
                rules="required|unique_intervals"
                v-model="formData.timeFrameSet"
              >
                <TimeFramSetInput
                  v-model="formData.timeFrameSet"
                  :min-items="1"
                  :default-data="{ time: 30, unit: 'minutes' }"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <div class="font-semibold mb-2 mt-2">{{ tc('message') }}</div>
          <MRow>
            <MCol :size="12">
              <FlotoFormItem
                id="notification-message-input"
                v-model="formData.notificationMessage"
                :label="t('description')"
                :rows="3"
                type="textarea"
                rules="required"
              />
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                v-model="formData.reminderBeforeMinutes"
                :label="t('start_reminders_before_action_task')"
                rules="required"
              >
                <FlotoDropdownPicker
                  id="reminder-before-picker"
                  v-model="formData.reminderBeforeMinutes"
                  :options="reminderBeforeOptions"
                  :allow-clear="false"
                  as-input
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                v-model="formData.notifyEveryMinutes"
                :label="t('notify_users_every')"
                rules="required"
              >
                <FlotoDropdownPicker
                  id="notify-every-picker"
                  v-model="formData.notifyEveryMinutes"
                  :options="notifyEveryOptions"
                  :allow-clear="false"
                  as-input
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MAlert
            v-if="!formData.allowSkip && !formData.allowUserToPostpone"
            id="no-user-response-error"
            type="error"
            banner
          >
            {{ t('turn_on_skip_or_postpone') }}
          </MAlert>
        </template>
      </template>

      <template v-if="isAnnouncement && formData.announcementConfig">
        <div class="h3-div text-primary font-semibold mb-2 mt-4">
          {{ t('announcement_options') }}
        </div>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="announcement-title-input"
              v-model="formData.announcementConfig.title"
              :label="t('title')"
              :placeholder="t('title')"
              rules="required|max:70"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="announcement-message-input"
              v-model="formData.announcementConfig.message"
              :label="tc('message')"
              :placeholder="tc('message')"
              :rows="6"
              type="textarea"
              rules="required|max:5000"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-model="formData.announcementConfig.showMode"
              :label="t('show')"
              rules="required"
            >
              <FlotoDropdownPicker
                id="announcement-show-mode-picker"
                v-model="formData.announcementConfig.showMode"
                :options="showModeOptions"
                :allow-clear="false"
                as-input
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="isRepeatAnnouncement" :size="6">
            <FlotoFormItem
              v-model="formData.announcementConfig.repeatEvery"
              :label="t('repeat_every')"
              rules="required|nonzero|min_value:1"
            >
              <!-- The picker does not inherit attrs, so the wrapper carries the id. -->
              <div id="announcement-repeat-every-input">
                <FlotoEstimatedTimePicker
                  v-model="formData.announcementConfig.repeatEvery"
                  v-model:time-unit="formData.announcementConfig.repeatUnit"
                  :allowed-units="['hours', 'days']"
                  :min="1"
                  as-input
                />
              </div>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template v-if="isRepeatAnnouncement">
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                v-model="formData.announcementConfig.numberOfTimes"
                :label="t('number_of_times')"
                rules="required|min_value:2|max_value:10"
              >
                <MInputNumber
                  id="announcement-number-of-times-input"
                  v-model="formData.announcementConfig.numberOfTimes"
                  :precision="0"
                  :min="2"
                  :max="10"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="12" class="mb-2">
              <MCheckbox
                id="announcement-allow-dont-show-again-checkbox"
                :checked="formData.announcementConfig.allowDontShowAgain"
                @change="formData.announcementConfig.allowDontShowAgain = $event"
              >
                {{ t('allow_user_to_stop_further_reminders') }}
              </MCheckbox>
            </MCol>
          </MRow>
        </template>
      </template>

      <MRow>
        <MCol :size="6">
          <FlotoFormItem :label="t('notify_to')">
            <FlotoTechnicianPicker
              :model-value="formData.notifiedTechnicians"
              multiple
              mandatory-selection
              as-input
              @update:model-value="formData.notifiedTechnicians = $event"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem id="discovery-emails-picker" :label="t('notify_emails')">
            <FlotoTagsPicker v-model="formData.notifyEmails" type="email" />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <div class="h3-div text-primary font-semibold mb-2 mt-4">{{ t('schedule') }}</div>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            :label="t('start_date')"
            v-model="formData.installAfterTime"
            rules="required|nonzero"
          >
            <FlotoDatePicker
              v-model="formData.installAfterTime"
              :min-date="Moment().valueOf()"
              show-time
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            :label="t('end_date')"
            v-model="formData.expireTime"
            rules="required|nonzero"
          >
            <FlotoDatePicker
              v-model="formData.expireTime"
              :min-date="Moment().valueOf()"
              show-time
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <template v-if="showAgentPicker">
        <MRow>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2"><MDivider /></MCol>
            </MRow>
            <MRow :gutter="0">
              <MCol class="mx-2" :style="{ overflowX: 'auto' }">
                <FlotoFormItem id="agent-ids-input">
                  <template v-slot:label>
                    <div class="h3-div text-primary font-semibold mb-2">
                      {{ t('selected_agents') }}
                    </div>
                  </template>
                  <div
                    class="flex flex-1 flex-col min-h-0"
                    :style="{ height: `${computerTableHeight}px` }"
                  >
                    <ComputerSelectionComponent
                      :key="`agent-picker-${formData.agentActionType}`"
                      ref="computerSelectionRef"
                      v-model="formData.endPointIds"
                      :module-name="Constants.AGENT"
                      scrollable
                      selectable
                      allow-bulk-action
                      searchable
                      show-agent-id
                      disable-route
                      item-label="agent"
                      :fetch-fn="agentPicker.fetchFn"
                      :fetch-selected-item-fn="agentPicker.fetchSelectedItemFn"
                      @change="agentPicker.onChange"
                    />
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
      </template>
    </MCol>
    <FlotoConfirmModal
      :open="showConfirmClearAgentsModal"
      no-icon-shadow
      @cancel="cancelClearAgents"
      @confirm="confirmClearAgents"
    >
      <template v-slot:icon>
        <MIcon
          name="exclamation-circle"
          class="w-full text-secondary-orange justify-center flex"
          size="3x"
        />
      </template>
      <template v-slot:message>
        {{ pendingFieldChangeMessage }}
      </template>
    </FlotoConfirmModal>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import Moment from 'moment'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import CredentialProfilePicker from '@/components/data-picker/credential-profile-picker.vue'
import {
  getDiscoveryAgentsApi,
  getUpgradeAgentApi,
} from '@/modules/asset-management/api/discovery-agents-api'
import ComputerSelectionComponent from '@/components/computer-selection-component/computer-selection-component.vue'
import TimeFramSetInput from '@/modules/patch-management/views/deployment-policy-configuration/time-fram-set-input.vue'
import { calculateTableHeight } from '@/utils/table'
import { generateId } from '@/utils/id'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { POWER_ACTION_TYPES, ANNOUNCEMENT_ACTION_TYPE } from '@/data/remote-deployment'

defineOptions({ name: 'AgentActionsForm' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const computerSelectionRef = ref(null)
const showConfirmClearAgentsModal = ref(false)
const pendingFieldChangeState = ref(null)
const pendingFieldChangeMessage = ref('')
const suppressFieldWatcherState = ref(false)

const agentActionTypeOptions = [
  { text: __t('upgrade_agent'), key: 'upgrade_agent' },
  {
    text: __t('update_credential_profile'),
    key: 'update_credential_profile',
  },
  { text: t('system_reboot'), key: 'system_reboot' },
  { text: t('system_shutdown'), key: 'system_shutdown' },
  { text: tc('announcement'), key: ANNOUNCEMENT_ACTION_TYPE },
]

const showModeOptions = [
  { text: t('once'), key: 'once' },
  { text: t('repeat'), key: 'repeat' },
]

const shutdownModeOptions = [
  { text: t('do_not_disturb_if_user_logged_in'), key: 'do_not_disturb' },
  { text: t('allow_user_to_skip_postpone_operation'), key: 'allow_skip_or_postpone' },
  { text: t('force_shutdown_reboot'), key: 'force' },
]

const shutdownModeHints = {
  do_not_disturb: 'shutdown_mode_do_not_disturb_hint',
  allow_skip_or_postpone: 'shutdown_mode_allow_skip_or_postpone_hint',
  force: 'shutdown_mode_force_hint',
}

const maxPostponeCountOptions = [1, 2, 3, 4, 5, 10].map((count) => ({
  text: String(count),
  key: count,
}))

const reminderBeforeOptions = [
  { text: t('minutes_count', { count: 5 }), key: 5 },
  { text: t('minutes_count', { count: 15 }), key: 15 },
  { text: t('minutes_count', { count: 30 }), key: 30 },
  { text: t('hours_count', { count: 1 }), key: 60 },
  { text: t('hours_count', { count: 4 }), key: 240 },
]

const NOTIFY_EVERY_MINUTES = [5, 10, 15, 30]

// Spec defaults for a new Reboot / Shutdown task.
const POWER_ACTION_DEFAULTS = {
  shutdownMode: 'allow_skip_or_postpone',
  allowSkip: true,
  allowUserToPostpone: true,
  maxPostponeCount: 3,
  timeFrameSet: [
    { time: 3, unit: 'minutes' },
    { time: 10, unit: 'minutes' },
  ],
  reminderBeforeMinutes: 15,
  notifyEveryMinutes: 5,
}

// Spec defaults for a new Announcement task.
const ANNOUNCEMENT_DEFAULTS = {
  showMode: 'once',
  repeatEvery: 1,
  repeatUnit: 'hours',
  numberOfTimes: 3,
  allowDontShowAgain: false,
}

const isPowerAction = computed(() => POWER_ACTION_TYPES.includes(props.formData.agentActionType))

const isAnnouncement = computed(() => props.formData.agentActionType === ANNOUNCEMENT_ACTION_TYPE)

const isRepeatAnnouncement = computed(
  () => props.formData.announcementConfig?.showMode === 'repeat'
)

const shutdownModeHint = computed(() =>
  props.formData.shutdownMode ? t(shutdownModeHints[props.formData.shutdownMode]) : ''
)

// A reminder cannot repeat less often than the window it lives in.
const notifyEveryOptions = computed(() =>
  NOTIFY_EVERY_MINUTES.filter(
    (minutes) => minutes <= (props.formData.reminderBeforeMinutes || 15)
  ).map((minutes) => ({ text: t('minutes_count', { count: minutes }), key: minutes }))
)

const showAgentPicker = computed(
  () =>
    props.formData.agentActionType === 'upgrade_agent' ||
    isPowerAction.value ||
    isAnnouncement.value ||
    (props.formData.agentActionType === 'update_credential_profile' && props.formData.configId)
)

const agentPicker = computed(() => {
  if (props.formData.agentActionType === 'upgrade_agent') {
    return {
      fetchFn: fetchUpgradeAgentFn,
      fetchSelectedItemFn: fetchUpgradeAgentSelectedItemFn,
      onChange: handleUpgradeAgentsAdded,
    }
  }
  if (isAnnouncement.value) {
    return {
      fetchFn: fetchAnnouncementAgentFn,
      fetchSelectedItemFn: fetchUpdateCredentialProfileSelectedItemFn,
      onChange: handleAgentsAdded,
    }
  }
  if (isPowerAction.value) {
    return {
      fetchFn: fetchPowerActionAgentFn,
      fetchSelectedItemFn: fetchUpdateCredentialProfileSelectedItemFn,
      onChange: handleAgentsAdded,
    }
  }
  return {
    fetchFn: fetchUpdateCredentialProfileFn,
    fetchSelectedItemFn: fetchUpdateCredentialProfileSelectedItemFn,
    onChange: handleAgentsAdded,
  }
})

const computerTableHeight = computed(() => {
  const length = (props.formData.endPointIds || []).length
  return calculateTableHeight(length) + 100
})

watch(
  () => props.formData.agentActionType,
  (newValue, preValue) => {
    if (POWER_ACTION_TYPES.includes(newValue)) {
      applyPowerActionDefaults()
    }
    if (newValue === ANNOUNCEMENT_ACTION_TYPE) {
      applyAnnouncementDefaults()
    }
    if (newValue !== preValue) {
      handleFieldChangeWithAgents('agentActionType', preValue)
    }
  },
  { immediate: true }
)

watch(
  () => props.formData.reminderBeforeMinutes,
  (reminderBeforeMinutes) => {
    if (props.formData.notifyEveryMinutes > reminderBeforeMinutes) {
      props.formData.notifyEveryMinutes = notifyEveryOptions.value.at(-1)?.key
    }
  }
)

watch(
  () => props.formData.configId,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      handleFieldChangeWithAgents('configId', preValue)
    }
  }
)

function applyPowerActionDefaults() {
  Object.entries(POWER_ACTION_DEFAULTS).forEach(([key, value]) => {
    if (props.formData[key] === undefined || props.formData[key] === null) {
      props.formData[key] = CloneDeep(value)
    }
  })
  // Each interval row is keyed and validated by its guid, so rows without one collide with each other.
  props.formData.timeFrameSet = (props.formData.timeFrameSet || []).map((interval) =>
    interval.guid ? interval : { ...interval, guid: generateId() }
  )
  // These are primitive ints on RemoteDeploymentRest, so an unset value arrives as 0, not null.
  if (!props.formData.maxPostponeCount) {
    props.formData.maxPostponeCount = POWER_ACTION_DEFAULTS.maxPostponeCount
  }
  if (!props.formData.reminderBeforeMinutes) {
    props.formData.reminderBeforeMinutes = POWER_ACTION_DEFAULTS.reminderBeforeMinutes
  }
  if (!props.formData.notifyEveryMinutes) {
    props.formData.notifyEveryMinutes = POWER_ACTION_DEFAULTS.notifyEveryMinutes
  }
  if (!props.formData.notificationMessage) {
    props.formData.notificationMessage = t('power_action_default_notification_message')
  }
}

function applyAnnouncementDefaults() {
  const config = { ...(props.formData.announcementConfig || {}) }
  Object.entries(ANNOUNCEMENT_DEFAULTS).forEach(([key, value]) => {
    if (config[key] === undefined || config[key] === null) {
      config[key] = value
    }
  })
  // A one-time task may come back with its unset repeat ints as 0, not null.
  if (!config.repeatEvery) {
    config.repeatEvery = ANNOUNCEMENT_DEFAULTS.repeatEvery
  }
  if (!config.numberOfTimes) {
    config.numberOfTimes = ANNOUNCEMENT_DEFAULTS.numberOfTimes
  }
  props.formData.announcementConfig = config
}

function handleFieldChangeWithAgents(fieldName, previousValue) {
  if (suppressFieldWatcherState.value) {
    suppressFieldWatcherState.value = false
    return
  }
  const hasSelectedAgents =
    Array.isArray(props.formData.endPointIds) && props.formData.endPointIds.length > 0

  if (
    fieldName === 'agentActionType' &&
    (previousValue === undefined ||
      (POWER_ACTION_TYPES.includes(previousValue) &&
        POWER_ACTION_TYPES.includes(props.formData.agentActionType)))
  ) {
    // A pre-filled task, or Reboot <-> Shutdown: the selected Windows agents still apply.
    return
  }
  if (hasSelectedAgents) {
    showConfirmClearAgentsModal.value = true
    pendingFieldChangeState.value = {
      field: fieldName,
      oldValue: previousValue,
    }
    pendingFieldChangeMessage.value = getConfirmationMessage(
      fieldName,
      previousValue,
      props.formData[fieldName]
    )
  } else {
    clearEndPointIds()
  }
}

function handleAgentsAdded(ids) {
  const criterias = {
    quals: [buildRelationalQualificationStructure('id', 'in', ids || [], 'long', 'db')],
  }
  return getDiscoveryAgentsApi(criterias, {}, 1000, 0, { excludeArchivedAgent: true })
}

function handleUpgradeAgentsAdded(ids) {
  const criterias = {
    quals: [buildRelationalQualificationStructure('id', 'in', ids || [], 'long', 'db')],
  }
  return getUpgradeAgentApi(criterias, 1000, 0, { excludeArchivedAgent: true })
}

function withExcludedIds(criterias, filters) {
  if ('excludedIds' in filters && filters.excludedIds) {
    const excludedQ = buildRelationalQualificationStructure(
      'id',
      'not_in',
      filters.excludedIds,
      'long',
      'db'
    )
    criterias.quals = Array.isArray(criterias.quals) ? [...criterias.quals, excludedQ] : [excludedQ]
  }
  return criterias
}

// Reboot and Shutdown run on Windows agents only.
function fetchPowerActionAgentFn(filters, searchCriterias, limit, offset) {
  const criterias = withExcludedIds(CloneDeep(searchCriterias || { quals: [] }), filters)
  const windowsQ = buildRelationalQualificationStructure(
    'platform',
    'in',
    ['windows'],
    'listEnum',
    'db'
  )
  criterias.quals = Array.isArray(criterias.quals) ? [...criterias.quals, windowsQ] : [windowsQ]
  return getDiscoveryAgentsApi(criterias, {}, limit, offset, { excludeArchivedAgent: true })
}

// Announcements go to agents on every platform, so no platform qual is added.
function fetchAnnouncementAgentFn(filters, searchCriterias, limit, offset) {
  const criterias = withExcludedIds(CloneDeep(searchCriterias || { quals: [] }), filters)
  return getDiscoveryAgentsApi(criterias, {}, limit, offset, { excludeArchivedAgent: true })
}

function fetchUpdateCredentialProfileFn(filters, searchCriterias, limit, offset) {
  const criterias = withExcludedIds(CloneDeep(searchCriterias || { quals: [] }), filters)
  if (filters && Array.isArray(filters.ids) && filters.ids.length) {
    const idsQ = buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db')
    criterias.quals = Array.isArray(criterias.quals) ? [...criterias.quals, idsQ] : [idsQ]
  }
  if (props.formData.configId) {
    const credentialQ = buildRelationalQualificationStructure(
      'credentialProfileId',
      'not_equal',
      props.formData.configId,
      'long',
      'db'
    )
    criterias.quals = Array.isArray(criterias.quals)
      ? [...criterias.quals, credentialQ]
      : [credentialQ]
  }
  const excludeMobileOsQ = buildRelationalQualificationStructure(
    'platform',
    'not_in',
    ['ios', 'android'],
    'listEnum',
    'db'
  )
  criterias.quals = Array.isArray(criterias.quals)
    ? [...criterias.quals, excludeMobileOsQ]
    : [excludeMobileOsQ]
  return getDiscoveryAgentsApi(criterias, {}, limit, offset, { excludeArchivedAgent: true }).then(
    (data) => {
      return data
    }
  )
}

function fetchUpdateCredentialProfileSelectedItemFn(filters, searchCriterias, limit, offset) {
  const criterias = CloneDeep(searchCriterias || { quals: [] })
  const q = buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db')
  criterias.quals = Array.isArray(criterias.quals) ? [...criterias.quals, q] : [q]
  return getDiscoveryAgentsApi(criterias, {}, limit, offset, { excludeArchivedAgent: true }).then(
    (data) => {
      return data
    }
  )
}

function fetchUpgradeAgentFn(filters, searchCriterias, limit, offset) {
  const criterias = withExcludedIds(CloneDeep(searchCriterias || { quals: [] }), filters)
  return getUpgradeAgentApi(criterias, limit, offset, { excludeArchivedAgent: true }).then(
    (data) => {
      return data
    }
  )
}

function fetchUpgradeAgentSelectedItemFn(filters, searchCriterias, limit, offset) {
  const criterias = CloneDeep(searchCriterias || { quals: [] })
  const q = buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db')
  criterias.quals = Array.isArray(criterias.quals) ? [...criterias.quals, q] : [q]
  return getUpgradeAgentApi(criterias, limit, offset, { excludeArchivedAgent: true }).then(
    (data) => {
      return data
    }
  )
}

function clearEndPointIds() {
  props.formData.endPointIds = []

  nextTick(() => {
    if (computerSelectionRef.value) {
      computerSelectionRef.value.refresh()
    }
  })
}

function confirmClearAgents() {
  showConfirmClearAgentsModal.value = false
  clearEndPointIds()
  pendingFieldChangeState.value = null
  pendingFieldChangeMessage.value = ''
}

function cancelClearAgents() {
  showConfirmClearAgentsModal.value = false
  if (!pendingFieldChangeState.value) {
    return
  }
  const { field, oldValue } = pendingFieldChangeState.value
  suppressFieldWatcherState.value = true
  props.formData[field] = oldValue
  pendingFieldChangeState.value = null
  pendingFieldChangeMessage.value = ''
}

function getConfirmationMessage(fieldName, oldValue, newValue) {
  if (fieldName === 'agentActionType') {
    if (oldValue === 'update_credential_profile' && newValue === 'upgrade_agent') {
      return t('changing_action_type_to_agent_upgrade')
    }
    if (oldValue === 'upgrade_agent' && newValue === 'update_credential_profile') {
      return t('changing_action_type_to_credential_profile')
    }
    return t('changing_task_type_will_clear_agents')
  }
  if (fieldName === 'configId') {
    return t('changing_credential_profile_will_clear_agents')
  }
}
</script>
