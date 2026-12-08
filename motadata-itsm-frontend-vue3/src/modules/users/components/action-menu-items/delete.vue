<template>
  <FlotoAnchorLink :aria-label="t('archive')" @click="triggerAction">
    <MIcon name="trash-alt" class="text-secondary-red mr-2" />
    <span class="ml-1 action-menu-text"> {{ t('archive') }} </span>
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
          t('confirm_archive_item', {
            item: tc(type, 2),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Delete' })

const props = defineProps({
  type: { type: String, required: true },
  bulkDeleteItems: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger', 'done'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.bulkDeleteItems) {
    processing.value = true
    props
      .bulkDeleteItems()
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
