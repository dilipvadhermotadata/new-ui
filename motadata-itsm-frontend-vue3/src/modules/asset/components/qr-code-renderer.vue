<template>
  <MDropdown v-if="qrImage" ref="dropdownMenuRef" :disabled="disabled">
    <template v-slot:trigger>
      <MTooltip>
        <template v-slot:trigger>
          <MButton
            variant="neutral-lighter"
            :shadow="false"
            shape="circle"
            :aria-label="t('qrcode')"
          >
            <MIcon name="qr-code" size="md" />
          </MButton>
        </template>
        {{ t('qrcode') }}
      </MTooltip>
    </template>
    <template v-slot:menu>
      <MMenu class="action-menu p-1-5" :selectable="false">
        <MMenuItem class="non-selectable qr-preview">
          <img :alt="t('qrcode')" :src="qrImage" />
        </MMenuItem>
        <MMenuItem>
          <PrintQrCode
            :module-name="moduleName"
            :resource-id="assetId"
            :resource="asset"
            @trigger="hide"
          />
        </MMenuItem>
      </MMenu>
    </template>
  </MDropdown>
</template>

<script setup>
import { ref, watch } from 'vue'
import { generateQrCodeForAssetUsingQrData } from '@/utils/qrcode'
import { generateQrCodeApi } from '../asset-api'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import PrintQrCode from './action-menu-items/print-qr-code.vue'

// Header counterpart of barcode-renderer.vue: a round icon button whose menu
// shows the QR itself. Replaces the QR block the legacy sidebar rendered inline.
defineOptions({ name: 'QrCodeRenderer' })

const props = defineProps({
  asset: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const { t } = useI18n()
const { tenantPrefrences } = usePreferenceComputed()

const dropdownMenuRef = ref(null)
const qrImage = ref(null)
// Composite ids arrive as "<id>:<something>" from the relation lists.
const assetId = ref(null)

const hide = () => dropdownMenuRef.value?.hide()

async function generateQrImage() {
  qrImage.value = null
  const id = props.asset?.id
  if (!id || !tenantPrefrences.value.qrCodeSupport) return
  if (props.moduleName === constants.ASSET_CONSUMABLE) return
  assetId.value = String(id).indexOf(':') >= 0 ? +String(id).split(':')[0] : id
  try {
    const { qrMap } = await generateQrCodeApi(props.moduleName, [assetId.value])
    qrImage.value = await generateQrCodeForAssetUsingQrData(qrMap[0])
  } catch (error) {
    console.error('Error generating QR code:', error)
  }
}

watch([() => props.asset?.id, () => tenantPrefrences.value.qrCodeSupport], generateQrImage, {
  immediate: true,
})
</script>

<style scoped>
/* The QR is the menu's subject, not another clickable row. */
.qr-preview {
  cursor: default;
  padding: 8px 12px !important;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--border-color);
  text-align: center;
}
.qr-preview:hover {
  background: transparent !important;
}
.qr-preview img {
  display: block;
  width: 140px;
  height: 140px;
  margin: 0 auto;
}
</style>
