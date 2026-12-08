<template>
  <div ref="rootRef" :style="itemStyle" class="inline-form" @keydown.esc="cancelEdit">
    <slot v-if="!editing" name="item-renderer" :edit="edit" :remove="remove" :item="currentValue">
      <div
        class="border border-solid border-neutral-lighter flex items-center my-1 py-1 px-2 rounded"
      >
        <div class="!flex-1 text-ellipsis">{{ currentValue }}</div>
        <div v-if="!disabled" class="action flex items-center gap-2 ml-2">
          <MTooltip>
            <template v-slot:trigger>
              <MIcon
                :id="`edit-${field}`"
                name="lucide-square-pen"
                class="cursor-pointer text-neutral-light"
                size="lg"
                @click="edit"
              />
            </template>
            {{ t('edit') }}
          </MTooltip>
          <MTooltip v-if="canDelete">
            <template v-slot:trigger>
              <MIcon
                name="times-circle"
                class="cursor-pointer text-secondary-red"
                size="lg"
                @click="remove"
              />
            </template>
            {{ t('delete') }}
          </MTooltip>
        </div>
      </div>
    </slot>
    <FlotoForm
      v-if="editing"
      ref="formRef"
      layout="vertical"
      class="flex-grow flex"
      @submit="update"
    >
      <slot name="form-content" :model-value="currentValue" :update-value="updateValue">
        <FlotoFormItem
          id="current-value-input"
          ref="optionTextField"
          v-model="currentValue"
          :size="inputSize"
          :rules="validationRules"
          :validation-label="field"
          class="flex-grow !mb-0"
          style="padding-bottom: 0"
          :placeholder="field"
        />
      </slot>
      <!-- v-show, not v-if: a slot rendering only a comment counts as empty, and MForm
           then falls back to its own Submit button -->
      <template #submit="{ submit }">
        <!-- Auto-commit: click-away is the save. The empty span is deliberate,
             MForm inserts its own Submit whenever this slot renders nothing. -->
        <span v-if="autoCommit" />
        <div v-else class="action-bar mt-3 flex">
          <a :title="t('update')" href="javascript:;" class="font-semibold" @click="submit">
            <slot name="submit-action">
              <MIcon
                :name="processing ? 'spinner-third' : 'check'"
                class="text-secondary-green mx-2"
                :class="{ 'fa-spin': processing }"
                size="lg"
              />
            </slot>
          </a>
          <a v-if="!processing" :title="t('cancel')" class="mx-1 font-semibold" @click="cancelEdit">
            <slot name="cancel-action">
              <MIcon name="times" class="text-secondary-red mx-1" size="lg" />
            </slot>
          </a>
        </div>
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeMount, onBeforeUnmount, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'

// Define component name
defineOptions({
  name: 'InlineEdit',
})

// Props
const props = defineProps({
  modelValue: { type: String, required: false, default: undefined },
  itemStyle: { type: Object, required: false, default: undefined },
  checkDuplicate: { type: Function, default: undefined },
  inputSize: { type: String, default: undefined },
  rules: { type: Object, default: undefined },
  addMode: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: true },
  field: { type: String, default: undefined },
  updateFn: { type: Function, default: undefined },
  // No check/cross: clicking outside commits a changed value and discards an
  // untouched one. Detail sidebar rows turn it on for every text field by
  // providing `inlineEditAutoCommit` (pinnable-field-row.vue).
  autoCommit: { type: Boolean, default: false },
  // Alias of autoCommit kept for the dashboard group header.
  saveOnBlur: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'remove', 'cancel', 'current-editing'])

// Get i18n instance
const { t } = useI18n()

// Reactive data
const editing = ref(false)
const innerValue = ref('')
const tempValue = ref('') // Temporary value for editing (draft state)
const active = ref(false)
const processing = ref(false)
const optionTextField = ref(null)
const rootRef = ref(null)
const formRef = ref(null)

const injectedAutoCommit = inject('inlineEditAutoCommit', false)
const autoCommit = computed(() => props.autoCommit || props.saveOnBlur || injectedAutoCommit)

// Computed properties
const currentValue = computed({
  get() {
    return editing.value ? tempValue.value : innerValue.value
  },
  set(value) {
    if (editing.value) {
      tempValue.value = value
    } else {
      innerValue.value = value
    }
  },
})

const validationRules = computed(() => {
  const r = {
    required: true,
    short_text: true,
    ...(props.rules || {}),
  }
  if (props.rules) {
    return props.rules
  }
  return r
})

const field = computed(() => {
  return props.field || t('name')
})

// Watchers
watch(
  () => props.modelValue,
  (newValue) => {
    // Ensure we only set string values, not Event objects
    if (typeof newValue === 'string' || newValue === undefined || newValue === null) {
      innerValue.value = newValue || ''
      // Only update tempValue if not currently editing
      if (!editing.value) {
        tempValue.value = newValue || ''
      }
    }
  },
  { immediate: true }
)

watch(editing, (newValue, preValue) => {
  if (newValue !== preValue) {
    emit('current-editing', newValue)
  }
})

// Lifecycle hooks
onBeforeMount(() => {
  // Ensure we only set string values, not Event objects
  if (
    typeof props.modelValue === 'string' ||
    props.modelValue === undefined ||
    props.modelValue === null
  ) {
    innerValue.value = props.modelValue || ''
    tempValue.value = props.modelValue || ''
  } else {
    console.warn(
      'InlineEdit: modelValue should be a string, got:',
      typeof props.modelValue,
      props.modelValue
    )
    innerValue.value = ''
    tempValue.value = ''
  }
  if (props.addMode) {
    edit()
  }
})

// Error queued by editWithError, surfaced once the input exists (per instance).
let pendingError = null

const focusInput = () => {
  nextTick(() => {
    setTimeout(() => {
      if (!optionTextField.value) {
        // Drop an undelivered error, else it surfaces on the next plain edit().
        pendingError = null
        return
      }
      optionTextField.value.focus?.()
      if (pendingError) {
        optionTextField.value.addError?.(pendingError)
        pendingError = null
      }
    }, 100)
  })
}

const edit = () => {
  editing.value = true
  // Sync tempValue with current innerValue when starting to edit
  tempValue.value = innerValue.value
  focusInput()
}

const cancelEdit = () => {
  if (props.addMode) {
    emit('cancel')
  } else {
    editing.value = false
    // Reset tempValue to innerValue (discard changes)
    tempValue.value = innerValue.value
  }
}

const remove = () => {
  emit('remove')
}

const update = () => {
  if (
    props.checkDuplicate &&
    props.checkDuplicate((currentValue.value || '').trim(), (props.modelValue || '').trim())
  ) {
    optionTextField.value.addError(
      t('same_value_exists', {
        field: (currentValue.value || '').trim(),
      })
    )
  } else {
    if (props.updateFn) {
      processing.value = true
      props
        .updateFn((currentValue.value || '').trim())
        .then(() => {
          // Only commit tempValue to innerValue on successful API call
          innerValue.value = tempValue.value
          processing.value = false
          editing.value = false
        })
        .catch((error) => {
          // Handle error: keep editing mode and stop processing
          console.error('InlineEdit: Update failed:', error)
          processing.value = false
          // Optionally show error to user via form field
          if (optionTextField.value && optionTextField.value.addError) {
            const errorMessage =
              error?.response?.data?.userMessage || error?.message || t('update_failed')
            optionTextField.value.addError(errorMessage)
          }
        })
    } else {
      emit('update:modelValue', (currentValue.value || '').trim())
      editing.value = false
    }
  }
}

const updateValue = (value) => {
  currentValue.value = value
}

// ── Auto-commit ──
function commitOnClickAway() {
  if ((currentValue.value || '').trim() === (innerValue.value || '').trim()) {
    cancelEdit()
    return
  }
  // Through the form so the field's rules still run — a rejected value stays
  // in edit rather than silently dropping.
  formRef.value?.submit()
}

function handleDocumentMouseDown(event) {
  if (processing.value || rootRef.value?.contains(event.target)) return
  commitOnClickAway()
}

// Capture phase: some controls stop propagation on their own mousedown.
function unbindClickAway() {
  document.removeEventListener('mousedown', handleDocumentMouseDown, true)
}

watch(editing, (isEditing) => {
  unbindClickAway()
  if (isEditing && autoCommit.value) {
    document.addEventListener('mousedown', handleDocumentMouseDown, true)
  }
})
onBeforeUnmount(unbindClickAway)

// Enter edit mode and immediately surface an error on the field (used to validate
// inline instead of in a separate drawer/modal).
const editWithError = (message) => {
  pendingError = message || null
  edit()
}

defineExpose({ edit, editWithError })
</script>
