<template>
  <FlotoAnchorLink
    :aria-label="
      t('convert_user', {
        resource: type === 'requester' ? tc('technician') : tc('requester'),
      })
    "
    @click="triggerAction"
  >
    <MIcon name="user" class="text-primary mr-2" />
    <span class="ml-1 action-menu-text">
      {{
        t('convert_user', {
          resource: type === 'requester' ? tc('technician') : tc('requester'),
        })
      }}
    </span>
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
        <span v-if="type === 'requester'">
          {{ t('confirm_bulk_convert_requester') }}
        </span>
        <span v-else>
          {{ t('confirm_bulk_convert_technician') }}
        </span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ConvertUser' })

const props = defineProps({
  type: { type: String, required: true },
  bulkConvertUsers: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger', 'done'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.bulkConvertUsers) {
    processing.value = true
    props
      .bulkConvertUsers()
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
