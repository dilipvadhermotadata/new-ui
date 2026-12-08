<template>
  <Codemirror
    :model-value="currentValue"
    :extensions="extensions"
    :disabled="disabled"
    :style="{
      maxHeight: '200px',
      overflow: 'auto',
      minHeight: '200px',
      borderColor: 'var(--border-color)',
      borderWidth: '1px',
      borderRadius: '4px',
    }"
    @update:model-value="onCodeChange"
    v-bind="attrs"
  />
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { Codemirror } from 'vue-codemirror'
import { basicSetup } from 'codemirror'
import { EditorView } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { html } from '@codemirror/lang-html'
import { javascript } from '@codemirror/lang-javascript'
import { sql } from '@codemirror/lang-sql'
import { xml } from '@codemirror/lang-xml'
import { oneDark } from '@codemirror/theme-one-dark'

defineOptions({
  name: 'CodeEditor',
})

// Props
const props = defineProps({
  modelValue: { type: [String, Object, Array], default: undefined },
  value: { type: [String, Object, Array], default: undefined }, // For backward compatibility
  options: {
    type: Object,
    default() {
      return {}
    },
  },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// Attrs for event forwarding
const attrs = useAttrs()

// State management
const { theme } = usePreferenceComputed()

// Default options
const defaultOptions = {
  tabSize: 2,
  lineNumbers: true,
}

// Computed value - use modelValue first, then value for backward compatibility
const currentValue = computed(() => props.modelValue ?? props.value)

// Language extensions based on mode
const getLanguageExtension = (mode) => {
  switch (mode) {
    case 'text/html':
    case 'htmlmixed':
      return html()
    case 'javascript':
    case 'text/javascript':
      return javascript()
    case 'sql':
    case 'text/x-mysql':
      return sql()
    case 'xml':
    case 'text/xml':
      return xml()
    default:
      return html() // Default to HTML
  }
}

// CodeMirror extensions
const extensions = computed(() => {
  const exts = [
    basicSetup,
    EditorView.lineWrapping,
    getLanguageExtension(props.options.mode || 'text/html'),
  ]

  // Add theme
  if (theme.value === 'dark_theme') {
    exts.push(oneDark)
  }

  // Add disabled state
  if (props.disabled) {
    exts.push(EditorState.readOnly.of(true))
  }

  return exts
})

// Event handlers
const onCodeChange = (value) => {
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
