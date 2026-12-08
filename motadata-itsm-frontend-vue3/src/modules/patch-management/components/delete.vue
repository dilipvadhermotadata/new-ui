<template>
  <FlotoAnchorLink :aria-label="t('remove')" @click="triggerAction">
    <MIcon name="trash-alt" class="text-secondary-red" />
    <span class="ml-1 action-menu-text"> {{ t('remove') }} </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        <span>
          {{
            t('confirm_remove_item', {
              item: tc('endpoint', 2),
            })
          }}
          <br />
          <br />
          <span v-if="showNote" class="my-2">
            <strong>{{ `${tc('remove_computer_from_endpoint_scope')}` }}</strong>
          </span>
        </span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Delete' })

const props = defineProps({
  bulkDeleteItems: { type: Function, default: undefined },
  showNote: { type: Boolean, default: false },
})

const emit = defineEmits(['done', 'trigger'])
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
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
