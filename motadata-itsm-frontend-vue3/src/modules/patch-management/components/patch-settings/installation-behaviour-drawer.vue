<template>
  <span>
    <MTooltip>
      <template v-slot:trigger>
        <MButton
          id="installation-behaviour-btn"
          shape="circle"
          variant="neutral-lighter"
          :shadow="false"
          :aria-label="tc('installation_behaviour')"
          @click="open"
        >
          <MIcon name="cog" size="lg" />
        </MButton>
      </template>
      {{ tc('installation_behaviour') }}
    </MTooltip>
    <FlotoDrawerForm width="50%" :open="isDrawerOpen" @cancel="handleCancel" @submit="handleSubmit">
      <template v-slot:header>{{ tc('installation_behaviour') }}</template>
      <template v-slot:subtitle>{{ t('installation_behaviour_description') }}</template>
      <FlotoContentLoader :loading="loading">
        <MRow>
          <MCol :size="8">
            <FlotoFormItem
              id="in-use-action-picker"
              v-model="formData.inUseAction"
              vid="inUseAction"
              rules="required"
            >
              <template v-slot:label>
                <div class="flex items-center mb-1">
                  <label class="text-neutral-darker text-sm">{{
                    tc('when_application_is_in_use')
                  }}</label>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" />
                    </template>
                    <div class="mb-2">
                      {{ t('application_in_use_applies_to_every_application') }}
                    </div>
                    <div v-for="option in actionOptions" :key="option.key" class="mb-2">
                      <b>{{ option.text }}</b>
                      <div>{{ option.description }}</div>
                    </div>
                  </MTooltip>
                </div>
              </template>
              <FlotoDropdownPicker
                v-model="formData.inUseAction"
                :options="actionOptions"
                :allow-clear="false"
                as-input
              />
            </FlotoFormItem>
          </MCol>
        </MRow>

        <!-- Hidden values stay in formData, so switching back to this option restores them. -->
        <template v-if="isPrompt">
          <MRow>
            <MCol :size="12" class="mb-2">
              <MCheckbox
                id="allow-skip-checkbox"
                :checked="formData.allowSkip"
                @change="formData.allowSkip = $event"
              >
                {{ t('allow_user_to_skip_the_installation') }}
              </MCheckbox>
            </MCol>
            <MCol :size="12" class="mb-2 !flex items-center">
              <MCheckbox
                id="allow-postpone-checkbox"
                :checked="formData.allowPostpone"
                @change="formData.allowPostpone = $event"
              >
                {{ t('allow_user_to_postpone_up_to') }}
              </MCheckbox>
              <FlotoDropdownPicker
                id="max-postpone-count-picker"
                v-model="formData.maxPostponeCount"
                class="mx-2"
                :options="maxPostponeCountOptions"
                :disabled="!formData.allowPostpone"
                :allow-clear="false"
                as-input
              />
              <span class="ml-2">{{ t('time_s') }}</span>
            </MCol>
          </MRow>
          <MAlert
            v-if="hasNoUserResponse"
            id="no-user-response-error"
            type="error"
            banner
            class="mb-2"
          >
            {{ t('turn_on_skip_or_postpone') }}
          </MAlert>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem v-model="formData.reminderLeadMinutes" rules="required">
                <template v-slot:label>
                  <div class="flex items-center mb-1">
                    <label class="text-neutral-darker text-sm">{{
                      tc('start_reminders_before_deployment')
                    }}</label>
                    <MTooltip>
                      <template v-slot:trigger>
                        <MIcon class="text-primary mx-1" name="info-circle" />
                      </template>
                      {{ t('start_reminders_before_deployment_hint') }}
                    </MTooltip>
                  </div>
                </template>
                <FlotoDropdownPicker
                  id="reminder-lead-picker"
                  v-model="formData.reminderLeadMinutes"
                  :options="leadOptions"
                  :allow-clear="false"
                  as-input
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem v-model="formData.reminderIntervalMinutes" rules="required">
                <template v-slot:label>
                  <div class="flex items-center mb-1">
                    <label class="text-neutral-darker text-sm">{{
                      tc('notify_users_every')
                    }}</label>
                    <MTooltip>
                      <template v-slot:trigger>
                        <MIcon class="text-primary mx-1" name="info-circle" />
                      </template>
                      {{ t('notify_users_every_hint') }}
                    </MTooltip>
                  </div>
                </template>
                <FlotoDropdownPicker
                  id="reminder-interval-picker"
                  v-model="formData.reminderIntervalMinutes"
                  :options="intervalOptions"
                  :allow-clear="false"
                  as-input
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </template>
      </FlotoContentLoader>
      <template v-slot:actions="{ submit, hide }">
        <MButton
          id="installation-behaviour-update-btn"
          :loading="processing"
          :disabled="loadFailed || hasNoUserResponse"
          @click="submit"
        >
          {{ t('update') }}
        </MButton>
        <MButton id="installation-behaviour-cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </span>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getThirdPartyApplicationSettingsApi,
  updateThirdPartyApplicationSettingsApi,
} from '../../patch-management-api'

defineOptions({ name: 'InstallationBehaviourDrawer' })

const { t, tc } = useI18n()

// Mirrors the server seed for a new tenant.
const DEFAULTS = {
  inUseAction: 'skip',
  allowSkip: true,
  allowPostpone: true,
  maxPostponeCount: 3,
  reminderLeadMinutes: 15,
  reminderIntervalMinutes: 5,
}
const LEAD_MINUTES = [5, 15, 30, 60, 240]
const INTERVAL_MINUTES = [5, 10, 15, 30]

const isDrawerOpen = ref(false)
const loading = ref(true)
// Saving after a failed load would overwrite the tenant's real settings with DEFAULTS.
const loadFailed = ref(false)
const processing = ref(false)
const savedData = reactive({ ...DEFAULTS })
const formData = reactive({ ...DEFAULTS })

const actionOptions = computed(() =>
  ['force', 'skip', 'prompt'].map((key) => ({
    key,
    text: tc(`application_in_use_${key}_label`),
    description: t(`application_in_use_${key}_description`),
  }))
)

const maxPostponeCountOptions = [1, 2, 3, 4, 5].map((count) => ({
  key: count,
  text: String(count),
}))

// t, not tc: useI18n's tc drops an object passed as its second argument.
const leadOptions = LEAD_MINUTES.map((minutes) => ({
  key: minutes,
  text:
    minutes < 60
      ? t('minutes_count', { count: minutes })
      : t('hours_count', { count: minutes / 60 }),
}))

// A reminder cannot repeat less often than the window it lives in.
const intervalOptions = computed(() =>
  INTERVAL_MINUTES.filter((minutes) => minutes <= formData.reminderLeadMinutes).map((minutes) => ({
    key: minutes,
    text: t('minutes_count', { count: minutes }),
  }))
)

const isPrompt = computed(() => formData.inUseAction === 'prompt')
const hasNoUserResponse = computed(
  () => isPrompt.value && !formData.allowSkip && !formData.allowPostpone
)

watch(
  () => formData.reminderLeadMinutes,
  (lead) => {
    if (formData.reminderIntervalMinutes > lead) {
      formData.reminderIntervalMinutes = Math.max(
        ...INTERVAL_MINUTES.filter((minutes) => minutes <= lead)
      )
    }
  }
)

function applyData(data) {
  Object.keys(DEFAULTS).forEach((key) => {
    savedData[key] = data[key] ?? DEFAULTS[key]
  })
  Object.assign(formData, savedData)
}

function loadSettings() {
  loading.value = true
  loadFailed.value = false
  return getThirdPartyApplicationSettingsApi()
    .then(applyData)
    .catch(() => (loadFailed.value = true))
    .finally(() => (loading.value = false))
}

// Loaded on open, not on mount: the parent remounts on every Patch Administration tab switch.
function open() {
  loadSettings()
  isDrawerOpen.value = true
}

function handleCancel() {
  isDrawerOpen.value = false
  Object.assign(formData, savedData)
}

function handleSubmit() {
  if (loadFailed.value || hasNoUserResponse.value) {
    return
  }
  processing.value = true
  return updateThirdPartyApplicationSettingsApi(formData)
    .then((data) => {
      applyData(data)
      isDrawerOpen.value = false
    })
    .finally(() => (processing.value = false))
}

defineExpose({
  formData,
  isDrawerOpen,
  loading,
  loadFailed,
  processing,
  actionOptions,
  leadOptions,
  intervalOptions,
  maxPostponeCountOptions,
  hasNoUserResponse,
  loadSettings,
  open,
  handleCancel,
  handleSubmit,
})
</script>
