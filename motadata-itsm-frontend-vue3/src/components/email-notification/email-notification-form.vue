<template>
  <MRow>
    <MCol>
      <FlotoFormItem
        id="emails-picker"
        :label="t('send_email_to', { receipent: '' })"
        v-model="notification.emails"
      >
        <FlotoTagsPicker v-model="notification.emails" type="email" />
      </FlotoFormItem>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="technician-groups-picker"
            :label="t('send_email_to', { receipent: t('technician_group') })"
            v-model="notification.technicianGroups"
          >
            <FlotoTechnicianGroupPicker v-model="notification.technicianGroups" as-input multiple />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="requester-groups-picker"
            :label="t('send_email_to', { receipent: t('requester_group') })"
            v-model="notification.requesterGroups"
          >
            <FlotoRequesterGroupPicker v-model="notification.requesterGroups" multiple as-input />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="subject-input"
        v-model="notification.subject"
        :label="t('subject')"
        rules="required"
      />
      <MRow v-if="allowUserToSelectFromEmail && moduleName === constants.REQUEST">
        <MCol :size="6">
          <FlotoFormItem
            id="outgoing-mail-picker"
            :label="tc('outgoing_email')"
            :placeholder="tc('outgoing_email')"
            rules="nonzero"
            v-model="notification.emailSendConfigId"
          >
            <OutgoingMailPicker v-model="notification.emailSendConfigId" as-input />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="content-input"
        :label="`${t('email_content')}`"
        rules="required"
        v-model="notification.content"
      >
        <FlotoRichEditor
          ref="editorRef"
          :auto-focus="true"
          :model-value="notification.content"
          :min-rows="8"
          :disallowed-extensions="['video']"
          :placeholder="`${t('email_content')}`"
          @update:model-value="notification.content = $event"
        />
      </FlotoFormItem>
      <FlotoFormItem v-if="moduleName === constants.PURCHASE">
        <MCheckbox v-model:checked="notification.resourceAsAttachment">
          {{ `${t('add_po_as_attachment')}` }}
        </MCheckbox>
      </FlotoFormItem>
      <FlotoFormItem id="attachments-input" :label="tc('attachment')">
        <FlotoAttachment v-model="notification.attachments" />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { pick } from 'lodash-es'
import OutgoingMailPicker from '@/components/data-picker/outgoing-mail-picker.vue'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useUserGroupMethods } from '@/state/user-group/helpers'

const { allowUserToSelectFromEmail } = usePreferenceComputed()
const { t, tc } = useI18n()

const props = defineProps({
  notification: {
    type: Object,
    required: true,
  },
  moduleName: {
    type: String,
    default: undefined,
  },
})

const editorRef = ref(null)
const { initUserGroups } = useUserGroupMethods()

onMounted(() => {
  initUserGroups()
  // TFS-42935 H3: null until the async FlotoRichEditor chunk resolves; auto-focus covers that case.
  editorRef.value?.focus('start')
})
</script>
