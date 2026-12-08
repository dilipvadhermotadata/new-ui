<template>
  <FlotoAnchorLink :aria-label="t('disable')" class="!flex items-center" @click="triggerAction">
    <MIcon name="toggle-off" class="mr-2" />
    <span class="ml-1 action-menu-text">{{ t('disable') }}</span>
    <FlotoConfirmModal
      v-model="showModal"
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <div class="flex w-full justify-center">
          <MIcon name="toggle-off" class="text-primary" size="2x" />
        </div>
      </template>
      <template #message>
        <span>
          {{ t('confirm_disable_item', { item: t('form_rule', 2) }) }}
        </span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FormRuleDisable' })

const props = defineProps({
  handleDisableItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t } = useI18n()
const showModal = ref(false)
const processing = ref(false)

const handleConfirmAction = () => {
  if (props.handleDisableItems) {
    processing.value = true
    props
      .handleDisableItems()
      .then(() => {
        showModal.value = false
        // Emit done AFTER the API resolves so the parent's refreshList
        // fetches the post-mutation state. Emitting before raced with the
        // PATCH and could leave stale enabled flags until a page refresh.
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
