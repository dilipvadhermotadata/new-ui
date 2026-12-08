<template>
  <div class="flex flex-col relative trigger-input-container">
    <!-- "Select Attribute" label sits ABOVE one combined white box (per image 2):
         attribute on top, a horizontal divider, then the From/To row below split
         by a vertical divider — all one bordered control. -->
    <FlotoFormItem
      rules="required"
      hide-message
      class="trigger-attr-label mb-0"
      :label="showLabels ? t('select_attribute') : undefined"
      :validation-label="t('select_attribute')"
      :vid="`${guid}-trigger`"
      :model-value="formData.trigger"
    >
      <div class="trigger-combined-box">
        <!-- Attribute picker (top section of the box). -->
        <div class="trigger-attr-row">
          <FlotoDropdownPicker
            v-model="formData.trigger"
            class="trigger-input-dropdown w-full"
            as-input
            searchable
            use-mselect
            :bordered="false"
            :options="triggerOptions"
            show-search
            :placeholder="t('select_attribute')"
            @select="clearTransitionValue"
          />
        </div>

        <!-- From / To sit on the SAME row as the attribute (Attribute | From | To),
             only for transitional attributes. Vertical dividers separate the cells. -->
        <template v-if="selectedTrigger && selectedTrigger.transitional">
          <div class="trigger-transition-divider" />
          <FlotoFormItem
            :rules="transitionalValidationRules"
            hide-message
            :validation-label="t('from')"
            :vid="`${guid}-from`"
            class="trigger-transition-half mb-0 flex-1"
            :model-value="formData.transitionFrom"
          >
            <FlotoValueInput
              v-model="formData.transitionFrom"
              :input-type="selectedTrigger.inputType"
              :options="selectedTrigger.options"
              :additional-options="additionalOption"
              :placeholder="t('from')"
              :bordered="false"
              v-bind="computedAttrs"
              searchable
              @selected="transitionFromSelected"
            />
          </FlotoFormItem>
          <div class="trigger-transition-divider" />
          <FlotoFormItem
            :rules="transitionalValidationRules"
            hide-message
            :validation-label="t('to')"
            :vid="`${guid}-to`"
            class="trigger-transition-half mb-0 flex-1"
            :model-value="formData.transitionTo"
          >
            <FlotoValueInput
              v-model="formData.transitionTo"
              :input-type="selectedTrigger.inputType"
              :options="selectedTrigger.options"
              :additional-options="additionalOption"
              :placeholder="t('to')"
              :bordered="false"
              searchable
              v-bind="computedAttrs"
              @selected="transitionToSelected"
            />
          </FlotoFormItem>
        </template>
      </div>

      <!-- ONE combined validation message (per-field messages are hidden). -->
      <p v-if="commonValidationMessage" class="trigger-cond-error">
        {{ commonValidationMessage }}
      </p>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, inject, useAttrs } from 'vue'
import { useFormErrors } from 'vee-validate'
import { generateId } from '@utils/id'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { convertValueForDescription } from '@utils/value'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TriggerInput' })

const { t, tc } = useI18n()

const attrs = useAttrs()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: { type: Object, required: true },
  triggerOptions: { type: Array, required: true },
  assetTypeModuleName: { type: String, default: null },
  showLabels: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'remove'])

const guid = generateId()
const isDescriptionDirty = ref(false)

const { description: initialDesc, ...restModelValue } = props.modelValue
const description = ref(initialDesc || '')
const formData = reactive({ ...restModelValue })

const selectedTrigger = computed(() => {
  const trigger = props.triggerOptions.find((trig) => trig.value === formData.trigger)
  if (trigger) {
    return {
      ...trigger,
      inputType: trigger.value === 'swCategoryId' ? 'swCategory' : trigger.inputType,
    }
  }
  return undefined
})

const computedAttrs = computed(() => {
  const result = { ...attrs }
  if (props.assetTypeModuleName) {
    result['available-asset-type'] = getAssetTypeSystemName[props.assetTypeModuleName]
  }
  // Workflow opts in to the inline chip-box tags input; other modules keep the old
  // "+"-button picker (see tagsComponent in _base-value-input.vue).
  result['use-new-tags-input'] = true
  return result
})

const additionalOption = computed(() => {
  if (!selectedTrigger.value) return []

  let option = { text: t('any'), key: 'any' }

  if (['priority', 'impact', 'urgency', 'status'].indexOf(selectedTrigger.value.inputType) >= 0) {
    option.color = '#099DD9'
  }

  if (
    ['location', 'category', 'swCategory', 'department', 'dependent'].indexOf(
      selectedTrigger.value.inputType
    ) >= 0
  ) {
    option = [
      { id: 'any', value: 'any', key: 'any', text: t('any'), label: t('any'), name: t('any') },
      { id: 0, value: 0, key: 0, text: t('none'), label: t('none'), name: t('none') },
    ]
  }

  if (
    ['technician', 'assetType', 'ciType', 'requesterEmail'].indexOf(
      selectedTrigger.value.inputType
    ) >= 0
  ) {
    option = {
      key: 'any',
      id: 'any',
      name: t('any'),
      text: t('any'),
      email: t('any'),
      label: t('any'),
    }
  }

  if (['requester'].indexOf(selectedTrigger.value.inputType) >= 0) {
    option = [
      { key: 'any', id: 'any', text: t('any'), label: t('any'), email: t('any') },
      { key: 0, id: 0, label: tc('unassigned'), email: tc('unassigned') },
    ]
  }

  if (['assetGroup'].indexOf(selectedTrigger.value.inputType) >= 0) {
    option = [{ key: 'any', id: 'any', text: t('any'), label: t('any'), email: t('any') }]
  }

  if (selectedTrigger.value.inputType === 'approvalStatus') {
    option = [{ text: t('any'), key: 'any' }]
  }

  if (['leaveType'].indexOf(selectedTrigger.value.inputType) >= 0) {
    option = [
      { key: 'any', id: 'any', text: t('any'), label: t('any'), email: t('any') },
      { text: t('available'), key: 0, id: 0, color: '#89c540' },
    ]
  }

  if (
    selectedTrigger.value.customFieldType === 'dropdown' &&
    selectedTrigger.value.inputType === 'dropdown' &&
    selectedTrigger.value.isCustomField
  ) {
    option = [
      { text: t('any'), key: 'any' },
      { text: t('none'), key: '', id: '' },
    ]
  }

  return Array.isArray(option) ? option : [option]
})

const transitionalValidationRules = computed(() => {
  const rules = { required: true }

  if (
    [
      'location',
      'category',
      'swCategory',
      'dependent',
      'department',
      'technician',
      'technicianGroup',
      'requester',
      'leaveType',
    ].indexOf(selectedTrigger.value?.inputType) === -1
  ) {
    rules.nonzero = true
  }

  if (
    selectedTrigger.value?.customFieldType === 'dropdown' &&
    selectedTrigger.value?.isCustomField
  ) {
    rules.nonzero = false
    rules.required = false
    rules.none_value = true
  }

  if (['assetGroup'].indexOf(selectedTrigger.value?.inputType) >= 0) {
    rules.nonzero = false
    rules.required = false
    rules.none_value = true
  }

  return rules
})

// Combined validation message for this trigger (mirrors condition-input).
const formErrors = useFormErrors()

const triggerFieldErrors = computed(() => {
  const prefix = `${guid}-`
  return Object.entries(formErrors.value || {})
    .filter(([name, msg]) => name.startsWith(prefix) && msg)
    .map(([name, msg]) => ({ key: name.slice(prefix.length), msg }))
})

// Combine the fields' own vee-validate messages: required errors merged into one
// sentence, every other (nonzero / none_value / min / max …) shown verbatim.
const commonValidationMessage = computed(() => {
  const errors = triggerFieldErrors.value
  if (!errors.length) return ''

  const labelFor = {
    trigger: t('attribute'),
    from: t('from'),
    to: t('to'),
  }

  const joinAnd = (parts) =>
    parts.length <= 1
      ? parts[0] || ''
      : `${parts.slice(0, -1).join(', ')} ${t('and')} ${parts[parts.length - 1]}`

  const parts = []

  // 1) Merge required errors into one sentence.
  const missing = errors
    .filter((e) => /required/i.test(e.msg))
    .map((e) => labelFor[e.key])
    .filter(Boolean)
  if (missing.length) {
    parts.push(t('veevalidaion_messages.required', { field: joinAnd(missing) }))
  }

  // 2) Append every non-required message verbatim (dynamic: nonzero / none_value /
  //    min / max / range …), de-duplicated so identical From/To messages show once.
  const nonRequired = [...new Set(errors.filter((e) => !/required/i.test(e.msg)).map((e) => e.msg))]
  parts.push(...nonRequired)

  return parts.join(' ')
})

watch(
  () => formData,
  () => {
    emit('update:modelValue', { ...formData })
  },
  { deep: true }
)

watch(description, (newValue) => {
  emit('update:modelValue', { ...formData, description: newValue })
})

// On-demand picker data loading: fetch store data when inputType changes
watch(
  () => selectedTrigger.value?.inputType,
  (newInputType) => {
    if (newInputType && canvasContext?.ensurePickerData) {
      const moduleName = attrs['module-name'] || workflowContext?.workflow?.moduleName
      canvasContext.ensurePickerData([newInputType], moduleName)
    }
  },
  { immediate: true }
)

watch(
  () => formData.trigger,
  () => {
    if (selectedTrigger.value) {
      const data = { event: selectedTrigger.value.event }
      description.value = selectedTrigger.value.label

      if (selectedTrigger.value.transitional) {
        data.transitionFrom = selectedTrigger.value.inputType === 'boolean' ? false : 'any'
        data.transitionTo = selectedTrigger.value.inputType === 'boolean' ? true : 'any'
        replaceFrom(selectedTrigger.value.inputType === 'boolean' ? tc('no') : t('any'))
        replaceTo(selectedTrigger.value.inputType === 'boolean' ? tc('yes') : t('any'))
      }

      Object.assign(formData, data)
      isDescriptionDirty.value = false
      emit('update:modelValue', { ...formData })
    }
  }
)

watch(
  () => formData.transitionFrom,
  (newValue, prevValue) => {
    if (newValue !== prevValue) {
      nextTick(() => {
        if (
          !isDescriptionDirty.value &&
          (typeof newValue === 'boolean' || selectedTrigger.value?.inputType === 'text')
        ) {
          generateDescription()
        }
      })
    }
  }
)

watch(
  () => formData.transitionTo,
  (newValue) => {
    nextTick(() => {
      if (
        !isDescriptionDirty.value &&
        (typeof newValue === 'boolean' || selectedTrigger.value?.inputType === 'text')
      ) {
        generateDescription()
      }
    })
  }
)

async function generateDescription() {
  const { transitionFrom = null, transitionTo = null } = formData

  let desc = selectedTrigger.value?.label || ''

  if (
    !isDescriptionDirty.value &&
    (typeof transitionFrom === 'boolean' ||
      typeof transitionTo === 'boolean' ||
      selectedTrigger.value?.inputType === 'text')
  ) {
    const newDescription = t('trigger_from_to', {
      trigger: selectedTrigger.value?.label || '',
      from: convertValueForDescription(selectedTrigger.value?.inputType, formData.transitionFrom),
      to: convertValueForDescription(selectedTrigger.value?.inputType, formData.transitionTo),
    })
    desc = newDescription
  }

  description.value = desc
}

function transitionFromSelected(option) {
  if (
    option &&
    (Array.isArray(option) ||
      ((option.text || option.name || option.label) && !isDescriptionDirty.value))
  ) {
    let label = option.text || option.name || option.label
    if (Array.isArray(option)) {
      label = option[option.length - 1].text || option[option.length - 1]
    }
    replaceFrom(label)
  }
}

function transitionToSelected(option) {
  if (
    option &&
    (Array.isArray(option) ||
      ((option.text || option.name || option.label) && !isDescriptionDirty.value))
  ) {
    let label = option.text || option.name || option.label
    if (Array.isArray(option)) {
      label = option[option.length - 1].text || option[option.length - 1]
    }
    replaceTo(label)
  }
}

function clearTransitionValue() {
  formData.transitionTo = undefined
  formData.transitionFrom = undefined
}

function replaceFrom(value) {
  const fromText = t('from')
  const toText = t('to')
  const r = new RegExp(`(${fromText}.*)(${toText})`)
  if (description.value.match(r)) {
    description.value = description.value.replace(r, `${fromText} ${value} $2`)
  } else {
    // Cannot use i18n key 'description_from_value' here — the generated text
    // must exactly match the regex pattern used above (e.g. "from X to Y"),
    // so the regex can find and replace parts on subsequent calls.
    description.value = `${description.value} ${t('from')} ${value}`
  }
}

function replaceTo(value) {
  const fromText = t('from')
  const toText = t('to')
  const r = new RegExp(`(${fromText}.*)(${toText}.*)`)
  if (description.value.match(r)) {
    description.value = description.value.replace(r, `$1${toText} ${value}`)
  } else {
    // Same reason as replaceFrom — must use plain concatenation so the regex
    // pattern "(from.*)(to.*)" can match and update correctly next time.
    description.value = `${description.value} ${t('to')} ${value}`
  }
}

defineExpose({
  description,
  generateDescription,
})
</script>

<style lang="less" scoped src="./trigger-input.less"></style>
