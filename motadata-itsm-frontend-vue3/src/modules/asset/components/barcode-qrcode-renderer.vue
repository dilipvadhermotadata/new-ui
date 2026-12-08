<template>
  <MPopover
    destroy-tooltip-on-hide
    placement="bottomRight"
    :overlay-style="{ width: 'auto' }"
    :open="isOpen"
    @openChange="handleOpen"
  >
    <template #trigger="{ show, hide, toggle }">
      <slot name="trigger" :show="show" :hide="hide" :toggle="toggle">
        <MButton
          variant="neutral-lighter"
          class="text-neutral !mr-2"
          :shadow="false"
          shape="circle"
          @click="toggle"
        >
          <a>
            <MIcon name="qrcode" size="md" />
          </a>
        </MButton>
      </slot>
    </template>
    <template #content>
      <div v-if="asset.barCode">
        <h6>{{ t('barcode') }} {{ ': ' }}</h6>
        <BarcodeRenderer
          :key="asset.barCode"
          class="items-center"
          :barcode="asset.barCode"
          hide-updatable-options
          :module-name="moduleName"
          :asset="asset"
        />
      </div>
      <div v-if="tenantPrefrences.qrCodeSupport">
        <h6 class="!my-3">{{ t('qrcode') }} {{ ': ' }}</h6>
        <QrCode class="!mt-3" :asset-id="getAssetId(asset)" :module-name="moduleName" />
      </div>
      <div v-if="!asset.barCode && !tenantPrefrences.qrCodeSupport">
        <FlotoNoData size="small" />
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, defineAsyncComponent } from 'vue'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'

// Both render only inside the popover, and only when the asset has a barcode / QR
// enabled. Deferring them keeps jsbarcode+bwip-js (~184KB) and qrcode-svg out of
// the eager graph — this component sits in asset list rows and selection lists.
const BarcodeRenderer = defineAsyncComponent(() => import('./barcode/barcode-renderer.vue'))
const QrCode = defineAsyncComponent(() => import('./qr-code.vue'))

defineOptions({ name: 'BarcodeQrcodeRenderer' })

const props = defineProps({
  asset: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

// Get tenant preferences
const { tenantPrefrences } = usePreferenceComputed()
const isOpen = ref(false)
const { t } = useI18n()

const handleOpen = (open) => {
  isOpen.value = open
}

// Relation-backed rows carry a combined id (`15:asset_hardware`); the qrcode API
// rejects that form.
const getAssetId = (asset) => {
  return String(asset.id).indexOf(':') >= 0 ? +String(asset.id).split(':')[0] : asset.id
}
</script>
