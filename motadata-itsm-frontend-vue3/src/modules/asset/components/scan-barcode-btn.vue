<template>
  <MPopover
    destroy-tooltip-on-hide
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    overlay-class-name="form-overlay"
  >
    <template #trigger>
      <MButton
        variant="neutral-lighter"
        class="text-neutral"
        :shadow="false"
        shape="circle"
        :aria-label="t('scan_barcode')"
      >
        <MTooltip>
          <template #trigger>
            <a>
              <MIcon name="barcode-scan" size="md" />
            </a>
          </template>
          {{ t('scan_barcode') }}
        </MTooltip>
      </MButton>
    </template>
    <template #content>
      <h6>{{ t('scan_barcode') }}</h6>
      <FlotoForm @submit="handleFormSubmit">
        <FlotoFormItem v-model="barcode" :label="`${t('barcode')}`" rules="required">
          <MInput v-model="barcode" auto-focus :placeholder="`${t('barcode')}`" />
        </FlotoFormItem>
        <template v-slot:submit>
          <div class="flex justify-end">
            <MButton type="submit">
              {{ t('scan') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref } from 'vue'
import { scanBarcodeApi } from '../asset-api'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({
  name: 'ScanBarcodeBtn',
})

defineProps({
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['submit'])

const { t } = useI18n()
const { errorNotification } = useNotifications()

const barcode = ref('')

const handleFormSubmit = () => {
  scanBarcodeApi(barcode.value)
    .then((data) => {
      if (data.item) {
        emit('submit', data.item)
        barcode.value = '' // Reset after successful scan
      } else {
        errorNotification({
          message: t('no_data_message'),
          description: t('no_asset_found_barcode', {
            barcode: barcode.value,
          }),
        })
        emit('submit', undefined)
      }
    })
    .catch(() => {
      errorNotification({
        message: t('error'),
        description: t('no_asset_found_barcode'),
      })
      emit('submit', undefined)
    })
}
</script>
