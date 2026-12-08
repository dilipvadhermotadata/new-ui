<template>
  <MRow class="px-2" :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0" class="flex-1">
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="name-input"
                v-model="formData.name"
                :disabled="disabled"
                :placeholder="t('name')"
                rules="required|short_text"
                :label="t('name')"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="asset-type-picker"
                v-model="formData.assetTypeId"
                :disabled="disabled"
                :label="tc('asset_type')"
                rules="required|nonzero"
              >
                <FlotoAssetTypePicker
                  v-model="formData.assetTypeId"
                  as-input
                  :available-asset-type="getAssetTypeSystemName[Constants.ASSET_HARDWARE]"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="ci-type-picker"
                v-model="formData.ciTypeId"
                :disabled="disabled"
                :label="tc('ci_type')"
                rules="required|nonzero"
              >
                <FlotoCITypePicker v-model="formData.ciTypeId" as-input />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="creation-preference-picker"
                v-model="formData.preference"
                :disabled="disabled"
                :label="tc('creation_preference')"
                rules="required|nonzero"
              >
                <FlotoDropdownPicker
                  v-model="formData.preference"
                  as-input
                  :options="creationPreferenceOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'

defineOptions({ name: 'DiscoveryPreferenceRuleForm' })

const { t, tc } = useI18n()

defineProps({
  formData: { type: Object, required: true },
  supportData: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
  creationPreferenceOptions: { type: Array, required: true },
})
</script>
