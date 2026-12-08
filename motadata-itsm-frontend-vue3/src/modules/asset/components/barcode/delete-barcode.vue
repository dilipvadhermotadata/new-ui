<template>
  <!-- Destructive, so it reads as such in the menu rather than sitting flush
       with Print / Copy / Setting. -->
  <FlotoAnchorLink :aria-label="t('remove_barcode')" @click="triggerAction">
    <MIcon name="trash-alt" class="action-menu-icon remove-barcode-danger" />
    <span class="ml-1 action-menu-text remove-barcode-danger">
      {{ t('remove_barcode') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_remove_item', {
            item: t('barcode'),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

// Component name
defineOptions({
  name: 'DeleteBarcode',
})

// Props
const props = defineProps({
  handleDeleteBarcode: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['done', 'trigger'])

// Composables
const { t } = useI18n()

// Reactive data
const showModal = ref(false)
const processing = ref(false)

// Methods
const handleConfirmAction = () => {
  emit('done')
  if (props.handleDeleteBarcode) {
    processing.value = true
    props
      .handleDeleteBarcode()
      .then(() => {
        showModal.value = false
      })
      .finally(() => (processing.value = false))
  } else {
    showModal.value = false
  }
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>

<style scoped>
/* `text-secondary-red` is only a comment in general.less, not a real utility —
   the menu-item's own colour wins without an explicit rule. */
.remove-barcode-danger {
  color: var(--secondary-red) !important;
}
</style>
