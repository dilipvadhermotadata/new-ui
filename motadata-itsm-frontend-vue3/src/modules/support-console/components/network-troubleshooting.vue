<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <FlotoForm layout="vertical" @reset="handleReset" @submit="handleSubmit">
        <!-- Form Content (Default Slot) -->
        <MRow :gutter="0">
          <MCol :size="12">
            <FlotoFormItem id="network-troubleshooting-type" :label="`${t('network_diagnosis')}`">
              <MRadioGroup
                v-model="formData.command"
                :options="networkTroubleshootingOptionsData"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <PINGForm v-if="formData.command === 'ping'" v-model="formData" />
        <TELNETForm v-if="formData.command === 'telnet'" v-model="formData" />
        <TRACEROUTEForm v-if="formData.command === 'traceroute'" v-model="formData" />
        <NSLOOKUPForm v-if="formData.command === 'nslookup'" v-model="formData" />
        <FlotoFormItem
          v-if="commandoutput.length"
          id="command-output"
          :placeholder="`${t('command_output')}`"
          :label="`${t('command_output')}`"
        >
          <div class="border border-solid border-neutral-lighter">
            <div v-for="(i, index) in commandoutput" :key="index" class="m-1">
              <span> {{ i }} </span>
            </div>
          </div>
        </FlotoFormItem>

        <!-- Custom Submit Slot (Override Default Submit Button) -->
        <template #submit>
          <MDivider />
          <div class="text-right">
            <MButton type="submit" :loading="processing" class="mr-2">
              {{ t('submit') }}
            </MButton>
            <MButton class="mr-2" variant="default" @click="handleReset">
              {{ t('reset') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </MCol>
  </MRow>
</template>
<script setup>
import { ref, watch } from 'vue'
import { generateId } from '@utils/id'
import { networkTroubleshootingApi } from '@modules/support-console/api/data-archive-api.js'
import { networkTroubleshootingOptions } from '@modules/organization/helpers/option-map'
import { useI18n } from '@/composables/useI18n'
import PINGForm from './ping-form.vue'
import TELNETForm from './telnet-form.vue'
import TRACEROUTEForm from './traceroute-form.vue'
import NSLOOKUPForm from './nslookup-form.vue'

const { t, tc } = useI18n()

defineOptions({
  name: 'NetworkTroubleshootingForm',
})

// Reactive state
const guid = generateId()
const networkTroubleshootingOptionsData = networkTroubleshootingOptions()
const processing = ref(false)
const formData = ref({
  command: 'ping',
})
const commandoutput = ref([])

// Watch for command changes
watch(
  () => formData.value.command,
  (value) => {
    if (value === 'ping') {
      resetForm({
        ...formData.value,
        retryCount: 0,
        pingPackateSize: 0,
        timeout: 0,
        ipAddress: undefined,
      })
    } else if (value === 'telnet') {
      resetForm({
        ...formData.value,
        hostName: '',
        port: 0,
        timeout: 0,
      })
    } else if (value === 'traceroute' || value === 'nslookup') {
      resetForm({
        ...formData.value,
        hostName: '',
      })
    }
  }
)

// Methods
const resetForm = (data) => {
  formData.value = {
    ...data,
  }
  commandoutput.value = []
}

const handleSubmit = () => {
  processing.value = true
  return networkTroubleshootingApi(formData.value)
    .then((data) => {
      commandoutput.value = data.commandoutput
    })
    .finally(() => {
      processing.value = false
    })
}

const handleReset = () => {
  resetForm({
    command: 'ping',
    retryCount: 0,
    pingPackateSize: 0,
    timeout: 0,
    ipAddress: undefined,
    hostName: '',
    port: 0,
  })
  commandoutput.value = []
}
</script>
