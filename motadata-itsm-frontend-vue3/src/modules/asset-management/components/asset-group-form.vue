<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <FlotoFormItem
        id="name-input"
        v-model="formData.name"
        :placeholder="t('name')"
        rules="required|short_text"
        :label="t('name')"
      />
      <FlotoFormItem id="owner-picker" :placeholder="t('owner')" :label="t('owner')">
        <FlotoTechnicianPicker
          :model-value="formData.owner"
          :keep-unassigned="false"
          mandatory-selection
          as-input
          @update:model-value="formData.owner = $event"
        />
      </FlotoFormItem>
      <FlotoFormItem
        :label="moduleName === Constants.CMDB ? tc('ci_group_emails') : tc('asset_group_emails')"
      >
        <FlotoTagsPicker v-model="formData.assetGroupEmails" type="email" />
      </FlotoFormItem>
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
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AssetGroupForm' })

const { t, tc } = useI18n()

defineProps({
  formData: { type: Object, required: true },
  moduleName: { type: String, required: true },
})
</script>
