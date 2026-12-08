<template>
  <MDropdown v-if="imageString" ref="dropdownMenuRef" :disabled="disabled">
    <template v-slot:trigger>
      <!-- Icon trigger for the detail header, where a full-width barcode strip
           dwarfs the other round action buttons; the barcode itself moves into
           the menu. Everywhere else the image stays the trigger. -->
      <MTooltip v-if="iconTrigger">
        <template v-slot:trigger>
          <MButton
            variant="neutral-lighter"
            :shadow="false"
            shape="circle"
            :aria-label="t('barcode')"
          >
            <MIcon name="barcode" size="md" />
          </MButton>
        </template>
        {{ t('barcode') }}
      </MTooltip>
      <img v-else class="!mr-4 cursor-pointer" :alt="t('barcode')" :src="imageString" />
    </template>
    <template v-slot:menu>
      <MMenu class="action-menu p-1-5" :selectable="false">
        <MMenuItem v-if="iconTrigger" class="non-selectable barcode-preview">
          <img :alt="t('barcode')" :src="previewImageString" />
        </MMenuItem>
        <MMenuItem v-if="!asset.inReview">
          <BarcodePrintAction
            :barcodes="[barcode]"
            :module-name="moduleName"
            :resource-id="getAssetId(asset)"
            @trigger="hide"
          />
        </MMenuItem>
        <!-- <MMenuItem @click="handlePrintBarcode">
          <MIcon name="print" class="action-menu-icon" />
          <span class="ml-1 action-menu-text">
            {{ t('print_barcode') }}
          </span>
        </MMenuItem> -->
        <MMenuItem @click="copyBarcode">
          <MIcon name="copy" class="action-menu-icon" />
          <span class="ml-1 action-menu-text">
            {{ t('copy_upc_code') }}
          </span>
        </MMenuItem>
        <MMenuItem v-if="!hideUpdatableOptions">
          <ChangeBarcode
            :module-name="moduleName"
            :asset="asset"
            @submit="updateApi($event)"
            @refresh="emit('refresh')"
          />
        </MMenuItem>
        <MMenuItem v-if="!hideUpdatableOptions">
          <DeleteBarcode :handle-delete-barcode="handleDeleteBarcode" @trigger="hide" />
        </MMenuItem>
      </MMenu>
    </template>
  </MDropdown>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { generate, printBarcode } from '@/utils/barcode'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import BarcodePrintAction from '@/components/barcode/barcode-print-action.vue'
import DeleteBarcode from './delete-barcode.vue'
import ChangeBarcode from '../action-menu-items/change-barcode.vue'
import { useI18n } from '@/composables/useI18n'

// Component name
defineOptions({
  name: 'BarcodeRenderer',
})

// Default options for barcode generation
const defaultOptions = {
  height: 25,
  width: 1,
  displayValue: true,
  margin: 0,
  marginBottom: 0,
  fontSize: 12,
}

// Props
const props = defineProps({
  barcode: { type: String, required: true },
  moduleName: { type: String, required: true },
  asset: { type: Object, required: true },
  updateApi: { type: Function, default: undefined },
  hideUpdatableOptions: { type: Boolean, default: false },
  /** Round icon button instead of the inline barcode image, with the barcode
      rendered at the top of the menu instead. */
  iconTrigger: { type: Boolean, default: false },
  options: {
    type: Object,
    default() {
      return {}
    },
  },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['refresh'])

// Composables
const { t } = useI18n()

// Template refs
const dropdownMenuRef = ref(null)

// Reactive data
const imageString = ref(undefined)
// Rendered larger than the inline trigger: in the menu it is the subject of the
// popover, not a button, and the small strip is unreadable at that size.
const previewImageString = ref(undefined)

// Methods
const generateImageString = () => {
  imageString.value = generate(props.barcode, {
    ...defaultOptions,
    ...(props.options || {}),
  })
  previewImageString.value = props.iconTrigger
    ? generate(props.barcode, { ...defaultOptions, height: 48, width: 1.8, fontSize: 14 })
    : undefined
}

const copyBarcode = () => {
  copyToClipboard(props.barcode)
  hide()
}

const handleDeleteBarcode = () => {
  return props.updateApi({ barCode: '' }).then(() => emit('refresh'))
}

const handlePrintBarcode = () => {
  printBarcode([props.barcode])
  hide()
}

const hide = () => {
  dropdownMenuRef.value?.hide()
}

const getAssetId = (asset) => {
  return String(asset.id).indexOf(':') >= 0 ? +String(asset.id).split(':')[0] : asset.id
}

// Watch for barcode changes
watch(
  () => props.barcode,
  () => {
    generateImageString()
  },
  { immediate: true }
)
</script>

<style scoped>
/* The barcode is the popover's subject, so it reads as a panel above the
   actions rather than as another clickable row. */
.barcode-preview {
  cursor: default;
  padding: 8px 12px !important;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--border-color);
  background: var(--grid-header-hover-bg);
  border-radius: 4px;
  text-align: center;
}
.barcode-preview:hover {
  background: var(--grid-header-hover-bg) !important;
}
.barcode-preview img {
  display: block;
  margin: 0 auto;
  max-width: 100%;
}
</style>
