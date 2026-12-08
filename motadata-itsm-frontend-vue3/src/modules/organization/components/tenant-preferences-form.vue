<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow v-if="availableFields.indexOf('sendUserActivationMail') >= 0">
            <MCol>
              <FlotoFormItem
                id="send-mail-to-guest-users"
                class="switch-form-item"
                :label="__t('send_welcome_mail_to_guest_users')"
              >
                <MSwitch
                  :checked="formData.sendUserActivationMail"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.sendUserActivationMail = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('allowTechnicianToChangeDoNotDisturb') >= 0">
            <MCol>
              <FlotoFormItem
                id="allow-do-not-disturb"
                class="switch-form-item"
                :label="__t('allow_do_not_disturb')"
              >
                <MSwitch
                  :checked="formData.allowTechnicianToChangeDoNotDisturb"
                  :size="switchSize"
                  @change="formData.allowTechnicianToChangeDoNotDisturb = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="hasAssetModule && availableFields.indexOf('autoAskForApproval') >= 0">
            <MCol>
              <FlotoFormItem
                id="auto-ask-approval"
                class="switch-form-item"
                :label="__t('run_approval_workflow_on_asset_assignment')"
              >
                <MSwitch
                  :checked="formData.autoAskForApproval"
                  :size="switchSize"
                  @change="formData.autoAskForApproval = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="hasCmdbModule && availableFields.indexOf('ciAutoAskApproval') >= 0">
            <MCol>
              <FlotoFormItem
                id="ci-auto-ask-approval"
                class="switch-form-item"
                :label="__t('run_approval_workflow_on_ci_assignment')"
              >
                <MSwitch
                  :checked="formData.ciAutoAskApproval"
                  :size="switchSize"
                  @change="formData.ciAutoAskApproval = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('baseUrl') >= 0">
            <MCol>
              <FlotoFormItem
                id="base-url-input"
                v-model="formData.baseUrl"
                rules="required|url"
                :label="__t('base_url')"
                :placeholder="__t('base_url')"
                :disabled="isSaasApplication"
              />
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('maxFileSizeAllowed') >= 0">
            <MCol v-if="availableFields.indexOf('maxFileSizeAllowed') >= 0" :size="6">
              <FlotoFormItem
                id="max-size-allowed-input"
                v-model="formData.maxFileSizeAllowed"
                type="number"
                rules="required|nonzero|min_value:1|max_value:1024"
                :precision="0"
                :label="`${tc('max_file_size')}`"
                :disabled="isSaasApplication"
              />
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('enableApplicatonAccessibility') >= 0">
            <MCol :size="12">
              <FlotoFormItem
                id="enable-applcation-accessibility"
                class="switch-form-item"
                :label="__t('enable_application_accessibility')"
              >
                <MSwitch
                  :checked="formData.enableApplicatonAccessibility"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.enableApplicatonAccessibility = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <template
            v-if="availableFields.indexOf('enableMobilePushNotification') >= 0 && hasRequestModule"
          >
            <MRow>
              <MCol :size="12">
                <FlotoFormItem
                  id="enable-mobile-push-notification"
                  class="switch-form-item"
                  :label="__t('enable_mobile_push_notification')"
                >
                  <MSwitch
                    :checked="formData.enableMobilePushNotification"
                    class="mr-2"
                    :size="switchSize"
                    @change="formData.enableMobilePushNotification = $event"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="formData.enableMobilePushNotification">
              <MCol :size="12">
                <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
                  <ProxyServerPicker
                    v-model="formData.mobilePushNotificationProxyConfigId"
                    as-input
                    searchable
                    :placeholder="t('proxy_server')"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </template>
          <MRow
            v-if="
              hasSupportedModule && availableFields.indexOf('saveRepliesConversationInDraft') >= 0
            "
          >
            <MCol :size="12">
              <FlotoFormItem
                id="save-replies-conversation-in-draft"
                class="switch-form-item"
                :label="__t('save_replies_conversation_in_draft')"
              >
                <MSwitch
                  :checked="formData.saveRepliesConversationInDraft"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.saveRepliesConversationInDraft = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="
              hasSupportedModule && availableFields.indexOf('allowBiometricAuthentication') >= 0
            "
          >
            <MCol :size="12">
              <FlotoFormItem
                id="allow-biometric-authentication"
                class="switch-form-item"
                :label="__t('allow_biometric_authentication')"
              >
                <MSwitch
                  :checked="formData.allowBiometricAuthentication"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.allowBiometricAuthentication = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('excludeUsersFromIpRistriction') >= 0">
            <MCol v-if="availableFields.indexOf('excludeUsersFromIpRistriction') >= 0" :size="6">
              <FlotoFormItem
                id="exclude-users-from-ip-address-restriction"
                :label="__t('exclude_users_from_ip_address_restriction')"
              >
                <FlotoRequesterPicker
                  v-model="formData.excludeUsersFromIpRistriction"
                  multiple
                  as-input
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('enableEmailToRequestForGuestUser') >= 0">
            <MCol
              v-if="availableFields.indexOf('enableEmailToRequestForGuestUser') >= 0"
              :size="12"
            >
              <FlotoFormItem
                id="enable-email-to-ticket"
                class="switch-form-item"
                :label="__t('allow_guest_user_to_generate_email_to_ticket')"
              >
                <MSwitch
                  :checked="formData.enableEmailToRequestForGuestUser"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.enableEmailToRequestForGuestUser = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="availableFields.indexOf('recipientTypeForRequestCcUser') >= 0 && hasRequestModule"
          >
            <MCol v-if="availableFields.indexOf('recipientTypeForRequestCcUser') >= 0" :size="12">
              <FlotoFormItem
                id="recipient_type_considered_as_cc_user_for_requests"
                :label="tc('recipient_type_considered_as_cc_user_for_requests')"
              >
                <FlotoDropdownPicker
                  input-classes="!w-1/2"
                  v-model="formData.recipientTypeForRequestCcUser"
                  as-input
                  searchable
                  multiple
                  :options="[
                    { text: tc('to_user'), key: 'To User' },
                    { text: tc('cc_user'), key: 'CC User' },
                  ]"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('useReplyToEmailAddressToCreateRequester') >= 0">
            <MCol
              v-if="availableFields.indexOf('useReplyToEmailAddressToCreateRequester') >= 0"
              :size="12"
            >
              <FlotoFormItem
                id="use-reply-to-address-to-create-user"
                class="switch-form-item"
                :label="__t('use_reply_to_address_to_create_user')"
              >
                <MSwitch
                  :checked="formData.useReplyToEmailAddressToCreateRequester"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.useReplyToEmailAddressToCreateRequester = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('useOriginalSenderAsRequester') >= 0">
            <MCol v-if="availableFields.indexOf('useOriginalSenderAsRequester') >= 0" :size="12">
              <FlotoFormItem
                id="for-forwarded-emails-by-technicians-consider-original-sender-as-requester"
                class="switch-form-item"
                :label="
                  __t('for_forwarded_emails_by_technicians_consider_original_sender_as_requester')
                "
              >
                <MSwitch
                  :checked="formData.useOriginalSenderAsRequester"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.useOriginalSenderAsRequester = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="availableFields.indexOf('allowUserToSelectFromEmail') >= 0 && hasRequestModule"
          >
            <MCol v-if="availableFields.indexOf('allowUserToSelectFromEmail') >= 0" :size="12">
              <FlotoFormItem
                id="allow-user-to-select-form-email"
                class="switch-form-item"
                :label="tc('allow_user_to_select_from_email')"
              >
                <MSwitch
                  :checked="formData.allowUserToSelectFromEmail"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.allowUserToSelectFromEmail = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="
              availableFields.indexOf('allowEmailToTicketWhenEmailIsAddedInCC') >= 0 &&
              hasRequestModule
            "
          >
            <MCol
              v-if="availableFields.indexOf('allowEmailToTicketWhenEmailIsAddedInCC') >= 0"
              :size="12"
            >
              <FlotoFormItem
                id="allow-email-to-ticket-when-incoming-address-is-added-in-cc"
                class="switch-form-item"
                :label="tc('allow_email_to_ticket_when_incoming_address_is_added_in_cc')"
              >
                <MSwitch
                  :checked="formData.allowEmailToTicketWhenEmailIsAddedInCC"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.allowEmailToTicketWhenEmailIsAddedInCC = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="
              availableFields.indexOf('allowEmailToTicketWhenEmailIsAddedInBCC') >= 0 &&
              hasRequestModule
            "
          >
            <MCol
              v-if="availableFields.indexOf('allowEmailToTicketWhenEmailIsAddedInBCC') >= 0"
              :size="12"
            >
              <FlotoFormItem
                id="allow-email-to-ticket-when-incoming-address-is-added-in-bcc"
                class="switch-form-item"
                :label="tc('allow_email_to_ticket_when_incoming_address_is_added_in_bcc')"
              >
                <MSwitch
                  :checked="formData.allowEmailToTicketWhenEmailIsAddedInBCC"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.allowEmailToTicketWhenEmailIsAddedInBCC = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('closedRequestAction') >= 0">
            <MCol v-if="availableFields.indexOf('closedRequestAction') >= 0" :size="12">
              <FlotoFormItem
                id="closed-request-rction"
                :label="`${__t('on_reply_received_from_requester_for_closed_request')}`"
              >
                <MRadioGroup
                  v-model="formData.closedRequestAction"
                  :options="closedRequestActionOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="
              availableFields.indexOf('reopenRequestGracePeriodDays') >= 0 &&
              formData.closedRequestAction === 'reopen_and_add_replay_to_request'
            "
          >
            <MCol
              v-if="
                availableFields.indexOf('reopenRequestGracePeriodDays') >= 0 &&
                formData.closedRequestAction === 'reopen_and_add_replay_to_request'
              "
              :size="6"
            >
              <FlotoFormItem :label="__t('grace_period')">
                <MInputGroup compact class="input-group-container">
                  <div class="flex-1">
                    <MInputNumber
                      id="grace-period-input"
                      v-model="formData.reopenRequestGracePeriodDays"
                      type="number"
                      :precision="0"
                      :max="1440"
                    />
                  </div>
                  <div
                    class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                    style="display: inline-flex"
                  >
                    {{ tc('days', 2) }}
                  </div>
                </MInputGroup>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('emailReplyPreference') >= 0">
            <MCol v-if="availableFields.indexOf('emailReplyPreference') >= 0" :size="12">
              <FlotoFormItem
                id="email-reply-preference"
                :label="`${__t('on_reply_email_received_from_other_than_assigned_technician')}`"
              >
                <MRadioGroup
                  v-model="formData.emailReplyPreference"
                  :options="emailReplyPreferenceOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>

          <MRow v-if="availableFields.indexOf('enableAssignmentRule') >= 0">
            <MCol v-if="availableFields.indexOf('enableAssignmentRule') >= 0" :size="12">
              <FlotoFormItem
                id="enable-assignment-rule"
                class="switch-form-item"
                :label="t('enable_assignment_rule')"
              >
                <MSwitch
                  :checked="formData.enableAssignmentRule"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.enableAssignmentRule = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="
              availableFields.indexOf('thresholdLeaveBalance') >= 0 &&
              Boolean(formData.enableAssignmentRule)
            "
          >
            <MCol v-if="availableFields.indexOf('thresholdLeaveBalance') >= 0" :size="6">
              <FlotoFormItem
                id="thresbold-leave-balance"
                v-model="formData.thresholdLeaveBalance"
                rules="required|nonzero|min_value:1|max_value"
                :model-value="formData.thresholdLeaveBalance"
                :validation-label="tc('threshold_leave_balance')"
              >
                <template v-slot:label>
                  <label class="items-center flex mb-1">
                    {{ tc('threshold_leave_balance') }}
                    <MTooltip>
                      <template v-slot:trigger>
                        <MIcon name="info-circle" class="mx-2 cursor-pointer" />
                      </template>
                      {{ tc('threshold_leave_balance_info') }}
                    </MTooltip>
                  </label>
                </template>
                <MInputGroup compact class="input-group-container">
                  <div class="flex-1">
                    <MInputNumber
                      id="thresbold-leave-balance-input"
                      v-model="formData.thresholdLeaveBalance"
                      type="number"
                      :precision="0"
                    />
                  </div>
                  <div
                    class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                    style="display: inline-flex"
                  >
                    {{ tc('days', 2) }}
                  </div>
                </MInputGroup>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('gdprCompliance') >= 0">
            <MCol v-if="availableFields.indexOf('gdprCompliance') >= 0" :size="12">
              <FlotoFormItem
                id="enable-email-to-ticket"
                class="switch-form-item"
                :label="tc('enabled_privacy_regulations')"
              >
                <ConfirmSwitch
                  v-model="formData.gdprCompliance"
                  :disabled="tenantPrefenceData.gdprCompliance"
                  :size="switchSize"
                  :confirm-checker-fn="(value) => value === true"
                  :message="tc('enabled_gdpr_compliance_confirm')"
                >
                  <template v-slot:icon>
                    <MIcon
                      name="exclamation-triangle"
                      class="w-full text-secondary-red"
                      size="2x"
                    />
                  </template>
                </ConfirmSwitch>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <template
            v-if="
              (availableFields.indexOf('fileExtensionAccessMode') >= 0 &&
                availableFields.indexOf('fileExtensionNames') >= 0) ||
              (availableFields.indexOf('mimeTypeAccessMode') >= 0 &&
                availableFields.indexOf('mimeTypeNames') >= 0)
            "
          >
            <h6>{{ tc('attachment') }} {{ tc('setting', 2) }}</h6>
            <template
              v-if="
                availableFields.indexOf('fileExtensionAccessMode') >= 0 &&
                availableFields.indexOf('fileExtensionNames') >= 0
              "
            >
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem id="file-extension" :label="__t('file_extension')">
                    <MRadioGroup
                      v-model="formData.fileExtensionAccessMode"
                      :options="fileAttachmentOptions"
                      @change="handleExtensionModeChange('fileExtensionNames')"
                    >
                    </MRadioGroup>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem
                    id="file-extension-names"
                    v-model="fileExtensionNames"
                    :validation-label="__t('file_extension')"
                    :rules="{
                      required: formData.fileExtensionAccessMode === 'allow' ? true : false,
                    }"
                  >
                    <FlotoTagsPicker
                      v-model="fileExtensionNames"
                      class="block-extension-picker"
                      :title="`${tc('block_file_attachment_extensions')}`"
                      variant="neutral-lighter"
                      :use-y-margin="true"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </template>
            <template
              v-if="
                availableFields.indexOf('mimeTypeAccessMode') >= 0 &&
                availableFields.indexOf('mimeTypeNames') >= 0
              "
            >
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem id="mime-type-access-mode" :label="__t('mime_type')">
                    <MRadioGroup
                      v-model="formData.mimeTypeAccessMode"
                      :options="fileAttachmentOptions"
                      @change="handleExtensionModeChange('mimeTypeNames')"
                    >
                    </MRadioGroup>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem
                    id="mime-type-names"
                    v-model="mimeTypeNames"
                    :validation-label="__t('mime_type')"
                    :rules="{
                      required: formData.mimeTypeAccessMode === 'allow' ? true : false,
                    }"
                  >
                    <FlotoTagsPicker
                      v-model="mimeTypeNames"
                      class="block-extension-picker"
                      :title="__t('mime_type')"
                      variant="neutral-lighter"
                      :use-y-margin="true"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </template>
          </template>

          <MRow v-if="availableFields.indexOf('enableFileXssValidation') >= 0">
            <MCol v-if="availableFields.indexOf('enableFileXssValidation') >= 0" :size="12">
              <FlotoFormItem
                id="enable-xss-file-validation"
                class="switch-form-item"
                :label="__t('enable_xss_validation_for_file_content')"
              >
                <MSwitch
                  :checked="formData.enableFileXssValidation"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.enableFileXssValidation = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>

          <MRow v-if="availableFields.indexOf('attachmentURLExpiryTimeInterval') >= 0">
            <MCol v-if="availableFields.indexOf('attachmentURLExpiryTimeInterval') >= 0" :size="6">
              <FlotoFormItem
                id="attachment-url-expiry-time-interval"
                :label="tc('attachment_url_expiry_time_interval')"
                v-model="formData.attachmentURLExpiryTimeInterval"
                :rules="{ nonzero: true }"
                :validation-label="tc('attachment_url_expiry_time_interval')"
              >
                <FlotoEstimatedTimePicker
                  v-model="formData.attachmentURLExpiryTimeInterval"
                  :allowed-units="['months', 'days']"
                  :min="1"
                  :max="attachmentURLExpiryTimeIntervalMaxValidation"
                  v-model:time-unit="formData.attachmentURLExpiryTimeUnit"
                  as-input
                />
              </FlotoFormItem>
            </MCol>
          </MRow>

          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end mb-2">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { getTenantPrefrencesApi, updateTenantPrefrencesApi } from '../tenant-prefrences-api'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import ConfirmSwitch from '@components/comfirm-switch.vue'

defineOptions({ name: 'TenantPrefrencesForm' })

const props = defineProps({
  availableFields: {
    type: Array,
    default() {
      return []
    },
  },
  type: { type: String, required: true },
})

const { t, tc, __t, __tc } = useI18n()

const { getModuleRoute } = useModules()
const { availableModules, isSaasApplication } = useLicenseComputed()
const { fetchTenantPreferences } = usePreferenceMethods()

const switchSize = 'small'
const fileAttachmentOptions = [
  { value: 'block', key: 'block', text: __tc('block') },
  { value: 'allow', key: 'allow', text: __tc('allow') },
]

const loading = ref(true)
const processing = ref(false)
const formData = reactive({})
const tenantPrefenceData = ref({})

const hasAssetModule = computed(() => availableModules.value.indexOf(Constants.ASSET) >= 0)
const hasCmdbModule = computed(() => availableModules.value.indexOf(Constants.CMDB) >= 0)
const hasSupportedModule = computed(
  () =>
    availableModules.value.indexOf(Constants.REQUEST) >= 0 ||
    availableModules.value.indexOf(Constants.PROBLEM) >= 0 ||
    availableModules.value.indexOf(Constants.CHANGE) >= 0 ||
    availableModules.value.indexOf(Constants.RELEASE) >= 0
)
const hasRequestModule = computed(() => availableModules.value.indexOf(Constants.REQUEST) >= 0)

const fileExtensionNames = computed({
  get() {
    const array = formData.fileExtensionNames
    return (array || []).map((arr) => arr.toLowerCase())
  },
  set(newValue) {
    formData.fileExtensionNames = (newValue || []).map((arr) => arr.toLowerCase())
  },
})

const mimeTypeNames = computed({
  get() {
    const array = formData.mimeTypeNames
    return (array || []).map((arr) => arr.toLowerCase())
  },
  set(newValue) {
    formData.mimeTypeNames = (newValue || []).map((arr) => arr.toLowerCase())
  },
})

const closedRequestActionOptions = computed(() => [
  {
    text: __t('add_replay_to_request'),
    value: 'add_replay_to_request',
  },
  {
    text: __t('reopen_and_add_replay_to_request'),
    value: 'reopen_and_add_replay_to_request',
  },
  { text: __t('create_new_request'), value: 'create_new_request' },
])

const emailReplyPreferenceOptions = computed(() => [
  {
    text: __t('add_reply_mail_as_collaboration'),
    value: 'add_reply_mail_as_collaboration',
  },
  {
    text: __t('add_reply_mail_as_reply'),
    value: 'add_reply_mail_as_reply',
  },
])

const attachmentURLExpiryTimeIntervalMaxValidation = computed(() =>
  formData.attachmentURLExpiryTimeUnit === 'days' ? 30 : 12
)

getTenantPrefrences()

function getTenantPrefrences() {
  return getTenantPrefrencesApi().then((data) => {
    Object.assign(formData, data)
    tenantPrefenceData.value = { ...data }
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, props.type)
    .then((data) => {
      Object.assign(formData, data)
      tenantPrefenceData.value = { ...data }
      fetchTenantPreferences()
    })
    .catch(() => {
      getTenantPrefrences()
    })
    .finally(() => (processing.value = false))
}

function handleExtensionModeChange(name) {
  formData[name] = []
}
</script>
<style lang="less" scoped>
.block-extension-picker {
  input {
    text-transform: lowercase;

    &::placeholder {
      text-transform: none;
    }
  }
}
</style>
