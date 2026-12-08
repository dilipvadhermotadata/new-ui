<template>
  <FlotoConfirmModal
    :open="showConfirmModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="showConfirmModal = false"
    @confirm="handleConfirmAction"
  >
    <template #icon>
      <MIcon name="times-circle" class="w-full text-primary" size="2x" />
    </template>
    <template #message>
      {{
        t('confirm_close', {
          resource: t(moduleName, selectedItemIds.length),
        })
      }}
    </template>
  </FlotoConfirmModal>

  <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import NoteRules from '@/components/note-rules/note-rules.vue'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import { handleCheckRequiredNoteQualified } from '../../helpers/check-required-note-field'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({
  name: 'Close',
})

const { t } = useI18n()

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  selectedItemIds: { type: Array, required: true },
  handleCloseRequests: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['trigger', 'done'])

// Stores
const customRules = useCustomRulesComputed()
const status = useStatusComputed()

// Data
const showConfirmModal = ref(false)
const processing = ref(false)
const noteDrawer = ref(null)
const pendingCloseNote = ref(false)
const closeNoteData = ref(null)

// Computed - Check if statusId field requires note for closed status
const shouldRequireNote = computed(() => {
  const noteRequiredFields = customRules.getFields(props.moduleName) || []

  // Check if statusId is in the required note fields
  if (!noteRequiredFields.includes('statusId')) {
    return false
  }

  // Get closed status ID
  const findStatus = status[`${props.moduleName}FindStatus`]
  if (!findStatus || !findStatus.value) {
    return false
  }

  const closedStatus = findStatus.value('closed')
  if (!closedStatus) {
    return false
  }

  // Use the helper function to properly check qualified fields
  const qualifiedRequiredNoteFields = CloneDeep(
    customRules.getQualifiedFields(props.moduleName) || {}
  )

  const change = { statusId: closedStatus.id }

  return handleCheckRequiredNoteQualified(
    change,
    noteRequiredFields,
    qualifiedRequiredNoteFields,
    props.moduleName
  )
})

// Methods
const triggerAction = () => {
  // Reset state before showing modal
  closeNoteData.value = null
  pendingCloseNote.value = false
  emit('trigger')
  setTimeout(() => {
    showConfirmModal.value = true
  }, 400)
}

const handleConfirmAction = async () => {
  // Check if note rule is violated
  if (shouldRequireNote.value && !closeNoteData.value) {
    showConfirmModal.value = false
    // Open note drawer when note rule is violated
    pendingCloseNote.value = true
    setTimeout(() => {
      noteDrawer.value?.openForm()
    }, 300)
    return
  }

  // If note is already stored or not required, proceed with close
  executeClose()
}

const handleNoteAdded = async (noteData) => {
  if (!pendingCloseNote.value) {
    return
  }

  // Store note data locally for close API payload
  closeNoteData.value = noteData

  // Close note drawer
  pendingCloseNote.value = false
  noteDrawer.value?.closeForm()

  // Proceed with close after note is added
  executeClose()
}

const executeClose = async () => {
  if (processing.value) {
    return
  }

  processing.value = true
  try {
    if (props.handleCloseRequests) {
      // Pass note data if available
      const closeData = closeNoteData.value || {}
      await props.handleCloseRequests(closeData)
    }
    emit('done', closeNoteData.value)

    // Reset state
    closeNoteData.value = null
    pendingCloseNote.value = false
    showConfirmModal.value = false
  } catch {
    closeNoteData.value = null
    pendingCloseNote.value = false
  } finally {
    setTimeout(() => {
      processing.value = false
    }, 400)
  }
}

// Expose programmatic API so parents can open the drawer
defineExpose({
  open: () => {
    showConfirmModal.value = true
  },
})
</script>
