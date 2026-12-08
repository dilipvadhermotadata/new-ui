<template>
  <FlotoContentLoader :loading="loading">
    <div v-if="qrcodeChunk.length" id="printableArea" class="flex flex-1 flex-col">
      <div
        v-for="(qrcodes, index) in qrcodeChunk"
        :key="index"
        class="flex items-start"
        :style="{ marginBottom: `${qrTemplate.gapBetweenLabels}mm` }"
      >
        <div
          v-for="(qrcode, i) in qrcodes"
          :key="i"
          class="cursor-pointer"
          :style="{ marginRight: `${qrTemplate.gapBetweenLabels}mm` }"
        >
          <QRCodeLabelPrint
            :key="i"
            :qr-attributes="qrcode"
            :width="qrTemplate.labelWidth"
            :height="qrTemplate.labelHeight"
            @qrcode-image-loaded="handleQrcodeImageLoaded"
          />
        </div>
      </div>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { printElement } from '@utils/print'
// import { generateQrCodeForAssetUsingQrData } from '@utils/qrcode'
import QRCodeLabelPrint from '@components/qr-code-label-print.vue'
import { generateQrCodeApi } from '@src/modules/asset/asset-api'
import Chunk from 'lodash/chunk'
import { ref, watch, onMounted } from 'vue'

defineOptions({
  name: 'PrintQrcode',
})

const loading = ref(true)
const qrcodeDetails = ref([])
const qrcodeChunk = ref([])
const qrTemplate = ref({})
const loadedImages = ref(0)
const totalImages = ref(0)
const isPrintDialogOpened = ref(false)

const handleQrcodeImageLoaded = () => {
  loadedImages.value++
  if (loadedImages.value === totalImages.value && !isPrintDialogOpened.value) {
    isPrintDialogOpened.value = true
    setTimeout(() => {
      printElement(document.getElementById('printableArea'), false, window)
    }, 500)
  }
}

const init = () => {
  const urlParams = new URLSearchParams(window.location.search)
  const assetIds = urlParams.get('assetIds')
  const moduleName = urlParams.get('moduleName')
  const templateId = urlParams.get('templateId')

  if (assetIds) {
    try {
      const ids = JSON.parse(assetIds)
      generateQrCodeApi(moduleName, ids, templateId).then((data) => {
        if (data) {
          const { qrTemplate: template, qrAttributes } = data
          qrTemplate.value = template
          totalImages.value = qrAttributes.length
          qrcodeChunk.value = Chunk(qrAttributes, template.noOfLabelsPerRow || 2)
          loading.value = false
        }
      })
    } catch (e) {
      loading.value = false
    }
  } else {
    loading.value = false
  }
}

onMounted(() => {
  init()
})
</script>
