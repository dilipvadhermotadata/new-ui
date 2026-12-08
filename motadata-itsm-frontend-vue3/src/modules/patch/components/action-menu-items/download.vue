<template>
  <FlotoAnchorLink :aria-label="tc('download_to_file_server')" @click="triggerAction">
    <MIcon name="download" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ tc('download_to_file_server') }}
    </span>
    <FlotoConfirmModal
      :open="isModalOpen"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="isModalOpen = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="download" class="text-primary w-full" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_download', {
            resource: resourceIds.length > 1 ? tc(moduleName, 2) : tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { downloadPatchApi } from '../../patch-api'

defineOptions({ name: 'Download' })

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  resourceIds: {
    type: Array,
    default: () => [],
  },
})

// Emits
const emit = defineEmits(['done', 'trigger'])

// Composables
const { t, tc } = useI18n()

// State
const isModalOpen = ref(false)
const processing = ref(false)

// Methods
const handleConfirmAction = () => {
  processing.value = true
  downloadPatchApi(props.moduleName, { objectIds: props.resourceIds })
    .then(() => emit('done'))
    .finally(() => {
      processing.value = false
      isModalOpen.value = false
    })
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    isModalOpen.value = true
  }, 400)
}
</script>
