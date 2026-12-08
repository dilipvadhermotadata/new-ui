<template>
  <MModal
    v-model:open="internalOpen"
    :title="title"
    :mask-closable="true"
    :destroy-on-close="true"
    :width="1200"
    :overlay-class-name="MODAL_WRAP_CLASS"
  >
    <!-- TFS-51037: MODAL_WRAP_CLASS lets the popover click guard (script) recognise this modal. -->
    <div class="import-html-modal-body">
      <div class="import-html-input">
        <label class="import-html-label">{{ htmlInputLabel }}</label>
        <Codemirror
          :model-value="rawHtml"
          :extensions="codeMirrorExtensions"
          @update:model-value="onCodeChange"
          class="import-html-codemirror"
        />
      </div>
      <div class="import-html-preview">
        <label class="import-html-label">{{ previewLabel }}</label>
        <div ref="previewRef" class="import-html-preview-box"></div>
      </div>
    </div>
    <template #footer>
      <MButton variant="default" @click="handleCancel">
        {{ t('cancel') }}
      </MButton>
      <MButton variant="primary" :disabled="!rawHtml.trim()" @click="handleInsert">
        {{ t('insert') }}
      </MButton>
    </template>
  </MModal>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, ref, watch, watchPostEffect } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { basicSetup } from 'codemirror'
import { EditorView } from '@codemirror/view'
import { html as htmlLanguage } from '@codemirror/lang-html'
import { useI18n } from '@/composables/useI18n'
import { cleanRawHtml, renderIsolatedHtml } from '../extensions/RawHtmlBlock'

defineOptions({ name: 'ImportHtmlModal' })

const props = defineProps({
  open: { type: Boolean, default: false },
  value: { type: String, default: '' },
  title: { type: String, default: 'Import HTML' },
})

const emit = defineEmits(['update:open', 'insert'])

const internalOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
})

const { t } = useI18n()

const withFallback = (key, fallback) => {
  const translated = t(key)
  return translated === key ? fallback : translated
}

const htmlInputLabel = computed(() => withFallback('html_input', 'HTML Input'))
const previewLabel = computed(() => withFallback('preview', 'Preview'))

const rawHtml = ref('')

const codeMirrorExtensions = computed(() => [basicSetup, EditorView.lineWrapping, htmlLanguage()])

// Whitespace between tags can render (`<span> </span>`), so it's never stripped or re-indented.
const normalizeHtml = (html) => {
  const trimmed = (html || '').trim()
  return trimmed === '<p></p>' || trimmed === '<p><br></p>' ? '' : trimmed
}

const onCodeChange = (value) => {
  rawHtml.value = value
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      rawHtml.value = normalizeHtml(props.value)
    } else {
      rawHtml.value = ''
    }
  },
  { immediate: true }
)

// TFS-51037: the modal is teleported to <body>, so a host ant popover (e.g. Report/Dashboard Export)
// sees every click in it as an outside click, closes and destroys this editor. Claim them as a nested popup.
const MODAL_WRAP_CLASS = 'import-html-modal-wrap'
const triggerContext = inject('vcTriggerContext', null)
const POINTER_DOWN_EVENTS = ['mousedown', 'touchstart']

const claimPointerDown = (event) => {
  if (event.target instanceof Element && event.target.closest(`.${MODAL_WRAP_CLASS}`)) {
    triggerContext.onPopupMouseDown()
  }
}

const setPointerDownClaim = (enabled) => {
  if (!triggerContext?.onPopupMouseDown) return
  const toggle = enabled ? 'addEventListener' : 'removeEventListener'
  POINTER_DOWN_EVENTS.forEach((type) => document[toggle](type, claimPointerDown, true))
}

watch(() => props.open, setPointerDownClaim, { immediate: true })
onBeforeUnmount(() => setPointerDownClaim(false))

// DOMPurify keeps only the body's children, which loses a template's body font/background.
const withBodyStyle = (html) => {
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const style = body.getAttribute('style')
  return style ? `<div style="${style.replace(/"/g, '&quot;')}">${body.innerHTML}</div>` : html
}

const sanitizedHtml = computed(() => cleanRawHtml(withBodyStyle(rawHtml.value)))

const previewRef = ref(null)
watchPostEffect(() => {
  if (previewRef.value) renderIsolatedHtml(previewRef.value, sanitizedHtml.value)
})

const handleCancel = () => {
  internalOpen.value = false
}

const handleInsert = () => {
  const normalized = normalizeHtml(sanitizedHtml.value)
  emit('insert', normalized)
  internalOpen.value = false
}
</script>

<style scoped>
/* Above the export popover (1030); MModal drops a zIndex prop, so it's set on the wrap class. */
:global(.ant-modal-wrap.import-html-modal-wrap) {
  z-index: 1100;
}

.import-html-modal-body {
  display: flex;
  gap: 16px;
  height: 500px;
}

.import-html-input,
.import-html-preview {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.import-html-label {
  font-weight: 500;
  margin-bottom: 8px;
  color: var(--page-text-color);
  font-size: 14px;
  text-transform: capitalize;
}
.import-html-codemirror:deep(.cm-editor) {
  border: 1px solid var(--border-color) !important;
  border-radius: 4px;
}

.import-html-codemirror {
  flex: 1;
  border: 1px solid var(--border-color) !important;
  border-radius: 4px;
  overflow: hidden;
  min-height: 0;
}

.import-html-codemirror :deep(.cm-editor) {
  height: 100%;
}

.import-html-codemirror :deep(.cm-scroller) {
  overflow: auto;
}

.import-html-preview-box {
  flex: 1;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  overflow-y: auto;
  min-height: 0;
  word-wrap: break-word;
}
</style>
