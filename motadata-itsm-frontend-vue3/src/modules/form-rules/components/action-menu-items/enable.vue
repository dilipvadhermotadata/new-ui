<template>
  <FlotoAnchorLink :aria-label="t('enable')" class="!flex items-center" @click="triggerAction">
    <MIcon name="toggle-on" class="mr-2" />
    <span class="ml-1 action-menu-text">{{ t('enable') }}</span>
    <FlotoConfirmModal
      v-model="showModal"
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <div class="flex w-full justify-center">
          <MIcon name="toggle-on" class="text-primary" size="2x" />
        </div>
      </template>
      <template #message>
        <span>
          {{ t('confirm_enable_item', { item: t('form_rule', 2) }) }}
        </span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FormRuleEnable' })

const props = defineProps({
  handleEnableItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t } = useI18n()
const showModal = ref(false)
const processing = ref(false)

const handleConfirmAction = () => {
  if (props.handleEnableItems) {
    processing.value = true
    props
      .handleEnableItems()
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
