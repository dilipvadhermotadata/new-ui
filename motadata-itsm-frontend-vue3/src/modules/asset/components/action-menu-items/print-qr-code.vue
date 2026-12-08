<template>
  <FlotoAnchorLink :aria-label="`${t('print_qrcode')}`" @click="generateQrCode">
    <MIcon name="qrcode" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('print_qrcode') }}
    </span>
  </FlotoAnchorLink>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateQrCodeForAssetUsingQrData, generatePdf } from '@utils/qrcode'
import { generateQrCodeApi } from '../../asset-api'

defineOptions({ name: 'PrintQrCode' })

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

function generateQrCode() {
  generateQrCodeApi(props.moduleName, [props.resourceId]).then(({ qrMap }) => {
    generateQrCodeForAssetUsingQrData(qrMap[0]).then((qrcodeStr) => {
      generatePdf([qrcodeStr], `${props.resource.name}-qrcode.pdf`)
    })
    emit('done')
    emit('trigger')
  })
}
</script>
