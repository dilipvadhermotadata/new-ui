<template>
  <div>
    <div
      id="aiEditor"
      ref="editorRef"
      class="relative editor-container"
      :class="{
        disabled,
        'with-border': readOnly,
        fullscreen: isFullscreen,
        'formats-open': isTextFormatsOpen,
        virtualized: lazyBlock,
      }"
      :style="controlPreview ? { pointerEvents: 'none' } : {}"
    >
      <div
        class="aie-container"
        :style="{
          // Height constraints should apply to content area only
          flexDirection: affixToolbar ? 'column' : 'column-reverse',
          justifyContent: 'start',
        }"
      >
        <div class="flex w-full justify-between main-action-container">
          <div class="header-left-group">
            <AiAssistantPopover
              ref="aiAssistRef"
              v-if="isAiEnabled && showToolbar && !readOnly"
              type="response_generator"
              :module-name="aiModuleName"
              :resource-id="aiResourceId"
              :conversation-type="aiConversationType"
              :can-generate-reply="canGenerateReply"
              :can-generate-solution="canGenerateSolution"
              :key="popupRemountKey"
              :get-popup-container="getPopupContainer"
              @insert="insertAiContent"
              @refine="runAiRefine"
              @loading-change="isAiGenerating = $event"
            />
            <div v-if="$slots['editor-bar-actions']" class="border-0">
              <slot name="editor-bar-actions" />
            </div>
            <div
              v-if="showToolbar"
              class="aie-container-header"
              :class="{ affixed: menuAffixed && affixToolbar }"
            ></div>

            <div v-if="$slots['extra-actions']" class="submit-button-container">
              <slot name="extra-actions" />
            </div>
          </div>

          <div v-if="$slots['submit-button']" class="submit-button-container">
            <slot name="submit-button" />
          </div>
        </div>
        <!-- mousedown.prevent: without it the click steals focus and collapses
             the editor selection, which both closes this row and leaves the
             formatting command with nothing to apply to. -->
        <div v-show="isTextFormatsOpen" class="rte-format-row" @mousedown.prevent></div>

        <slot name="editor-content"> </slot>

        <div v-if="$slots['attachments-list'] && !affixToolbar" class="attachments-list">
          <slot name="attachments-list" />
        </div>
        <!-- Wrapper is the positioning context for the generating pill, so any
             number of footer rows can be added without it overlapping them. -->
        <div class="relative rte-content-wrap">
          <AiGeneratingIndicator v-if="isAiGenerating" />
          <div
            class="aie-container-main editor-content prose prose-sm max-w-none [&_ol]:list-decimal"
            :style="
              isFullscreen
                ? {
                    minHeight: 'unset',
                    maxHeight: 'calc(100vh - 60px)',
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    resize: 'none',
                  }
                : {
                    minHeight: disabled && !readOnly ? 'max-content' : `${contentMinHeight}px`,
                    maxHeight:
                      disabled && !readOnly ? 'max-content' : maxHeight ? `${maxHeight}px` : 'none',
                    overflowY: disabled && !readOnly ? 'hidden' : 'auto',
                    overflowX: 'hidden',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    resize: disabled && !readOnly ? 'none' : 'vertical',
                    position: 'relative',
                  }
            "
          ></div>
        </div>
        <!-- In-editor table toolbar dropdown -->
        <MDropdown
          v-model:open="showTableMenu"
          :placement="tablePlacement"
          :key="popupRemountKey"
          :get-popup-container="getPopupContainer"
        >
          <template #trigger>
            <div
              ref="tableMenuTriggerRef"
              class="absolute pointer-events-none opacity-0"
              :style="{
                left: `${tableMenuPosition.x}px`,
                top: `${tableMenuPosition.y}px`,
                width: '1px',
                height: '1px',
                zIndex: -1,
              }"
            />
          </template>
          <template #menu>
            <MMenu class="p-1-5" :selectable="false">
              <MMenuItem
                v-for="opt in tableMenuOptions"
                :key="opt.key"
                @click="onTableMenuItemClick(opt.key)"
              >
                {{ opt.text }}
              </MMenuItem>
            </MMenu>
          </template>
        </MDropdown>

        <!-- Font Family dropdown -->
        <FontFamilyPopover
          ref="fontFamilyPopoverRef"
          v-model:open="showFontFamilyPopup"
          :position="fontFamilyMenuPosition"
          :placement="fontFamilyPlacement"
          :key="popupRemountKey"
          :get-popup-container="getPopupContainer"
          @select="onFontFamilyClick"
        />

        <!-- Text size dropdown (paragraph/heading levels + numeric sizes) -->
        <FontSizePopover
          ref="fontSizePopoverRef"
          v-model:open="showFontSizePopup"
          :position="fontSizeMenuPosition"
          :placement="fontSizePlacement"
          :key="popupRemountKey"
          :get-popup-container="getPopupContainer"
          @select="onFontSizeClick"
          @select-style="onTextStyleClick"
        />
        <!-- Alignment dropdown -->
        <AlignPopover
          ref="alignPopoverRef"
          v-model:open="showAlignPopup"
          :position="alignMenuPosition"
          :placement="alignPlacement"
          :key="popupRemountKey"
          :get-popup-container="getPopupContainer"
          @select="onAlignClick"
        />
        <!-- Video URL Popover -->
        <VideoUrlPopover
          ref="videoPopoverRef"
          v-model:open="showVideoUrlPopup"
          :position="videoPopupPosition"
          :placement="videoPlacement"
          :key="popupRemountKey"
          :get-popup-container="getPopupContainer"
          @insert="handleVideoInsert"
        />
        <!-- Link Popover -->
        <LinkPopover
          ref="linkPopoverRef"
          v-model:open="showLinkPopup"
          :position="linkPopupPosition"
          :placement="linkPlacement"
          :key="popupRemountKey"
          :get-popup-container="getPopupContainer"
          @insert="handleLinkInsert"
        />
        <!-- Image URL Popover -->
        <ImageUrlPopover
          ref="imagePopoverRef"
          v-model:open="showImageUrlPopup"
          :position="imagePopupPosition"
          :placement="imagePlacement"
          :key="popupRemountKey"
          :get-popup-container="getPopupContainer"
          @insert="handleImageInsert"
        />
        <div class="aie-container-footer"></div>
      </div>

      <!-- Custom Color Picker Trigger (Shared for Font and Highlight) -->
      <ColorPicker
        v-model="activeColor"
        :disabled="false"
        :placement="colorPickerPlacement"
        :key="popupRemountKey"
        :get-popup-container="getPopupContainer"
        @update:modelValue="handleColorPickerChange"
      >
        <template #trigger="{ show }">
          <div
            ref="colorPickerTriggerRef"
            class="absolute pointer-events-none opacity-0"
            :style="{
              left: `${colorPickerPosition.x}px`,
              top: `${colorPickerPosition.y}px`,
              width: '1px',
              height: '1px',
              zIndex: -1,
            }"
            @click="show"
          />
        </template>
      </ColorPicker>
    </div>

    <!-- Image Preview Modal -->
    <ImagePreviewModal v-model:open="showImagePreview" :image-src="previewImageSrc" />

    <!-- Import HTML Modal -->
    <ImportHtmlModal
      v-model:open="showImportHtmlModal"
      :value="importHtmlValue"
      :title="t('import_html') || 'Import HTML'"
      @insert="handleImportHtmlInsert"
    />
  </div>
</template>

<script setup>
import AiGeneratingIndicator from '@/components/ai/ai-generating-indicator.vue'
import { makeFullScreen, exitFullScreen } from '@/utils/fullscreen'
import ImportHtmlModal from './components/import-html-modal.vue'
import ImagePreviewModal from './components/image-preview-modal.vue'
import VideoUrlPopover from './components/video-url-popover.vue'
import LinkPopover from './components/link-popover.vue'
import ImageUrlPopover from './components/image-url-popover.vue'
import FontFamilyPopover from './components/font-family-popover.vue'
import FontSizePopover from './components/font-size-popover.vue'
import AlignPopover from './components/align-popover.vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { runAiToneEnhancerApi } from '@/modules/ai-management/ai-management-api'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { searchList } from '@/utils/arr'
import { errorToast } from '@motadata/ui'
import Mention from '@tiptap/extension-mention'
import { Extension, Node, mergeAttributes } from '@tiptap/core'
import { DOMParser as PMDOMParser, Slice } from '@tiptap/pm/model'
import { AiEditor } from 'aieditor'
import 'aieditor/dist/style.css'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { debounce } from 'lodash-es'
import { TableCellExt } from './TableCellExt'
import { TableHeaderExt } from './TableHeaderExt'
import ColorPicker from '../components/color-picker.vue'
import DragHandle from '@tiptap/extension-drag-handle'
import Paragraph from '@tiptap/extension-paragraph'
import { DEFAULT_FONT_FAMILY } from './font-family'
import { useEditorVirtualization } from './composables/useEditorVirtualization'
import {
  createToolbarConfig,
  createAiMenuConfig,
  getFormatItemMeta,
  applyAlign,
} from './config/toolbar-config'
import AiAssistantPopover from '@/components/conversation/ai-assistant-popover.vue'
import { collapseIcon, fullscreenIcon } from '@/assets/icons/editor-toolbar'
import { ImagePasteDropExtension } from './ImagePasteDropExtension'
import { TablePasteExtension } from './TablePasteExtension'
import { PreserveHtmlStyle } from './PreserveHtmlStyle'
import { NEUTRAL_BORDER_COLOR } from './neutralBorder'
import { uploadImageFile } from './uploadImageFile'
import { createImageNodeView, imageAlignStyle, cleanDecorativeStyle } from './ImageResizeNodeView'
import { parseToHtml } from './parseToHtml'
import { usePreserveTextSpacingHtml } from '@/composables/usePreserveTextSpacingHtml'
import { EmailHistoryNode, HISTORY_SENTINEL_RE } from './extensions/EmailHistoryNode'
import { createEmailHistoryNodeView } from './extensions/EmailHistoryNodeView'
import {
  RawHtmlBlock,
  hasRawHtml,
  rawHtmlCell,
  rawHtmlCommand,
  rawHtmlFontSize,
  rawHtmlIsActive,
  rawHtmlTableCommand,
  unwrapRawHtml,
  wrapRawHtml,
} from './extensions/RawHtmlBlock'

// Tab handling in the editor content.
let tabHandledByList = false

// Sink/lift must target the node type that is actually active — passing 'listItem' while a
// checklist row is active matches nothing, so Tab fell through and kicked focus to the toolbar.
const runListCmd = (editor, cmd) => {
  const itemType = editor.isActive('taskItem')
    ? 'taskItem'
    : editor.isActive('listItem')
      ? 'listItem'
      : null
  return Boolean(itemType) && editor.commands[cmd](itemType)
}

const DisableTab = Extension.create({
  name: 'disableTab',

  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        tabHandledByList = runListCmd(editor, 'sinkListItem')
        return true
      },
      'Shift-Tab': ({ editor }) => {
        tabHandledByList = runListCmd(editor, 'liftListItem')
        return true
      },
    }
  },
})

defineOptions({ name: 'RichEditor' })

// Props definition
const props = defineProps({
  controlPreview: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  readOnly: { type: Boolean, default: false },
  enableMention: { type: Boolean, default: false },
  rows: { type: [String, Number], default: undefined },
  minRows: { type: [String, Number], default: 8 },
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  maxHeight: { type: Number, default: undefined },
  autoFocus: { type: Boolean, default: false },
  // Form fields pass false so a form-rule script setting the value doesn't steal focus.
  focusOnSetContent: { type: Boolean, default: true },
  // Skips layout of off-screen blocks for huge emails. Rich-text form fields turn it off: a block
  // replaced while off-screen collapses to its 2em placeholder and shifts the form.
  lazyBlock: { type: Boolean, default: true },
  affixToolbar: { type: Boolean, default: false },
  toolbar: { type: Boolean, default: true },
  formatsOpen: { type: Boolean, default: false },
  // AI Assist lives in the editor so Refine is available everywhere the editor
  // is used. The reply-generation half is contextual and supplied by the host.
  canGenerateReply: { type: Boolean, default: false },
  canGenerateSolution: { type: Boolean, default: false },
  aiModuleName: { type: String, default: undefined },
  aiResourceId: { type: [String, Number], default: undefined },
  aiConversationType: { type: String, default: undefined },
  usePublicApi: { type: Boolean, default: false },
  disallowedExtensions: { type: Array, default: () => [] },
  // Quoted email history HTML kept outside ProseMirror until the user expands it.
  // Passed by conversation-add-box to avoid loading the full thread into the editor.
  quotedHistoryHtml: { type: String, default: '' },
})

const { accessToken, isPortalLogin } = useAuthComputed()
const { isEnabled, hasAiLicense } = useAiTextIntelligenceComputed(constants.AI_TONE_ENHANCER)

// Emits definition
const emit = defineEmits(['update:modelValue', 'focus', 'blur', 'enter'])

const { textToHtml } = usePreserveTextSpacingHtml()

const isAiEnabled = computed(() =>
  Boolean(hasAiLicense.value && isEnabled.value && !isPortalLogin.value)
)

// AI helpers: prompt builder, API call, and replace logic
const buildAiPrompt = (basePrompt, editor) => {
  let text
  try {
    text = editor?.getText?.() || ''
  } catch {
    text = ''
  }
  text = String(text).trim()
  // return `<content>${text}</content>\n${basePrompt}`;
  return {
    content: text,
    tone: basePrompt,
  }
}

async function callToneEnhancerApi(content, tone) {
  return runAiToneEnhancerApi(content, tone)
}

function preserveHtmlSpaces(html) {
  // Single-pass replace: match an HTML tag (captured group → truthy) OR a run
  // of 2+ spaces in text content, in one scan with no split/join array overhead.
  // For 300k+ char documents this avoids allocating thousands of array entries.
  return html.replace(/(<[^>]*>)| {2,}/g, (match, tag) =>
    tag !== undefined ? tag : ' ' + '&nbsp;'.repeat(match.length - 1)
  )
}

// Paste-only flavour of textToHtml: one <p>, every line break (CRLF included)
// a <br>, so the block the caret sits in is never split.
const pasteTextToHtml = (text) =>
  `<p>${preserveHtmlSpaces(text.trimEnd().replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`))
    .replace(/\t/g, '&nbsp;'.repeat(4))
    .replace(/\r\n?|\n/g, '<br>')}</p>`

function replaceSelectionWith(editor, text) {
  const updatedText = textToHtml(text)

  if (!editor || !updatedText) return
  editor.commands().setContent(updatedText)
  emit('update:modelValue', updatedText)
}

async function handleAiMenuClick(basePrompt, editor) {
  try {
    isAiGenerating.value = true
    const { content, tone } = buildAiPrompt(basePrompt, editor)
    const result = await callToneEnhancerApi(content, tone)
    if (result) replaceSelectionWith(editor, result)
  } catch (err) {
    console.error('[RichEditor] AI tone enhancer failed:', err)
  } finally {
    isAiGenerating.value = false
  }
}

// Reactive references
const editorRef = ref(null)
let aiEditor = null

// aieditor's AI-panel class names are internal, so tag our own tone items and climb from
// them to the panel; its only textarea is the result box (aieditor finds it the same way).
const AI_PANEL_MARKER = 'ai-tone-option'
const markAiPanelItem = (item) =>
  typeof item === 'string'
    ? item
    : { ...item, icon: `<i class="${AI_PANEL_MARKER}" hidden></i>${item.icon}` }
const findAiPanelTextarea = () => {
  let el = editorRef.value?.querySelector(`.${AI_PANEL_MARKER}`)
  while (el && el !== editorRef.value && !el.querySelector('textarea')) el = el.parentElement
  return el && el !== editorRef.value ? el.querySelector('textarea') : null
}

// Static render mode: disabled (non-readOnly) editors skip AiEditor/ProseMirror
// entirely and render content as plain HTML. For 300k+ char documents this
// eliminates all 'setTimeout handler took Nms' and 'Forced reflow' violations
// that originate in AiEditor/ProseMirror's own update cycle. The decision is
const { startVirtualization } = useEditorVirtualization(
  () => editorRef.value?.querySelector('.ProseMirror'),
  () => editorRef.value?.querySelector('.aie-container-main'),
  { rootMargin: '400px' }
)

/**
 * The popup's scroll parent, so an open menu travels with the content instead of
 * hanging in place over a scrolled page. Skips PerfectScrollbar's own
 * `overflow: hidden` wrapper — appending into that would clip the menu.
 */
function findPopupScrollParent(el) {
  let node = el?.parentElement
  while (node && node !== document.body) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }
    node = node.parentElement
  }
  return null
}

/**
 * Fullscreen wants the editor itself: the Fullscreen API renders only that
 * element's subtree, so a popup anywhere else is invisible. Outside fullscreen
 * the editor is the wrong container — Ant treats it as the popup's boundary and
 * shoves the menu inside it, so on a ~210px Impact box a 300px menu landed on
 * top of the toolbar and the text being edited.
 *
 * `popupRemountKey` below is what makes this switch actually take effect: Ant
 * builds the popup's portal ONCE and never re-parents it, so a menu first opened
 * outside fullscreen stays in document.body and vanishes when the editor goes
 * fullscreen.
 */
const getPopupContainer = () => {
  if (document.fullscreenElement) return editorRef.value || document.body
  return findPopupScrollParent(editorRef.value) || document.body
}

// Bumped on every fullscreen transition to remount the popovers, forcing Ant to
// rebuild their portals against the container above. Driven by the DOM event
// rather than toggleFullscreen so that leaving fullscreen with Esc counts too.
/**
 * The popovers anchor to a 1px point rather than the real button, so Ant has no
 * trigger box to reason about and will not flip a menu that would fall off the
 * bottom of the screen — in fullscreen the toolbar sits at the very bottom, and
 * a 314px menu opened 265px past the viewport. Decide the side ourselves, and
 * anchor to the button's top when flipping so the menu clears it.
 */
function anchorFor(btnRect, editorRect, menuHeight) {
  const flip = window.innerHeight - btnRect.bottom < menuHeight
  return {
    position: {
      x: btnRect.left - editorRect.left,
      y: (flip ? btnRect.top : btnRect.bottom) - editorRect.top,
    },
    placement: flip ? 'topLeft' : 'bottomLeft',
  }
}

const popupRemountKey = ref(0)
function onFullscreenChange() {
  popupRemountKey.value += 1
}
onMounted(() => document.addEventListener('fullscreenchange', onFullscreenChange))
onUnmounted(() => document.removeEventListener('fullscreenchange', onFullscreenChange))

const isAiGenerating = ref(false)
const isSyncingContent = ref(false)
const isTableActive = ref(false)

// Debounced sync of editor content to the parent v-model.
// ProseMirror holds the source of truth and the parent only reads the value on
// blur/submit, so serializing (getHtml) + normalizing (preserveHtmlSpaces) +
// diffing the whole document on every keystroke is wasteful and causes long
// "handler took Nms" violations on large content. We debounce the emit and
// flush it on blur/submit (via the exposed syncModelValue) for correctness.

// Tracks the last value WE emitted so the modelValue watcher can skip the
// O(n) re-serialization when the parent echoes our own value straight back.
let lastEmittedValue = null

// Progressive history injection state.
// History HTML is split into ~30-node batches and injected into ProseMirror
// one batch at a time via requestIdleCallback, pausing when the user is
// actively typing. The IntersectionObserver on the sentinel node accelerates
// loading when the user scrolls to the history area.
//
// _remainingBlocks: batches not yet inserted into ProseMirror (array of HTML strings)
// _hasCollapsedHistory: true while sentinel is in the doc (some blocks still pending)
// _injectionHandle: requestIdleCallback / setTimeout handle for cleanup
const _remainingBlocks = ref([])
let _hasCollapsedHistory = false
let _injectionHandle = null
const BLOCK_BATCH_SIZE = 30

// Split raw HTML into arrays of BLOCK_BATCH_SIZE top-level node strings.
const parseHtmlIntoBlocks = (html) => {
  if (!html) return []
  const div = document.createElement('div')
  div.innerHTML = html
  const batches = []
  let batchHtml = ''
  let count = 0
  div.childNodes.forEach((node) => {
    const piece = node.nodeType === 1 ? node.outerHTML : node.textContent
    batchHtml += piece
    count++
    if (count >= BLOCK_BATCH_SIZE) {
      batches.push(batchHtml)
      batchHtml = ''
      count = 0
    }
  })
  if (batchHtml) batches.push(batchHtml)
  return batches
}

// Inject the next batch of history blocks into ProseMirror, inserting them
// immediately before the sentinel node so the sentinel acts as a scroll anchor.
// Called by both the idle loop and the IntersectionObserver in the NodeView.
const injectNextHistoryBatch = () => {
  if (_remainingBlocks.value.length === 0) return
  const innerEditor = aiEditor?.innerEditor
  if (!innerEditor) return

  let sentinelPos = null
  let sentinelSize = 0
  innerEditor.state.doc.forEach((node, pos) => {
    if (node.type.name === 'emailHistory') {
      sentinelPos = pos
      sentinelSize = node.nodeSize
    }
  })

  const batchHtml = _remainingBlocks.value.splice(0, 1)[0]
  const insertAt = sentinelPos ?? innerEditor.state.doc.content.size

  innerEditor
    .chain()
    .insertContentAt(insertAt, batchHtml, {
      updateSelection: false,
      parseOptions: { preserveWhitespace: 'full' },
    })
    .run()

  // When all blocks are injected, remove the now-redundant sentinel node.
  if (_remainingBlocks.value.length === 0) {
    _hasCollapsedHistory = false
    nextTick(() => {
      let newSentinelPos = null
      let newSentinelSize = 0
      innerEditor.state.doc.forEach((node, pos) => {
        if (node.type.name === 'emailHistory') {
          newSentinelPos = pos
          newSentinelSize = node.nodeSize
        }
      })
      if (newSentinelPos !== null) {
        innerEditor
          .chain()
          .deleteRange({ from: newSentinelPos, to: newSentinelPos + newSentinelSize })
          .run()
      }
    })
  }
}

// Background injection loop using requestIdleCallback. Starts after an 800ms
// delay so the user can begin typing before any injection work begins.
// The IntersectionObserver in EmailHistoryNodeView provides an independent,
// scroll-triggered fast path that calls injectNextHistoryBatch() directly.
const startProgressiveInjection = () => {
  stopProgressiveInjection()
  if (_remainingBlocks.value.length === 0) return

  const ric = window.requestIdleCallback || ((fn, o) => setTimeout(fn, o?.timeout ?? 200))

  const loop = () => {
    if (_remainingBlocks.value.length === 0) {
      _injectionHandle = null
      return
    }
    // Skip while the user has focus inside the editor — avoids competing with input handling.
    const editorFocused = editorRef.value?.contains(document.activeElement)
    if (editorFocused) {
      _injectionHandle = setTimeout(loop, 600)
      return
    }
    _injectionHandle = ric(
      () => {
        injectNextHistoryBatch()
        loop()
      },
      { timeout: 2000 }
    )
  }

  _injectionHandle = setTimeout(loop, 800)
}

const stopProgressiveInjection = () => {
  if (_injectionHandle !== null) {
    clearTimeout(_injectionHandle)
    if (window.cancelIdleCallback) cancelIdleCallback(_injectionHandle)
    _injectionHandle = null
  }
}

// aieditor's setContent pre-processes HTML: it unwraps any top-level element holding an <img>
// and rewrites tables, which tears the raw HTML block apart. tiptap's own setContent doesn't.
// aieditor's setContent focuses first unless the 2nd arg is false (see focusOnSetContent).
const setEditorContent = (html) =>
  hasRawHtml(html)
    ? aiEditor.innerEditor.commands.setContent(html)
    : aiEditor.setContent(html, props.focusOnSetContent)

const emitModelValue = () => {
  if (!aiEditor) return props.modelValue || ''
  let content = aiEditor.getHtml()

  // While progressive injection is in progress the serialized HTML contains a
  // sentinel div. Replace it with the remaining uninjected blocks so the parent
  // always receives complete content (important for form submission and drafts).
  // Each call is O(tiny composing HTML) — the remaining blocks are not re-parsed.
  if (_hasCollapsedHistory) {
    const remaining = _remainingBlocks.value.join('')
    content = content.replace(HISTORY_SENTINEL_RE, remaining)
  }

  const normalized = /^<p><\/p>$/.test(content) ? '' : preserveHtmlSpaces(content)
  if (normalized !== props.modelValue) {
    lastEmittedValue = normalized
    emit('update:modelValue', normalized)
  }
  return normalized
}

const debouncedEmitModelValue = debounce(emitModelValue, 500)

// Cancel any pending debounced run and sync immediately. Returns the latest value.
const syncModelValue = () => {
  debouncedEmitModelValue.cancel()
  return emitModelValue()
}
const selectedCellColor = ref('#ffffff')
const menuAffixed = ref(false)
const showTableMenu = ref(false)
const tableMenuPosition = ref({ x: 0, y: 0 })
const tablePlacement = ref('bottomLeft')
const tableMenuTriggerRef = ref(null)

const fontFamilyMenuPosition = ref({ x: 0, y: 0 })
const fontFamilyPlacement = ref('bottomLeft')
const showFontFamilyPopup = ref(false)
const fontFamilyPopoverRef = ref(null)

const fontSizeMenuPosition = ref({ x: 0, y: 0 })
const fontSizePlacement = ref('bottomLeft')
const showFontSizePopup = ref(false)
const fontSizePopoverRef = ref(null)

const alignMenuPosition = ref({ x: 0, y: 0 })
const alignPlacement = ref('bottomLeft')
const showAlignPopup = ref(false)
const alignPopoverRef = ref(null)

// Custom Color Picker state
const activeColor = ref('#000000')
const colorPickerType = ref('') // 'font-color' or 'highlight'
const colorPickerPosition = ref({ x: 0, y: 0 })
const colorPickerPlacement = ref('bottomLeft')
const colorPickerTriggerRef = ref(null)
// Video URL popup state
const showVideoUrlPopup = ref(false)
const videoPopupPosition = ref({ x: 0, y: 0 })
const videoPlacement = ref('bottomLeft')
const videoPopoverRef = ref(null)

// Link popup state
const showLinkPopup = ref(false)
const linkPopupPosition = ref({ x: 0, y: 0 })
const linkPlacement = ref('bottomLeft')
const linkPopoverRef = ref(null)

// Image URL popup state
const showImageUrlPopup = ref(false)
const imagePopupPosition = ref({ x: 0, y: 0 })
const imagePlacement = ref('bottomLeft')
const imagePopoverRef = ref(null)

const showImportHtmlModal = ref(false)
const importHtmlValue = ref('')
// Table actions (moved from TableBubbleMenu)
const tableOptions = computed(() => [
  { text: t('add_border'), key: 'add_border' },
  { text: t('remove_border'), key: 'remove_border' },
  { text: t('merge_columns'), key: 'toggle_merge_cells' },
  { text: t('add_column_before'), key: 'add_column_before' },
  { text: t('add_column_after'), key: 'add_column_after' },
  { text: t('remove_column'), key: 'delete_column' },
  { text: t('add_row_before'), key: 'add_row_before' },
  { text: t('add_row_after'), key: 'add_row_after' },
  { text: t('remove_row'), key: 'delete_row' },
  { text: t('remove_table'), key: 'delete' },
])

const tableMenuOptions = computed(() => {
  // Vue 2 parity: always include "Add Table" on top; include the rest only when
  // a table is active (cursor inside any cell, or a cell range selected).
  const base = [{ text: t('add_table'), key: 'table' }]
  return isTableActive.value ? base.concat(tableOptions.value) : base
})

// We rely on the default AiEditor 'table' button for insertion when not in a table

// Toolbar-inserted tables are user-intended data tables, so store borders inline — this
// is the one place we know a table isn't a borderless signature layout table, and the
// border then survives in the saved/emailed HTML where there is no editor CSS.
const BORDERED_CELL_STYLE = `border: 1px solid ${NEUTRAL_BORDER_COLOR}`
// The table view sizes a table only when every column has a width (else it stretches to
// 100%), so new tables start at this total split across their columns.
const NEW_TABLE_WIDTH = 300
const borderedTableHtml = (rows, cols, withHeaderRow) => {
  const colwidth = Math.floor(NEW_TABLE_WIDTH / cols)
  let html = '<table style="border-collapse: collapse">'
  for (let r = 0; r < rows; r++) {
    const tag = withHeaderRow && r === 0 ? 'th' : 'td'
    html += '<tr>'
    for (let c = 0; c < cols; c++) {
      html += `<${tag} colwidth="${colwidth}" style="${BORDERED_CELL_STYLE}"><p></p></${tag}>`
    }
    html += '</tr>'
  }
  return html + '</table>'
}

const executeTableCommand = (key) => {
  if (!aiEditor) return
  const inner = aiEditor.innerEditor
  if (key === 'table' && rawHtmlCommand(inner, 'insertHTML', borderedTableHtml(3, 3, false))) return
  if (rawHtmlTableCommand(inner, key)) return
  switch (key) {
    case 'table':
      aiEditor.commands().insertContent(borderedTableHtml(3, 3, false))
      break
    case 'insert_2x2':
      aiEditor.commands().insertContent(borderedTableHtml(2, 2, true))
      break
    case 'insert_3x3':
      aiEditor.commands().insertContent(borderedTableHtml(3, 3, true))
      break
    case 'insert_4x4':
      aiEditor.commands().insertContent(borderedTableHtml(4, 4, true))
      break
    case 'add_border':
      aiEditor.commands().setCellAttribute('border', `1px solid ${NEUTRAL_BORDER_COLOR}`)
      break
    case 'remove_border':
      aiEditor.commands().setCellAttribute('border', '0px')
      break
    case 'toggle_merge_cells':
      aiEditor.commands().mergeCells()
      break
    case 'add_column_before':
      aiEditor.commands().addColumnBefore()
      break
    case 'add_column_after':
      aiEditor.commands().addColumnAfter()
      break
    case 'delete_column':
      aiEditor.commands().deleteColumn()
      break
    case 'add_row_before':
      aiEditor.commands().addRowBefore()
      break
    case 'add_row_after':
      aiEditor.commands().addRowAfter()
      break
    case 'delete_row':
      aiEditor.commands().deleteRow()
      break
    case 'delete':
      aiEditor.commands().deleteTable()
      break
    default:
      break
  }
  aiEditor.focus()
}

const onTableMenuItemClick = (key) => {
  executeTableCommand(key)
  showTableMenu.value = false
}

const openFontFamilyMenu = (e) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const anchor = anchorFor(btnRect, editorRect, 300)
      fontFamilyMenuPosition.value = {
        x: anchor.position.x,
        y: anchor.position.y,
      }
      fontFamilyPlacement.value = anchor.placement
    } else {
      fontFamilyMenuPosition.value = { x: 16, y: 48 }
    }
    fontFamilyPopoverRef.value?.triggerPopover()
  } catch (_err) {
    console.error('Error opening font family picker:', _err)
  }
}

const onFontFamilyClick = (fontName) => {
  if (!aiEditor) return
  if (
    rawHtmlCommand(aiEditor.innerEditor, 'fontName', fontName === 'Default' ? 'inherit' : fontName)
  )
    return
  if (fontName === 'Default') {
    aiEditor.commands().unsetFontFamily()
  } else {
    aiEditor.commands().setFontFamily(fontName)
  }
  aiEditor.focus()
}

const openFontSizeMenu = (e) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const anchor = anchorFor(btnRect, editorRect, 320)
      fontSizeMenuPosition.value = anchor.position
      fontSizePlacement.value = anchor.placement
    } else {
      fontSizeMenuPosition.value = { x: 16, y: 48 }
    }
    fontSizePopoverRef.value?.triggerPopover()
  } catch (_err) {
    console.error('Error opening font size picker:', _err)
  }
}

const onFontSizeClick = (fontSize) => {
  if (!aiEditor) return
  if (rawHtmlFontSize(aiEditor.innerEditor, fontSize === 'Default' ? 'inherit' : `${fontSize}px`))
    return
  if (fontSize === 'Default') {
    aiEditor.commands().unsetFontSize()
  } else {
    aiEditor.commands().setFontSize(fontSize + 'px')
  }
  aiEditor.focus()
}

// null = paragraph; any other value is a heading level.
const onTextStyleClick = (level) => {
  if (!aiEditor) return
  if (rawHtmlCommand(aiEditor.innerEditor, 'formatBlock', level ? `h${level}` : 'p')) return
  if (level) {
    aiEditor.commands().toggleHeading({ level })
  } else {
    aiEditor.commands().setParagraph()
  }
  aiEditor.focus()
}

const openAlignMenu = (e) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const anchor = anchorFor(btnRect, editorRect, 200)
      alignMenuPosition.value = anchor.position
      alignPlacement.value = anchor.placement
    } else {
      alignMenuPosition.value = { x: 16, y: 48 }
    }
    alignPopoverRef.value?.triggerPopover()
  } catch (_err) {
    console.error('Error opening alignment picker:', _err)
  }
}

const RAW_ALIGN_COMMANDS = {
  left: 'justifyLeft',
  center: 'justifyCenter',
  right: 'justifyRight',
  justify: 'justifyFull',
}

const onAlignClick = (align) => {
  if (!aiEditor) return
  if (rawHtmlCommand(aiEditor.innerEditor, RAW_ALIGN_COMMANDS[align])) return
  applyAlign(aiEditor, align)
}

const TABLE_MENU_ITEM_HEIGHT = 32

const openTableToolbarMenu = (e) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const menuHeight = tableMenuOptions.value.length * TABLE_MENU_ITEM_HEIGHT + 16
      const anchor = anchorFor(btnRect, editorRect, menuHeight)
      tableMenuPosition.value = {
        x: anchor.position.x,
        y: anchor.position.y,
      }
      tablePlacement.value = anchor.placement
    } else {
      tableMenuPosition.value = { x: 16, y: 48 }
    }
    nextTick(() => {
      tableMenuTriggerRef.value?.click()
    })
  } catch (_err) {
    console.error('Error opening table menu:', _err)
  }
}

const openColorPicker = (e, type) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const anchor = anchorFor(btnRect, editorRect, 300)
      colorPickerPosition.value = {
        x: Math.max(8, anchor.position.x),
        y: Math.max(8, anchor.position.y),
      }
      colorPickerPlacement.value = anchor.placement
    } else {
      colorPickerPosition.value = { x: 16, y: 48 }
    }

    colorPickerType.value = type
    if (type === 'font-color') {
      activeColor.value = aiEditor?.getAttributes('textStyle')?.color
    } else if (type === 'highlight') {
      activeColor.value = aiEditor?.getAttributes('highlight')?.color
    } else if (type === 'cell-background') {
      activeColor.value =
        aiEditor?.getAttributes('tableCell')?.backgroundColor ||
        aiEditor?.getAttributes('tableHeader')?.backgroundColor
    }

    nextTick(() => {
      colorPickerTriggerRef.value?.click()
    })
  } catch (_err) {
    console.error('Error opening color picker:', _err)
  }
}

const RAW_COLOR_COMMANDS = { 'font-color': 'foreColor', highlight: 'hiliteColor' }

const handleColorPickerChange = (color) => {
  if (!aiEditor) return
  const inner = aiEditor.innerEditor
  const handledInBlock =
    colorPickerType.value === 'cell-background'
      ? rawHtmlTableCommand(inner, 'cell_background', color)
      : rawHtmlCommand(inner, RAW_COLOR_COMMANDS[colorPickerType.value], color)
  if (handledInBlock) return
  if (colorPickerType.value === 'font-color') {
    aiEditor.commands().setColor(color)
  } else if (colorPickerType.value === 'highlight') {
    aiEditor.commands().setHighlight({ color })
  } else if (colorPickerType.value === 'cell-background') {
    aiEditor.commands().setCellAttribute('backgroundColor', color)
  }
  aiEditor.focus()
}

// Vue 2 parity: the Cell Background toolbar button is always rendered by
// AiEditor but only shown while the cursor is inside a table. We toggle the
// button's wrapper, mirroring how the fullscreen button is manipulated.
// Derives table-active state from the editor so it stays correct for both
// selection changes and content edits (paste/undo/programmatic setContent).
const updateCellBgButtonVisibility = debounce(() => {
  const active = !!aiEditor?.isActive('table') || !!rawHtmlCell(aiEditor?.innerEditor)
  if (isTableActive.value === active) return // skip DOM work if state unchanged
  isTableActive.value = active
  nextTick(() => {
    const btn = editorRef.value?.querySelector('.cell-bg-button')
    const menuItem = btn?.closest('.aie-menu-item')
    if (menuItem) {
      menuItem.style.display = isTableActive.value ? '' : 'none'
    }
  })
}, 80)

const closeDropdownMenus = () => {
  // Color picker doesn't need manual outside click handling as MPopover handles it
}

// Video URL popup handlers
const openVideoUrlPopup = (e) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const anchor = anchorFor(btnRect, editorRect, 200)
      videoPopupPosition.value = {
        x: Math.max(8, anchor.position.x),
        y: Math.max(8, anchor.position.y),
      }
      videoPlacement.value = anchor.placement
    } else {
      videoPopupPosition.value = { x: 16, y: 48 }
    }
    videoPopoverRef.value?.triggerPopover()
  } catch {
    videoPopupPosition.value = { x: 16, y: 48 }
    videoPopoverRef.value?.triggerPopover()
  }
}

const handleVideoInsert = (url) => {
  if (!url || !aiEditor) {
    return
  }

  // Check if it's a YouTube or Vimeo URL and convert to embed
  let embedUrl = url
  let isEmbed = false

  // YouTube handling
  const youtubeMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/
  )
  if (youtubeMatch) {
    embedUrl = `https://www.youtube.com/embed/${youtubeMatch[1]}`
    isEmbed = true
  }

  // Vimeo handling
  const vimeoMatch = url.match(/(?:vimeo\.com\/)(\d+)/)
  if (vimeoMatch) {
    embedUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}`
    isEmbed = true
  }

  if (isEmbed) {
    // Insert iframe for embeddable videos
    aiEditor
      .commands()
      .insertContent(
        `<iframe width="560" height="315" src="${embedUrl}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe><p></p>`
      )
  } else {
    // Insert video tag for direct video URLs
    aiEditor
      .commands()
      .insertContent(
        `<video controls width="560" src="${url}"><p>${t('video_not_supported')}</p></video><p></p>`
      )
  }

  aiEditor.focus()
}

// Link popup handlers
const openLinkPopup = (e) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const anchor = anchorFor(btnRect, editorRect, 200)
      linkPopupPosition.value = {
        x: Math.max(8, anchor.position.x),
        y: Math.max(8, anchor.position.y),
      }
      linkPlacement.value = anchor.placement
    } else {
      linkPopupPosition.value = { x: 16, y: 48 }
    }
    linkPopoverRef.value?.triggerPopover()
  } catch {
    linkPopupPosition.value = { x: 16, y: 48 }
    linkPopoverRef.value?.triggerPopover()
  }
}

const handleLinkInsert = (url) => {
  if (!url || !aiEditor) {
    return
  }
  if (rawHtmlCommand(aiEditor.innerEditor, 'createLink', url)) return
  aiEditor.commands().setLink({ href: url, target: '_blank' })
  aiEditor.focus()
}

// Image URL popup handlers
const openImagePopup = (e) => {
  try {
    const target = e?.currentTarget || e?.target
    const btnRect = target?.getBoundingClientRect?.()
    const editorRect = editorRef.value?.getBoundingClientRect?.()
    if (btnRect && editorRect) {
      const anchor = anchorFor(btnRect, editorRect, 200)
      imagePopupPosition.value = {
        x: Math.max(8, anchor.position.x),
        y: Math.max(8, anchor.position.y),
      }
      imagePlacement.value = anchor.placement
    } else {
      imagePopupPosition.value = { x: 16, y: 48 }
    }
    imagePopoverRef.value?.triggerPopover()
  } catch {
    imagePopupPosition.value = { x: 16, y: 48 }
    imagePopoverRef.value?.triggerPopover()
  }
}

const handleImageInsert = (url) => {
  if (!url || !aiEditor) {
    return
  }
  if (rawHtmlCommand(aiEditor.innerEditor, 'insertImage', url)) return
  aiEditor.commands().setImage({ src: url, width: 200 })
  aiEditor.focus()
}

const toggleFullscreen = () => {
  if (!editorRef.value) return

  if (isFullscreen.value) {
    // Exit fullscreen
    exitFullScreen()
    isFullscreen.value = false
  } else {
    // Enter fullscreen
    makeFullScreen(editorRef.value)
    isFullscreen.value = true
  }

  if (aiEditor) {
    aiEditor.focus()
  }
}

const filteredMentions = ref([])
const currentActiveMentionItemIndex = ref(0)
const suggestionRange = ref(null)
const isFullscreen = ref(false)
const isTextFormatsOpen = ref(props.formatsOpen)
// Tracks whether the row was opened by a text selection rather than the T
// toggle — a selection-opened row closes again when the selection clears, but a
// manually opened one stays put.
const formatsOpenedBySelection = ref(false)

const toggleTextFormats = () => {
  isTextFormatsOpen.value = !isTextFormatsOpen.value
  formatsOpenedBySelection.value = false
}
const showImagePreview = ref(false)
const previewImageSrc = ref('')
let popup = null

const { t } = useI18n()

// Image preview handlers
const openImagePreview = (src) => {
  previewImageSrc.value = src
  showImagePreview.value = true
}

watch(showImagePreview, (isOpen) => {
  if (!isOpen) {
    previewImageSrc.value = ''
  }
})

// Image dblclick preview is now handled by the ImageResizeNodeView

// Link click handler - make links directly clickable
const handleEditorLinkClick = (event) => {
  const target = event.target
  // Check if clicked element is a link or inside a link
  const link = target.tagName === 'A' ? target : target.closest('a')

  if (link && link.href && !props.disabled && !props.readOnly) {
    event.preventDefault()
    window.open(link.href, link.target || '_blank')
  }
}

// Handle Keyboard (Tab & Enter) navigation within editor container
const handleEditorKeyboard = (event) => {
  // Only handle Tab, Shift+Tab and Enter
  if (event.key !== 'Tab' && event.key !== 'Enter') return

  // Get the editor container
  const editorContainer = editorRef.value
  if (!editorContainer) return

  // Check if the focused element is within the editor container
  if (!editorContainer.contains(document.activeElement)) return

  // Handle Enter key for toolbar items
  if (event.key === 'Enter') {
    // If we are on a toolbar item inner div, trigger click on parent
    if (document.activeElement.parentElement?.classList.contains('aie-menu-item')) {
      event.preventDefault()
      document.activeElement.parentElement.click()
      return
    }
    // Enter inside the content area: surface as an `enter` event so callers
    // like the chat composer can send-on-enter without re-attaching native DOM
    // listeners on the contenteditable. preventDefault stops the browser /
    // ProseMirror from inserting a paragraph/<br> after we clear the editor.
    if (!event.shiftKey) {
      event.preventDefault()
      emit('enter', event)
    }
    return
  }

  // If DisableTab already nested/outdented a list item, don't also navigate
  // the toolbar. On the next Tab at max depth
  if (event.key === 'Tab' && tabHandledByList) {
    tabHandledByList = false
    return
  }

  // Handle Tab navigation
  event.preventDefault()

  // Get all focusable elements within the editor container
  // Include AiEditor toolbar inner divs (.aie-menu-item > div)
  const focusableSelector =
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled]), .aie-menu-item > div:not([disabled])'

  const allElements = editorContainer.querySelectorAll(focusableSelector)

  const focusableElements = Array.from(allElements).filter((el) => {
    // Filter out hidden elements, elements with no-hover attribute, and nested children of existing focusable elements
    const isVisible = el.offsetParent !== null
    const isInteractive = !el.hasAttribute('no-hover')
    const isRedundant = el.parentElement && el.parentElement.closest(focusableSelector)

    return isVisible && isInteractive && !isRedundant
  })

  if (focusableElements.length === 0) return

  // Get currently focused element
  const currentIndex = focusableElements.indexOf(document.activeElement)

  let nextIndex
  if (event.shiftKey) {
    // Shift+Tab: move backward
    nextIndex =
      currentIndex === -1 || currentIndex === 0 ? focusableElements.length - 1 : currentIndex - 1
  } else {
    // Tab: move forward
    nextIndex =
      currentIndex === -1 || currentIndex === focusableElements.length - 1 ? 0 : currentIndex + 1
  }

  const nextElement = focusableElements[nextIndex]

  if (nextElement) {
    nextElement.focus()
    // Ensure the focused element is visible
    nextElement.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'nearest',
    })
  }
}

// Exposed methods for parent refs
const addContentAtCurrentPosition = (content) => {
  if (!aiEditor || content == null) return
  // Add a leading space only when there is non-whitespace content
  // (text or inline node) directly before the cursor. No trailing space.
  const innerEditor = aiEditor.innerEditor
  let needsLeadingSpace = false
  if (innerEditor) {
    const { $from } = innerEditor.state.selection
    const nodeBefore = $from.nodeBefore
    if (nodeBefore) {
      if (nodeBefore.isText) {
        needsLeadingSpace = !/\s/.test(nodeBefore.text.slice(-1))
      } else {
        needsLeadingSpace = true
      }
    }
  }
  const text = `${needsLeadingSpace ? ' ' : ''}${String(content)}`
  aiEditor.commands().insertContent(text)
  aiEditor.focus()
}

const focus = (type = 'end') => {
  if (!aiEditor) return
  if (type === 'start') aiEditor.focusStart()
  else if (type === 'end') aiEditor.focusEnd()
  else aiEditor.focus()
}

/**
 * Insert raw HTML at the current cursor position (Vue 2 parity).
 * Used by conversation-action-add-box for knowledge base insertion.
 */
const insertHTML = (html) => {
  if (!aiEditor || !html) return
  aiEditor.commands().insertContent(html)
  aiEditor.focus()
}

// AI replies can be triggered from the collapsed bar, where focus is still in
// the "To:" field and insertContent would land outside the content area. Scoped
// here so the shared insertHTML keeps its existing behaviour.
const insertAiContent = (html) => {
  aiEditor?.focus()
  insertHTML(html)
}

/**
 * Open import HTML modal and populate with current editor content
 */
const openImportHtmlModal = () => {
  // Drop the empty paragraph import appends after the block, or each re-import nests another.
  importHtmlValue.value = unwrapRawHtml(preserveHtmlSpaces(aiEditor?.getHtml?.() || '')).replace(
    /(<p><\/p>)+$/,
    ''
  )
  showImportHtmlModal.value = true
}

const handleImportHtmlInsert = (html) => {
  if (!aiEditor) {
    showImportHtmlModal.value = false
    return
  }
  // Trailing paragraph: the caret lands below the block instead of selecting (and replacing) it.
  setEditorContent(html && html.trim() ? `${wrapRawHtml(html)}<p></p>` : '<p></p>')
  // Emit what the editor serializes, so the API gets the same HTML a reload parses back.
  syncModelValue()
  aiEditor.focus('end')
  showImportHtmlModal.value = false
}
/**
 * Programmatically replace editor content with a composing area + quoted history.
 * Bypasses the modelValue watcher guards (isTypingInside, lastEmittedValue).
 *
 * The history is NOT loaded into ProseMirror all at once. It is split into
 * BLOCK_BATCH_SIZE-node batches and injected progressively via requestIdleCallback
 * (pausing when the user has focus) and accelerated by the IntersectionObserver
 * on the sentinel node when the user scrolls to the history area.
 */
const setContentWithHistory = (composingHtml, historyHtml) => {
  if (!aiEditor) return
  stopProgressiveInjection()

  const blocks = parseHtmlIntoBlocks(historyHtml)
  _remainingBlocks.value = blocks
  _hasCollapsedHistory = blocks.length > 0

  isSyncingContent.value = true
  setEditorContent(composingHtml || '<p></p>')
  isSyncingContent.value = false
  updateCellBgButtonVisibility()

  if (!blocks.length) return

  // Insert the sentinel node at the end of the document, then start the
  // background injection loop. The NodeView's IntersectionObserver provides
  // an independent fast path when the user scrolls to the sentinel.
  nextTick(() => {
    const innerEditor = aiEditor?.innerEditor
    if (!innerEditor) return
    const endPos = innerEditor.state.doc.content.size
    innerEditor
      .chain()
      .insertContentAt(endPos, { type: 'emailHistory' }, { updateSelection: false })
      .run()
    startProgressiveInjection()
  })
}

// Lets the merged AI Assist menu run the same tone/refine actions the editor's
// own AI menu does, without duplicating the prompt-building or replace logic.
const runAiRefine = (action) => handleAiMenuClick(action, aiEditor)

const aiAssistRef = ref(null)
const runAiReply = (tone) => {
  if (!aiAssistRef.value?.runReply) return false
  aiAssistRef.value.runReply(tone)
  return true
}

defineExpose({
  runAiRefine,
  runAiReply,
  getPopupContainer,
  addContentAtCurrentPosition,
  focus,
  insertHTML,
  syncModelValue,
  setContentWithHistory,
})

// Computed properties
// The formatting row is a real flow sibling, so opening it would otherwise grow
// the card by its own height. Give that height back from the content area so the
// editor stays the same size whether the row is showing or not.
// Measured, not assumed: the row wraps to a second line in a narrow editor, and
// it reads 0 while v-show has it display:none.
const formatRowHeight = ref(0)

// The attachments list is a flow sibling too, and its height varies with the
// number of files — so it is measured rather than assumed.
const attachmentsHeight = ref(0)

const contentMinHeight = computed(() => {
  const base = minHeight.value || 150
  const taken = formatRowHeight.value + attachmentsHeight.value
  return Math.max(base - taken, 40)
})

const minHeight = computed(() => {
  if (!props.rows && !props.minRows) {
    return 5 * 20
  }
  if (props.minRows) {
    return parseInt(String(props.minRows), 10) * 20
  }
  return undefined
})

const showToolbar = computed(() => {
  if (props.readOnly && props.disabled && props.toolbar) {
    return true
  }
  return !props.disabled && props.toolbar
})

// Technician options for mentions (match Vue 2 logic)
const { technicianOptions: technicianOptionsRef } = useTechnicianComputed()
const technicianOptions = computed(() => technicianOptionsRef.value || [])

// ProseMirror can't see inside an imported block, so while its caret is there the button
// reflects the browser's own formatting state instead.
const withRawHtmlActive = (item) => (button, editor) => {
  item.onCreate(button, editor)
  const editorActive = button.onActive
  button.onActive = (inner) => rawHtmlIsActive(inner, ...item.native) ?? editorActive(inner)
}

// Caret moves inside the block dispatch no transaction, so aieditor never re-checks its buttons.
// An empty one refreshes them; `ignoreChanged` is aieditor's flag to skip its change callbacks.
const onRawHtmlCaretChange = () => {
  const inner = aiEditor?.innerEditor
  if (inner && !inner.isDestroyed) {
    inner.view.dispatch(
      inner.state.tr.setMeta('ignoreChanged', true).setMeta('addToHistory', false)
    )
  }
  updateCellBgButtonVisibility()
}

// Toolbar configuration
const filteredToolbarKeys = computed(() => {
  const toolbarItems = createToolbarConfig({
    t,
    openFontFamilyMenu,
    openFontSizeMenu,
    openAlignMenu,
    openTableToolbarMenu,
    openColorPicker,
    openVideoUrlPopup,
    openLinkPopup,
    openImagePopup,
    openImportHtmlModal,
    toggleFullscreen,
    isFullscreen,
    toggleTextFormats,
  })

  return toolbarItems
    .filter((item) => {
      const key = typeof item === 'string' ? item : item.tip.toLowerCase().replace(/\s/g, '-')
      return !props.disallowedExtensions.includes(key)
    })
    .map((item) =>
      item.native
        ? {
            ...item,
            // Caret inside an imported HTML block: edit it natively, the editor can't reach it.
            onClick: (e, editor) =>
              rawHtmlCommand(aiEditor?.innerEditor, ...item.native) || item.onClick(e, editor),
            onCreate: item.onCreate && withRawHtmlActive(item),
          }
        : item
    )
})

// Pairs, by position, with the nodes collected into the format row.
const formatItemMeta = computed(() => getFormatItemMeta(filteredToolbarKeys.value))

// No dynamic re-mounting of toolbar needed; we handle behavior in the click handler

// Editor initialization
onMounted(async () => {
  if (editorRef.value) {
    const initialContent = parseToHtml(props.modelValue) || ''
    aiEditor = new AiEditor({
      element: editorRef.value,
      // 'ai' is always excluded from the toolbar now — the old Enhance button's
      // options live in the merged AI Assist menu. The selection bubble menu is
      // configured separately (see `items` below) and keeps its AI entry.
      toolbarExcludeKeys: ['ai'],
      editable: !props.disabled && !props.readOnly,
      lang: 'en',
      placeholder: props.placeholder || t('start_typing_here'),
      content: hasRawHtml(initialContent) ? '' : initialContent,
      onCreateBefore: (editor, extensions) => {
        const mentionExt = extensions.find((ext) => ext.name === 'mention')
        const options = mentionExt ? mentionExt.options : {}

        // Find the original image extension to extend
        const originalImageExt = extensions.find((ext) => ext.name === 'image')

        // Custom Image extension that extends the original to keep commands (like upload)
        // while providing resize handles on click and preview on double-click
        const CustomImage = originalImageExt.extend({
          name: 'image',
          group: 'inline',
          inline: true,
          draggable: true,
          selectable: true,
          addNodeView() {
            return createImageNodeView({
              onPreview: (src) => openImagePreview(src),
            })
          },
          addAttributes() {
            return {
              ...this.parent?.(),
              src: {
                default: null,
              },
              alt: {
                default: null,
              },
              title: {
                default: null,
              },
              width: {
                default: null,
              },
              height: {
                default: null,
              },
              'data-display': {
                default: null,
              },
              // Image-level alignment (image bubble menu). aieditor stores it as
              // `align`; `data-align` round-trips the value, the actual margins
              // are emitted by the `style` attribute below so they render.
              align: {
                default: null,
                parseHTML: (el) => el.getAttribute('data-align') || el.getAttribute('align'),
                renderHTML: ({ align }) =>
                  align && align !== 'left' ? { 'data-align': align } : {},
              },
              // Preserve decorative inline styles (border-radius etc.) from
              // imported/pasted images, combined with the align margins. Single
              // owner of the img `style` attr so serialized output stays stable.
              style: {
                default: null,
                parseHTML: (el) => cleanDecorativeStyle(el.getAttribute('style')),
                renderHTML: (attrs) => {
                  const style = [attrs.style || '', imageAlignStyle(attrs.align)]
                    .filter(Boolean)
                    .join(';')
                  return style ? { style } : {}
                },
              },
            }
          },
          renderHTML({ HTMLAttributes }) {
            // Return simple img tag to ensure inline behavior
            return ['img', mergeAttributes(HTMLAttributes)]
          },
        })
        if (options.suggestion) {
          options.suggestion.allow = ({ state, range }) => {
            const $from = state.doc.resolve(range.from)
            if ($from.parentOffset === 0) return true

            const textBefore = state.doc.textBetween(range.from - 1, range.from, null, '\ufffc')
            if (!textBefore || textBefore === '\ufffc') return true
            return !/^[a-zA-Z0-9]$/.test(textBefore)
          }
        }

        const CustomMention = Mention.extend({
          addAttributes() {
            return {
              id: {
                default: null,
                parseHTML: (element) => element.getAttribute('data-mention-id'),
                renderHTML: (attributes) => {
                  if (!attributes.id) {
                    return {}
                  }
                  return {
                    'data-mention-id': attributes.id,
                  }
                },
              },
              label: {
                default: null,
                parseHTML: (element) => element.getAttribute('data-label'),
                renderHTML: (attributes) => {
                  if (!attributes.label) {
                    return {}
                  }
                  return {
                    'data-label': attributes.label,
                  }
                },
              },
            }
          },
        }).configure(options)

        // Remove the original mention extension, image extension, and link bubble menu if found
        const filteredExtensions = extensions.filter(
          (ext) =>
            ext.name !== 'tableBubble' &&
            ext.name !== 'mention' &&
            ext.name !== 'linkBubble' &&
            ext.name !== 'image' && // Remove default image extension
            ext.name !== 'codeBlock' &&
            !props.disallowedExtensions.includes(ext.name)
        )

        return filteredExtensions
          .map((ext) =>
            ext.name === 'tableCell'
              ? TableCellExt
              : ext.name === 'tableHeader'
                ? TableHeaderExt
                : // Vue 2 parity: its editor built columns at 100px
                  // (ResizableTable.js, `colwidth: [100]`). Doubles as the table's
                  // min-width while no column carries one, so a table with more
                  // columns than fit scrolls instead of collapsing them.
                  ext.name === 'table'
                  ? ext.configure({ cellMinWidth: 100 })
                  : // configure() merges, so aieditor's own StarterKit options survive
                    ext.name === 'starterKit'
                    ? ext.configure({ code: false })
                    : ext.name === 'highlight'
                      ? ext.extend({
                          priority: 102,
                          parseHTML: () => [{ tag: 'mark' }, { tag: 'span[data-color]' }],
                          renderHTML: ({ HTMLAttributes }) => [
                            HTMLAttributes['data-color'] ? 'span' : 'mark',
                            HTMLAttributes,
                            0,
                          ],
                        })
                      : ext
          )
          .concat([
            CustomMention,
            DisableTab,
            CustomImage,
            ImagePasteDropExtension.configure({ uploader: uploadImageFile }),
            TablePasteExtension,
            PreserveHtmlStyle,
            RawHtmlBlock.configure({ onCaretChange: onRawHtmlCaretChange }),
            // EmailHistoryNode: sentinel for progressive history injection.
            // The NodeView renders a subtle loading indicator and sets up an
            // IntersectionObserver that calls injectNextHistoryBatch() whenever
            // the sentinel scrolls into view, providing a scroll-triggered fast
            // path on top of the background requestIdleCallback loop.
            EmailHistoryNode.extend({
              addNodeView() {
                return createEmailHistoryNodeView({
                  onBecomeVisible: injectNextHistoryBatch,
                })
              },
            }),
          ])
      },
      onUpdate: () => {
        if (isSyncingContent.value) return
        // Debounced: avoids serializing/diffing the whole doc on every keystroke
        debouncedEmitModelValue()
      },
      onFocus: () => emit('focus'),
      onBlur: () => {
        // Flush any pending debounced sync so the parent has the latest content
        const latest = syncModelValue()
        emit('blur', latest || '') // ← Pass content to match Vue 2 behavior
      },
      draggable: true,
      onSelectionUpdate: () => {
        // Vue 2 parity: a table is "active" whenever the cursor is inside any
        // cell (isActive.table()) — a plain cursor counts, not only a drag-
        // selected cell range. Drives both the table options menu and the
        // Cell Background toolbar button.
        updateCellBgButtonVisibility()
        // Guard: avoid triggering Vue reactivity on every keystroke when the
        // menu is already closed (the common case outside a table).
        if (!isTableActive.value && showTableMenu.value) {
          showTableMenu.value = false
        }
      },
      onFullscreen: (isFullscreenState) => {
        isFullscreen.value = isFullscreenState
        if (isFullscreenState && editorRef.value) {
          // Trigger browser's native fullscreen API
          makeFullScreen(editorRef.value)
        } else {
          // Exit fullscreen
          exitFullScreen()
        }
        aiEditor.focus()
      },
      textSelectionBubbleMenu: {
        items: [...(isAiEnabled.value ? ['ai'] : []), 'Bold', 'Italic', 'Underline', 'Strike'],
      },
      onMentionQuery: props.enableMention
        ? (query) => {
            return new Promise((resolve) => {
              const items = (technicianOptions.value || [])
                .filter((o) => o && o.id)
                .map((o) => ({
                  id: o.id,
                  label: o.name,
                  name: `${o.name} `,
                  email: o.email,
                  text: o.name,
                  toString: () => o.name,
                }))
              const results = query ? searchList(items, query, ['name', 'email', 'text']) : items

              filteredMentions.value = results
              resolve(results)
            })
          }
        : undefined,
      toolbarKeys: showToolbar.value ? filteredToolbarKeys.value : [],
      fontFamily: { values: DEFAULT_FONT_FAMILY },
      ai: {
        commandsEnable: false,
        menus: createAiMenuConfig(handleAiMenuClick),
        bubblePanelIcon: `<p style="display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; margin: 0;">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" style="flex-shrink: 0;">
              <defs>
                <linearGradient id="svgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="var(--primary)"/>
                  <stop offset="100%" stop-color="var(--primary)"/>
                </linearGradient>
              </defs>
              <path d="M17.0007 1.20825 18.3195 3.68108 20.7923 4.99992 18.3195 6.31876 17.0007 8.79159 15.6818 6.31876 13.209 4.99992 15.6818 3.68108 17.0007 1.20825ZM10.6673 9.33325 15.6673 11.9999 10.6673 14.6666 8.00065 19.6666 5.33398 14.6666.333984 11.9999 5.33398 9.33325 8.00065 4.33325 10.6673 9.33325ZM11.4173 11.9999 9.18905 10.8115 8.00065 8.58325 6.81224 10.8115 4.58398 11.9999 6.81224 13.1883 8.00065 15.4166 9.18905 13.1883 11.4173 11.9999ZM19.6673 16.3333 18.0007 13.2083 16.334 16.3333 13.209 17.9999 16.334 19.6666 18.0007 22.7916 19.6673 19.6666 22.7923 17.9999 19.6673 16.3333Z" fill="url(#svgGradient)"></path>
            </svg>
            <span style="background: linear-gradient(45deg, var(--primary), var(--primary)); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${t('ask_ai')}</span>
          </p>`,

        bubblePanelMenus: [
          {
            prompt: `<content>{content}</content>\nprofessional`,
            icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M15.1986 9.94447C14.7649 9.5337 14.4859 8.98613 14.4085 8.39384L14.0056 5.31138L11.275 6.79724C10.7503 7.08274 10.1433 7.17888 9.55608 7.06948L6.49998 6.50015L7.06931 9.55625C7.17871 10.1435 7.08257 10.7505 6.79707 11.2751L5.31121 14.0057L8.39367 14.4086C8.98596 14.4861 9.53353 14.7651 9.94431 15.1987L12.0821 17.4557L13.4178 14.6486C13.6745 14.1092 14.109 13.6747 14.6484 13.418L17.4555 12.0823L15.1986 9.94447ZM15.2238 15.5079L13.0111 20.1581C12.8687 20.4573 12.5107 20.5844 12.2115 20.442C12.1448 20.4103 12.0845 20.3665 12.0337 20.3129L8.49229 16.5741C8.39749 16.474 8.27113 16.4096 8.13445 16.3918L3.02816 15.7243C2.69958 15.6814 2.46804 15.3802 2.51099 15.0516C2.52056 14.9784 2.54359 14.9075 2.5789 14.8426L5.04031 10.3192C5.1062 10.1981 5.12839 10.058 5.10314 9.92253L4.16 4.85991C4.09931 4.53414 4.3142 4.22086 4.63997 4.16017C4.7126 4.14664 4.78711 4.14664 4.85974 4.16017L9.92237 5.10331C10.0579 5.12855 10.198 5.10637 10.319 5.04048L14.8424 2.57907C15.1335 2.42068 15.4979 2.52825 15.6562 2.81931C15.6916 2.88421 15.7146 2.95507 15.7241 3.02833L16.3916 8.13462C16.4095 8.2713 16.4739 8.39766 16.5739 8.49245L20.3127 12.0338C20.5533 12.2617 20.5636 12.6415 20.3357 12.8821C20.2849 12.9357 20.2246 12.9795 20.1579 13.0112L15.5078 15.224C15.3833 15.2832 15.283 15.3835 15.2238 15.5079ZM16.0206 17.435L17.4348 16.0208L21.6775 20.2634L20.2633 21.6776L16.0206 17.435Z"></path></svg>`,
            title: t('professional_tone'),
          },
          {
            prompt: `<content>{content}</content>\nempathetic`,
            icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 19C12.8284 19 13.5 19.6716 13.5 20.5C13.5 21.3284 12.8284 22 12 22C11.1716 22 10.5 21.3284 10.5 20.5C10.5 19.6716 11.1716 19 12 19ZM6.5 19C7.32843 19 8 19.6716 8 20.5C8 21.3284 7.32843 22 6.5 22C5.67157 22 5 21.3284 5 20.5C5 19.6716 5.67157 19 6.5 19ZM17.5 19C18.3284 19 19 19.6716 19 20.5C19 21.3284 18.3284 22 17.5 22C16.6716 22 16 21.3284 16 20.5C16 19.6716 16.6716 19 17.5 19ZM13 2V4H19V6L17.0322 6.0006C16.2423 8.3666 14.9984 10.5065 13.4107 12.302C14.9544 13.6737 16.7616 14.7204 18.7379 15.3443L18.2017 17.2736C15.8917 16.5557 13.787 15.3326 12.0005 13.7257C10.214 15.332 8.10914 16.5553 5.79891 17.2734L5.26257 15.3442C7.2385 14.7203 9.04543 13.6737 10.5904 12.3021C9.46307 11.0285 8.50916 9.58052 7.76789 8.00128L10.0074 8.00137C10.5706 9.03952 11.2401 10.0037 11.9998 10.8772C13.2283 9.46508 14.2205 7.81616 14.9095 6.00101L5 6V4H11V2H13Z"></path></svg>`,
            title: t('empathetic_tone'),
          },
          {
            prompt: `<content>{content}</content>\nconcise`,
            icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5V2C7 1.44772 7.44772 1 8 1H16C16.5523 1 17 1.44772 17 2V5H21C21.5523 5 22 5.44772 22 6V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V6C2 5.44772 2.44772 5 3 5H7ZM4 15V19H20V15H4ZM11 11V13H13V11H11ZM9 3V5H15V3H9Z"></path></svg>`,
            title: t('concise_tone'),
          },
          {
            prompt: `<content>{content}</content>\nformal`,
            icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20ZM7 12H9C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12H17C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12Z"></path></svg>`,
            title: t('formal_tone'),
          },
          {
            prompt: `<content>{content}</content>\nfriendly`,
            icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M18 3C19.6569 3 21 4.34315 21 6C21 7.65685 19.6569 9 18 9H15C13.6941 9 12.5831 8.16562 12.171 7.0009L11 7C9.9 7 9 7.9 9 9L9.0009 9.17102C10.1656 9.58312 11 10.6941 11 12C11 13.3059 10.1656 14.4169 9.0009 14.829L9 15C9 16.1 9.9 17 11 17L12.1707 17.0001C12.5825 15.8349 13.6937 15 15 15H18C19.6569 15 21 16.3431 21 18C21 19.6569 19.6569 21 18 21H15C13.6941 21 12.5831 20.1656 12.171 19.0009L11 19C8.79 19 7 17.21 7 15H5C3.34315 15 2 13.6569 2 12C2 10.3431 3.34315 9 5 9H7C7 6.79086 8.79086 5 11 5L12.1707 5.00009C12.5825 3.83485 13.6937 3 15 3H18ZM18 17H15C14.4477 17 14 17.4477 14 18C14 18.5523 14.4477 19 15 19H18C18.5523 19 19 18.5523 19 18C19 17.4477 18.5523 17 18 17ZM8 11H5C4.44772 11 4 11.4477 4 12C4 12.5523 4.44772 13 5 13H8C8.55228 13 9 12.5523 9 12C9 11.4477 8.55228 11 8 11ZM18 5H15C14.4477 5 14 5.44772 14 6C14 6.55228 14.4477 7 15 7H18C18.5523 7 19 6.55228 19 6C19 5.44772 18.5523 5 18 5Z"></path></svg>`,
            title: t('friendly_tone'),
          },
          '<hr/>',
          {
            prompt: `<content>{content}</content>\nrephrase`,
            icon: `<svg width="48" height="48" viewBox="0 0 48 48"  fill="currentColor" xmlns="http://www.w3.org/2000/svg">
<path d="M14 30H25.15C25.8167 30 26.3167 29.7917 26.65 29.375C26.9833 28.9583 27.15 28.5 27.15 28C27.15 27.5 26.9833 27.0417 26.65 26.625C26.3167 26.2083 25.8167 26 25.15 26H14C13.4333 26 12.9583 26.1917 12.575 26.575C12.1917 26.9583 12 27.4333 12 28C12 28.5667 12.1917 29.0417 12.575 29.425C12.9583 29.8083 13.4333 30 14 30ZM14 22H22C22.5667 22 23.0417 21.8083 23.425 21.425C23.8083 21.0417 24 20.5667 24 20C24 19.4333 23.8083 18.9583 23.425 18.575C23.0417 18.1917 22.5667 18 22 18H14C13.4333 18 12.9583 18.1917 12.575 18.575C12.1917 18.9583 12 19.4333 12 20C12 20.5667 12.1917 21.0417 12.575 21.425C12.9583 21.8083 13.4333 22 14 22ZM8 38C6.9 38 5.95833 37.6083 5.175 36.825C4.39167 36.0417 4 35.1 4 34V14C4 12.9 4.39167 11.9583 5.175 11.175C5.95833 10.3917 6.9 10 8 10H40C41.1 10 42.0417 10.3917 42.825 11.175C43.6083 11.9583 44 12.9 44 14V17C44 17.5667 43.8083 18.0417 43.425 18.425C43.0417 18.8083 42.5667 19 42 19C41.4333 19 40.9583 18.8083 40.575 18.425C40.1917 18.0417 40 17.5667 40 17V14H8V34H20C20.5667 34 21.0417 34.1917 21.425 34.575C21.8083 34.9583 22 35.4333 22 36C22 36.5667 21.8083 37.0417 21.425 37.425C21.0417 37.8083 20.5667 38 20 38H8ZM45.8 24.6C45.9667 24.7667 46.05 24.95 46.05 25.15C46.05 25.35 45.9667 25.5333 45.8 25.7L44 27.5L40.5 24L42.3 22.2C42.4667 22.0333 42.65 21.95 42.85 21.95C43.05 21.95 43.2333 22.0333 43.4 22.2L45.8 24.6ZM42.8 28.7L30.1 41.4C29.9 41.6 29.675 41.75 29.425 41.85C29.175 41.95 28.9167 42 28.65 42H27C26.7333 42 26.5 41.9 26.3 41.7C26.1 41.5 26 41.2667 26 41V39.35C26 39.0833 26.05 38.825 26.15 38.575C26.25 38.325 26.4 38.1 26.6 37.9L39.3 25.2L42.8 28.7Z" />
</svg>`,
            title: t('rephrase'),
          },
          {
            prompt: `<content>{content}</content>\nexpand`,
            icon: `<svg width="48" height="48" viewBox="0 0 48 48"  fill="currentColor" xmlns="http://www.w3.org/2000/svg">
<path d="M10 38C9.43333 38 8.95833 37.8083 8.575 37.425C8.19167 37.0417 8 36.5667 8 36C8 35.4333 8.19167 34.9583 8.575 34.575C8.95833 34.1917 9.43333 34 10 34H26C26.5667 34 27.0417 34.1917 27.425 34.575C27.8083 34.9583 28 35.4333 28 36C28 36.5667 27.8083 37.0417 27.425 37.425C27.0417 37.8083 26.5667 38 26 38H10ZM10 30C9.43333 30 8.95833 29.8083 8.575 29.425C8.19167 29.0417 8 28.5667 8 28C8 27.4333 8.19167 26.9583 8.575 26.575C8.95833 26.1917 9.43333 26 10 26H38C38.5667 26 39.0417 26.1917 39.425 26.575C39.8083 26.9583 40 27.4333 40 28C40 28.5667 39.8083 29.0417 39.425 29.425C39.0417 29.8083 38.5667 30 38 30H10ZM10 22C9.43333 22 8.95833 21.8083 8.575 21.425C8.19167 21.0417 8 20.5667 8 20C8 19.4333 8.19167 18.9583 8.575 18.575C8.95833 18.1917 9.43333 18 10 18H38C38.5667 18 39.0417 18.1917 39.425 18.575C39.8083 18.9583 40 19.4333 40 20C40 20.5667 39.8083 21.0417 39.425 21.425C39.0417 21.8083 38.5667 22 38 22H10ZM10 14C9.43333 14 8.95833 13.8083 8.575 13.425C8.19167 13.0417 8 12.5667 8 12C8 11.4333 8.19167 10.9583 8.575 10.575C8.95833 10.1917 9.43333 10 10 10H38C38.5667 10 39.0417 10.1917 39.425 10.575C39.8083 10.9583 40 11.4333 40 12C40 12.5667 39.8083 13.0417 39.425 13.425C39.0417 13.8083 38.5667 14 38 14H10Z" />
</svg>`,
            title: t('expand'),
          },
          {
            prompt: `<content>{content}</content>\nshrink`,
            icon: `<svg width="48" height="48" viewBox="0 0 48 48"  fill="currentColor" xmlns="http://www.w3.org/2000/svg">
<path d="M10 30C9.43333 30 8.95833 29.8083 8.575 29.425C8.19167 29.0417 8 28.5667 8 28C8 27.4333 8.19167 26.9583 8.575 26.575C8.95833 26.1917 9.43333 26 10 26H26C26.5667 26 27.0417 26.1917 27.425 26.575C27.8083 26.9583 28 27.4333 28 28C28 28.5667 27.8083 29.0417 27.425 29.425C27.0417 29.8083 26.5667 30 26 30H10ZM10 22C9.43333 22 8.95833 21.8083 8.575 21.425C8.19167 21.0417 8 20.5667 8 20C8 19.4333 8.19167 18.9583 8.575 18.575C8.95833 18.1917 9.43333 18 10 18H38C38.5667 18 39.0417 18.1917 39.425 18.575C39.8083 18.9583 40 19.4333 40 20C40 20.5667 39.8083 21.0417 39.425 21.425C39.0417 21.8083 38.5667 22 38 22H10Z" />
</svg>`,
            title: t('shrink'),
          },
        ].map(markAiPanelItem),
        translate: {
          prompt: (lang, selectedText) =>
            `Please help me translate the following content into: ${lang}, and return the translation result. The content you need to translate is:\n${selectedText}`,
          translateMenuItems: [
            { title: 'English', language: 'English' },
            { title: 'Chinese', language: 'Chinese' },
            { title: 'Japanese', language: 'Japanese' },
            { title: 'Hindi', language: 'Hindi' },
          ],
        },
        models: {
          custom: {
            url: `${window.location.origin}/api/text_intelligence/tone_enhancer`,
            protocol: 'http',
            method: 'POST',
            headers: () => ({
              Authorization: `Bearer ${accessToken.value}`,
              'Content-Type': 'application/json',
            }),

            wrapPayload: (prompt) => {
              let contentInside = prompt.match(/<content>(.*?)<\/content>/s)?.[1] || ''
              let contentBefore = prompt.replace(/<content>.*<\/content>/s, '').trim()

              return {
                content: contentInside,
                style: contentBefore,
              }
            },
            parseMessage: (bodyString) => {
              try {
                const body = JSON.parse(bodyString)
                if (body.userMessage) {
                  errorToast(body.userMessage)
                  return false
                }

                if (!body.result) return undefined
                const content = body.result.trim()
                // aieditor types a one-shot reply out at a fixed 30ms/char; show it at once.
                // Panel not found (library change) → fall back to its typewriter.
                const textarea = findAiPanelTextarea()
                if (!textarea) return { content, role: 'assistant' }
                textarea.value = content
                textarea.style.height = `${textarea.scrollHeight}px`
                return undefined
              } catch {
                errorToast(t('error'))
                return undefined
              }
            },
          },
        },
      },
    })
    // Synchronously, before onMounted appends the history sentinel that a later setContent would wipe.
    // Out of undo history like aieditor's `content` option, so Ctrl+Z can't empty a fresh editor.
    if (hasRawHtml(initialContent)) {
      isSyncingContent.value = true
      aiEditor.innerEditor.chain().setMeta('addToHistory', false).setContent(initialContent).run()
      isSyncingContent.value = false
    }

    if (props.autoFocus) {
      aiEditor.focus('end')
    }

    // Vue 2 parity (its rich-editor.vue did the same via `view.setProps`):
    // ProseMirror's default plain-text clipboard puts a blank line between every
    // block, and a table nests table > row > cell > paragraph — so a copied table
    // reached Notepad with four blank lines between cells.
    // textBetween() swallows empty paragraphs and hard breaks, so walk top-level
    // blocks ourselves
    const leafText = (leaf) =>
      leaf.type.name === 'hardBreak' ? '\n' : (leaf.type.spec.toText?.({ node: leaf }) ?? '')
    const textOf = (node) => node.textBetween(0, node.content.size, '\n', leafText)
    const pmView = aiEditor.innerEditor?.view
    pmView?.setProps({
      clipboardTextSerializer: (slice) => {
        // A selection inside one textblock slices open at depth 0, so the fragment
        // holds inline nodes — textOf() would read their empty content and return ''.
        if (slice.content.firstChild && !slice.content.firstChild.isBlock)
          return slice.content.textBetween(0, slice.content.size, '\n', leafText)

        const lines = []
        slice.content.forEach((node) => {
          // horizontalRule/image hold no text; without this they'd emit a blank line.
          if (node.isBlock && node.isLeaf) return
          if (node.type.name === 'table') {
            node.forEach((row) => row.forEach((cell) => lines.push(textOf(cell))))
          } else {
            lines.push(textOf(node))
          }
        })
        return lines.join('\n')
      },

      // aieditor's pasteExt runs `text.replace(/\n/g, '<br>')` through parseMarkdown(),
      // which collapses tabs and drops leading indentation — Vue 2 had no such plugin,
      // so pasted text kept its shape.
      handlePaste: (view, event) => {
        const clipboard = event.clipboardData
        const text = clipboard?.getData('text/plain')
        if (!text || clipboard.getData('text/html')) return false
        if (view.state.selection.$from.parent.type.spec.code) return false

        // insertContent() splices the <p> in whole, splitting the block at the
        // caret; parseSlice leaves the ends open so the text merges instead.
        const dom = document.createElement('div')
        dom.innerHTML = pasteTextToHtml(text)
        // Default parsing collapses the leading real space of every indent run.
        const slice = PMDOMParser.fromSchema(view.state.schema).parseSlice(dom, {
          preserveWhitespace: 'full',
        })
        view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView())
        return true
      },
    })

    // AI panel "Replace" goes through insertMarkdown → insertContent(), which splices closed
    // <p>s in and leaves the first selected block behind. Same open-slice merge as handlePaste.
    const innerEditor = aiEditor.innerEditor
    if (innerEditor?.insertMarkdown) {
      const insertMarkdown = innerEditor.insertMarkdown.bind(innerEditor)
      innerEditor.insertMarkdown = (markdown) => {
        if (innerEditor.state.selection.empty) return insertMarkdown(markdown)
        // false: keep tables (isolating) closed, as ProseMirror's own paste does.
        const slice = Slice.maxOpen(innerEditor.parseMarkdown(markdown), false)
        innerEditor.view.dispatch(innerEditor.state.tr.replaceSelection(slice).scrollIntoView())
      }
    }

    // Vue 2 parity: hide the Cell Background button until a table is active.
    updateCellBgButtonVisibility()

    // Handle toolbar focusability with MutationObserver to catch dynamic updates
    const setupToolbarFocus = () => {
      const items = editorRef.value?.querySelectorAll('.aie-menu-item > div')
      items?.forEach((item) => {
        if (item.getAttribute('tabindex') !== '0') {
          item.setAttribute('tabindex', '0')
        }
      })
    }

    const groupFormatItems = () => {
      const bar = editorRef.value?.querySelector('aie-header > div')
      const row = editorRef.value?.querySelector('.rte-format-row')
      if (!bar || !row) return
      // .cell-bg-button cannot also carry .rte-format-item: AiEditor applies
      // className via classList.add(), which rejects space-separated tokens.
      bar
        .querySelectorAll(':scope > .rte-format-item, :scope > .cell-bg-button')
        .forEach((node) => row.appendChild(node))
      applyFormatGrouping(row)
    }

    // Separators are rebuilt from the config order rather than tracked
    // incrementally — AiEditor re-renders these buttons in place, so any node
    // list cached across mutations goes stale.
    const applyFormatGrouping = (row) => {
      const meta = formatItemMeta.value
      const items = [...row.children].filter((el) => !el.classList.contains('rte-format-divider'))
      const desired = []
      let previousGroup
      items.forEach((el, index) => {
        const { group, caret } = meta[index] || {}
        if (previousGroup !== undefined && group !== previousGroup) desired.push(null)
        el.classList.toggle('rte-has-caret', Boolean(caret))
        desired.push(el)
        previousGroup = group
      })
      const current = [...row.children]
      const unchanged =
        current.length === desired.length &&
        current.every((el, i) =>
          desired[i] === null ? el.classList.contains('rte-format-divider') : el === desired[i]
        )
      if (unchanged) return
      row.replaceChildren(
        ...desired.map((el) => {
          if (el) return el
          const divider = document.createElement('span')
          divider.className = 'rte-format-divider'
          return divider
        })
      )
    }

    // Adding/removing a file mutates this subtree, so the existing observer is
    // enough — no extra ResizeObserver needed.
    const syncAttachmentsHeight = () => {
      const el = editorRef.value?.querySelector('.attachments-list')
      attachmentsHeight.value = el ? Math.round(el.getBoundingClientRect().height) : 0
    }

    const toolbarObserver = new MutationObserver(() => {
      setupToolbarFocus()
      groupFormatItems()
      syncAttachmentsHeight()
    })

    if (editorRef.value) {
      toolbarObserver.observe(editorRef.value, {
        childList: true,
        subtree: true,
      })
      // Initial setup
      nextTick(() => {
        setupToolbarFocus()
        groupFormatItems()
        syncAttachmentsHeight()
      })
    }

    // Selecting text means the user is about to format it, so reveal the
    // formatting row. Only opens it — never force-closes, so a manual toggle
    // is not undone the moment the caret moves.
    const revealFormatsOnSelection = () => {
      const sel = document.getSelection()
      const content = editorRef.value?.querySelector('.aie-container-main')
      // A read-only editor has no format buttons; opening the row there just
      // paints its empty border/background strip under the selected text.
      const hasSelection = Boolean(
        !props.disabled &&
        !props.readOnly &&
        sel &&
        sel.rangeCount &&
        !sel.isCollapsed &&
        content?.contains(sel.anchorNode)
      )
      if (hasSelection) {
        if (!isTextFormatsOpen.value) {
          isTextFormatsOpen.value = true
          formatsOpenedBySelection.value = true
        }
        return
      }
      // Only retract what the selection opened; a manual toggle stays.
      if (formatsOpenedBySelection.value) {
        isTextFormatsOpen.value = false
        formatsOpenedBySelection.value = false
      }
    }
    const formatRow = editorRef.value?.querySelector('.rte-format-row')
    let formatRowObserver
    if (formatRow && typeof ResizeObserver !== 'undefined') {
      // Border box, not entry.contentRect: the row's own 4px padding and 1px
      // top border are part of the space it takes from the content area.
      formatRowObserver = new ResizeObserver(() => {
        formatRowHeight.value = Math.round(formatRow.getBoundingClientRect().height)
      })
      formatRowObserver.observe(formatRow)
      onUnmounted(() => formatRowObserver.disconnect())
    }

    document.addEventListener('selectionchange', revealFormatsOnSelection)

    onUnmounted(() => {
      toolbarObserver.disconnect()
      document.removeEventListener('selectionchange', revealFormatsOnSelection)
    })

    // Affix toolbar observer
    if (props.affixToolbar) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          menuAffixed.value = !entry.isIntersecting
        },
        { threshold: 0, rootMargin: '-100px 0px 0px 0px' }
      )
      observer.observe(editorRef.value)
      onUnmounted(() => observer.disconnect())
    }

    document.addEventListener('click', closeDropdownMenus, true)

    const handleNativeFullscreenChange = () => {
      const isNativeFullscreen = !!document.fullscreenElement

      if (!isNativeFullscreen && isFullscreen.value) {
        const fullscreenBtn = editorRef.value?.querySelector('aie-fullscreen')
        if (fullscreenBtn) {
          fullscreenBtn.click()
        } else {
          isFullscreen.value = false
        }
      }
    }

    document.addEventListener('fullscreenchange', handleNativeFullscreenChange)

    // Add keyboard navigation handler to editor container
    if (editorRef.value) {
      editorRef.value.addEventListener('keydown', handleEditorKeyboard)
    }

    // Add link click listener for navigation
    const editorContent = editorRef.value?.querySelector('.aie-container-main')
    if (editorContent) {
      editorContent.addEventListener('click', handleEditorLinkClick)
    }

    // If the parent supplied quoted history HTML, parse it into batches and
    // start progressive injection. The sentinel node acts as both a scroll
    // anchor for the IntersectionObserver and a placeholder in emitModelValue.
    if (props.quotedHistoryHtml) {
      const blocks = parseHtmlIntoBlocks(props.quotedHistoryHtml)
      _remainingBlocks.value = blocks
      _hasCollapsedHistory = blocks.length > 0
      await nextTick()
      const innerEditor = aiEditor?.innerEditor
      if (innerEditor && blocks.length) {
        const endPos = innerEditor.state.doc.content.size
        innerEditor
          .chain()
          .insertContentAt(endPos, { type: 'emailHistory' }, { updateSelection: false })
          .run()
        startProgressiveInjection()
      }
    }

    // Start content virtualization — only renders blocks visible in the scroll
    // container; off-screen blocks get content-visibility:hidden so the browser
    // skips layout/paint for them while preserving scroll height.
    if (props.lazyBlock) nextTick(startVirtualization)

    // Cleanup listeners on unmount (scoped to this initialization)
    onUnmounted(() => {
      document.removeEventListener('fullscreenchange', handleNativeFullscreenChange)
    })
  }
})

// Watchers
watch(
  () => props.modelValue,
  (newValue, oldValue) => {
    if (!aiEditor || newValue === oldValue) return
    // Skip when the parent is simply echoing back our own emit — avoids a
    // second O(n) getHtml() + preserveHtmlSpaces() on the same 330k-char doc.
    if (newValue === lastEmittedValue) {
      lastEmittedValue = null // consume the echo; next external change won't skip
      return
    }
    const current = preserveHtmlSpaces(aiEditor.getHtml())
    const next = parseToHtml(newValue) || '<p></p>'
    if (current === next) return

    const isTypingInside = editorRef.value && editorRef.value.contains(document.activeElement)
    if (isTypingInside) return

    const activeEditorContainer = document.activeElement?.closest('.aie-container')
    if (activeEditorContainer && !editorRef.value?.contains(activeEditorContainer)) return

    isSyncingContent.value = true
    setEditorContent(next)
    isSyncingContent.value = false
    // Re-evaluate the Cell Background button — onUpdate is skipped while syncing.
    updateCellBgButtonVisibility()
  }
)

watch([() => props.disabled, () => props.readOnly], ([disabled, readOnly]) => {
  if (aiEditor) {
    aiEditor.setEditable(!disabled && !readOnly)
  }
})

// When the parent supplies new quoted history (e.g. user clicks Reply on a
// different conversation while the add-box is already open), reset injection
// state and restart progressive loading with the new history.
watch(
  () => props.quotedHistoryHtml,
  (newVal) => {
    stopProgressiveInjection()
    const blocks = parseHtmlIntoBlocks(newVal)
    _remainingBlocks.value = blocks
    _hasCollapsedHistory = blocks.length > 0

    const innerEditor = aiEditor?.innerEditor
    if (!innerEditor) return

    // Remove any existing sentinel/history nodes from the previous reply.
    const nodesToRemove = []
    innerEditor.state.doc.forEach((node, pos) => {
      if (node.type.name === 'emailHistory') nodesToRemove.push({ pos, size: node.nodeSize })
    })
    let chain = innerEditor.chain()
    for (let i = nodesToRemove.length - 1; i >= 0; i--) {
      const { pos, size } = nodesToRemove[i]
      chain = chain.deleteRange({ from: pos, to: pos + size })
    }
    if (blocks.length) {
      const endPos =
        innerEditor.state.doc.content.size - nodesToRemove.reduce((s, n) => s + n.size, 0)
      chain = chain.insertContentAt(
        Math.max(0, endPos),
        { type: 'emailHistory' },
        { updateSelection: false }
      )
    }
    chain.run()
    if (blocks.length) startProgressiveInjection()
  }
)

// Watch isFullscreen to update toolbar icon
watch(isFullscreen, () => {
  nextTick(() => {
    const fullscreenButton = editorRef.value?.querySelector('.fullscreen-button')
    if (fullscreenButton) {
      const existingSvg = fullscreenButton.querySelector('svg')

      if (existingSvg) {
        const iconSvg = isFullscreen.value ? collapseIcon : fullscreenIcon
        const tempDiv = document.createElement('div')
        tempDiv.innerHTML = iconSvg
        const newSvg = tempDiv.querySelector('svg')

        if (newSvg) {
          newSvg.removeAttribute('fill')
          newSvg.querySelectorAll('[fill]').forEach((el) => el.removeAttribute('fill'))

          newSvg.setAttribute('width', '20')
          newSvg.setAttribute('height', '20')

          existingSvg.replaceWith(newSvg)
        }
      }

      const tooltip = isFullscreen.value ? t('exit_full_screen') : t('fullscreen')

      const menuItem = fullscreenButton.closest('.aie-menu-item')
      if (menuItem) {
        if (menuItem._tippy) {
          menuItem._tippy.setContent(tooltip)
        }
      }
    }
  })
})

// Mention handling
const destroyMention = () => {
  if (popup) {
    popup.destroy()
    popup = null
  }
}

// Cleanup
onUnmounted(() => {
  // Cancel any in-flight progressive history injection
  stopProgressiveInjection()
  _remainingBlocks.value = []
  _hasCollapsedHistory = false

  // Drop any pending debounced emit so it can't fire after the editor is gone
  debouncedEmitModelValue.cancel()
  if (aiEditor) {
    aiEditor.destroy()
    aiEditor = null
  }
  destroyMention()
  document.removeEventListener('click', closeDropdownMenus, true)

  // Remove keyboard navigation handler
  if (editorRef.value) {
    editorRef.value.removeEventListener('keydown', handleEditorKeyboard)
  }

  // Remove link click listener
  const editorContent = editorRef.value?.querySelector('.aie-container-main')
  if (editorContent) {
    editorContent.removeEventListener('click', handleEditorLinkClick)
  }

  // Ensure body overflow is reset if preview was open
  if (showImagePreview.value) {
    document.body.style.overflow = ''
  }
})
</script>

<style scoped>
.aie-container {
  border-radius: 4px;
  background: transparent;
  --aie-border-color: var(--border-color);
}
.aie-container {
  overflow: hidden;
}

:deep(.aie-container .suggestion) {
  background: var(--page-background-color) !important;
}

:deep(.aie-container .suggestion .items) {
  border: none !important;
}

:deep(.aie-container .suggestion .items .item) {
  background: var(--dropdown-background) !important;
  color: var(--page-text-color) !important;
}

.editor-container.disabled :deep(img) {
  pointer-events: auto;
  cursor: pointer;
}

:deep(.aie-container .suggestion .items .item-selected) {
  background: var(--primary) !important;
  color: var(--white-regular) !important;
}

.editor-container {
  background-color: var(--page-background-color);
  /* border-radius: 8px; */
}

.editor-container.disabled {
  cursor: auto;
  background-color: var(--page-background-color);
  pointer-events: none;
}

.editor-container.disabled .aie-container-main {
  pointer-events: auto;
}

.editor-container.disabled:not(.with-border) {
  border: none;
  padding: 6px 6px 0;
}

.editor-container.disabled:not(.with-border) .aie-container {
  border: none;
}

.editor-container.disabled :deep(a) {
  pointer-events: auto;
  cursor: pointer;
}

.editor-content :deep(a) {
  color: var(--primary);
  text-decoration: underline;
}

/* Remove all borders from aie-header using deep selector with multiple approaches */
:deep(.aie-container .aie-header),
:deep(.aie-container .aie-header > div),
:deep(.aie-container aie-header),
:deep(.aie-container aie-header > div),
:deep(aie-header),
:deep(aie-header > div),
:deep(.aie-header),
:deep(.aie-header > div) {
  border: none !important;
  border-bottom: none !important;
  border-top: none !important;
  border-left: none !important;
  border-right: none !important;
}

/* Force AiEditor header to follow app theme (override default white) */
:deep(.aie-container aie-header),
:deep(.aie-container .aie-header) {
  background-color: var(--page-background-color) !important;
  color: var(--page-text-color) !important;
}

/* The slot wrapper is a plain block div, so its buttons sat on the text
   baseline while AiEditor's items are flex-centred — same row, two box models,
   hence the icons drifting to different heights. */
:deep(.header-left-group > .border-0),
:deep(.header-left-group > .submit-button-container) {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* One spacing mechanism for the whole row: a container gap. The slot buttons
   carry their own mr-1 margins and AiEditor's items space themselves, so the
   two groups sat at different pitches — zero both and let gap own it. */
:deep(.header-left-group > .border-0 > *),
:deep(.header-left-group > .submit-button-container > *) {
  margin: 0 !important;
}

/* The slot's wrapper span draws the `|` separator with border-r and pads it
   with !pr-2/mx-2; combined with the group's own gap that made the space
   either side of the divider double the 4px used between icons. */

/* The wrapper around AiEditor's toolbar carried its own inline spacing, which
   left ~18px after the `|` against 4px before it. */
:deep(.header-left-group > .aie-container-header) {
  margin: 0 !important;
  padding: 0 !important;
}

:deep(aie-header > div) {
  gap: 4px;
}

:deep(aie-header .aie-menu-item) {
  margin: 0 !important;
}

:deep(.header-left-group .small-icon-button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

/* The editor-bar-actions slot (attachment/template/knowledge) renders our own
   EditorButton + MIcon, which sit outside aie-header and so miss the rule
   below — they were rendering at a different size in the same row.

   16 rather than the 18 used below: AiEditor's icons carry padding inside their
   viewBox, ours draw edge to edge, so matching the BOX made our glyph read a
   size larger than its neighbours. Match the drawn glyph instead. */
:deep(.header-left-group > .border-0 svg) {
  width: 14px !important;
  height: 14px !important;
}

:deep(.header-left-group > .submit-button-container svg) {
  width: 18px !important;
  height: 18px !important;
}

/* 18px across both footer rows — the format row above uses the same value, so
   the two read as one toolbar rather than two sizes. */
:deep(.aie-container aie-header svg),
:deep(.aie-container .aie-header svg) {
  width: 18px !important;
  height: 18px !important;
}

:deep(.aie-container aie-header .aie-menu-item > div svg path) {
  color: var(--neutral-regular) !important;
  fill: var(--neutral-regular) !important;
}

/* Toolbar button styling and focus states */
:deep(.aie-menu-item > div) {
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 4px !important;
}

:deep(.aie-menu-item > div:focus-visible) {
  background-color: var(--dropdown-hover-bg) !important;
  box-shadow: 0 0 0 2px var(--primary) !important;
  outline: 0.5px solid var(--primary-button-hover-bg) !important;
  border-radius: 4px;
}

:deep(.aie-menu-item > div:hover) {
  background-color: var(--dropdown-hover-bg) !important;
}

:deep(.aie-menu-item > div.active) {
  background-color: var(--primary-faded-bg) !important;
}

:deep(.aie-container aie-header .aie-menu-item > div.active svg path),
:deep(.aie-container .aie-header .aie-menu-item > div.active svg path) {
  color: var(--primary) !important;
  fill: var(--primary) !important;
}

.editor-container.disabled:not(.with-border) .aie-container-main {
  min-height: max-content;
  overflow-y: hidden;
  overflow-x: hidden;
}

/* .editor-container.disabled:not(.with-border) {
    border: none;
    padding: 6px 6px 0;
  } */

.editor-container.fullscreen {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  max-width: 100vw !important;
  max-height: 100vh !important;
  z-index: 99999 !important;
  border: none;
  border-radius: 0 !important;
  background-color: var(--page-background-color);
  margin: 0 !important;
  padding: 0 !important;
}

.editor-container.fullscreen .aie-container {
  height: 100% !important;
  max-height: 100% !important;
  border-radius: 0 !important;
}

.editor-container.fullscreen .rte-content-wrap {
  display: flex;
  flex: 1 !important;
  min-height: 0;
}

.editor-container.fullscreen .aie-container-main {
  flex: 1 !important;
  max-height: calc(100vh - 60px) !important;
  min-height: unset !important;
}

/* Removed empty ruleset - was causing CSS warning */
.aie-container-header {
  background-color: var(--page-background-color);
  /* border-top: 1px solid var(--border-color); */
  border-bottom-right-radius: 8px;
  border-bottom-left-radius: 8px;
  padding-inline: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: none !important;
}

.aie-container-header.affixed {
  position: sticky;
  top: 0;
  z-index: 10;
}

.header-left-group {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
}

.main-action-container {
  max-width: -webkit-fill-available;
  padding: 6px;
  border-top: 1px solid var(--border-color);
}

.editor-container.disabled:not(.with-border) .main-action-container {
  border-top: none;
}

:deep(.aie-header div),
:deep(aie-header div),
:deep(.aie-container-header),
:deep(.aie-container-header > div) {
  border: none !important;
  border-bottom: none !important;
}

.submit-button-container {
  display: flex;
  gap: 4px;
  align-items: center;
}

.aie-container-main {
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0px;
  box-sizing: border-box;
  max-width: 100%;
  word-wrap: break-word;
  overflow-wrap: break-word;
  /* Scope forced reflows to inside the editor content area. Without this,
     every ProseMirror DOM update can trigger a full-page layout recalculation.
     contain:layout tells the browser that layout inside this box is independent
     of layout outside — cuts the reflow scope for every keystroke. */
  contain: layout;
}

.aie-container-footer {
  display: none;
}

:deep(.ProseMirror) {
  color: var(--page-text-color) !important;
}

:deep(.ProseMirror *) {
  color: inherit;
}

/* Native browser virtualization for large documents.
   `content-visibility: auto` tells the browser to skip paint/layout for
   off-screen blocks entirely — zero JS overhead, cursor-safe for editable
   editors (unlike `hidden`, `auto` still allows selection and input in
   off-screen blocks).
   `contain-intrinsic-block-size: auto 2em` — `auto` uses the cached real
   height after first render; `2em` is the cold-start fallback so the
   scrollbar is reasonable before blocks have ever been painted.
   useEditorVirtualization refines this further with per-block measured heights. */
.virtualized :deep(.ProseMirror > *) {
  content-visibility: auto;
  contain-intrinsic-block-size: auto 2em;
}

.mention-dropdown {
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  max-height: 240px;
  overflow-y: auto;
}

.ant-dropdown-menu-item {
  padding: 4px 8px;
  cursor: pointer;
  white-space: nowrap;
  line-height: 1.5;
}

.ant-dropdown-menu-item:hover,
.ant-dropdown-menu-item.ant-dropdown-menu-item-selected {
  background-color: var(--rich-text-box-background-color);
  color: var(--rich-text-box-color);
}

:deep(.aie-content p) {
  min-height: 0 !important;
}
.paragraph-wrapper {
  position: relative;
  padding-left: 24px;
}

.drag-handle {
  position: absolute;
  left: 0;
  top: 0.4em;
  font-size: 14px;
  cursor: grab;
  opacity: 0;
  transition: opacity 0.2s;
  user-select: none;
  pointer-events: none;
}

.paragraph-wrapper:hover .drag-handle {
  opacity: 1;
  pointer-events: auto;
}

.editor-container ul,
.editor-container ol {
  font-size: inherit;
}

/* Nested unordered list bullet styles: disc → circle → square (browser defaults) */
:deep(.aie-container-main ul) {
  list-style-type: disc;
}

:deep(.aie-container-main ul ul) {
  list-style-type: circle;
}

:deep(.aie-container-main ul ul ul) {
  list-style-type: square;
}

/* Tailwind preflight zeros out ul/ol padding/margin, so lists render flush */
/* with the cursor. Restore a tab-space offset (margin) for the whole list */
:deep(.aie-container-main ul),
:deep(.aie-container-main ol) {
  margin-inline-start: 1.5em;
  padding-inline-start: 1.5em;
}

:deep(.aie-container-main ol ul),
:deep(.aie-container-main ol ol) {
  margin-inline-start: 0;
}

.editor-container li {
  font-size: var(--li-font-size, inherit);
}

.aie-content {
  padding: 6px !important;
}

:deep(.aie-content p) {
  min-height: 0 !important;
}

/* aieditor gridlines every cell, breaking borderless signature tables; bordered tables
   keep theirs via inline styles, which outrank this. */
:deep(.aie-content table td),
:deep(.aie-content table th) {
  border: none;
}

/* Tables saved before this change carry no inline borders; restore aieditor's old grid.
   Whole table via :has(), so cells added later by the table menu get the grid too. */
:deep(.aie-content table:has([data-editor-grid]) td),
:deep(.aie-content table:has([data-editor-grid]) th) {
  border: 2px solid var(--aie-content-table-border-color);
}

/* Collapsed 2px cell borders straddle the table edge, so a table sized at 100%
   renders ~1-2px wider than .tableWrapper and triggers a scrollbar with nothing
   to scroll. Shave the overhang; min-width (cellMinWidth x cols) still wins for
   tables genuinely wider than the editor, so those keep their real scrollbar. */
:deep(.aie-content table) {
  width: calc(100% - 4px);
}

/* Image node view: wrapper and resize (matches Vue 2 .image-view) */
:deep(.image-node-view) {
  display: inline-block;
  float: none;
  position: relative;
  max-width: 100%;
  margin: 12px 0;
  line-height: 0;
  vertical-align: baseline;
  user-select: none;
}

:deep(.image-node-view img) {
  cursor: pointer;
  transition: opacity 0.2s ease;
  border: none !important;
  max-width: 100%;
  display: block;
  margin: 0;
}

:deep(.image-node-view img:hover) {
  opacity: 0.85;
}

/* Make images clickable (for preview) in disabled editors */
.editor-container.disabled :deep(.image-node-view),
.editor-container.disabled :deep(.image-node-view img) {
  pointer-events: auto;
  cursor: pointer;
}

/* Fallback for raw img tags not wrapped in node view */
:deep(.aie-container-main img) {
  cursor: pointer;
  transition: opacity 0.2s ease;
  border: none !important;
}

:deep(.aie-container-main img:hover) {
  opacity: 0.85;
}

/* Formatting tools are a real footer row above the action bar — a flow
   sibling, not an overlay, so it participates in the card's layout. */
.rte-format-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  row-gap: 2px;
  /* Related buttons sit shoulder to shoulder; the separators supply the space
     between groups, so the row's own gap stays tight. */
  column-gap: 2px;
  padding: 4px 8px;
  border-top: 1px solid var(--border-color);
  background: var(--detail-surface);
}

/* Inserted by applyFormatGrouping(), so it needs :deep — a JS-created node
   never carries the scope attribute. */
.rte-format-row :deep(.rte-format-divider) {
  flex: 0 0 auto;
  width: 1px;
  height: 18px;
  margin: 0 6px;
  background: var(--border-color);
}

/* Items were rendered by AiEditor inside aie-header, where its own sizing
   rules are scoped — restate them here now that they live in this row. */
:deep(.rte-format-row .aie-menu-item) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 4px;
  cursor: pointer;
}

:deep(.rte-format-row .aie-menu-item:hover) {
  background: var(--neutral-lightest);
}

:deep(.rte-format-row .aie-menu-item > div) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

:deep(.rte-format-row .aie-menu-item svg) {
  width: 18px;
  height: 18px;
}

/* The icon colour rule is scoped to `aie-header`, so it stopped applying when
   these moved into this row — they fell back to the SVGs' own hardcoded
   #364658. Restated here to match the toolbar below. */
:deep(.rte-format-row .aie-menu-item > div svg path) {
  color: var(--neutral-regular);
  fill: var(--neutral-regular);
}

/* Dropdown triggers (text style/size, font family, alignment) advertise
   themselves with a caret; the button widens to keep the icon optically
   centred against its single-icon neighbours. */
:deep(.rte-format-row .aie-menu-item.rte-has-caret) {
  width: auto;
  padding: 0 5px 0 6px;
  gap: 3px;
}

:deep(.rte-format-row .aie-menu-item.rte-has-caret > div) {
  width: auto;
}

:deep(.rte-format-row .aie-menu-item.rte-has-caret::after) {
  content: '';
  width: 0;
  height: 0;
  border-top: 4px solid var(--neutral-regular);
  border-right: 3.5px solid transparent;
  border-left: 3.5px solid transparent;
}

/* Toggle reads as active while the panel is open. */
.formats-open :deep(.aie-menu-item.rte-format-toggle > div) {
  background: var(--primary-faded-bg);
  color: var(--ai-color-primary);
}
</style>

<!-- Unscoped styles for AI button (rendered outside component) -->
<style>
/* Show the placeholder on the current empty line (is-empty), not only when the
   whole editor is empty (is-editor-empty). Lets "start typing" appear on the
   empty compose line above an auto-inserted signature / quoted history. */
.aie-content p.is-empty:first-child::before {
  content: attr(data-placeholder);
  color: var(--aie-text-placeholder-color);
  float: left;
  height: 0;
  pointer-events: none;
}

/* AI Enhance button styling - using CSS variables for dark mode */
/* Remove ALL shadows - targeting every possible element */
aie-ai,
aie-ai *,
aie-ai > div,
aie-ai > div > *,
aie-ai .menu-ai,
aie-ai .menu-ai *,
aie-ai::before,
aie-ai::after,
.aie-container aie-ai,
.aie-container aie-ai *,
.aie-header aie-ai,
.aie-header aie-ai * {
  box-shadow: 0 0 0 0 transparent !important;
  -webkit-box-shadow: 0 0 0 0 transparent !important;
  filter: none !important;
  -webkit-filter: none !important;
  text-shadow: none !important;
}

/* Apply dark theme variables to AI Editor popovers, dropdowns, and panels */
.aie-container .aie-ai-panel-actions,
.aie-container .aie-ai-panel-body,
.aie-container .aie-ai-panel-footer,
.aie-container .aie-bubble-menu,
.tippy-box,
.ai-command-container,
.aie-dropdown-container,
.aie-bubble-menu,
.aie-ai-panel-actions,
.aie-ai-panel-body,
.aie-ai-panel-footer,
.aie-translate-panel-body,
.aie-translate-result-panel,
.aie-popover {
  --aie-bg-color: var(--page-background-color);
  --aie-popover-bg-color: var(--dropdown-background, var(--page-background-color));
  --aie-popover-border-color: var(--border-color);
  --aie-text-color: var(--page-text-color);
  --aie-menus-text-color: var(--page-text-color);
  --aie-menus-item-hover-color: var(--dropdown-hover-bg);
  --aie-popover-selected-color: var(--dropdown-hover-bg);
  --aie-menus-bg-color: var(--page-background-color);
  --aie-input-bg-color: var(--page-background-color);
  --aie-input-border-color: var(--border-color);
  --aie-input-focus-border-color: var(--primary);
  --aie-button-bg-color: var(--primary);
  --aie-button-border-color: var(--primary);
}

.ai-command-container-item svg,
.ai-command-container-item svg path,
.aie-bubble-menu-item svg,
.aie-bubble-menu-item svg path,
.aie-dropdown-item svg,
.aie-dropdown-item svg path {
  fill: currentColor !important;
  color: currentColor !important;
}

.aie-ai-panel-body-input,
.aie-ai-panel-body-tips {
  display: none !important;
}

aie-ai > div {
  width: auto !important;
}

aie-ai .menu-ai {
  background: var(--component-background) !important;
  border: 1px solid var(--border-color) !important;
  border-radius: 6px !important;
  padding: 6px 8px !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  width: auto !important;
  min-width: auto !important;
}

aie-ai .menu-ai > span {
  display: none !important;
}

/* Add SVG icon before text */
aie-ai .menu-ai::before {
  content: '' !important;
  display: inline-block !important;
  width: 17px !important;
  height: 17px !important;
  background-image: url('@/assets/icons/ai-enhance.svg') !important;
  background-size: contain !important;
  background-repeat: no-repeat !important;
  margin-right: 3px !important;
  flex-shrink: 0 !important;
}

/* Add text after the icon */
aie-ai .menu-ai::after {
  content: 'Enhance' !important;
  font-size: 13px !important;
  color: var(--page-text-color) !important;
  font-weight: 500 !important;
}

/* Hide the dropdown arrow */
aie-ai .menu-ai > div:last-child {
  display: none !important;
}

aie-ai .menu-ai > div svg {
  width: 14px !important;
  height: 14px !important;
  fill: var(--page-text-color) !important;
}

/* Fix AI panel footer text spacing */
.aie-ai-panel-footer p {
  white-space: nowrap !important;
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
}

.aie-ai-panel-footer p svg {
  flex-shrink: 0 !important;
}

/* Loading indicator rendered by EmailHistoryNodeView inside ProseMirror.
   Sits at the boundary between the composing area and unloaded history.
   IntersectionObserver on this element triggers the next injection batch. */
.email-history-loading-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 0;
  color: var(--text-color-common-secondary, #9ca3af);
  font-size: 12px;
  user-select: none;
  letter-spacing: 0.05em;
}
</style>
