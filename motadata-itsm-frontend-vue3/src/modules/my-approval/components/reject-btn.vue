<template>
  <div>
    <slot
      name="trigger"
      :on-update="() => update({ ...item, id: item.approverId, status: 'rejected' })"
    >
    </slot>
    <NoteRules
      ref="noteDrawer"
      :create-fn="handleNoteAdded"
      :note-is-optional="
        approvalSettings.allowAddNoteOnApprovingRejectingApproval &&
        !approvalSettings.noteRequiredToReject
      "
    >
      <template v-slot:header>
        <slot name="header">{{ t('rejected') }}</slot>
      </template>
      <template v-slot:actions="{ hide: hideNoteDrawer, submit, processing: noteProcessing }">
        <MButton class="!mr-2" :loading="noteProcessing" @click="submit">
          {{ t('reject') }}
        </MButton>
        <MButton variant="default" @click="hideNoteDrawer">{{ t('cancel') }}</MButton>
      </template>
    </NoteRules>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { updateApproverApi } from '@components/approval/approval-api'
import NoteRules from '@components/note-rules/note-rules.vue'
import { useAuthComputed } from '@state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
const { t } = useI18n()
defineOptions({
  name: 'RejectBtn',
})

// Props
const props = defineProps({
  item: { type: Object, required: true },
  approvalSettings: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['refresh'])

// Refs
const noteDrawer = ref(null)

// Reactive data
const rendorCount = ref(1)
const processing = ref(false)
const formData = ref({})
const pendingChanges = ref(null)
let pendingResolve = null
let pendingReject = null

// Auth computed
const { isPortalLogin } = useAuthComputed()

// Methods
const update = (data, forceUpdate = false) => {
  if (
    data.status === 'rejected' &&
    (props.approvalSettings.noteRequiredToReject ||
      props.approvalSettings.allowAddNoteOnApprovingRejectingApproval) &&
    forceUpdate === false
  ) {
    return new Promise((resolve, reject) => {
      pendingChanges.value = data
      noteDrawer.value.openForm()
      pendingResolve = resolve
      pendingReject = reject
    }).then(() => {
      emit('refresh')
    })
  }
  return updateApproverApi(data, isPortalLogin.value).then(() => emit('refresh'))
}

const handleNoteAdded = (data) => {
  return update({ ...data, ...pendingChanges.value }, true)
    .then((result) => {
      noteDrawer.value.closeForm()
      pendingChanges.value = null
      pendingResolve(result)
    })
    .catch(() => pendingReject())
}

const hide = () => {
  formData.value = {}
}

// Expose methods for parent components if needed
defineExpose({
  update,
  hide,
})
</script>
