<template>
  <FlotoAnchorLink :aria-label="`${t('cancel_project')}`" @click="triggerAction">
    <MIcon name="times" class="action-menu-icon" />
    <span class="ml-1 action-menu-text"> {{ t('cancel_project') }}</span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="times" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_cancel', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
  </FlotoAnchorLink>
</template>

<script setup>
/**
 * Cancel Project Action
 * Allows cancelling a project with note rules support
 */
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import NoteRules from '@/components/note-rules/note-rules.vue'

defineOptions({
  name: 'CancelProject',
})

const props = defineProps({
  project: { type: Object, required: true },
  moduleName: { type: String, required: true },
  updateApi: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger'])

const { t, tc } = useI18n()
const customRulesComputed = useCustomRulesComputed()

const showModal = ref(false)
const processing = ref(false)
const noteDrawer = ref(null)
const resolveFn = ref(null)
const rejectFn = ref(null)

const handleConfirmAction = (data, forceUpdate = false) => {
  showModal.value = false
  processing.value = true
  const noteRequiredFields = customRulesComputed.getFields(props.moduleName) || []
  if (noteRequiredFields.includes('cancel_project') && forceUpdate === false) {
    noteDrawer.value.openForm()
    return new Promise((resolve, reject) => {
      resolveFn.value = resolve
      rejectFn.value = reject
    })
  }
  return props
    .updateApi({
      ...data,
      projectStatus: 'cancelled',
    })
    .finally(() => (processing.value = false))
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

const handleNoteAdded = (data) => {
  return handleConfirmAction(data, true)
    .then((data) => {
      noteDrawer.value.closeForm()
    })
    .finally(() => {
      noteDrawer.value.closeForm()
    })
}
</script>
