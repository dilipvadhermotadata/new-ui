<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <FlotoFormItem
        id="display-name-input"
        v-model="formData.displayName"
        :placeholder="t('name')"
        :label="t('name')"
        rules="required|short_text"
      />
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="t('description')"
        :label="t('description')"
        :rows="5"
        type="textarea"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ManufacturerCatalogForm' })

const { t } = useI18n()

defineProps({
  formData: { type: Object, required: true },
})
</script>
