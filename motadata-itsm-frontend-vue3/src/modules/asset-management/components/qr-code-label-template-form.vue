<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="asse-type-id-picker"
            v-model="formData.assetTypeId"
            :label="tc('asset_type')"
            rules="required|nonzero"
          >
            <FlotoAssetTypePicker
              v-model="formData.assetTypeId"
              :available-asset-type="getAssetTypeSystemName[moduleName]"
              :system-name="getAssetTypeSystemName[moduleName]"
              mandatory
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="width-input"
            v-model="formData.labelWidth"
            rules="required|nonzero|min_value:1|max_value:6"
            :placeholder="t('label_width_inch')"
            :label="t('label_width_inch')"
            :validation-label="t('label_width')"
          >
            <MInputNumber v-model="formData.labelWidth" type="number" :precision="2" />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="height-input"
            v-model="formData.labelHeight"
            rules="required|nonzero|min_value:1|max_value:6"
            :placeholder="t('label_height_inch')"
            :label="t('label_height_inch')"
            :validation-label="t('label_height')"
          >
            <MInputNumber v-model="formData.labelHeight" type="number" :precision="2" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="labels-per-row-input"
            v-model="formData.noOfLabelsPerRow"
            rules="required|nonzero|min_value:1|max_value:4"
            :placeholder="t('no_of_labels_per_row')"
            :label="t('no_of_labels_per_row')"
          >
            <MInputNumber
              v-model="formData.noOfLabelsPerRow"
              type="number"
              :precision="0"
              :max="4"
              :min="1"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="gap-input"
            v-model="formData.gapBetweenLabels"
            rules="required|nonzero|min_value:1|max_value:50"
            :placeholder="t('gap_between_labels_in_a_row_mm')"
            :label="t('gap_between_labels_in_a_row_mm')"
            :validation-label="t('gap_between_labels_in_row')"
          >
            <MInputNumber v-model="formData.gapBetweenLabels" type="number" :precision="2" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="t('description_instruction')"
        :label="t('description')"
        :rows="2"
        type="textarea"
      />
      <FlotoFormItem
        v-if="formData.labelWidth > 0 && formData.labelHeight > 0"
        :label="t('qr_code_design')"
      >
        <QRCodeDesigner
          ref="qrCodeDesignerRef"
          :is-editing="Boolean(formData.id) || Boolean(formData.cloneId)"
          :default-data="formData.attribute"
          :width="formData.labelWidth"
          :height="formData.labelHeight"
        />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'

import { useI18n } from '@/composables/useI18n'
import QRCodeDesigner from '@/components/qr-code-designer.vue'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'

defineOptions({ name: 'QRCodeLabelTemplateForm' })

const props = defineProps({
  formData: {
    type: Object,
    default() {
      return {}
    },
  },
  resetForm: { type: Function, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()

const qrCodeDesignerRef = ref(null)

function handleSave() {
  const attribute = qrCodeDesignerRef.value.saveCanvasTemplate()
  props.resetForm({
    ...props.formData,
    attribute,
  })
}

defineExpose({ handleSave })
</script>
