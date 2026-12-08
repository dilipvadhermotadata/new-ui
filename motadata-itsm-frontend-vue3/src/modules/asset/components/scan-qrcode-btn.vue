<template>
  <MPopover
    destroy-tooltip-on-hide
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    @show="handleOpen"
  >
    <template #trigger>
      <MButton
        variant="neutral-lighter"
        class="text-neutral"
        :shadow="false"
        shape="circle"
        :aria-label="t('scan_qrcode')"
      >
        <MTooltip>
          <template #trigger>
            <a>
              <MIcon name="qrcode" size="md" />
            </a>
          </template>
          {{ t('scan_qrcode') }}
        </MTooltip>
      </MButton>
    </template>
    <template #content>
      <h6>{{ t('scan_qrcode') }}</h6>
      <FlotoForm @submit="handleFormSubmit">
        <FlotoFormItem v-model="qrcode" :label="`${t('qrcode')}`" rules="required">
          <MInput
            v-model="qrcode"
            type="textarea"
            :rows="6"
            :placeholder="`${t('qrcode')}`"
            auto-focus
          />
        </FlotoFormItem>
        <template v-slot:submit>
          <div class="text-right">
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
import { scanQrCodeApi } from '../asset-api'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({
  name: 'ScanQrcodeBtn',
})

defineProps({
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['submit'])

const { t } = useI18n()
const { errorNotification } = useNotifications()

const qrcode = ref('')

const handleOpen = () => {
  qrcode.value = ''
}

const handleFormSubmit = () => {
  scanQrCodeApi(qrcode.value.split('\n')[0])
    .then((data) => {
      if (data.item) {
        emit('submit', data.item)
        qrcode.value = '' // Reset after successful scan
      } else {
        errorNotification({
          message: t('no_data_message'),
          description: t('no_asset_found_qrcode'),
        })
        emit('submit', undefined)
      }
    })
    .catch(() => {
      errorNotification({
        message: t('error'),
        description: t('no_asset_found_qrcode'),
      })
      emit('submit', undefined)
    })
}
</script>
