<template>
  <div>
    <MCol>
      <FlotoFormItem :label="tc('enabled')">
        <MSwitch
          id="messenger-app-enabled"
          :checked="formData.enabled"
          :size="switchSize"
          @change="
            (v) => {
              formData.enabled = v
            }
          "
        />
      </FlotoFormItem>
    </MCol>
    <FlotoFormItem
      v-if="formData.enabled"
      id="name-input"
      v-model="formData.name"
      :placeholder="tc('name')"
      :label="tc('name')"
      :rules="{ required: true, max: 100 }"
    />
    <FlotoFormItem
      v-if="formData.enabled"
      id="client-id-input"
      v-model="formData.clientId"
      :placeholder="tc('client_id')"
      :label="tc('client_id')"
      rules="required"
    />
    <FlotoFormItem
      v-if="formData.enabled"
      id="page-id-input"
      v-model="formData.pageId"
      :placeholder="tc('page_id')"
      :label="tc('page_id')"
      :rules="{ required: true, max: 255 }"
    />
    <FlotoFormItem v-if="formData.enabled" :label="__t('allow_guest_user')">
      <MSwitch
        id="allow-guest-user-switch"
        :checked="formData.allowGuestUser"
        :size="switchSize"
        @change="
          (v) => {
            formData.allowGuestUser = v
          }
        "
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'MessengerAppConfigForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { tc, __t } = useI18n()

const switchSize = 'small'
</script>
