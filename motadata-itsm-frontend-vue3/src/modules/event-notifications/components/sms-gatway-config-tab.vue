<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="8">
        <FlotoForm layout="vertical" @submit="updateSmsConfig">
          <SmsConfigForm v-model="formData" :module-name="moduleName" />
          <MDivider />
          <template #submit>
            <div class="flex justify-end mb-2">
              <MButton id="update-btn" :loading="processing" type="submit">
                {{ tc('update') }}
              </MButton>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getSmsConfigApi, updateSmsConfigApi } from '../event-notifications-api'
import SmsConfigForm from './sms-config-form.vue'

defineOptions({ name: 'SmsGatewayConfigTab' })

const props = defineProps({
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()

const loading = ref(true)
const processing = ref(false)
const formData = ref({})

function cancelAction() {
  formData.value = {}
}

function getData() {
  getSmsConfigApi().then((data) => {
    formData.value = data
    loading.value = false
  })
}

function updateSmsConfig() {
  processing.value = true
  updateSmsConfigApi(formData.value)
    .then((data) => {
      formData.value = data
    })
    .finally(() => (processing.value = false))
}

// created() equivalent
getData()
</script>
