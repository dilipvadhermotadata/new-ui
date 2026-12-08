<template>
  <FlotoDrawerForm ref="form" :open="open" @submit="handleSubmit" @cancel="open = false">
    <template #header>
      <slot name="header">
        {{ t('note_required_for_changes') }}
      </slot>
    </template>
    <PlainTextNoteRuleForm v-if="plainText" v-model="data" />
    <NoteRuleForm v-else v-model="data" :note-is-optional="noteIsOptional" />
    <template #actions="{ hide, submit }">
      <slot name="actions" v-bind="{ hide, submit, processing }">
        <MButton class="!mr-2" :loading="processing" @click="submit">
          {{ t('submit') }}
        </MButton>
        <MButton variant="default" @click="hide">{{ t('cancel') }}</MButton>
      </slot>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useCustomRulesStore } from '@/state/custom-rules/customRulesStore'
import NoteRuleForm from './note-rules-form.vue'
import PlainTextNoteRuleForm from './plain-text-note-rules-form.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'NoteRules',
})

const { t } = useI18n()

const props = defineProps({
  createFn: { type: Function, required: true },
  plainText: { type: Boolean, default: false },
  noteIsOptional: { type: Boolean, default: false },
})

const form = ref(null)
const open = ref(false)
const data = ref({})
const processing = ref(false)

// Custom rules store
const customRulesStore = useCustomRulesStore()

// Computed properties from custom rules store
const getFields = computed(() => customRulesStore.getFields)
const getQualifiedFields = computed(() => customRulesStore.getQualifiedFields)
const fieldRequiresNote = computed(() => customRulesStore.fieldRequiresNote)
const getDialogFields = computed(() => customRulesStore.getDialogFields)
const getQualifiedDialogFields = computed(() => customRulesStore.getQualifiedDialogFields)
const fieldDialog = computed(() => customRulesStore.fieldDialog)
const getWorklogAccess = computed(() => customRulesStore.getWorklogAccess)
const assetHardwareAskForApproval = computed(() => customRulesStore.asset_hardwareAskForApproval)
const assetNonItAskForApproval = computed(() => customRulesStore.asset_non_itAskForApproval)

const openForm = () => {
  data.value = {}
  processing.value = false
  open.value = true
}

const closeForm = () => {
  open.value = false
}

const handleSubmit = () => {
  if (processing.value) {
    return
  }
  // @TODO remove internal processing
  processing.value = true
  props.createFn(data.value).finally(() => {
    setTimeout(() => {
      processing.value = false
    }, 400)
  })
  // emit('submit', data.value)
}

// Expose methods for parent component
defineExpose({
  openForm,
  closeForm,
})
</script>
