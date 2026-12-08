<template>
  <a @click="trigger">
    <slot>
      <MButton variant="default" size="small" class="mr-2">
        {{ __t('reprint_barcode') }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawerRef"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleReprintBarcode"
    >
      <template #header> {{ __t('reprint_barcode') }} </template>
      <MRow :gutter="0">
        <MCol :lg="12" :sm="12" auto-size class="px-2">
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                v-model="defaultData.autoGenerationStrategy"
                disabled
                :label="__t('auto_generation_strategy')"
              />
            </MCol>
            <MCol :size="6">
              <FlotoFormItem v-model="defaultData.prefix" disabled :label="t('prefix')" />
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                v-model="defaultData.startedFrom"
                disabled
                :label="__t('started_from')"
              />
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                v-model="defaultData.currentValue"
                disabled
                :label="t('current_value')"
              />
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                v-model="localFormData.printFrom"
                :rules="validationRulesForPrintFrom"
                :label="__t('print_barcode_from')"
              />
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                v-model="localFormData.printTo"
                :rules="validationRulesForPrintTo"
                :label="__t('print_barcode_to')"
              />
            </MCol>
          </MRow>
        </MCol>
      </MRow>
      <template #actions="{ submit, hide, processing }">
        <MButton :loading="processing" @click="submit">
          {{ t('download') }}
        </MButton>
        <MButton variant="default" class="ml-2" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'

import { useI18n } from '@/composables/useI18n'
import { gotToPrint } from '@/utils/barcode'
import { downloadReprintApi } from '../api/barcode-api'

defineOptions({ name: 'ReprintBarcode' })

const props = defineProps({
  defaultData: { type: Object, required: true },
})

const { t, __t } = useI18n()

const isDrawerOpen = ref(false)
const localFormData = reactive({})

const validationRulesForPrintFrom = computed(() => ({
  min_value: localFormData.startedFrom,
  max_value: localFormData.currentValue,
}))

const validationRulesForPrintTo = computed(() => ({
  max_value: localFormData.currentValue,
  min_value: localFormData.printFrom,
}))

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  Object.assign(localFormData, CloneDeep(props.defaultData))
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleReprintBarcode() {
  return downloadReprintApi(localFormData).then((response) => {
    gotToPrint({ barcodes: response.barcodeData })
    isDrawerOpen.value = false
  })
}
</script>
