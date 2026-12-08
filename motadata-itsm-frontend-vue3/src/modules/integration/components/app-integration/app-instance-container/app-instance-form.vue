<template>
  <MRow :gutter="0">
    <MCol>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="integration-connector-picker"
            :model-value="formData.connectorId"
            rules="required|nonzero"
            :label="t('integration_connector')"
          >
            <IntegrationConnectorPicker
              v-model="formData.connectorId"
              searchable
              as-input
              :allow-clear="false"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description_instruction')"
            :label="t('description')"
            :rows="3"
            type="textarea"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <AppInstanceFieldConfigurations
            :model-value="formData.instanceData"
            @update:model-value="formData.instanceData = $event"
            :resource="resource"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'AppInstanceForm' })

import { useI18n } from '@/composables/useI18n'
import IntegrationConnectorPicker from '@components/data-picker/integration-connector-picker.vue'
import AppInstanceFieldConfigurations from './app-instance-field-configurations.vue'

const { t } = useI18n()

defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  resource: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
})
</script>
