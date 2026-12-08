<template>
  <FlotoAnchorLink :aria-label="tc('configuration')" @click="trigger">
    <slot name="trigger">
      <MTooltip>
        <template #trigger>
          <MIcon size="lg" class="mr-2 mt-2" name="cog" />
        </template>
        {{ tc('configuration') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleFormSubmit" @cancel="cancelAction">
      <template #header>
        {{ tc('configuration') }}
      </template>
      <FlotoContentLoader
        :loading="loadingConfigurations"
        class="h-100 px-2"
        style="max-height: 160px"
      >
        <MCol
          v-for="configuration in usbDetectionConfiguration"
          :id="configuration.value"
          :key="configuration.value"
        >
          <div>
            <MCheckbox
              :checked="formData.supportedDeviceTypes.indexOf(configuration.value) >= 0"
              @change="handleChange($event, configuration.value)"
            >
              {{ configuration.text }}
            </MCheckbox>
          </div>
        </MCol>
      </FlotoContentLoader>
      <template #actions="{ hide, submit }">
        <MButton variant="primary" :loading="processing" class="ml-2" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" class="ml-2" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import Uniq from 'lodash/uniq'
import { useI18n } from '@/composables/useI18n'
import {
  getUSBDetectionConfigurationApi,
  getUSBDetectionSupportedDataApi,
  updateUSBDetectionConfigurationApi,
} from '../email-notification-api'

defineOptions({ name: 'USBDetectionConfigurationDrawer' })

const props = defineProps({
  notification: { type: Object, required: true },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})
const loadingConfigurations = ref(true)
const processing = ref(false)
const usbDetectionConfiguration = ref([])

function trigger() {
  setTimeout(() => {
    getUSBDetectionConfiguration()
    getUSBDetectionSupportedData()
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function getUSBDetectionConfiguration() {
  getUSBDetectionConfigurationApi().then((data) => {
    formData.value = data
  })
}

function getUSBDetectionSupportedData() {
  getUSBDetectionSupportedDataApi().then((data) => {
    loadingConfigurations.value = false
    usbDetectionConfiguration.value = data.map((a) => {
      return {
        value: a,
        text: tc(a),
      }
    })
  })
}

function handleFormSubmit() {
  processing.value = true
  updateUSBDetectionConfigurationApi(formData.value, props.notification.id)
    .then((data) => {
      formData.value = data
      emit('refresh')
      isDrawerOpen.value = false
    })
    .finally(() => {
      processing.value = false
    })
}

function handleChange(isChecked, key) {
  if (isChecked) {
    formData.value = {
      ...formData.value,
      supportedDeviceTypes: Uniq([...(formData.value.supportedDeviceTypes || []), key]),
    }
  } else {
    formData.value = {
      ...formData.value,
      supportedDeviceTypes: formData.value.supportedDeviceTypes.filter((i) => i !== key),
    }
  }
}
</script>
