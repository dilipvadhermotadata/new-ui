<template>
  <FlotoAnchorLink :aria-label="t('block')" @click="triggerAction">
    <MIcon name="check-circle" class="text-primary mr-2" />
    <span class="ml-1 action-menu-text"> {{ t('block') }} </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="check-circle" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_block_item', {
            resource: tc(type, 2),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Block' })

const props = defineProps({
  type: { type: String, required: true },
  bulkBlockItems: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger', 'done'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.bulkBlockItems) {
    processing.value = true
    props
      .bulkBlockItems()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hidden
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
