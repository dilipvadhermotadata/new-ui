<template>
  <a @click="trigger">
    <slot>
      <MButton variant="default">
        {{ t('configure_barcode_format') }}
      </MButton>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleFormSubmit" @cancel="cancelAction">
      <template #header>
        {{ t('configure_barcode_format') }}
      </template>
      <FlotoFixedView :gutter="0">
        <FlotoScrollView>
          <MRow :gutter="0" class="mb-4 px-4">
            <MCol :size="12">
              <MRow>
                <MCol class="pl-4" :size="12">
                  <FlotoFormItem id="measurement-unit-input" :label="t('measurement_unit')">
                    <MRadioGroup
                      as-button
                      v-model="formData.measurementUnit"
                      :options="unitOptions"
                    />
                  </FlotoFormItem>
                </MCol>
                <MCol class="pl-4" :size="6">
                  <FlotoFormItem
                    id="width-input"
                    v-model="formData.width"
                    :rules="dimensionRules"
                    :placeholder="widthLabel"
                    :label="widthLabel"
                    :validation-label="t('label_width')"
                  >
                    <MInputNumber v-model="formData.width" type="number" :precision="2" />
                  </FlotoFormItem>
                </MCol>
                <MCol :size="6">
                  <FlotoFormItem
                    id="height-input"
                    v-model="formData.height"
                    :rules="dimensionRules"
                    :placeholder="heightLabel"
                    :label="heightLabel"
                    :validation-label="t('label_height')"
                  >
                    <MInputNumber v-model="formData.height" type="number" :precision="2" />
                  </FlotoFormItem>
                </MCol>
                <MCol :size="6">
                  <FlotoFormItem
                    id="labels-per-row-input"
                    v-model="formData.labelsPerRow"
                    rules="required|nonzero|min_value:1|max_value:4"
                    :placeholder="t('no_of_labels_per_row')"
                    :label="t('no_of_labels_per_row')"
                  >
                    <MInputNumber
                      v-model="formData.labelsPerRow"
                      type="number"
                      :precision="0"
                      :max="4"
                      :min="1"
                    />
                  </FlotoFormItem>
                </MCol>
                <MCol :size="6">
                  <FlotoFormItem
                    id="gap-input"
                    v-model="formData.gap"
                    rules="required|nonzero|min_value:1|max_value:50"
                    :placeholder="t('gap_between_labels_in_a_row_mm')"
                    :label="t('gap_between_labels_in_a_row_mm')"
                    :validation-label="t('gap_between_labels_in_row')"
                  >
                    <MInputNumber v-model="formData.gap" type="number" :precision="2" />
                  </FlotoFormItem>
                </MCol>
                <MCol :size="12">
                  <h6>{{ tc('print_below_fields_in_barcode') }}</h6>
                </MCol>
                <MCol v-for="field in assetBarcodeFields" :key="field.key" class="mb-2" :size="6">
                  <MCheckbox
                    id="field-checkbox"
                    :checked="isCheckboxChecked(field)"
                    @change="handleQrCodeFieldChange(field, $event)"
                  >
                    {{ field.name }}
                  </MCheckbox>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </FlotoFixedView>
      <template #actions="{ hide, submit }">
        <MButton
          id="update-add-btn"
          variant="primary"
          :loading="localProcessing"
          class="ml-2"
          @click="submit"
        >
          {{ formData.id ? tc('update') : tc('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'

import { useI18n } from '@/composables/useI18n'
import { getBarcodeConfigurationApi, createBarcodeConfigurationApi } from '../api/barcode-api'
import { assetBarcodeSupportDataApi } from '@/modules/organization/tenant-prefrences-api'

defineOptions({ name: 'BarcodeConfigurationDrawer' })

const { t, tc } = useI18n()

const localProcessing = ref(false)
const isDrawerOpen = ref(false)
const formData = reactive({ measurementUnit: 'inch' })
const assetBarcodeFields = ref([])

const unitOptions = [
  { text: t('inches'), value: 'inch' },
  { text: t('millimeters'), value: 'mm' },
]

const isMm = computed(() => formData.measurementUnit === 'mm')
// 6in ceiling expressed in the selected unit (6in = 152.4mm)
const dimensionRules = computed(() =>
  isMm.value
    ? 'required|nonzero|min_value:0|max_value:152.4'
    : 'required|nonzero|min_value:0|max_value:6'
)
const widthLabel = computed(() => (isMm.value ? t('label_width_mm') : t('label_width_inch')))
const heightLabel = computed(() => (isMm.value ? t('label_height_mm') : t('label_height_inch')))

function getAssetBarcodeFields() {
  assetBarcodeSupportDataApi().then((data) => {
    assetBarcodeFields.value = Object.freeze(data)
  })
}

function isCheckboxChecked(field) {
  if (field.customField) {
    return (formData.barcodeCustomfieldKeys || []).indexOf(field.key) >= 0
  }
  return (formData.barcodeMandatoryPropKeys || []).indexOf(field.key) >= 0
}

function handleQrCodeFieldChange(field, isChecked) {
  if (field.customField) {
    if (isChecked) {
      formData.barcodeCustomfieldKeys = [...(formData.barcodeCustomfieldKeys || []), field.key]
    } else {
      formData.barcodeCustomfieldKeys = (formData.barcodeCustomfieldKeys || []).filter(
        (key) => key !== field.key
      )
    }
  } else {
    if (isChecked) {
      formData.barcodeMandatoryPropKeys = [...(formData.barcodeMandatoryPropKeys || []), field.key]
    } else {
      formData.barcodeMandatoryPropKeys = (formData.barcodeMandatoryPropKeys || []).filter(
        (key) => key !== field.key
      )
    }
  }
}

function trigger() {
  setTimeout(() => {
    getBarcodeConfigurationApi().then((data) => {
      Object.assign(formData, data)
      // configs saved before mm support have no unit
      formData.measurementUnit = data.measurementUnit || 'inch'
    })
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleFormSubmit() {
  localProcessing.value = true
  return createBarcodeConfigurationApi(formData)
    .then(() => {
      cancelAction()
    })
    .finally(() => {
      localProcessing.value = false
    })
}

getAssetBarcodeFields()
</script>
