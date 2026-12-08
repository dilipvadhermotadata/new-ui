<template>
  <MRow :gutter="0" class="h-full w-full flex-nowrap">
    <MCol
      :size="2"
      class="admin-side-panel relative border-r border-[var(--border-color)] overflow-hidden bg-[var(--page-background-color)]"
      style="height: 100%"
    >
      <div class="absolute inset-0 flex flex-col overflow-hidden">
        <!-- Drag Signature Section (Fixed Header) -->
        <div class="p-2 border-b border-[var(--border-color)] flex-shrink-0">
          <h5 class="text-primary">
            {{ t('drag_signature_to_document') }}
          </h5>
          <!-- <MIcon name="info-circle" size="xs" /> -->
          <div
            class="p-2.5 mb-2 bg-[var(--neutral-lightest)] rounded-lg flex items-center justify-between cursor-move group"
            draggable="true"
            @dragstart="handleDragStart($event, 'signature')"
          >
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <MIcon name="file-signature" size="md" class="text-neutral-light shrink-0" />
              <p class="font-semibold text-[var(--page-text-color)] truncate">
                {{
                  activeSigner && activeSigner.signerAlias
                    ? t('signature_signer', {
                        signer: activeSigner.signerAlias,
                      })
                    : t('signature')
                }}
              </p>
            </div>
            <MIcon name="drag" class="text-neutral-light shrink-0" />
          </div>
          <p class="text-neutral-light">
            {{ t('place_the_signature_on_the_document') }}
          </p>
        </div>

        <div class="p-2 flex-shrink-0">
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0 block">
              <p class="tracking-wider font-semibold text-md text-[var(--page-text-color)]">
                {{ t('add_signer') }}
              </p>
              <p class="truncate text-[var(--page-text-color)]">
                {{ t('add_users_to_sign_the_document') }}
              </p>
            </div>
            <MTooltip v-if="signers.length >= MAX_SIGNERS">
              <template #trigger>
                <MButton variant="primary" shape="circle" disabled>
                  <MIcon name="plus" />
                </MButton>
              </template>
              {{ t('max_signers_reached', { max: MAX_SIGNERS }) }}
            </MTooltip>
            <MButton v-else variant="primary" shape="circle" @click="addSigner">
              <MIcon name="plus" />
            </MButton>
          </div>
        </div>
        <div class="flex-1 min-h-0 pb-20 overflow-y-auto px-2 py-2">
          <DocumentSignersList
            :module="module"
            :resource-id="serviceCatalogId || undefined"
            :signers="signers"
            :sequential-send="sequentialLocal"
            :active-signer-id="activeSignerId"
            :open-signer-panel-key="openSignerPanelKey"
            @update:signers="(payload) => emit('update:signers', payload)"
            @update:activeSignerId="setActiveSignerId"
            @update:openSignerPanelKey="setOpenSignerPanelKey"
          />
        </div>

        <!-- Sequential Send Toggle (Fixed Footer) -->
        <div
          class="absolute inset-x-0 bottom-0 flex-shrink-0 justify-end border-t border-[var(--border-color)] p-4 bg-[var(--page-background-color)]"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              <span class="block font-bold tracking-wider text-md">{{ t('sequential_send') }}</span>
              <p class="m-0 truncate text-neutral-light">
                {{ t('send_for_signing_in_order') }}
              </p>
            </div>
            <MSwitch v-model:checked="sequentialLocal" size="small" class="shrink-0" />
          </div>
        </div>
      </div>
    </MCol>

    <!-- Center Panel: Rich Editor -->
    <MCol
      :size="5"
      class="h-full border-r border-[var(--border-color)] flex flex-col overflow-hidden bg-[var(--page-background-color)]"
    >
      <!-- Editor Header (Fixed) -->
      <div
        class="p-3 flex items-center justify-between flex-shrink-0 bg-[var(--page-background-color)]"
      >
        <h5 class="font-bold mb-0 tracking-widest text-[var(--page-text-color)]">
          {{ t('document_editor') }}
        </h5>
        <div class="flex items-center gap-2">
          <span v-if="module" class="document-editor-placeholder-trigger">
            <KeywordSelector
              ref="placeholderKeywordSelectorRef"
              :module-name="module"
              :available-keywords="serviceCatalogKeywords"
              placement="bottomRight"
              :trigger-text="t('insert_placeholder')"
              @selected="insertPlaceholder"
              @hide="placeholderKeywordSelectorHide"
            />
          </span>
          <input
            ref="docxFileInputRef"
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            class="hidden"
            @change="onDocxFileSelected"
          />
          <MTooltip>
            <template #trigger>
              <MButton
                variant="primary"
                ghost
                size="xs"
                :loading="docxConverting"
                :disabled="docxConverting"
                @click="handleDocxUpload"
                class="gap-1.5 h-7 text-[10px] uppercase px-3 shadow-none"
              >
                <MIcon name="upload" size="xs" />
                {{ t('upload_document_docx') }}
              </MButton>
            </template>
            {{ t('max_file_size_25_mb') }}
          </MTooltip>
        </div>
      </div>

      <!-- Rich Editor Container (has built-in scrolling) -->
      <div class="flex-1 min-h-0 m-4 overflow-hidden">
        <FlotoRichEditor
          ref="richEditorRef"
          :key="editorContentKey"
          :model-value="contentForEditor"
          @update:model-value="onEditorContentUpdate"
          :placeholder="t('placeholder_text')"
          :min-rows="editorMinRows"
          :max-height="editorMaxHeight"
          class="h-full w-full"
        />
      </div>
    </MCol>

    <!-- Right Panel: Document Preview (layout like reference) -->
    <MCol :size="5" class="h-full flex flex-col overflow-hidden bg-[var(--page-background-color)]">
      <!-- Document Preview Header (ref so we can scroll it back into view after PDF download) -->
      <div
        ref="previewHeaderRef"
        class="p-3 border-b border-[var(--border-color)] flex items-center justify-between flex-shrink-0 px-6 bg-[var(--page-background-color)]"
      >
        <div>
          <h5 class="font-bold block m-0 text-[var(--page-text-color)]">
            {{ t('document_preview') }}
          </h5>
          <p class="m-0 mt-0.5 block">
            {{ t('preview_the_document_layout_in_a4_size') }}
          </p>
        </div>
        <div class="flex items-center gap-3">
          <!-- Zoom Controls (minus, %, plus, fit) -->
          <div class="flex items-center gap-2 p-1.5 px-3 rounded-md">
            <MIcon
              name="zoom-out"
              class="text-[var(--neutral-regular)] cursor-pointer hover:text-primary transition-colors"
              @click="zoom = Math.max(10, zoom - 5)"
            />
            <p class="font-bold min-w-[32px] text-center text-[var(--page-text-color)] m-0">
              {{ zoom }}%
            </p>
            <MIcon
              name="zoom-in"
              class="text-[var(--neutral-regular)] cursor-pointer hover:text-primary transition-colors"
              @click="zoom = Math.min(200, zoom + 5)"
            />
            <MIcon
              name="column-width"
              size="xs"
              class="text-[var(--neutral-regular)] cursor-pointer hover:text-primary transition-colors ml-0.5"
              :title="t('fit_to_page') || 'Fit to page'"
              @click="zoom = ZOOM_FIT"
            />
          </div>
          <!-- <MButton
            variant="primary"
            size="xs"
            @click="handleDownloadPdf"
            :loading="downloading"
            class="gap-1.5 h-8 text-[11px] uppercase px-3"
            :title="
              t('download_pdf_print_hint')
            "
          >
            <MIcon name="download" size="xs" />
            {{ t("download_pdf") }}
          </MButton> -->
        </div>
      </div>

      <!-- PDF Preview: same DOM is used for screen and print → editor, preview, PDF identical -->
      <div
        ref="pdfDownloadPrintAreaRef"
        class="pdf-download-print-area h-full flex flex-col min-h-0"
      >
        <FlotoScrollView ref="previewScrollRef" class="h-full">
          <PdfPreview
            ref="pdfPreviewRef"
            :content="contentForPdfPreview"
            :zoom="zoom"
            :fields="normalizedFieldsForPreview"
            :insert-signature-as-html="insertSignatureAsHtml"
            :content-only-for-export="contentOnlyForExport"
            @update:fields="handleFieldsUpdate"
            @field-removed="handleFieldRemoved"
            @insert-signature-html="handleInsertSignatureHtml"
          />
        </FlotoScrollView>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { getServiceCatalogKeywordsApi } from '@/state/keyword/api'
// mammoth is loaded lazily at point-of-use in onDocxFileSelected
import {
  stripSignatureTagsFromHtml,
  stripPreviewArtifactsFromHtml,
  mergeSignatureTagsBack,
  buildSignatureInlineHtml,
} from '@/modules/digital-signature/utils/document-content-utils.js'
import { usePdfExport } from '@/modules/digital-signature/composables/usePdfExport.js'
import PdfPreview from '../../pdf-preview.vue'
import DocumentSignersList from '@/modules/digital-signature/components/document-signers-list.vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'

// --- Constants ---
const SIGNER_COLOR = 'var(--neutral-light)'
const RESERVED_SPACE = 340
const MIN_EDITOR_HEIGHT = 300
const LINE_HEIGHT = 22
const ZOOM_DEFAULT = 100
const ZOOM_FIT = 85
const MIN_EDITOR_ROWS = 10
const MAX_DOCX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB

const props = defineProps({
  /** Module from first step (template details), e.g. "request" – used for approval supportedData */
  module: { type: String, default: '' },
  /** Selected service catalog id – required to fetch placeholders for the service_catalog module */
  serviceCatalogId: { type: [Number, String], default: 0 },
  content: { type: String, default: '' },
  templateFile: { type: Object, default: null },
  signers: { type: Array, required: true },
  fields: { type: Array, required: true },
  sequentialSend: { type: Boolean, default: true },
})

const emit = defineEmits([
  'update:content',
  'update:templateFile',
  'update:signers',
  'update:fields',
  'update:sequentialSend',
])

const { t } = useI18n()
const { errorNotification, successNotification } = useNotifications()
const zoom = ref(ZOOM_DEFAULT)
const docxFileInputRef = ref(null)
const docxConverting = ref(false)
const activeSignerId = ref(props.signers[0]?.id)
const openSignerPanelKey = ref(props.signers[0]?.id || null)
const sequentialLocal = ref(props.sequentialSend)
const pdfPreviewRef = ref(null)
const pdfDownloadPrintAreaRef = ref(null)
const previewHeaderRef = ref(null)
const previewScrollRef = ref(null)
const richEditorRef = ref(null)
const downloading = ref(false)
const editorContent = ref(props.content)
const editorContentKey = ref(0)
const contentOnlyForExport = ref(false)
const insertSignatureAsHtml = ref(false)
const isDraggingOver = ref(false)
const viewportHeight = ref(typeof window !== 'undefined' ? window.innerHeight : 768)

// Service-catalog placeholders are served by the per-catalog endpoint
// (/service_catalog/{id}/keywords), not the generic /{module}/keywords one, so the
// keyword store gate excludes them. Fetch them here and feed KeywordSelector via
// :available-keywords (mirrors print-template-form). undefined for other modules so
// they keep using the store. See bug: placeholders empty for Service Request templates.
const serviceCatalogKeywords = ref(undefined)

const loadServiceCatalogKeywords = () => {
  if (props.module !== Constants.SERVICE_CATALOG) {
    serviceCatalogKeywords.value = undefined
    return
  }
  const catalogId = Number(props.serviceCatalogId) || 0
  if (!catalogId) {
    serviceCatalogKeywords.value = {}
    return
  }
  getServiceCatalogKeywordsApi(catalogId)
    .then((data) => {
      serviceCatalogKeywords.value = data?.keywords ?? {}
    })
    .catch(() => {
      serviceCatalogKeywords.value = {}
    })
}

watch(() => [props.module, props.serviceCatalogId], loadServiceCatalogKeywords, {
  immediate: true,
})

watch(
  () => props.content,
  (val) => {
    if (val == null) return
    if (val === editorContent.value) return
    if (val === '' && editorContent.value !== '') return
    editorContent.value = val
  }
)
watch(
  () => props.sequentialSend,
  (val) => (sequentialLocal.value = val)
)
watch(
  () => sequentialLocal.value,
  (val) => {
    if (val !== props.sequentialSend) emit('update:sequentialSend', val)
  }
)
watch(
  () => props.signers,
  (list) => {
    if (!list.length) {
      activeSignerId.value = null
      openSignerPanelKey.value = null
      return
    }

    const hasActiveSigner = list.some((signer) => signer.id === activeSignerId.value)
    if (!hasActiveSigner) {
      activeSignerId.value = list[0].id
    }

    const hasOpenPanel = list.some((signer) => signer.id === openSignerPanelKey.value)
    if (!hasOpenPanel) {
      openSignerPanelKey.value = activeSignerId.value || list[0].id
    }

    // Remove orphaned fields whose signer no longer exists
    const currentFields = props.fields || []
    if (currentFields.length > 0) {
      const signerIds = new Set(list.map((s) => String(s.id ?? '')))
      const cleanedFields = currentFields.filter(
        (f) => !f.signerId || signerIds.has(String(f.signerId))
      )
      if (cleanedFields.length !== currentFields.length) {
        emit('update:fields', cleanedFields)
      }
    }
  },
  { deep: true, immediate: true }
)

const activeSigner = computed(() => props.signers.find((s) => s.id === activeSignerId.value))

/** Editor sees only body text – no signature fields, no page numbers, no preview chrome */
const contentForEditor = computed(() => stripSignatureTagsFromHtml(editorContent.value))

/** Current document content (editor state takes precedence over prop for consistency on save) */
const effectiveContent = computed(() => editorContent.value || props.content || '')

const contentForPreview = computed(() => stripPreviewArtifactsFromHtml(effectiveContent.value))

const contentForPdfPreview = computed(() => {
  const c = effectiveContent.value
  if (c.includes('positioned-signature-field') || c.includes('pdf-content-wrapper')) {
    return c
  }
  return contentForPreview.value
})

// Normalize fields for PdfPreview: ensure pageIndex and signer display fields so preview and download match
const normalizedFieldsForPreview = computed(() => {
  const fields = props.fields || []
  const signerMap = new Map((props.signers || []).map((s) => [String(s.id ?? ''), s]))
  return fields.map((f, index) => {
    const signer = signerMap.get(String(f.signerId ?? ''))
    return {
      ...f,
      id: f.id ?? `field-${index}-${f.signerId ?? ''}`,
      pageIndex: f.pageIndex ?? 0,
      signerAlias: signer?.signerAlias || f.signerAlias,
      signerName: f.signerName ?? f.signerRole,
      signerColor: f.signerColor ?? SIGNER_COLOR,
      width: f.width ?? 150,
      height: f.height ?? 60,
    }
  })
})

const editorMaxHeight = computed(() => {
  const availableHeight = viewportHeight.value - RESERVED_SPACE
  return Math.max(MIN_EDITOR_HEIGHT, availableHeight)
})

const editorMinRows = computed(() => {
  const rows = Math.floor(editorMaxHeight.value / LINE_HEIGHT)
  return Math.max(MIN_EDITOR_ROWS, rows)
})

const MAX_SIGNERS = 10

const addSigner = () => {
  if (props.signers.length >= MAX_SIGNERS) {
    errorNotification({
      message: t('max_signers_reached', { max: MAX_SIGNERS }),
    })
    return
  }
  const newList = [...props.signers]
  const order = newList.length + 1
  const id = Date.now().toString()
  newList.push({
    id,
    type: 'ExternalUserSignerConfig',
    anchorString: `signature_${order}`,
    order,
    name: '',
    email: '',
    role: `Signer ${order}`,
    signerAlias: `Signer ${order}`,
    expanded: true,
  })
  emit('update:signers', newList)
  activeSignerId.value = id
  openSignerPanelKey.value = id
}

const setActiveSignerId = (id) => {
  activeSignerId.value = id
}
const setOpenSignerPanelKey = (id) => {
  openSignerPanelKey.value = id
}

// Drag & Drop – store grab offset so drop is correct for both left→right and right→left
const handleDragStart = (e, type) => {
  e.dataTransfer.effectAllowed = 'copy'

  if (activeSigner.value) {
    // Prevent dragging if external signer has empty name or email
    const signerType = activeSigner.value.type || 'ExternalUserSignerConfig'
    if (signerType === 'ExternalUserSignerConfig') {
      const hasName = (activeSigner.value.name ?? '').trim()
      const hasEmail = (activeSigner.value.email ?? '').trim()
      if (!hasName || !hasEmail) {
        e.preventDefault()
        errorNotification({
          message: t('signer_name_and_email_required'),
          description: activeSigner.value.signerAlias || activeSigner.value.role || t('signer'),
        })
        return
      }
    }

    const dragEl = e.currentTarget
    const r = dragEl.getBoundingClientRect()
    const grabX = Math.min(180, Math.max(0, e.clientX - r.left))
    const grabY = Math.min(70, Math.max(0, e.clientY - r.top))

    const signerData = {
      id: activeSigner.value.id,
      name: activeSigner.value.name,
      signerAlias: activeSigner.value.signerAlias,
      role: activeSigner.value.role,
      color: SIGNER_COLOR,
      type: type,
      dragOffsetX: grabX,
      dragOffsetY: grabY,
    }
    e.dataTransfer.setData('application/json', JSON.stringify(signerData))
    e.dataTransfer.setData('text/plain', type)
  }
}

const handleDragOver = (e) => {
  isDraggingOver.value = true
}

const handleDragLeave = (e) => {
  isDraggingOver.value = false
}

const draggedFieldIndex = ref(null)

const handleFieldDragStart = (e, index) => {
  draggedFieldIndex.value = index
  e.dataTransfer.setData('field-index', index.toString())
  e.dataTransfer.effectAllowed = 'move'

  // Create a custom drag image that matches the field size
  const dragImage = e.target.cloneNode(true)
  dragImage.style.position = 'absolute'
  dragImage.style.top = '-9999px'
  dragImage.style.width = '180px'
  dragImage.style.height = '70px'
  dragImage.style.opacity = '0.8'
  document.body.appendChild(dragImage)

  // Set the drag image
  e.dataTransfer.setDragImage(dragImage, 90, 35)

  // Clean up after a short delay
  setTimeout(() => {
    if (document.body.contains(dragImage)) {
      document.body.removeChild(dragImage)
    }
  }, 0)

  // Make the original semi-transparent during drag
  e.target.style.opacity = '0.4'
}

const handleFieldDragEnd = (e, index) => {
  e.target.style.opacity = '1'
  draggedFieldIndex.value = null
}

const removeField = (index) => {
  const next = (props.fields || []).filter((_, i) => i !== index)
  emit('update:fields', next)
}

// PdfPreview emits after drop or remove – just pass through to parent
const handleFieldsUpdate = (updatedFields) => {
  emit('update:fields', updatedFields)
}

const handleFieldRemoved = () => {
  // PdfPreview already emitted update:fields when removing
}

function onEditorContentUpdate(editorVal) {
  const merged = mergeSignatureTagsBack(editorVal, props.content)
  editorContent.value = merged
  if (merged !== props.content) {
    emit('update:content', merged)
  }
}

function insertPlaceholder(keyword) {
  richEditorRef.value?.addContentAtCurrentPosition(` ${keyword.keyword} `)
}

function placeholderKeywordSelectorHide() {
  richEditorRef.value?.focus()
}

const handleInsertSignatureHtml = (payload) => {
  const html = buildSignatureInlineHtml(payload)
  const trimmed = (editorContent.value || props.content || '').trim()
  const newContent = trimmed ? `${trimmed} ${html}` : html
  editorContent.value = newContent
  nextTick(() => emit('update:content', newContent))
}

function getContentForPayload() {
  const baseContent = (editorContent.value || props.content || '').trim()
  let html = baseContent
  const signersList = props.signers || []
  for (const signer of signersList) {
    const signerId = String(signer.id ?? '')
    const anchorString = (signer.anchorString || `signature_${signer.order ?? 1}`)
      .trim()
      .toLowerCase()
    const hasSignerInContent =
      (signerId && html.includes(`data-signer-id="${signerId}"`)) ||
      html.includes(anchorString) ||
      (signer.role && html.includes(signer.role.replace(/</g, '&lt;').replace(/>/g, '&gt;')))
    if (!hasSignerInContent) {
      const payload = {
        signerId,
        signerName: signer.name,
        signerAlias: signer.signerAlias,
        signerRole: signer.role || 'Signer',
        signerColor: SIGNER_COLOR,
      }
      const span = buildSignatureInlineHtml(payload)
      html = html ? `${html} ${span}` : span
    }
  }
  return html || editorContent.value || props.content || ''
}

/** Returns the raw HTML content from the rich editor (no preview, no extra signature spans). */
function getEditorContent() {
  return effectiveContent.value || ''
}

function getFullPreviewHtml() {
  if (contentOnlyForExport.value) {
    return getContentForPayload() || props.content || ''
  }
  const comp = pdfPreviewRef.value
  if (comp) {
    const el = comp.$el?.value ?? comp.$el
    if (el && typeof el.innerHTML === 'string' && el.innerHTML.trim()) return el.innerHTML
  }
  const wrapper = pdfDownloadPrintAreaRef.value
  if (wrapper && typeof wrapper.innerHTML === 'string' && wrapper.innerHTML.trim())
    return wrapper.innerHTML
  return getContentForPayload() || props.content || ''
}

const { handleDownloadPdf } = usePdfExport({
  pdfPreviewRef,
  normalizedFieldsForPreview,
  contentOnlyForExport,
  zoom,
  downloading,
  getFullPreviewHtml,
  getContentForPayload,
})

const handleDocxUpload = () => {
  const input = docxFileInputRef.value
  if (input) {
    input.value = ''
    input.click()
  }
}

const onDocxFileSelected = async (event) => {
  const file = event.target?.files?.[0]
  if (!file) return

  if (file.size > MAX_DOCX_FILE_SIZE) {
    errorNotification({
      message: t('unsupported_file_size'),
      description: t('only_supported_file_size', { fileSize: '25 MB' }),
    })
    if (event.target) event.target.value = ''
    return
  }

  docxConverting.value = true
  try {
    const arrayBuffer = await file.arrayBuffer()
    const mammoth = (await import('mammoth')).default
    const result = await mammoth.convertToHtml({ arrayBuffer })
    const html = result.value?.trim() || ''

    if (html) {
      editorContent.value = html
      emit('update:content', html)
      editorContentKey.value += 1
      await nextTick()
    }
    docxConverting.value = false
  } catch (err) {
    console.error('DOCX conversion failed:', err)
    docxConverting.value = false
  }
}

const validate = () => {
  const contentToCheck = (editorContent.value || props.content || '').trim()
  if (!contentToCheck) {
    errorNotification({
      message: t('document_content_required'),
      description: '',
    })
    return false
  }
  const fields = props.fields || []
  const hasAtLeastOneSignature = fields.length >= 1
  if (!hasAtLeastOneSignature) {
    errorNotification({
      message: t('at_least_one_signature_required'),
      description: t('at_least_one_signature_required_description'),
    })
    return false
  }
  // Every ExternalUserSignerConfig signer must have name and email filled
  const signers = props.signers || []
  const signersWithMissingInfo = signers.filter((s) => {
    const type = s.type || 'ExternalUserSignerConfig'
    if (type !== 'ExternalUserSignerConfig') return false
    return !(s.name ?? '').trim() || !(s.email ?? '').trim()
  })
  if (signersWithMissingInfo.length > 0) {
    const names = signersWithMissingInfo
      .map((s) => s.signerAlias || s.role || `Signer ${s.order ?? ''}`)
      .filter(Boolean)
      .join(', ')
    errorNotification({
      message: t('signer_name_and_email_required'),
      description: names || t('signer'),
    })
    return false
  }
  // Every signer must appear at least once in the PDF preview (in fields)
  const signerIdsInFields = new Set(fields.map((f) => String(f.signerId ?? '')).filter(Boolean))
  const signersNotInPreview = signers.filter((s) => !signerIdsInFields.has(String(s.id ?? '')))
  if (signersNotInPreview.length > 0) {
    const names2 = signersNotInPreview
      .map((s) => s.signerAlias || s.role || `Signer ${s.order ?? ''}`)
      .filter(Boolean)
      .join(', ')
    errorNotification({
      message: t('each_signer_must_be_placed_once'),
      description: names2 || t('signer'),
    })
    return false
  }
  return true
}

let resizeHandler = null
onMounted(() => {
  resizeHandler = () => {
    viewportHeight.value = window.innerHeight ?? viewportHeight.value
  }
  window.addEventListener('resize', resizeHandler, { passive: true })
})
onBeforeUnmount(() => {
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
  }
})

defineExpose({
  validate,
  getContentForPayload,
  getFullPreviewHtml,
  getEditorContent,
})
</script>

<style scoped>
.document-editor-placeholder-trigger :deep(.keyword-trigger) {
  position: static;
  top: auto;
  right: auto;
  line-height: inherit;
}
</style>

<style>
@page {
  size: A4;
  margin: 0;
}
@media print {
  body.printing-pdf * {
    visibility: hidden;
  }
  body.printing-pdf .pdf-download-print-area,
  body.printing-pdf .pdf-download-print-area * {
    visibility: visible;
  }
  body.printing-pdf .pdf-download-print-area {
    position: fixed !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    height: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    z-index: 99999 !important;
  }
}
</style>
