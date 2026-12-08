<template>
  <div>
    <FlotoConfirmModal
      v-if="selectedUser"
      :open="showConfirmModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showConfirmModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="user-plus" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_assign', {
            resource: t(moduleName, selectedItemIds.length),
            user: selectedUser.name,
          })
        }}
      </template>
    </FlotoConfirmModal>

    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import NoteRules from '@/components/note-rules/note-rules.vue'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({
  name: 'Assign',
})

const { t } = useI18n()

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  selectedItemIds: { type: Array, required: true },
  handleAssignRequests: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['trigger', 'done'])

// Stores
const customRules = useCustomRulesComputed()

// Data
const showConfirmModal = ref(false)
const processing = ref(false)
const noteDrawer = ref(null)
const pendingAssignNote = ref(false)
const assignNoteData = ref(null)
const selectedUser = ref(null)

// Computed - Check if technicianId field requires note
const shouldRequireNote = computed(() => {
  const noteRequiredFields = customRules.getFields(props.moduleName) || []
  const qualifiedRequiredNoteFields = CloneDeep(
    customRules.getQualifiedFields(props.moduleName) || {}
  )

  // Check if technicianId is in the required note fields
  if (!noteRequiredFields.includes('technicianId')) {
    return false
  }

  // Check qualified fields if they exist
  if (
    selectedUser.value &&
    qualifiedRequiredNoteFields.technicianId &&
    qualifiedRequiredNoteFields.technicianId.length
  ) {
    // Check if selected user ID is in qualified fields
    return qualifiedRequiredNoteFields.technicianId.includes(String(selectedUser.value.id))
  }

  return true
})

// Methods
const triggerAction = (user) => {
  selectedUser.value = user
  emit('trigger')
  setTimeout(() => {
    showConfirmModal.value = true
  }, 400)
}

const handleConfirmAction = async () => {
  showConfirmModal.value = false

  // Check if note rule is violated
  if (shouldRequireNote.value && !assignNoteData.value) {
    // Open note drawer when note rule is violated
    pendingAssignNote.value = true
    setTimeout(() => {
      noteDrawer.value?.openForm()
    }, 300)
    return
  }

  // If note is already stored or not required, proceed with assign
  executeAssign()
}

const handleNoteAdded = async (noteData) => {
  if (!pendingAssignNote.value) {
    return
  }

  // Store note data locally for assign API payload
  assignNoteData.value = noteData

  // Close note drawer
  pendingAssignNote.value = false
  noteDrawer.value?.closeForm()

  // Proceed with assign after note is added
  executeAssign()
}

const executeAssign = async () => {
  if (processing.value) {
    return
  }

  processing.value = true
  try {
    if (props.handleAssignRequests && selectedUser.value) {
      // Pass note data if available along with user ID
      const assignData = assignNoteData.value || {}
      await props.handleAssignRequests(selectedUser.value.id, assignData)
    }
    emit('done', assignNoteData.value)

    // Reset state
    assignNoteData.value = null
    pendingAssignNote.value = false
    selectedUser.value = null
    showConfirmModal.value = false
  } catch {
    assignNoteData.value = null
    pendingAssignNote.value = false
  } finally {
    setTimeout(() => {
      processing.value = false
    }, 400)
  }
}

// Expose triggerAction so parent can call it when a user is selected from the picker
defineExpose({
  triggerAction,
})
</script>
