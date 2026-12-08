<template>
  <FieldsFormModal
    :open="open"
    :title="title"
    :search="search"
    :updating="saving || busy"
    :visible-count="visibleCount"
    :total-count="totalCount"
    @update:open="emit('update:open', $event)"
    @update:search="search = $event"
    @submit="submit"
  >
    <FlotoForm ref="systemFormRef" :show-notification="false">
      <!-- mx-2: the same inset FormConsumer's field columns carry, so both halves line up. -->
      <div class="mx-2">
        <slot name="system" :matches="matches" />
      </div>
      <template #submit>
        <span />
      </template>
    </FlotoForm>
    <!-- Sibling, not nested: the custom-field form renders its own <form>. -->
    <slot name="custom" :search-query="search" :update-fn="captureCustomPatch" />
  </FieldsFormModal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import FieldsFormModal from './fields-form-modal.vue'

defineOptions({ name: 'DetailEditPopover' })

/** What both the header pencil and the sidebar expand icon open: #system fields
 *  (gate each on `matches`) plus the #custom form, validated together, saved once. */
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  /** Labels of the fields rendered in #system, for search and the count strip. */
  systemLabels: { type: Array, default: () => [] },
  /** The #custom form's exposed surface (AdditionalInfo / CustomFieldsSection). */
  customForm: { type: Object, default: null },
  /** Host work in flight (e.g. an attachment upload) — Update waits on it. */
  busy: { type: Boolean, default: false },
  /** (customPatch | null) => Promise — null when the custom fields were untouched. */
  save: { type: Function, required: true },
})

const emit = defineEmits(['update:open'])

const { t } = useI18n()
const { errorNotification } = useNotifications()

const search = ref('')
const saving = ref(false)
const systemFormRef = ref(null)

watch(
  () => props.open,
  (open) => {
    if (open) search.value = ''
  }
)

const term = computed(() => search.value.trim().toLowerCase())
const matches = (label) => !term.value || (label || '').toLowerCase().includes(term.value)

const visibleCount = computed(
  () => props.systemLabels.filter(matches).length + (props.customForm?.visibleFieldCount ?? 0)
)
const totalCount = computed(
  () => props.systemLabels.length + (props.customForm?.totalFieldCount ?? 0)
)

// Untouched custom fields stay out of validation and the payload, so a rename
// saves exactly as the old edit drawer did.
const customChanged = computed(() => !!props.customForm?.hasFields && !!props.customForm?.dirty)

// The custom form only calls its update fn once its own validation passed, so
// that call is the signal its patch is ready — captured here, not saved.
let resolveCustom = null
function captureCustomPatch(patch) {
  resolveCustom?.(patch)
  resolveCustom = null
  return Promise.resolve()
}
// Bounded, so a form that never emits (a rule blocking it) cannot hang Update.
function collectCustomPatch() {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolveCustom = null
      resolve(null)
    }, 5000)
    resolveCustom = (patch) => {
      clearTimeout(timer)
      resolve(patch)
    }
    props.customForm.submit()
  })
}

// FlotoForm.validate() rejects when invalid; AdditionalInfo's resolves false.
const isValid = (validate) =>
  Promise.resolve()
    .then(validate)
    .then(
      (result) => result !== false,
      () => false
    )

const notifyNotSaved = () =>
  errorNotification({
    message: t('error'),
    description: t('validation_failed_message'),
    key: 'formError',
  })

async function submit() {
  if (saving.value || props.busy) return
  const [systemOk, customOk] = await Promise.all([
    isValid(() => systemFormRef.value?.validate()),
    customChanged.value ? isValid(() => props.customForm.validate?.()) : true,
  ])
  if (!systemOk || !customOk) return notifyNotSaved()
  saving.value = true
  try {
    let customPatch = null
    if (customChanged.value) {
      customPatch = await collectCustomPatch()
      // Never silent: the form held its patch back, so nothing — rename included — was saved.
      if (!customPatch) return notifyNotSaved()
    }
    await props.save(customPatch)
    emit('update:open', false)
  } catch {
    // The API layer already toasted the failure; stay open so nothing is lost.
  } finally {
    saving.value = false
  }
}

defineExpose({ submit })
</script>
