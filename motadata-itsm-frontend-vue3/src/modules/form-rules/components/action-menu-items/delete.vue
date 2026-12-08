<template>
  <FlotoAnchorLink :aria-label="t('remove')" class="!flex items-center" @click="triggerAction">
    <MIcon name="trash-alt" class="text-secondary-red mr-2" />
    <span class="ml-1 action-menu-text">{{ t('remove') }}</span>
    <FlotoConfirmModal
      v-model="showModal"
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        <span>
          {{ t('confirm_remove_item', { item: t('form_rule', 2) }) }}
        </span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FormRuleDelete' })

const props = defineProps({
  handleDeleteItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t } = useI18n()
const showModal = ref(false)
const processing = ref(false)

const handleConfirmAction = () => {
  if (props.handleDeleteItems) {
    processing.value = true
    props
      .handleDeleteItems()
      .then(() => {
        showModal.value = false
        // Emit done AFTER the API resolves so the parent's refreshList
        // fetches the post-mutation state.
        emit('done')
      })
      .finally(() => (processing.value = false))
  } else {
    emit('done')
    showModal.value = false
  }
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
