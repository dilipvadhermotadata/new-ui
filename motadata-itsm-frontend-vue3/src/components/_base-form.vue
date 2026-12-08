<template>
  <VForm ref="observer">
    <MForm
      v-bind="$attrs"
      :layout="props.layout"
      autocomplete="off"
      :submit-text="t('submit')"
      @submit.prevent="submit"
      @reset="reset"
    >
      <template v-for="(_, name) in slots" :key="name" #[name]="slotData">
        <slot
          :name="name"
          v-bind="slotData"
          :validate="validate"
          :validate-silently="validateSilently"
          :submit="submit"
          :reset="reset"
        />
      </template>
    </MForm>
  </VForm>
</template>

<script setup>
import { Form as VForm } from 'vee-validate'
import {
  ref,
  defineProps,
  defineEmits,
  defineExpose,
  provide,
  getCurrentInstance,
  useSlots,
} from 'vue'
import { useNotifications } from '../composables/useNotifications'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FlotoForm',
  inheritAttrs: false,
})
const props = defineProps({
  // eslint-disable-next-line
  showNotification: { type: Boolean, default: true },
  layout: { type: String, default: 'vertical' }, // Pass through to MForm
})

const emit = defineEmits(['submit', 'reset'])
const slots = useSlots()
const observer = ref(null)
const isSubmitting = ref(false)

const instance = getCurrentInstance()

// composable
const { errorNotification } = useNotifications()
const { t } = useI18n()

// Create the context object
const flotoFormContext = {}
Object.defineProperty(flotoFormContext, 'form', {
  enumerable: true,
  get: () => instance && instance.proxy,
})

// Provide it to descendants
provide('flotoFormContext', flotoFormContext)

const validate = () => {
  return observer.value.validate().then((response) => {
    const e = new Error('invalid')
    e._handled = true
    return response.valid ? Promise.resolve(true) : Promise.reject(e)
  })
}
// Validity without touching fields or filling the error bag — lets callers keep an action
// disabled until every mounted required field is filled, with no red text while typing.
const validateSilently = () => {
  if (!observer.value) return Promise.resolve(false)
  return Promise.resolve(observer.value.validate({ mode: 'silent' })).then((result) =>
    typeof result === 'boolean' ? result : Boolean(result?.valid)
  )
}

const submit = () => {
  // Guard against rapid double-clicks: validate() is async; without this guard,
  // a second click before the first validate() resolves would emit 'submit' twice
  // and cause duplicate API submissions (TFS-40408).
  if (isSubmitting.value) return
  isSubmitting.value = true
  // First validate the form
  validate()
    .then((isValid) => {
      if (isValid) {
        emit('submit')
      } else {
        if (props.showNotification) {
          errorNotification({
            message: t('error') || 'Error',
            description: t('validation_failed_message') || 'Validation failed',
            key: 'formError',
          })
        }
      }
    })
    .catch(() => {
      if (props.showNotification) {
        errorNotification({
          message: t('error') || 'Error',
          description: t('validation_failed_message') || 'Validation failed',
          key: 'formError',
        })
      }
    })
    .finally(() => {
      isSubmitting.value = false
    })
}
const reset = () => {
  requestAnimationFrame(() => {
    // In vee-validate v4, the reset method is called resetForm
    if (observer.value.resetForm) {
      observer.value.resetForm()
    } else if (observer.value.reset) {
      observer.value.reset()
    } else {
      // Fallback: manually reset all fields
      const fields = observer.value.getValues ? observer.value.getValues() : {}
      Object.keys(fields).forEach((key) => {
        observer.value.setFieldValue(key, '')
      })
    }
    emit('reset')
  })
}
defineExpose({
  validate,
  validateSilently,
  submit,
  reset,
})
</script>
