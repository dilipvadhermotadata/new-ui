<template>
  <FlotoAnchorLink :aria-label="`${t('print_barcode')}`" @click="trigger">
    <slot name="trigger">
      <MIcon name="print" class="action-menu-icon" />
      <span class="ml-1 action-menu-text">
        {{ t('print_barcode') }}
      </span>
    </slot>
  </FlotoAnchorLink>
</template>

<script setup>
import { gotToPrint } from '@utils/barcode'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'BarcodePrintAction',
})

// Props
const props = defineProps({
  barcodes: {
    type: Array,
    default() {
      return []
    },
  },
  resourceId: {
    type: Number,
    required: true,
  },
  moduleName: {
    type: String,
    required: true,
  },
})

// Emits
const emit = defineEmits(['trigger'])

// Composables
const { t, tc } = useI18n()

// Methods
const trigger = () => {
  setTimeout(() => {
    // this.isDrawerOpen = true
    emit('trigger')
    handleGotToPrint()
  }, 400)
}

const handleGotToPrint = () => {
  gotToPrint({ assetIds: [props.resourceId], moduleName: props.moduleName })
}
</script>
