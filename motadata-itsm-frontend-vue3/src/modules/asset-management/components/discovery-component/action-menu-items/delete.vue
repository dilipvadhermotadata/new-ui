<template>
  <FlotoAnchorLink :aria-label="t('delete')" @click="triggerAction">
    <MIcon name="trash-alt" class="action-menu-icon" size="lg" />
    <span class="mx-1 action-menu-text">
      {{ t('delete') }}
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
          t('confirm_delete_item', {
            item: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref } from 'vue'

defineOptions({
  name: 'DeleteAction',
})

const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  handleDeleteItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

const handleConfirmAction = () => {
  emit('done')
  if (props.handleDeleteItems) {
    processing.value = true
    props
      .handleDeleteItems()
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

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
