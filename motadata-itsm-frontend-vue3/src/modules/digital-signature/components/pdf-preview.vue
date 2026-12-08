<template>
  <div ref="rootElement" class="pdf-preview-container h-full w-full flex flex-col">
    <!-- Preview Area with Scroll -->
    <div class="flex-1 overflow-y-auto overflow-x-hidden bg-slate-100/30 custom-scrollbar">
      <div class="flex flex-col items-center py-12 px-4 gap-8">
        <!-- Saved full preview HTML: show as-is so edit matches create -->
        <!-- Structure matches PREVIEW_SAVE_STRUCTURE.md so saved content and edit display match -->
        <div
          v-if="isFullPreviewHtml"
          class="pdf-content-wrapper"
          :style="{
            width: `${A4_WIDTH_PT}pt`,
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'center top',
          }"
          v-html="content"
        />
        <div
          v-else
          class="pdf-content-wrapper"
          :style="{
            width: `${A4_WIDTH_PT}pt`,
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'center top',
          }"
        >
          <!-- Render content with automatic page breaks -->
          <div
            v-for="(page, pageIndex) in renderedPages"
            :key="pageIndex"
            class="pdf-page shadow-2xl bg-white relative mb-8"
            :class="{
              'drag-over': isDraggingOver && currentDragPage === pageIndex,
              'content-only-export': contentOnlyForExport,
            }"
            :style="{
              width: `${A4_WIDTH_PT}pt`,
              height: `${A4_HEIGHT_PT}pt`,
              pageBreakAfter: 'always',
              overflow: 'hidden',
            }"
            @dragover.prevent="
              (e) => !contentOnlyForExport && !isPreview && handleDragOver(e, pageIndex)
            "
            @dragleave="() => !contentOnlyForExport && !isPreview && handleDragLeave()"
            @drop.prevent="(e) => !contentOnlyForExport && !isPreview && handleDrop(e, pageIndex)"
          >
            <!-- Page Content with offset for pagination -->
            <div
              class="page-content-wrapper"
              :style="{
                width: '100%',
                height: `${A4_HEIGHT_PT}pt`,
                padding: `${A4_MARGIN_PT}pt`,
                overflow: 'hidden',
                position: 'absolute',
                top: 0,
                left: 0,
                pointerEvents: 'none',
              }"
            >
              <!-- Content Mask: prevents content from one page appearing (cut) at the bottom of the previous page -->
              <div
                class="pdf-content-mask"
                :style="{
                  height: `${page.height}px`,
                  overflow: 'hidden',
                  position: 'relative',
                }"
              >
                <!-- Content: preserve space and all inserted HTML/styles; no removal of spacing or style -->
                <div
                  class="pdf-styled-content pdf-content-inner"
                  :style="{
                    width: `${A4_WIDTH_PT - A4_MARGIN_PT * 2}pt`,
                    position: 'relative',
                    top: `-${page.offset}px`,
                  }"
                  v-html="props.content"
                ></div>
              </div>
            </div>

            <!-- Signature fields: same structure as saved content (docusign-anchor-text, signature-field-ui) so create/edit match -->
            <div
              v-for="(field, fieldIndex) in getFieldsForPage(pageIndex)"
              :key="fieldIndex"
              class="positioned-signature-field absolute cursor-move border border-dashed rounded flex flex-col justify-end items-center text-center transition-all duration-200 ease-in-out hover:scale-105 hover:shadow-lg hover:z-10"
              :style="{
                left: field.x + 'px',
                top: field.y + 'px',
                width: field.width + 'px',
                height: field.height + 'px',
                padding: '8px 10px',
                boxSizing: 'border-box',
                borderColor: 'var(--neutral-light)',
                backgroundColor: 'var(--neutral-ligh-faded)',
                color: 'var(--neutral-light)',
                fontFamily: 'Arial, Helvetica, sans-serif',
                fontSize: '12px',
              }"
              :draggable="!isPreview"
              @dragstart="(e) => !isPreview && handleFieldDragStart(e, field, pageIndex)"
              @dragend="() => !isPreview && handleFieldDragEnd()"
            >
              <!-- Bottom-left label: anchor (bold, darker) + "signature" (normal, lighter) – visible in PDF for DocuSign anchorString -->
              <div class="signature-field-ui flex items-center gap-1 shrink-0">
                <span
                  class="docusign-anchor-text font-bold text-slate-600"
                  style="font-size: 11px"
                  :data-docusign-anchor="getDocuSignAnchorLabel(field)"
                  >{{ getDocuSignAnchorLabel(field) }}</span
                >
                <span class="text-slate-400 font-normal" style="font-size: 10px">{{
                  t('signature')
                }}</span>
              </div>
              <MIcon
                v-if="!isPreview"
                name="times"
                size="sm"
                class="signature-field-ui absolute -top-0.5 -right-0.5 w-5 h-5 flex items-center justify-center rounded cursor-pointer"
                @click.stop="removeField(field.id)"
              />
            </div>

            <div class="absolute bottom-2 right-4 text-xs text-slate-400 z-10 pdf-page-number">
              Page {{ pageIndex + 1 }} of {{ renderedPages.length }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import {
  PDF_STYLE_CSS,
  A4_WIDTH_PT,
  A4_HEIGHT_PT,
  A4_MARGIN_PT,
  CONTENT_HEIGHT_PT,
} from '@/modules/digital-signature/utils/pdf-styles.js'

const props = defineProps({
  content: { type: String, required: true },
  zoom: { type: Number, default: 100 },
  fields: { type: Array, default: () => [] },
  /** When true, drop inserts signature as HTML into content. When false, drop adds overlay in preview (position anywhere; not in editor). */
  insertSignatureAsHtml: { type: Boolean, default: false },
  /** When true, signature overlays and page numbers are hidden (for PDF export to DocuSign: content-only PDF; tab positions sent via API). */
  contentOnlyForExport: { type: Boolean, default: false },
  isPreview: { type: Boolean, default: false },
})

const emit = defineEmits(['update:fields', 'field-removed', 'insert-signature-html'])

const isDraggingOver = ref(false)
const currentDragPage = ref(null)
const draggedField = ref(null)
const draggedFieldOffset = ref({ x: 0, y: 0 })
const renderedPages = ref([{ content: '', pageNumber: 1 }])
const rootElement = ref(null)
const { t } = useI18n()

/** When content is saved full preview HTML (with signature divs), show as-is so edit matches create */
const isFullPreviewHtml = computed(() => {
  const c = props.content || ''
  return c.includes('positioned-signature-field') || c.includes('pdf-content-wrapper')
})

// Split content into pages based on A4 height using point-based measurement
const splitContentIntoPages = () => {
  if (!props.content) {
    renderedPages.value = [{ content: '', pageNumber: 1 }]
    return
  }

  // Use same typography as PDF_STYLE_CSS so page break calculation matches rendered preview
  const tempDiv = document.createElement('div')
  tempDiv.style.cssText = 'position:absolute; visibility:hidden;'

  // Inject scoped styles
  const styleEl = document.createElement('style')
  styleEl.textContent = PDF_STYLE_CSS
  tempDiv.appendChild(styleEl)

  // Create measurement root with the same class used in preview
  const measureRoot = document.createElement('div')
  measureRoot.className = 'pdf-styled-content'
  measureRoot.style.width = `${A4_WIDTH_PT - A4_MARGIN_PT * 2}pt`
  measureRoot.innerHTML = props.content
  tempDiv.appendChild(measureRoot)

  document.body.appendChild(tempDiv)

  const containerRect = measureRoot.getBoundingClientRect()
  const totalHeight = measureRoot.scrollHeight
  const elements = Array.from(measureRoot.querySelectorAll('*'))

  // Potential break points: start of every element AND every line within text elements
  const possibleOffsets = [0]
  elements.forEach((el) => {
    const rect = el.getBoundingClientRect()
    const elTop = rect.top - containerRect.top
    const elHeight = rect.height

    if (elHeight > 0) {
      possibleOffsets.push(elTop)

      // If it's a text-heavy element, also add line-height increments to allow breaking within it
      const tagName = el.tagName.toLowerCase()
      if (['p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'].includes(tagName)) {
        const style = window.getComputedStyle(el)
        const lh = parseFloat(style.lineHeight)
        if (lh > 0) {
          for (let offsetInside = lh; offsetInside < elHeight - 2; offsetInside += lh) {
            possibleOffsets.push(elTop + offsetInside)
          }
        }
      }
    }
  })
  const sortedPossible = Array.from(new Set(possibleOffsets)).sort((a, b) => a - b)

  // Dynamic DPI Measurement: Measure exactly how many pixels CONTENT_HEIGHT_PT (727.89pt) occupies
  const dpiMeasure = document.createElement('div')
  dpiMeasure.style.height = `${CONTENT_HEIGHT_PT}pt`
  dpiMeasure.style.visibility = 'hidden'
  dpiMeasure.style.position = 'absolute'
  document.body.appendChild(dpiMeasure)
  const pageHeightLimitPx = dpiMeasure.getBoundingClientRect().height
  document.body.removeChild(dpiMeasure)

  const offsets = [0]
  let currentOffset = 0

  while (currentOffset + pageHeightLimitPx < totalHeight) {
    let nextOffset = currentOffset + pageHeightLimitPx

    // Search for best break point: largest element boundary that fits
    for (let i = sortedPossible.length - 1; i >= 0; i--) {
      const p = sortedPossible[i]
      // Use a very small epsilon (1px) to avoid rounding issues
      if (p > currentOffset + 5 && p <= currentOffset + pageHeightLimitPx + 0.5) {
        nextOffset = p
        break
      }
    }

    offsets.push(nextOffset)
    currentOffset = nextOffset
    if (offsets.length > 200) break
  }

  document.body.removeChild(tempDiv)
  renderedPages.value = offsets.map((offset, index) => {
    const nextOffset = offsets[index + 1] || totalHeight
    return {
      pageNumber: index + 1,
      offset,
      // Exact height without buffer to match PDF pagination exactly
      height: Math.max(0, nextOffset - offset),
    }
  })
}

// Watch for content changes
watch(
  () => props.content,
  () => {
    nextTick(() => {
      splitContentIntoPages()
    })
  },
  { immediate: true }
)

onMounted(() => {
  splitContentIntoPages()
})

// Get fields for specific page
const getFieldsForPage = (pageIndex) => {
  return props.fields.filter((f) => f.pageIndex === pageIndex)
}

/** DocuSign anchor string (e.g. "Signer 1") – used in data-docusign-anchor and saved HTML */
const getDocuSignAnchorLabel = (field) => {
  return field?.signerAlias || field?.signerName || field?.signerRole || 'Signer 1'
}

// Drag and drop handlers
const handleDragOver = (e, pageIndex) => {
  isDraggingOver.value = true
  currentDragPage.value = pageIndex
}

const handleDragLeave = () => {
  isDraggingOver.value = false
  currentDragPage.value = null
}

const handleDrop = (e, pageIndex) => {
  isDraggingOver.value = false

  // Use drop target (the page) for coordinates so position is correct regardless of scroll
  const pageEl = e.currentTarget
  const rect = pageEl.getBoundingClientRect()
  const scale = props.zoom / 100
  const x = (e.clientX - rect.left) / scale
  const y = (e.clientY - rect.top) / scale
  // CSS pt→px is exactly 4/3; keep fields inside the page's content (margin) box
  const marginPx = (A4_MARGIN_PT * 4) / 3
  const clampToContent = (left, top, w, h) => ({
    x: Math.min(Math.max(left, marginPx), rect.width / scale - marginPx - w),
    y: Math.min(Math.max(top, marginPx), rect.height / scale - marginPx - h),
  })

  if (draggedField.value) {
    // Moving existing field – subtract the grab offset so the field lands where
    // the drag preview rectangle showed it, not with its top-left under the cursor
    const offsetX = draggedFieldOffset.value.x
    const offsetY = draggedFieldOffset.value.y
    const updatedFields = props.fields.map((f) =>
      f.id === draggedField.value.id
        ? { ...f, ...clampToContent(x - offsetX, y - offsetY, f.width, f.height), pageIndex }
        : f
    )
    emit('update:fields', updatedFields)
  } else {
    const signerData = JSON.parse(e.dataTransfer.getData('application/json'))
    const payload = {
      signerId: signerData.id,
      signerName: signerData.name || signerData.role || 'Signer',
      signerAlias: signerData.signerAlias || signerData.name || signerData.role || 'Signer',
      signerRole: signerData.role || 'Signer',
      signerColor: 'var(--neutral-light)',
    }
    if (props.insertSignatureAsHtml) {
      emit('insert-signature-html', payload)
    } else {
      const w = 150
      const h = 60
      const offsetX = Math.min(w, Math.max(0, signerData.dragOffsetX ?? 0))
      const offsetY = Math.min(h, Math.max(0, signerData.dragOffsetY ?? 0))
      const newField = {
        id: Date.now().toString(),
        signerId: payload.signerId,
        signerName: payload.signerName,
        signerAlias: payload.signerAlias || payload.signerName || 'Signer',
        signerRole: payload.signerRole || payload.signerName || 'Signer',
        signerColor: payload.signerColor || 'var(--neutral-light)',
        ...clampToContent(x - offsetX, y - offsetY, w, h),
        width: w,
        height: h,
        pageIndex,
      }
      emit('update:fields', [...props.fields, newField])
    }
  }

  draggedField.value = null
  currentDragPage.value = null
}

const handleFieldDragStart = (e, field, pageIndex) => {
  draggedField.value = field
  // Capture where inside the field the user grabbed it (in unscaled page coords)
  // so the drop position matches the drag preview rectangle exactly.
  const scale = props.zoom / 100
  const fieldRect = e.currentTarget.getBoundingClientRect()
  draggedFieldOffset.value = {
    x: Math.min(field.width, Math.max(0, (e.clientX - fieldRect.left) / scale)),
    y: Math.min(field.height, Math.max(0, (e.clientY - fieldRect.top) / scale)),
  }
  e.dataTransfer.effectAllowed = 'move'
}

const handleFieldDragEnd = () => {
  draggedField.value = null
  draggedFieldOffset.value = { x: 0, y: 0 }
}

const removeField = (fieldId) => {
  const updatedFields = props.fields.filter((f) => f.id !== fieldId)
  emit('update:fields', updatedFields)
  emit('field-removed', fieldId)
}

// Expose methods and refs for parent component
defineExpose({
  pdfPages: renderedPages,
  renderedPages,
  $el: rootElement,
  getBoundingClientRect: () => rootElement.value?.getBoundingClientRect(),
})
</script>
