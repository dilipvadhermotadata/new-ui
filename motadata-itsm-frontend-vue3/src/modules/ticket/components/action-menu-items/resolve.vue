<template>
  <FlotoConfirmModal
    :open="showConfirmModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="showConfirmModal = false"
    @confirm="handleConfirmAction"
  >
    <template #icon>
      <MIcon name="check-circle" class="w-full text-primary" size="2x" />
    </template>
    <template #message>
      {{
        t('confirm_resolve', {
          resource: t(moduleName),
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
  name: 'Resolve',
})

const { t } = useI18n()

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  handleResolveRequests: { type: Function, default: undefined },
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
const pendingResolveNote = ref(false)
const resolveNoteData = ref(null)

// Computed - Check if statusId field requires note for resolved status
const shouldRequireNote = computed(() => {
  const noteRequiredFields = customRules.getFields(props.moduleName) || []

  // Check if statusId is in the required note fields
  if (!noteRequiredFields.includes('statusId')) {
    return false
  }

  // Get resolved status ID
  const findStatus = status[`${props.moduleName}FindStatus`]
  if (!findStatus || !findStatus.value) {
    return false
  }

  const resolvedStatus = findStatus.value('resolved')
  if (!resolvedStatus) {
    return false
  }

  // Use the helper function to properly check qualified fields
  const qualifiedRequiredNoteFields = CloneDeep(
    customRules.getQualifiedFields(props.moduleName) || {}
  )

  const change = { statusId: resolvedStatus.id }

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
  resolveNoteData.value = null
  pendingResolveNote.value = false
  emit('trigger')
  setTimeout(() => {
    showConfirmModal.value = true
  }, 400)
}

const handleConfirmAction = async () => {
  // Check if note rule is violated
  if (shouldRequireNote.value && !resolveNoteData.value) {
    showConfirmModal.value = false
    // Open note drawer when note rule is violated
    pendingResolveNote.value = true
    setTimeout(() => {
      noteDrawer.value?.openForm()
    }, 300)
    return
  }

  // If note is already stored or not required, proceed with resolve
  executeResolve()
}

const handleNoteAdded = async (noteData) => {
  if (!pendingResolveNote.value) {
    return
  }

  // Store note data locally for resolve API payload
  resolveNoteData.value = noteData

  // Close note drawer
  pendingResolveNote.value = false
  noteDrawer.value?.closeForm()

  // Proceed with resolve after note is added
  executeResolve()
}

const executeResolve = async () => {
  if (processing.value) {
    return
  }

  processing.value = true
  try {
    if (props.handleResolveRequests) {
      // Pass note data if available
      const resolveData = resolveNoteData.value || {}
      await props.handleResolveRequests(resolveData)
    }
    emit('done', resolveNoteData.value)

    // Reset state
    resolveNoteData.value = null
    pendingResolveNote.value = false
    showConfirmModal.value = false
  } catch {
    resolveNoteData.value = null
    pendingResolveNote.value = false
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
