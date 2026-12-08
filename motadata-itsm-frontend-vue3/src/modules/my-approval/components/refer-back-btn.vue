<template>
  <div>
    <slot
      name="trigger"
      :on-update="() => update({ ...item, id: item.approverId, status: 'referred_back' })"
    >
    </slot>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded">
      <template v-slot:header>
        <slot name="header">{{ t('refer_back') }}</slot>
      </template>
      <template v-slot:actions="{ hide: hideNoteDrawer, submit, processing: noteProcessing }">
        <MButton class="!mr-2" :loading="noteProcessing" @click="submit">
          {{ t('refer_back') }}
        </MButton>
        <MButton variant="default" @click="hideNoteDrawer">
          {{ t('cancel') }}
        </MButton>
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
  name: 'ReferBackBtn',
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
let resolve = null
let reject = null

// Auth computed
const { isPortalLogin } = useAuthComputed()

// Methods
const update = (data, forceUpdate = false) => {
  if (data.status === 'referred_back' && forceUpdate === false) {
    return new Promise((resolvePromise, rejectPromise) => {
      pendingChanges.value = data
      noteDrawer.value.openForm()
      resolve = resolvePromise
      reject = rejectPromise
    }).then(() => {
      emit('refresh')
    })
  }
  return updateApproverApi(data, isPortalLogin.value).then(() => emit('refresh'))
}

const handleNoteAdded = (data) => {
  return update({ ...data, ...pendingChanges.value }, true)
    .then((data) => {
      noteDrawer.value.closeForm()
      pendingChanges.value = null
      resolve(data)
    })
    .catch(() => reject())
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
