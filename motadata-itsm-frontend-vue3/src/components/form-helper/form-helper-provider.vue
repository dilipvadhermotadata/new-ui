<template>
  <slot :form-helper="formHelper" />
</template>

<script setup>
import { provide, onUnmounted, toRef } from 'vue'
import { useFormHelper } from './useFormHelper'

defineOptions({
  name: 'FormHelperProvider',
})

const props = defineProps({
  // Scripts under a disabled form may relabel options but never change the form.
  readOnly: { type: Boolean, default: false },
})

// Create form helper instance
const formHelper = useFormHelper({ readOnly: toRef(props, 'readOnly') })

// Provide form helper to child components
provide('formHelper', formHelper)

// Vue 2 parity: also provide formScriptContext with a getter `form`
// so consumers using `inject('formScriptContext')` receive a `{ form }` object
// that always reflects the current formHelper instance
const formScriptContext = {}
Object.defineProperty(formScriptContext, 'form', {
  enumerable: true,
  get: () => formHelper,
})
provide('formScriptContext', formScriptContext)

// Cleanup on unmount
onUnmounted(() => {
  if (formHelper.cleanup) {
    formHelper.cleanup()
  }
})
</script>
