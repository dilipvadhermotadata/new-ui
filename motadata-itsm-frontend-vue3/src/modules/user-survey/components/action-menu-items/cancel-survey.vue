<template>
  <FlotoConfirmModal
    :open="open"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="handleClose"
    @confirm="handleConfirmAction"
  >
    <template v-slot:icon>
      <MIcon name="times" class="w-full text-secondary-red" size="2x" />
    </template>
    <template v-slot:message>
      {{
        t('confirm_cancel', {
          resource: tc(moduleName),
        })
      }}
    </template>
  </FlotoConfirmModal>
  <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import NoteRules from '@/components/note-rules/note-rules.vue'
import { CANCELLED } from '@/modules/user-survey/helpers/utils'

defineOptions({ name: 'CancelSurvey' })

const props = defineProps({
  userSurvey: { type: Object, required: true },
  moduleName: { type: String, required: true },
  updateApi: { type: Function, default: undefined },
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const { t, tc } = useI18n()

const processing = ref(false)
const noteDrawer = ref(null)

function handleClose() {
  emit('close')
}

function handleConfirmAction() {
  handleClose()
  noteDrawer.value.openForm()
}

function handleNoteAdded(data) {
  processing.value = true
  return props
    .updateApi({
      ...data,
      surveyStatus: CANCELLED,
    })
    .then((data) => {
      processing.value = false
      noteDrawer.value.closeForm()
      return data
    })
    .catch(() => {
      processing.value = false
      noteDrawer.value.closeForm()
    })
}
</script>
