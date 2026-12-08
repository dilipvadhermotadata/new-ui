<template>
  <FlotoDrawerForm :open="open" @cancel="emit('update:open', false)" @submit="handleSubmit">
    <template #header>{{ t('add_attachment') }}</template>

    <FlotoFormItem :label="t('attachment_type')">
      <ViewModeToggle v-model="type" :options="typeOptions" show-labels />
    </FlotoFormItem>

    <FlotoFormItem v-if="activeType.dateKey" :label="t(activeType.dateLabelKey)">
      <FlotoDatePicker v-model="date" />
    </FlotoFormItem>

    <FlotoFormItem :label="t(activeType.fileLabelKey)">
      <FlotoAttachment
        :key="type"
        v-model="files"
        :allowed-extensions="activeType.allowedExtensions"
      />
    </FlotoFormItem>

    <template #actions="{ submit, hide }">
      <MButton :loading="processing" @click="submit">{{ t('update') }}</MButton>
      <MButton variant="default" class="!ml-2" @click="hide">{{ t('cancel') }}</MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import { ATTACHMENT_TYPES, attachmentTypeById } from '../helpers/attachment-types'

// Replaces the legacy per-type forms: one drawer, the type as a segmented
// control, the date only for the types that carry one.
defineOptions({ name: 'AttachmentDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  updateApi: { type: Function, required: true },
  /** Pre-selected type — the tab passes its active filter. */
  initialType: { type: String, default: 'license_file' },
})

const emit = defineEmits(['update:open'])

const { t } = useI18n()

const type = ref(props.initialType)
const date = ref(undefined)
const files = ref([])
const processing = ref(false)

const typeOptions = computed(() =>
  ATTACHMENT_TYPES.map((x) => ({ value: x.id, label: t(x.labelKey) }))
)
const activeType = computed(() => attachmentTypeById(type.value) || ATTACHMENT_TYPES[0])

// The date is the record's, shared by every file of that type; new files start
// empty so nothing already attached can be dropped from here.
function resetFor(nextType) {
  type.value = nextType
  files.value = []
  const def = attachmentTypeById(nextType)
  date.value = def?.dateKey ? props.resource[def.dateKey] : undefined
}

watch(
  () => props.open,
  (open) => {
    if (open) resetFor(props.initialType)
  }
)

watch(type, (nextType) => {
  files.value = []
  const def = attachmentTypeById(nextType)
  date.value = def?.dateKey ? props.resource[def.dateKey] : undefined
})

function handleSubmit() {
  const def = activeType.value
  const existing = props.resource[def.attachmentKey] || []
  const change = { [def.attachmentKey]: [...existing, ...files.value] }
  if (def.dateKey) change[def.dateKey] = date.value
  processing.value = true
  return props
    .updateApi(change)
    .then(() => emit('update:open', false))
    .finally(() => {
      processing.value = false
    })
}
</script>
