<template>
  <FlotoConfirmModal
    :open="showConfirmModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="showConfirmModal = false"
    @confirm="handleConfirmAction"
  >
    <template #icon>
      <MIcon name="user" class="w-full text-primary" size="2x" />
    </template>
    <template #message>
      {{
        t('confirm_claim', {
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
import { handleCheckRequiredNoteQualified } from '../../helpers/check-required-note-field'
import { useAuthComputed } from '@/state/auth/helpers'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({
  name: 'Claim',
})

const { t } = useI18n()

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  selectedItemIds: { type: Array, required: true },
  handleClaimRequests: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['trigger', 'done'])

// Stores
const customRules = useCustomRulesComputed()
const { user } = useAuthComputed()

// Data
const showConfirmModal = ref(false)
const processing = ref(false)
const noteDrawer = ref(null)
const pendingClaimNote = ref(false)
const claimNoteData = ref(null)

// Computed - Check if technicianId field requires note
const shouldRequireNote = computed(() => {
  const noteRequiredFields = customRules.getFields(props.moduleName) || []
  const qualifiedRequiredNoteFields = CloneDeep(
    customRules.getQualifiedFields(props.moduleName) || {}
  )

  const change = { technicianId: user.value?.id }

  return handleCheckRequiredNoteQualified(
    change,
    noteRequiredFields,
    qualifiedRequiredNoteFields,
    props.moduleName
  )
})

// Methods
const handleConfirmAction = async () => {
  // Check if note rule is violated
  if (shouldRequireNote.value && !claimNoteData.value) {
    showConfirmModal.value = false
    // Open note drawer when note rule is violated
    pendingClaimNote.value = true
    setTimeout(() => {
      noteDrawer.value?.openForm()
    }, 300)
    return
  }

  // If note is already stored or not required, proceed with claim
  executeClaim()
}

const handleNoteAdded = async (noteData) => {
  if (!pendingClaimNote.value) {
    return
  }

  // Store note data locally for claim API payload
  claimNoteData.value = noteData

  // Close note drawer
  pendingClaimNote.value = false
  noteDrawer.value?.closeForm()

  // Proceed with claim after note is added
  executeClaim()
}

const executeClaim = async () => {
  if (processing.value) {
    return
  }

  processing.value = true
  try {
    if (props.handleClaimRequests) {
      // Pass note data if available
      const claimData = claimNoteData.value || {}
      await props.handleClaimRequests(claimData)
    }
    emit('done', claimNoteData.value)

    // Reset state
    claimNoteData.value = null
    pendingClaimNote.value = false
    showConfirmModal.value = false
  } catch {
    claimNoteData.value = null
    pendingClaimNote.value = false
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
