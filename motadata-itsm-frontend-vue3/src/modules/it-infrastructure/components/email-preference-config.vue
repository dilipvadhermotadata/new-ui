<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <FlotoForm class="max-w-[940px]" @submit="handleSubmit">
      <div class="email-preference-page py-4">
        <SectionCard :title="__t('email_to_ticket')">
          <SettingRow
            :title="__t('allow_guest_user_to_generate_request')"
            :description="__t('allow_guest_user_to_generate_request_description')"
          >
            <MSwitch
              id="enable-email-to-ticket-guest"
              :checked="formData.enableEmailToRequestForGuestUser"
              :size="switchSize"
              @change="formData.enableEmailToRequestForGuestUser = $event"
            />
          </SettingRow>
          <SettingRow
            :title="__t('allow_ticket_creation_when_incoming_server_in_cc')"
            :description="__t('allow_ticket_creation_when_incoming_server_in_cc_description')"
          >
            <MSwitch
              id="allow-email-to-ticket-when-incoming-address-is-added-in-cc"
              :checked="formData.allowEmailToTicketWhenEmailIsAddedInCC"
              :size="switchSize"
              @change="formData.allowEmailToTicketWhenEmailIsAddedInCC = $event"
            />
          </SettingRow>
          <SettingRow
            :title="__t('allow_ticket_creation_when_incoming_server_in_bcc')"
            :description="__t('allow_ticket_creation_when_incoming_server_in_bcc_description')"
          >
            <MSwitch
              id="allow-email-to-ticket-when-incoming-address-is-added-in-bcc"
              :checked="formData.allowEmailToTicketWhenEmailIsAddedInBCC"
              :size="switchSize"
              @change="formData.allowEmailToTicketWhenEmailIsAddedInBCC = $event"
            />
          </SettingRow>
        </SectionCard>

        <SectionCard :title="__t('requester_identification')">
          <SettingRow
            :title="__t('use_reply_to_address_to_identify_requester')"
            :description="__t('use_reply_to_address_to_identify_requester_description')"
          >
            <MSwitch
              id="use-reply-to-address-to-create-user"
              :checked="formData.useReplyToEmailAddressToCreateRequester"
              :size="switchSize"
              @change="formData.useReplyToEmailAddressToCreateRequester = $event"
            />
          </SettingRow>
          <SettingRow
            :title="__t('use_original_sender_as_requester')"
            :description="__t('use_original_sender_as_requester_description')"
          >
            <MSwitch
              id="for-forwarded-emails-consider-original-sender-as-requester"
              :checked="formData.useOriginalSenderAsRequester"
              :size="switchSize"
              @change="formData.useOriginalSenderAsRequester = $event"
            />
          </SettingRow>
          <SettingRow
            :title="__t('recipient_type_treated_as_cc')"
            :description="__t('recipient_type_treated_as_cc_description')"
          >
            <div class="min-w-[220px]">
              <FlotoDropdownPicker
                id="recipient-type-for-request-cc-user"
                v-model="formData.recipientTypeForRequestCcUser"
                as-input
                searchable
                multiple
                :options="recipientTypeOptions"
              />
            </div>
          </SettingRow>
        </SectionCard>

        <SectionCard :title="__t('sending')">
          <SettingRow
            :title="__t('allow_technician_to_select_outgoing_server')"
            :description="__t('allow_technician_to_select_outgoing_server_description')"
          >
            <MSwitch
              id="allow-user-to-select-form-email"
              :checked="formData.allowUserToSelectFromEmail"
              :size="switchSize"
              @change="formData.allowUserToSelectFromEmail = $event"
            />
          </SettingRow>
        </SectionCard>

        <SectionCard :title="__t('reply_behaviour')">
          <SettingRow
            stacked
            :title="__t('when_requester_replies_to_closed_ticket')"
            :description="__t('when_requester_replies_to_closed_ticket_description')"
          >
            <MRadioGroup
              id="closed-request-action"
              v-model="formData.closedRequestAction"
              as-button
              :options="closedRequestActionOptions"
            />
          </SettingRow>
          <SettingRow
            v-if="formData.closedRequestAction === 'reopen_and_add_replay_to_request'"
            :title="__t('grace_period')"
            :description="__t('grace_period_description')"
          >
            <div class="grace-period-group flex items-stretch min-w-[180px]">
              <MInputNumber
                id="grace-period-input"
                v-model="formData.reopenRequestGracePeriodDays"
                type="number"
                class="flex-1"
                :precision="0"
                :max="1440"
              />
              <div
                class="inline-flex items-center pl-2 pr-2 text-neutral bg-neutral-lightest border border-solid border-neutral-lighter border-l-0 rounded-r-lg"
              >
                {{ tc('days', 2) }}
              </div>
            </div>
          </SettingRow>
          <SettingRow
            stacked
            :title="__t('when_non_assigned_technician_replies')"
            :description="__t('when_non_assigned_technician_replies_description')"
          >
            <MRadioGroup
              id="email-reply-preference"
              v-model="formData.emailReplyPreference"
              as-button
              :options="emailReplyPreferenceOptions"
            />
          </SettingRow>
        </SectionCard>
      </div>

      <template v-slot:submit>
        <div class="flex justify-end email-preference-actions">
          <MButton id="update-btn" type="submit" :loading="processing">
            {{ t('update') }}
          </MButton>
          <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
            {{ t('cancel') }}
          </FlotoLink>
        </div>
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePreferenceMethods } from '@/state/preference/helpers'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@modules/organization/tenant-prefrences-api'
import SectionCard from '@components/section-card.vue'
import SettingRow from '@components/setting-row.vue'

defineOptions({ name: 'EmailPreferenceConfig' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { fetchTenantPreferences } = usePreferenceMethods()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = reactive({})

const recipientTypeOptions = computed(() => [
  { text: tc('to_user'), key: 'To User' },
  { text: tc('cc_user'), key: 'CC User' },
])

const closedRequestActionOptions = [
  { text: __t('add_reply_to_ticket'), value: 'add_replay_to_request' },
  { text: __t('reopen_ticket_and_add_reply'), value: 'reopen_and_add_replay_to_request' },
  { text: __t('create_new_ticket'), value: 'create_new_request' },
]

const emailReplyPreferenceOptions = [
  { text: __t('add_as_collaboration_note'), value: 'add_reply_mail_as_collaboration' },
  { text: __t('add_as_reply'), value: 'add_reply_mail_as_reply' },
]

getTenantPrefrences()

function getTenantPrefrences() {
  return getTenantPrefrencesApi().then((data) => {
    Object.assign(formData, data)
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, 'email_preference')
    .then((data) => {
      Object.assign(formData, data)
      fetchTenantPreferences()
    })
    .catch(() => {
      getTenantPrefrences()
    })
    .finally(() => (processing.value = false))
}
</script>

<style lang="less" scoped>
.email-preference-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.email-preference-actions {
  gap: 8px;
  padding-bottom: 16px;
}

.grace-period-group :deep(.@{ant-prefix}-input-number) {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}
</style>
