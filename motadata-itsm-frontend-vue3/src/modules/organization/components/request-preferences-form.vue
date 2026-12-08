<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol>
              <FlotoFormItem
                id="allow-technician-to-create-request-on-behalf-of-guest"
                class="switch-form-item"
                :label="__t('allow_technician_to_create_request_on_behalf_of_guest')"
              >
                <MSwitch
                  :checked="formData.allowTechnicianToCreateRequestOnBehalfOfGuest"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.allowTechnicianToCreateRequestOnBehalfOfGuest = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="populate-last-convo"
                class="switch-form-item"
                :label="__t('populate_last_conversation_in_reply')"
              >
                <MSwitch
                  :checked="formData.populateLastConversationInReply"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.populateLastConversationInReply = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="consider-email-as-first-response"
                class="switch-form-item"
                :label="__t('consider_email_as_first_response')"
              >
                <MSwitch
                  :checked="formData.considerEmailAsFirstResponse"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.considerEmailAsFirstResponse = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow :gutter="0">
            <MCol :size="6">
              <FlotoFormItem id="merge-request-status" :label="tc('merge_request_status')">
                <FlotoStatusPicker
                  v-model="formData.mergeRequestStatusId"
                  :module-name="Constants.REQUEST"
                  as-input
                  :allow-clear="false"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow :gutter="0">
            <MCol :size="6">
              <FlotoFormItem
                id="default-support-level-for-request"
                :label="tc('support_level_preference')"
              >
                <FlotoSupportLevelPicker
                  v-model="formData.defaultSupportLevelForRequest"
                  as-input
                  :module-name="Constants.REQUEST"
                  :allow-clear="false"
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
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { getTenantPrefrencesApi, updateTenantPrefrencesApi } from '../tenant-prefrences-api'

defineOptions({ name: 'RequestPrefrencesForm' })

const props = defineProps({
  type: { type: String, required: true },
})

const { t, __t, tc } = useI18n()

const { getModuleRoute } = useModules()
const { fetchTenantPreferences } = usePreferenceMethods()
const { fetchRequestStatus } = useStatusMethods()

fetchRequestStatus()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = reactive({})

getTenantPrefrencesApi().then((data) => {
  Object.assign(formData, data)
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, props.type)
    .then((data) => {
      Object.assign(formData, data)
      fetchTenantPreferences()
    })
    .finally(() => (processing.value = false))
}
</script>
