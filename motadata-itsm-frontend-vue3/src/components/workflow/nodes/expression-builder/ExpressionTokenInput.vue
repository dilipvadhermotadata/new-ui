<template>
  <div class="expr-token-field">
    <div class="expr-token-box" :class="{ 'is-invalid': hasProblem }" @click.self="focusEditor">
      <MButton variant="transparent" class="expr-addref" @click.stop="openReferenceSelector">
        <MIcon name="link" size="sm" class="-mr-1" />{{ __t('add_ref') }}
      </MButton>

      <!-- Anchor for the reference selector popover — sits under the "add ref"
           button so the popover opens right beside it. -->
      <div class="expr-ref-host">
        <ReferenceFieldSelector
          ref="referenceSelector"
          :expression-mode="true"
          :hide-input="true"
          placement="bottomRight"
          @update:model-value="onReferenceSelected"
        />
      </div>

      <div ref="editorHost" class="expr-editor" />

      <MButton
        v-if="expressionContext.backendExpression"
        variant="transparent"
        class="expr-clear"
        @click.stop="expressionContext.setExpression('')"
      >
        {{ t('clear') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { EditorView, placeholder } from '@codemirror/view'
import { EditorState, StateEffect } from '@codemirror/state'
import ReferenceFieldSelector from '../reference-field-selector.vue'
import {
  expressionEditorExtensions,
  insertFunction as insertFunctionAt,
  insertText,
} from './expression-editor-extensions'
import { expressionProblems } from './expression-language'
import { createProblemDescriber } from './expression-problem-text'

defineOptions({ name: 'ExpressionTokenInput' })

const props = defineProps({
  multiline: { type: Boolean, default: false },
})

const { t, tc, __t, __tc } = useI18n()
const expressionContext = inject('expressionContext')

// The red border (and aria-invalid) is the only sign here; the wording appears on Save and in
// the Test result.
const hasProblem = computed(() => Boolean(expressionContext.problems?.length))

const referenceSelector = shallowRef(null)
const editorHost = shallowRef(null)
const editorView = shallowRef(null)

// Indexed once per load rather than walked for every function on every keystroke.
const functionsByName = computed(() => {
  const index = new Map()
  for (const group of expressionContext.functionsAndOperators || []) {
    for (const category of group.tabs || []) {
      for (const func of category.tabs || []) index.set(func.name, func)
    }
  }
  return index
})

const findFunction = (name) => functionsByName.value.get(name) || null
const knownFunctionNames = computed(() => [...functionsByName.value.keys()])

// Stable across updates: the checks compare options by the functions they hold.
const problemOptions = {
  findFunction,
  get knownFunctions() {
    return knownFunctionNames.value
  },
  isKnownReference: (reference) => expressionContext.isReferenceResolvable(reference),
  describeProblem: createProblemDescriber({ t, tc, __t, __tc }),
}

function reportProblems(view) {
  expressionContext.setProblems(expressionProblems(view.state, problemOptions))
}

function editorExtensions() {
  return [
    placeholder(__t('build_an_expression')),
    ...expressionEditorExtensions({
      findFunction,
      resolveLabel: (raw) => expressionContext.convertToDisplayFormat(raw),
      removeLabel: t('remove'),
      multiline: props.multiline,
    }),
    // Read on every editor update; the watch below forces one when the answer changes.
    EditorView.contentAttributes.of(() => ({ 'aria-invalid': String(hasProblem.value) })),
    EditorView.updateListener.of((update) => {
      const doc = update.state.doc.toString()
      if (update.docChanged && doc !== expressionContext.backendExpression) {
        expressionContext.setExpression(doc)
      }
      if (update.docChanged) reportProblems(update.view)
    }),
  ]
}

// Not vue-codemirror: it always seeds `basicSetup`, which this field must not have.
// The caret starts at the end, so a function or reference picked without clicking the box
// is appended, as the old token box did.
function createEditor() {
  const doc = expressionContext.backendExpression || ''
  editorView.value = new EditorView({
    parent: editorHost.value,
    state: EditorState.create({
      doc,
      selection: { anchor: doc.length },
      extensions: editorExtensions(),
    }),
  })
}

// The catalogue can arrive after the popover opened; until then calls stay plain text.
watch(functionsByName, () => {
  const view = editorView.value
  if (!view) return
  view.dispatch({ effects: StateEffect.reconfigure.of(editorExtensions()) })
  reportProblems(view)
})

watch(hasProblem, () => editorView.value?.dispatch({}))

// Reset / Cancel / Clear / reopening load a new expression through the provider.
watch(
  () => expressionContext.backendExpression,
  (value = '') => {
    const view = editorView.value
    if (view && value !== view.state.doc.toString()) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
        selection: { anchor: value.length },
      })
    }
  }
)

function focusEditor() {
  editorView.value?.focus()
}

function insertFunction(func, kind) {
  if (editorView.value) insertFunctionAt(editorView.value, func, kind)
}

function insertReference(backend) {
  if (editorView.value) insertText(editorView.value, backend)
}

function onReferenceSelected(data) {
  const value = typeof data === 'object' && data?.value ? data.value : data
  if (!value) return
  const { backend } = expressionContext.registerReference(value, data)
  insertReference(backend)
}

function openReferenceSelector() {
  referenceSelector.value?.openDrawer()
}

onMounted(() => {
  createEditor()
  reportProblems(editorView.value)
  expressionContext.registerTokenApi({ insertFunction, insertReference })
})

onBeforeUnmount(() => {
  // Leaving these registered hands the provider closures over a destroyed view.
  expressionContext.registerTokenApi(null)
  editorView.value?.destroy()
})
</script>

<style lang="less" scoped src="./ExpressionTokenInput.less"></style>
