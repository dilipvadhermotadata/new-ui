<template>
  <div v-if="qrimg && tenantPrefrences.qrCodeSupport" class="p-2 px-0">
    <img :src="qrimg" style="border: 1px solid white" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { generateQrCodeForAssetUsingQrData } from '@/utils/qrcode'
import { generateQrCodeApi } from '../asset-api'
import constants from '@/constants'
import { usePreferenceComputed } from '@/state/preference'

// Define props
const props = defineProps({
  assetId: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

// Reactive state
const qrimg = ref(null)

const { tenantPrefrences } = usePreferenceComputed()

// Display QR code logic
const displayQR = async () => {
  if (!tenantPrefrences.value.qrCodeSupport) {
    return
  }
  if (props.moduleName !== constants.ASSET_CONSUMABLE) {
    try {
      const { qrMap } = await generateQrCodeApi(props.moduleName, [props.assetId])
      const qrcodeStr = await generateQrCodeForAssetUsingQrData(qrMap[0])
      qrimg.value = qrcodeStr
    } catch (error) {
      console.error('Error generating QR code:', error)
    }
  }
}

// Watch for changes in tenantPrefrences.qrMap
watch(() => tenantPrefrences.value.qrMap, displayQR)

// Run on component mount
onMounted(displayQR)
</script>
