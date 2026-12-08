import { ref, computed, inject, useAttrs, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'
import IsEqual from 'lodash/isEqual'
import scriptEvaluator from '@utils/script-evaluator'
import FieldContainer from '../components/fields/field-container.vue'
import Bus from '@/utils/emitter'
import constants from '@constants'
import Moment from 'moment'
import { clearValueForCustomField } from '@data/value-type'
import { normalizeDropdownOption } from '@utils/normalize-dropdown-option'

// Shared Set to prevent duplicate on_form_load script execution across field instances
const executingScripts = new Set()

// Shared props definition for all field components (Vue 3 replacement for Vue 2 mixin props)
// Usage in components:
// import { useFormFieldProps } from '../../composables/useFormField'
// const props = defineProps(useFormFieldProps)
export const useFormFieldProps = {
  // Core
  field: { type: Object, required: true },
  sectionId: { type: String, required: false, default: undefined },
  mode: { type: String, required: true },

  // Form rules
  applyFormRules: { type: [Boolean, Object], default: false },
  fieldRulesState: {
    type: Object,
    default() {
      return {}
    },
  },

  // State
  disabled: { type: Boolean, default: false },
  readOnly: { type: Boolean, default: false },
  useDefaultValue: { type: Boolean, default: false },
  hideAction: { type: Boolean, default: false },

  // Value bindings
  modelValue: {
    type: [Object, String, Array, Number, Boolean],
    default: undefined,
  },
  value: {
    type: [Object, String, Array, Number, Boolean],
    default: undefined,
  },

  // Additional
  visibleContactNo: {
    type: Object,
    default() {
      return {}
    },
  },
}

export const useFormFieldEmits = ['description-blur', 'subject-blur', 'name-blur']

export function useFormField(props = {}, emit = () => {}) {
  const { isPortalLogin } = useAuthComputed()
  const attrs = useAttrs()

  // Reactive state
  const currentValue = ref('')
  const readOnly = ref(false)
  const hiddenOptionsKeys = ref([])
  const visibleOptionsKeys = ref([])
  const filterData = ref({})
  const fieldOptions = ref([])
  const disabledOverride = ref(null)
  const isDirty = ref(false)
  const isTouched = ref(false)

  // Computed properties
  // const isPortalLogin = computed(() => {
  //   return authStore.isPortalLogin
  // })
  const formScriptContext = inject('formScriptContext', {
    form: null,
  })

  const mode = computed(() => {
    return props.mode
  })

  const field = computed(() => {
    return props.field
  })

  // Whether to apply form rules (prop passthrough as computed)
  const applyFormRules = computed(() => {
    return props.applyFormRules
  })

  const currentValueComputed = computed({
    get() {
      let currentValue = props.modelValue || props.value
      if (field.value.inputType === 'datetime' && currentValue === constants.CURRENT_DATE_VALUE) {
        currentValue = Moment().valueOf()
      }

      return currentValue
    },

    set(newValue) {
      if (mode.value === 'builder') {
        return false
      }
      emit('update:modelValue', newValue)
      emit('update-value', newValue)
    },
  })

  const containerComponent = computed(() => {
    if (mode.value === 'builder') {
      return FieldContainer
    }
    return 'FlotoFormItem'
  })
  const listeners = computed(() => {
    // Only forward real event handlers (functions), avoid passing plain values as onXxx props
    const forwarded = {}
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (
        typeof value === 'function' &&
        (/^on[A-Z]/.test(key) ||
          key === 'change' ||
          key === 'input' ||
          key === 'blur' ||
          key === 'focus')
      ) {
        forwarded[key] = value
      }
    })
    if (mode.value === 'builder') {
      return forwarded
    }
    return {
      ...forwarded,
      blur: (...args) => {
        isTouched.value = true
        emit(`${field.value.inputType}-blur`, ...args)
        emit(`field-blur-with-data`, { args, field: field.value })
        nextTick(() => {
          emit('field-blur')
        })
      },
      requesterIdSelected: (...args) => {
        formScriptContext.form?.addRequester(...args)
        emit('requesterIdSelected', ...args)
      },
      customAsSystemRequesterIdSelected: (...args) => {
        formScriptContext.form?.addRequester(...args)
        emit('customAsSystemRequesterIdSelected', ...args)
      },
      technicianSelected: (...args) => {
        formScriptContext.form?.addRequester(...args)
        emit('technicianSelected', ...args)
      },
    }
  })

  // Container attributes and listeners
  const containerListeners = computed(() => {
    const f = {}
    if (mode.value === 'builder') {
      f['field-change'] = attrs['field-change']
      f['field-remove'] = attrs['field-remove']
      f['field-remove-trigger'] = attrs['field-remove-trigger']
      f['field-edit'] = attrs['field-edit']
      f['field-hover-clear'] = attrs['field-hover-clear']
      f['duplicate'] = attrs['duplicate']
    }
    return f
  })

  const containerAttrs = computed(() => {
    const a = {}
    a['current-hover-active-item-id'] = attrs['current-hover-active-item-id']
    a['allow-split-field'] = attrs['allow-split-field']
    a['is-dragging'] = attrs['is-dragging']
    a['currentEditingItem'] = attrs['current-editing-item']
    a['mode'] = mode.value
    a['hide-action'] = props.hideAction || false
    return a
  })

  // Field rules state
  const singleFieldRulesState = computed(() => {
    const fieldKey = field.value.isSystemField ? field.value.paramName : field.value.id
    return (props.fieldRulesState || {})[fieldKey] || {}
  })

  const customScriptSingleRulesState = computed(() => {
    return (props.fieldRulesState || {}).executableCustomScripts || []
  })

  // Computed properties from original mixin
  const isMandatoryComputed = computed(() => {
    if (mode.value === 'builder' || applyFormRules.value === false) {
      return false
    }
    return singleFieldRulesState.value.mandatory
  })

  const isDisableComputed = computed(() => {
    if (disabledOverride.value !== null) {
      return disabledOverride.value
    }
    if (
      isPortalLogin.value &&
      (props.field.moduleName === constants.PROJECT || props.field.moduleName === constants.TASK)
    ) {
      return !props.field.requesterCanEdit
    }
    if (mode.value === 'builder' && applyFormRules.value === false) {
      return false
    }
    return singleFieldRulesState.value.disable
  })

  const hiddenOptionsKeysComputed = computed(() => {
    if (mode.value === 'builder' || applyFormRules.value === false) {
      return []
    }
    return singleFieldRulesState.value.hiddenOptionsKeys
  })

  const visibleOptionsKeysComputed = computed(() => {
    if (mode.value === 'builder' || applyFormRules.value === false) {
      return []
    }
    return singleFieldRulesState.value.visibleOptionsKeys
  })

  const filterDataComputed = computed(() => {
    if (mode.value === 'builder' || applyFormRules.value === false) {
      return []
    }
    return singleFieldRulesState.value.filterData
  })

  // Model configuration (equivalent to Vue 2 mixin model: { event: 'update-value' })
  const modelConfig = {
    event: 'update-value',
  }

  // Watchers
  watch(
    singleFieldRulesState,
    (newValue) => {
      if ('setValue' in newValue && newValue.setValue) {
        emit('update-value', newValue.setValue, true)
      }
      if ('clearValue' in newValue) {
        emit('update-value', newValue.clearValue, true)
      }
    },
    { immediate: true }
  )

  watch(
    customScriptSingleRulesState,
    (newValue, prevValue) => {
      if (newValue && newValue.length && !IsEqual(newValue, prevValue) && formScriptContext.form) {
        newValue.forEach((script) => {
          if (executingScripts.has(script)) return
          executingScripts.add(script)
          emit('remove-executed-script', script)
          scriptEvaluator(script, {
            MS: formScriptContext.form,
          }).finally(() => {
            executingScripts.delete(script)
          })
        })
      }
    },
    { immediate: true }
  )
  // Lifecycle
  onMounted(() => {
    const handlers = ({ field: fieldKey, value }) => {
      // Compare incoming key with current field title (lowercased)
      if (fieldKey === (field.value?.title || '').toLowerCase()) {
        // Update via v-model binding (triggers setter to emit updates)
        currentValueComputed.value = value
        const fieldKey = field.value.isSystemField ? field.value.paramName : field.value.id
        if (fieldKey === 'requester') {
          Bus.emit('app:form:reqeusteremail:blur', { name: value })
        }
        setTimeout(() => {
          emit('custom-sript-set-value-executed', { [fieldKey]: value })
        }, 1000)
      }
    }
    const getHandler = ({ field: fieldKey }) => {
      if (fieldKey === (field.value?.title || '').toLowerCase()) {
        Bus.emit('form:helper:get:value:response', currentValueComputed.value)
      }
    }
    const fieldOptionsHandler = ({ field: fieldKey, options }) => {
      if (fieldKey === (field.value?.title || '').toLowerCase()) {
        fieldOptions.value = (options || []).map(normalizeDropdownOption)
      }
    }
    const enableToogleHandler = ({ field: fieldKey, value }) => {
      if (fieldKey === (field.value?.title || '').toLowerCase()) {
        disabledOverride.value = value
      }
    }
    const clearValueHandler = ({ field: fieldKey }) => {
      if (fieldKey === (field.value?.title || '').toLowerCase()) {
        const clearVal = field.value.isSystemField
          ? null
          : clearValueForCustomField(field.value.inputType)
        currentValueComputed.value = clearVal
        const resolvedKey = field.value.isSystemField ? field.value.paramName : field.value.id
        setTimeout(() => {
          emit('custom-sript-set-value-executed', { [resolvedKey]: clearVal })
        }, 1000)
      }
    }
    Bus.on('form:helper:get:value', getHandler)
    Bus.on('form:helper:set:value', handlers)
    Bus.on('form:helper:clear:value', clearValueHandler)
    Bus.on('form:helper:set:options', fieldOptionsHandler)
    Bus.on('form:helper:set:enable', enableToogleHandler)

    onUnmounted(() => {
      Bus.off('form:helper:get:value', getHandler)
      Bus.off('form:helper:set:value', handlers)
      Bus.off('form:helper:clear:value', clearValueHandler)
      Bus.off('form:helper:set:options', fieldOptionsHandler)
      Bus.off('form:helper:set:enable', enableToogleHandler)
    })
  })

  return {
    // Components
    FieldContainer,

    // Configuration
    modelConfig,

    // State
    currentValue: currentValueComputed,
    isDisable: isDisableComputed,
    isMandatory: isMandatoryComputed,
    readOnly,
    hiddenOptionsKeys: hiddenOptionsKeysComputed,
    visibleOptionsKeys: visibleOptionsKeysComputed,
    filterData: filterDataComputed,
    fieldOptions,
    disabledOverride,
    isDirty,
    isTouched,

    // Computed
    isPortalLogin,
    mode,
    field,
    applyFormRules,
    containerComponent,
    containerAttrs,
    containerListeners,
    listeners,
    attrs,
    singleFieldRulesState,
    customScriptSingleRulesState,
  }
}
