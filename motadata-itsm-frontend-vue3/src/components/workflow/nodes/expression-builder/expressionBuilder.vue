<template>
  <ExpressionProvider
    ref="expressionProvider"
    :model-value="expressionModelValue"
    @update:model-value="onProviderUpdate"
    :hide-output-type="hideOutputType"
  >
    <div class="relative w-full expression-builder">
      <MPopover
        :open="drawerOpen"
        :trigger="[]"
        placement="left"
        overlay-class-name="wf-expr-pop-overlay"
        :get-popup-container="popupContainer"
        :destroy-tooltip-on-hide="true"
      >
        <template #trigger>
          <MInput
            :placeholder="t('select')"
            :model-value="selectedLabel"
            :type="multiline ? 'textarea' : undefined"
            :rows="multiline ? 8 : undefined"
            readonly
            @click="openDrawer"
          />
        </template>
        <template #content>
          <div class="wf-expr-pop" @keydown.esc.stop.prevent>
            <!-- Header -->
            <div class="wf-expr-pop__head">
              <div class="flex items-center gap-2 min-w-0">
                <span class="wf-expr-title">{{ t('expression_builder') }}</span>
                <a
                  class="text-[var(--page-link-color)] text-sm inline-flex items-center gap-1 shrink-0 no-underline hover:underline"
                  :href="DOC_LINKS.expression"
                  target="_blank"
                  rel="noopener"
                >
                  {{ t('doc') }} <MIcon name="external-link" size="xs" />
                </a>
              </div>
              <div class="wf-expr-head-actions">
                <div v-if="!hideOutputType" class="wf-expr-output-type">
                  <span class="wf-expr-output-type__label">
                    {{ t('output_type') }} <span class="wf-expr-required">*</span>
                  </span>
                  <FlotoDropdownPicker
                    v-model="selectedOutputType"
                    as-input
                    :allow-clear="false"
                    :placeholder="t('select')"
                    :options="outputTypeOptions"
                    class="wf-expr-output-type__picker"
                  />
                </div>
                <MRadioGroup v-model="mode" as-button :options="modeOptions" />
              </div>
            </div>

            <ExpressionTokenInput class="wf-expr-pop__expr" :multiline="multiline" />

            <!-- Body: master-detail (build) or 2-column test -->
            <div class="wf-expr-pop__body">
              <FunctionsAndOperatorsPanel v-if="mode === 'build'" />
              <ExpressionInputArea v-else mode="test" />
            </div>

            <!-- Footer -->
            <div class="wf-expr-pop__foot">
              <MButton type="button" variant="default" class="floto-btn" @click="handleReset">
                {{ t('reset') }}
              </MButton>
              <div class="flex items-center gap-2">
                <MButton
                  type="button"
                  variant="default"
                  class="floto-btn"
                  @click="handleDrawerHide"
                >
                  {{ t('cancel') }}
                </MButton>
                <MButton
                  type="button"
                  class="floto-btn floto-btn-primary"
                  :loading="isChecking"
                  @click="handleSaveDirect"
                >
                  {{ t('save') }}
                </MButton>
              </div>
            </div>
          </div>
        </template>
      </MPopover>
    </div>
  </ExpressionProvider>
</template>

<script setup>
import { ref, computed, watch, nextTick, inject, defineAsyncComponent } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { DOC_LINKS } from '@/components/workflow/helpers/doc-links'
import ExpressionProvider from './ExpressionProvider.vue'
import ExpressionInputArea from './ExpressionInputArea.vue'
import FunctionsAndOperatorsPanel from './FunctionsAndOperatorsPanel.vue'

defineOptions({ name: 'ExpressionBuilder' })

const ExpressionTokenInput = defineAsyncComponent(() => import('./ExpressionTokenInput.vue'))

const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

// Committed origin of the host SelectorCombo (null when used standalone, e.g. branch-input).
const selectorComboOrigin = inject('selectorComboOrigin', null)

const props = defineProps({
  modelValue: { type: [String, Number, Object], default: '' },
  hideOutputType: { type: Boolean, default: false },
  isArray: { type: Boolean, default: false },
  // Line breaks are kept in the editor and shown in the field (e.g. a webhook JSON body).
  multiline: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'add-array-reference'])

const expressionProvider = ref(null)
const drawerOpen = ref(false)
const isSaving = ref(false)
// Separate from isSaving, which lets the provider's live edits through to the bound value.
const isChecking = ref(false)
const currentDisplayExpression = ref('')
// 'build' = function/operator picker; 'test' = reference values + result.
const mode = ref('build')
const modeOptions = [
  { text: t('build'), key: 'build', value: 'build' },
  { text: t('test'), key: 'test', value: 'test' },
]

const selectedLabel = computed(() => currentDisplayExpression.value)

const expressionModelValue = computed(() => {
  const v = props.modelValue
  if (v && typeof v === 'object') return v.expression ? v : ''
  if (typeof v === 'string') {
    if (v.includes('$.ExpressionValueRest.')) return v
    if (v.includes('$.')) return ''
    if (selectorComboOrigin && selectorComboOrigin.value !== 'expression') return ''
    return v
  }
  return ''
})

// Output Type dropdown (shown in the header unless `hideOutputType`). The options
// and the selected value live in ExpressionProvider; we drive them through its ref
// so the dropdown can sit in the popover header next to the Build/Test toggle.
const outputTypeOptions = computed(() => {
  const types = expressionProvider.value?.outputTypes || []
  return types.map((type) => ({
    key: type,
    value: type,
    text: tc(type),
    label: tc(type),
  }))
})

const selectedOutputType = computed({
  get() {
    return expressionProvider.value?.selectedOutputType || 'string'
  },
  set(value) {
    if (expressionProvider.value) {
      expressionProvider.value.setOutputType(value)
    }
  },
})

watch(
  () => props.modelValue,
  () => {
    nextTick(() => {
      if (expressionProvider.value) {
        currentDisplayExpression.value = expressionProvider.value.displayExpression
      }
    })
  },
  { immediate: true }
)

// Render the popover into <body> (matches the old teleport). `document` isn't
// available in template scope, so the container is provided from here.
const popupContainer = () => document.body

// MPopover handles positioning/anchoring; we just drive the open state and load
// the current expression for the trigger label.
function openDrawer() {
  isSaving.value = false
  drawerOpen.value = true
  mode.value = 'build'
  nextTick(() => {
    if (expressionProvider.value) {
      currentDisplayExpression.value = expressionProvider.value.displayExpression
    }
  })
}

// Restore the expression to the last-saved value (the bound modelValue).
function handleReset() {
  if (expressionProvider.value) {
    expressionProvider.value.setExpression(expressionModelValue.value, { fromStore: true })
  }
}

// The provider emits on every live edit; only a Save (isSaving) may reach the outer field.
function onProviderUpdate(val) {
  if (isSaving.value) emit('update:modelValue', val)
}

function refuseSave(reason) {
  errorNotification({ message: t('error'), description: reason, duration: 5 })
}

// A second click or a Cancel must not be overtaken by the answer to the first click.
// A server that cannot answer lets Save through rather than trapping the user.
async function checkBeforeSave() {
  if (isChecking.value || !expressionProvider.value) return false
  const wasOpen = drawerOpen.value
  isChecking.value = true
  let problem
  try {
    ;({ problem } = await expressionProvider.value.validateExpression())
  } finally {
    isChecking.value = false
  }
  if (wasOpen && !drawerOpen.value) return false
  if (problem) refuseSave(problem.message)
  return !problem
}

// Save from the popup (no FlotoDrawerForm submit slot needed).
async function handleSaveDirect() {
  if (!(await checkBeforeSave())) return

  isSaving.value = true
  expressionProvider.value.emitChange()
  if (props.isArray) {
    emit('add-array-reference', true)
  }
  nextTick(() => {
    if (expressionProvider.value) {
      currentDisplayExpression.value = expressionProvider.value.displayExpression
    }
    isSaving.value = false
    drawerOpen.value = false
  })
}

function handleDrawerHide() {
  if (!isSaving.value && expressionProvider.value) {
    // Restore through the same filter Reset/init use — the raw modelValue may be a bare
    // reference ($.foo), which is not an expression and must not land in the builder.
    expressionProvider.value.setExpression(expressionModelValue.value, { fromStore: true })
  }
  isSaving.value = false
  drawerOpen.value = false
}
</script>

<!-- Component-local styles (scoped) -->
<style lang="less" scoped src="./expressionBuilder.less"></style>
<!-- MPopover overlay styles — NOT scoped (rendered into <body>); every rule is
     nested under the single `.wf-expr-pop-overlay` root so nothing leaks globally. -->
<style lang="less" src="./expressionBuilderOverlay.less"></style>
