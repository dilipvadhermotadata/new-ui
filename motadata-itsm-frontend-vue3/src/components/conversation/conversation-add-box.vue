<template>
  <MComment class="comment-add-box">
    <template #content>
      <MRow :gutter="0" class="w-full">
        <MCol class="box-container w-full rounded-lg border border-[var(--border-color)] px-6">
          <slot name="editor-actions" />
          <div class="flex w-full">
            <MCol class="editor-row w-full">
              <FlotoForm
                layout="vertical"
                class="conversation-form w-full flex flex-col items-end"
                @submit="handleFormSubmit"
              >
                <template #submit>
                  <span></span>
                </template>
                <MRow
                  v-if="allowSubject || allowEmail || allowCcEmail"
                  class="forward-details flex flex-col w-full"
                  :gutter="0"
                >
                  <FlotoFormItem
                    v-if="allowEmail"
                    id="emails-picker"
                    class="w-full email-picker-form-item"
                    :rules="validationRules"
                    :validation-label="tc('email')"
                    :model-value="emailIds"
                  >
                    <FlotoEmailPicker
                      v-model="emailIds"
                      type="email"
                      class="w-full"
                      style="width: 100%"
                      @toggle-cc="handleToggleCc"
                    />
                  </FlotoFormItem>
                  <FlotoFormItem
                    v-if="allowCcEmail && showCcField"
                    id="emails-picker"
                    class="w-full email-picker-form-item"
                  >
                    <FlotoEmailPicker
                      v-model="ccEmailIds"
                      :cc-email="true"
                      type="email"
                      class="w-full"
                      style="width: 100%"
                    />
                  </FlotoFormItem>
                  <div v-if="allowSubject" class="flex items-center w-full border-bot py-0.5">
                    <span class="pl-2 whitespace-nowrap text-sm"> {{ t('subject') }}: </span>
                    <FlotoFormItem
                      id="subject-input"
                      :model-value="subject"
                      class="w-full flex-1"
                      :validation-label="t('subject')"
                      :placeholder="t('subject')"
                      rules="required"
                      :bordered="false"
                    >
                      <MInput
                        v-model="subject"
                        class="w-full !border-none"
                        :bordered="false"
                        :placeholder="t('subject')"
                      />
                    </FlotoFormItem>
                  </div>
                  <div
                    v-if="
                      allowUserToSelectFromEmail &&
                      allowOutgoingEmail &&
                      moduleName === constants.REQUEST
                    "
                    class="flex items-center w-full border-b py-0.5 px-2"
                    style="border-color: var(--border-color)"
                  >
                    <small class="text-neutral whitespace-nowrap" style="min-width: 105px">
                      {{ tc('outgoing_email') }} :
                    </small>
                    <FlotoFormItem
                      id="outgoing-mail-picker"
                      v-model="emailSendConfigId"
                      :validation-label="tc('outgoing_email')"
                      rules="nonzero"
                      :bordered="false"
                      class="flex-1 w-full"
                    >
                      <OutgoingMailPicker
                        v-model="emailSendConfigId"
                        class="w-full outgoing-mail-picker"
                        as-input
                        only-enabled-options
                        @change="(_, server) => (outgoingServer = server)"
                      />
                    </FlotoFormItem>
                  </div>
                </MRow>
                <FlotoFormItem
                  id="text-input"
                  rules="required"
                  mode="lazy"
                  class="w-full h-full relative"
                  :validation-label="t('text')"
                  :model-value="text"
                >
                  <FlotoRichEditor
                    :key="renderCount"
                    ref="editorRef"
                    v-model="text"
                    :ai-module-name="moduleName"
                    :ai-resource-id="resource?.id"
                    :ai-conversation-type="conversationType.type"
                    :can-generate-solution="
                      hasAiLicense &&
                      aiAssistantType === 'solution_assistant' &&
                      isSolutionAssistantEnabled &&
                      !isPortalLogin &&
                      isAllowedModuleForAi
                    "
                    :can-generate-reply="
                      hasAiLicense &&
                      aiAssistantType === 'response_generator' &&
                      isResponseGeneratorEnabled &&
                      !isPortalLogin &&
                      isAllowedModuleForAi
                    "
                    :quoted-history-html="quotedHistoryHtml"
                    :auto-focus="false"
                    :name="t('text')"
                    :rows="richBoxRows"
                    :affix-toolbar="false"
                    :toolbar="conversationType.editorToolbar || false"
                    :enable-mention="conversationType.enableMention"
                    :placeholder="t('start_typing')"
                    :min-rows="computedEditorMinRows"
                    :max-height="computedEditorMaxHeight"
                    :border="false"
                    class="w-full"
                  >
                    <template #extra-actions>
                      <!-- Show header button only for response generator -->
                    </template>
                    <template #attachments-list>
                      <!-- Empty, the hidden uploader still leaves a 28px line box
                           that pushes the AI "Generating" pill off the toolbar. -->
                      <div v-if="attachments.length" class="px-2 pb-2 border-top">
                        <FlotoAttachment v-model="attachments" only-list />
                      </div>
                    </template>
                    <template #editor-bar-actions>
                      <span
                        class="flex items-center !pr-1 border-r border-[color:var(--border-color)]"
                      >
                        <InsertResponseTemplate
                          v-if="allowTemplates"
                          class="!mr-1"
                          :resource="resource"
                          @selected="handleInsertTemplate"
                        />
                        <InsertKnowledge
                          v-if="allowKnowledges"
                          class="!mr-1"
                          :resource="resource"
                          :size="'lg'"
                          @selected="handleInsertKnowledge"
                        />
                        <FlotoAttachment
                          v-model="attachments"
                          :show-label="false"
                          :show-upload-list="false"
                          class="mr-1"
                          as-link
                          @file-list-updated="fileList = $event"
                        >
                          <EditorButton :title="t('insert_attachment')">
                            <!-- --neutral-regular is what AiEditor's own toolbar
                                 glyphs use, so the paperclip matches them. (The
                                 old `text-neutral-darker` class resolved to this
                                 same token despite its name.) -->
                            <MIcon name="lucide-paperclip" class="text-[var(--neutral-regular)]" />
                          </EditorButton>
                        </FlotoAttachment>
                        <MCheckbox
                          v-if="
                            conversationType.type === 'note' &&
                            showNoteAsFirstResponse &&
                            !isPortalLogin &&
                            moduleName === constants.REQUEST
                          "
                          id="consider-note-as-first-response-checkbox"
                          v-model:checked="noteAsFirstResponse"
                          class="!mx-2 shrink-0 whitespace-nowrap"
                        >
                          <span class="text-neutral-darker">{{
                            tc('consider_note_as_first_response')
                          }}</span>
                        </MCheckbox>
                      </span>
                    </template>
                    <template #submit-button>
                      <MTooltip v-if="allowSaveInDraft">
                        <template #trigger>
                          <MButton
                            id="save-as-draft-btn"
                            :loading="processing"
                            class="!mx-1"
                            shape="circle"
                            type="submit"
                            @click="submitType = 'draft'"
                          >
                            <MIcon v-if="!processing" name="save" size="sm" class="mx-1" />
                            <span v-else />
                          </MButton>
                        </template>
                        {{ tc('save_as_draft') }}
                      </MTooltip>
                      <MTooltip v-if="!knowledgeIsInserted && conversationType.type === 'solution'">
                        <template #trigger>
                          <MButton
                            id="add-to-knowledge-btn"
                            :loading="processing"
                            class="!mx-1"
                            shape="circle"
                            type="submit"
                            @click="submitType = 'knowledge'"
                          >
                            <MIcon
                              v-if="!processing"
                              name="lucide-lightbulb"
                              size="sm"
                              class="mx-1"
                            />
                            <span v-else />
                          </MButton>
                        </template>
                        {{ tc('save_and_add_to_knowledge') }}
                      </MTooltip>
                      <MTooltip>
                        <template #trigger>
                          <MButton
                            id="save-btn"
                            :loading="processing"
                            shape="circle"
                            type="submit"
                            :style="{ zIndex: 2 }"
                            @click="submitType = 'publish'"
                          >
                            <MIcon v-if="!processing" name="paper-send" size="sm" class="mx-1" />
                            <span v-else />
                          </MButton>
                        </template>
                        {{
                          [
                            'technician_to_requester',
                            'forward_notification',
                            'requestor_to_technician',
                          ].includes(conversationType.type)
                            ? tc('send')
                            : tc('save')
                        }}
                      </MTooltip>
                    </template>
                  </FlotoRichEditor>
                </FlotoFormItem>
              </FlotoForm>
            </MCol>
          </div>
        </MCol>
      </MRow>
    </template>
  </MComment>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, onBeforeMount, nextTick } from 'vue'
import Bus from '@utils/emitter'
import InsertResponseTemplate from './insert-response-template.vue'
import InsertKnowledge from './insert-knowledge.vue'
import OutgoingMailPicker from '@/components/data-picker/outgoing-mail-picker.vue'
import EditorButton from '@/components/editor/editor-button.vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference'
import { useAuthComputed } from '@/state/auth/helpers'
import { formatDateTime } from '@/utils/date'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'

defineOptions({ name: 'ConversationAddBox' })

// Props
const props = defineProps({
  isPrivate: { type: Boolean, default: false },
  conversationType: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  id: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
  value: { type: String, default: undefined },
  fileAttachments: { type: Array, default: () => [] },
  kb: { type: Array, default: () => [] },
  allowTemplates: { type: Boolean, default: false },
  allowKnowledges: { type: Boolean, default: false },
  allowSubject: { type: Boolean, default: false },
  allowEmail: { type: Boolean, default: false },
  allowCcEmail: { type: Boolean, default: false },
  allowOutgoingEmail: { type: Boolean, default: false },
  richBoxRows: { type: Number, default: 5 },
  // A drawer composer sizes to its rows instead of the viewport — see
  // computedEditorMaxHeight.
  compact: { type: Boolean, default: false },
  latestReplay: { type: Object, default: () => ({}) },
  forwardDefalutContent: { type: Object, default: () => ({}) },
  resource: { type: Object, required: true },
  showNoteAsFirstResponse: { type: Boolean, default: false },
  allowSaveInDraft: { type: Boolean, default: false },
  defaultEmailSendConfigId: { type: Number, default: 0 },
  defaultOutgoingEmail: { type: Object, default: () => ({}) },
  formData: { type: Object, default: () => ({}) },
  isDraft: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['change', 'submit', 'update'])

const { t, tc } = useI18n()
const { allowUserToSelectFromEmail } = usePreferenceComputed()
const { user, isPortalLogin } = useAuthComputed()
const { hasAiLicense } = useAiTextIntelligenceComputed()
const { isEnabled: isResponseGeneratorEnabled } = useAiTextIntelligenceComputed(
  constants.AI_RESPONSE_GENERATOR
)
const { isEnabled: isSolutionAssistantEnabled } = useAiTextIntelligenceComputed(
  constants.AI_SOLUTION_ASSISTANT
)

// Refs
const renderCount = ref(1)
const text = ref(props.value)
const signatureApplied = ref(false)
// Quoted email history kept outside ProseMirror until the user expands it.
const quotedHistoryHtml = ref('')
const attachments = ref(props.fileAttachments)
const kbAttachments = ref(props.kb)
const fileList = ref([])
const knowledgeIsInserted = ref(false)
const noteAsFirstResponse = ref(false)
const subject = ref(props.formData.subject || `[${props.resource.name}]: ${props.resource.subject}`)
const emailIds = ref(props.formData.emailIds || [])
const ccEmailIds = ref(props.formData.ccEmailIds || [])
const emailSendConfigId = ref(props.defaultEmailSendConfigId)
const outgoingServer = ref(props.defaultOutgoingEmail)
const showCcField = ref(false)
const submitType = ref('publish')
const editorRef = ref(null)

defineExpose({
  runAiReply: (tone) => editorRef.value?.runAiReply?.(tone) ?? false,
})
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1360)
const viewportHeight = ref(typeof window !== 'undefined' ? window.innerHeight : 768)

// Computed
const validationRules = computed(() => ({
  required: props.conversationType?.type === 'forward_notification',
}))

const EDITOR_LINE_HEIGHT = 22

const computedEditorMaxHeight = computed(() => {
  // The width ramp below is for a full-page composer, where a wide screen can
  // afford 350px of editor. A drawer stays narrow whatever the viewport is, so
  // it takes the rows it was given and nothing more.
  if (props.compact) return props.richBoxRows * EDITOR_LINE_HEIGHT
  const minW = 1360
  const maxW = 1900
  const minH = 60
  const maxH = 350
  const w = viewportWidth.value || maxW
  let h = 0
  if (w <= minW) h = minH
  else if (w >= maxW) h = maxH
  else {
    const t = (w - minW) / (maxW - minW)
    h = Math.round(minH + t * (maxH - minH))
  }
  const vhCap = Math.floor((viewportHeight.value || 600) * 0.45)
  return Math.min(h, vhCap)
})

const computedEditorMinRows = computed(() => {
  const rows = Math.floor(computedEditorMaxHeight.value / EDITOR_LINE_HEIGHT)
  return props.compact ? rows : Math.max(4, rows)
})

const aiAssistantType = computed(() => {
  if (props.conversationType.type === 'solution') {
    return 'solution_assistant'
  }
  if (props.conversationType.type === 'technician_to_requester') {
    return 'response_generator'
  }
  return null
})

const isAllowedModuleForAi = computed(() => {
  // Only allow AI features for request module or when service catalog is present
  return [constants.REQUEST, constants.SERVICE_CATALOG].indexOf(props.moduleName) >= 0
})

const serverFromLabel = computed(() => {
  const { name, email } = outgoingServer.value || {}
  return email ? `${name || ''} (${email})`.trim() : ''
})

// Methods
const handleToggleCc = (show) => {
  showCcField.value = show
}

// Request replies/forwards quote a technician's message as the outgoing server, so the
// technician's personal email never reaches the requester.
// ponytail: set once when the trail is built; a server picked afterwards isn't reflected.
const resolveQuotedFrom = (type, content) => {
  const quotesServer =
    content.fromTechnician &&
    props.moduleName === constants.REQUEST &&
    ['technician_to_requester', 'forward_notification'].includes(type)
  return (quotesServer && serverFromLabel.value) || content.owner
}

// Returns { composing, quotedBlock } — composing goes into the editor's
// modelValue (small), quotedBlock is stored outside ProseMirror until expanded.
const prepareContent = (type, content) => {
  let composing = ''
  let quotedBlock = ''
  if (type === 'technician_to_requester' && user.value.signature) {
    composing = composing.concat(`<p></p><p></p>${user.value.signature}<p><br /></p>`)
  }
  const replyContent = content || props.latestReplay
  if (Object.keys(replyContent || {}).length && replyContent.text) {
    if (!composing) {
      composing = '<p></p><p></p>'
    }
    // Build the quoted block separately — do NOT append it to composing.
    quotedBlock = `<br /><b>From:</b> ${resolveQuotedFrom(type, replyContent)} <br /><b>Date:</b> ${datetime(
      replyContent.createdAt
    )} <br /> <hr />${replyContent.text}`
    if ((replyContent.attachments || []).length) {
      attachments.value = replyContent.attachments
    }
    if (type === 'technician_to_requester') {
      emailIds.value = replyContent.emailIds
      ccEmailIds.value = replyContent.ccEmailIds
      // Reply content rarely carries a server; keep the selection so it matches the quoted From.
      emailSendConfigId.value = replyContent.emailSendConfigId ?? emailSendConfigId.value
    }
  }
  return { composing, quotedBlock }
}

const prePopulateContentForReplay = (content) => {
  if (
    ['technician_to_requester', 'requestor_to_technician'].includes(props.conversationType.type) &&
    !props.isDraft
  ) {
    // Preserve any text already in the editor (e.g. AI summary injected via
    // pendingConversationContent) and prepend it to the default reply template.
    const { composing, quotedBlock } = prepareContent(props.conversationType.type, content)
    if (content) {
      // The editor may have already synced the default trail into text; start
      // clean so only the clicked conversation is quoted (Vue 2 parity).
      text.value = composing
      signatureApplied.value = true
    } else if (!signatureApplied.value) {
      text.value = (text.value || '') + composing
      signatureApplied.value = true
    }
    quotedHistoryHtml.value = quotedBlock
  }
}

const prePopulateContentForForward = (content) => {
  if (props.isDraft && text.value) {
    return
  }
  if (props.conversationType.type === 'forward_notification') {
    // Preserve any text already in the editor (e.g. AI summary injected via
    // pendingConversationContent) and prepend it to the default forward block.
    let composing = ''
    let quotedBlock = ''
    if (user.value.signature) {
      composing += `<p></p><p></p>${user.value.signature}<p><br /></p>`
    }
    const forwardContent = content || props.forwardDefalutContent
    if (forwardContent && Object.keys(forwardContent).length) {
      if (!composing) {
        composing = '<p></p><p></p>'
      }
      const formattedDate = formatDateTime(forwardContent.createdAt)
      // Build quoted block separately — do NOT append it to composing.
      const subjectRow = forwardContent.subject
        ? `<b>Subject:</b> ${forwardContent.subject}<br />`
        : ''
      quotedBlock = `<hr /><b>From:</b> ${resolveQuotedFrom('forward_notification', forwardContent)}<br /><b>Date:</b> ${formattedDate}<br />${subjectRow}<br />${forwardContent.text}`
    }
    if (content) {
      // Same as reply: drop the default trail the editor may have synced in.
      text.value = composing
      signatureApplied.value = true
    } else if (!signatureApplied.value) {
      text.value = (text.value || '') + composing
      signatureApplied.value = true
    }
    quotedHistoryHtml.value = quotedBlock
    if (forwardContent?.attachments?.length) {
      attachments.value = forwardContent.attachments
    }
    if (props.conversationType.type === 'technician_to_requester') {
      emailIds.value = forwardContent.emailIds
      ccEmailIds.value = forwardContent.ccEmailIds
      emailSendConfigId.value = forwardContent.emailSendConfigId
    }
  }
}

const handleSubmit = (saveAndAddToKnowledge = false, isDraft = false) => {
  if (props.processing) return
  // Editor emits its model value debounced; flush so text.value is current
  editorRef.value?.syncModelValue?.()
  const eventName = ['solution', 'conclusion', 'diagnosis'].includes(props.conversationType.type)
    ? 'update'
    : 'submit'
  emit(
    eventName,
    {
      id: props.id,
      text: text.value,
      fileAttachments: attachments.value,
      kbAttachments: kbAttachments.value,
      name: props.conversationType.type,
      noteAsFirstResponse: noteAsFirstResponse.value,
      subject: subject.value,
      emailIds: emailIds.value,
      ccEmailIds: ccEmailIds.value,
      emailSendConfigId: emailSendConfigId.value,
      conversationState: isDraft ? 'draft' : 'published',
    },
    saveAndAddToKnowledge
  )
}

const handleInsertTemplate = (template) => {
  text.value = template.content
  attachments.value = template.fileAttachments || []
  renderCount.value += 1
}

const insertKnowledgeContent = (data) => {
  editorRef.value?.addContentAtCurrentPosition?.(data)
}

const handleInsertKnowledge = (kb, link) => {
  if (link) {
    const url = window.location.href
    const domain = new URL(url)
    const linkContent = `<a href="${domain.origin}/support-portal/knowledge/${kb.id}" target="_blank">${domain.origin}/support-portal/knowledge/${kb.id}</a><br />`
    insertKnowledgeContent(linkContent)
  } else {
    insertKnowledgeContent(kb.content)
    attachments.value = kb.fileAttachments || []
  }
  knowledgeIsInserted.value = true
}

const handleInsertAiContent = (content) => {
  editorRef.value?.addContentAtCurrentPosition?.(content)
}

const getEditorPopupContainer = () => {
  return editorRef.value.getPopupContainer()
}

const handleFormSubmit = (e) => {
  // e.preventDefault()
  if (props.processing) return
  switch (submitType.value) {
    case 'draft':
      handleSubmit(false, true)
      break
    case 'knowledge':
      handleSubmit(true)
      break
    case 'publish':
      handleSubmit()
      break
  }
}

// Watch for changes to the value prop
watch(
  () => props.value,
  (newValue) => {
    if (newValue !== undefined && newValue !== text.value) {
      text.value = newValue
    }
  }
)

// Watch for changes to fileAttachments prop
watch(
  () => props.fileAttachments,
  (newAttachments) => {
    if (newAttachments) {
      attachments.value = newAttachments
    }
  }
)

onBeforeMount(() => {
  prePopulateContentForReplay()
  prePopulateContentForForward()
  emailSendConfigId.value = props.defaultEmailSendConfigId
})

// Lifecycle
onMounted(() => {
  emailSendConfigId.value = props.defaultEmailSendConfigId

  if (
    ['technician_to_requester', 'requestor_to_technician', 'forward_notification'].includes(
      props.conversationType.type
    )
  ) {
    // editorRef.value?.focus('start')
  } else {
    // Delay focus to prevent keyboard shortcut characters (b, n, d, s) from being
    // typed into the editor. The shortcut key's keyup event needs to complete before
    // the editor receives focus.
    // Pre-filled content (editing an existing note/draft) should resume at the end.
    setTimeout(() => {
      editorRef.value?.focus(props.value ? 'end' : 'start')
    }, 150)
  }

  const handleSetForwardContent = (content) => {
    prePopulateContentForForward(content)
    // Use setContentWithHistory instead of renderCount increment: avoids
    // destroying and recreating AiEditor with the full 300k+ char HTML.
    // setContentWithHistory calls setContent(composingOnly) then appends the
    // emailHistory atom node — ProseMirror never parses the history HTML.
    nextTick(() => {
      editorRef.value?.setContentWithHistory(text.value, quotedHistoryHtml.value)
      setTimeout(() => {
        editorRef.value?.focus('start')
      }, 100)
    })
  }

  const handleSetReplyContent = (content) => {
    prePopulateContentForReplay(content)
    // Same pattern as handleSetForwardContent — no full editor remount.
    nextTick(() => {
      editorRef.value?.setContentWithHistory(text.value, quotedHistoryHtml.value)
      setTimeout(() => {
        editorRef.value?.focus('start')
      }, 100)
    })
  }

  const handleSetNoteContent = (content) => {
    if (content && content.text) {
      text.value = content.text
      renderCount.value += 1
      setTimeout(() => {
        editorRef.value?.focus('end')
      }, 100)
    }
  }

  Bus.on('app:conversation:forward:content', handleSetForwardContent)
  Bus.on('app:conversation:reply:content', handleSetReplyContent)
  Bus.on('app:conversation:note:content', handleSetNoteContent)

  // Viewport resize tracking
  const handleResize = () => {
    viewportWidth.value = window.innerWidth || viewportWidth.value
    viewportHeight.value = window.innerHeight || viewportHeight.value
  }
  window.addEventListener('resize', handleResize, { passive: true })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize)
    Bus.off('app:conversation:forward:content', handleSetForwardContent)
    Bus.off('app:conversation:reply:content', handleSetReplyContent)
    Bus.off('app:conversation:note:content', handleSetNoteContent)
  })
})

// Watch for prop changes
watch(
  () => props.value,
  (newVal) => {
    text.value = newVal
  }
)
watch(
  () => props.fileAttachments,
  (newVal) => {
    attachments.value = newVal
  }
)
watch(
  () => props.kb,
  (newVal) => {
    kbAttachments.value = newVal
  }
)
</script>

<style scoped>
/* Form item resets */
.box-container :deep(.ant-form-vertical .ant-form-item),
.comment-add-box :deep(.ant-form-item) {
  margin-bottom: 0 !important;
  padding: 0 !important;
}

/* Email picker styles */
.email-picker-form-item,
.email-picker-form-item :deep(.floto-email-picker),
.email-picker-form-item :deep(.email-input-container) {
  width: 100% !important;
}
</style>

<style>
/* Global form and comment box styles */
.comment-add-box .ant-form,
.comment-add-box .ant-comment-content {
  width: 100% !important;
}

.comment-add-box .aie-container {
  border: none !important;
}

/* Forward details styles */
.forward-details .ant-btn.ant-btn-primary.ant-btn-circle {
  position: unset !important;
  width: auto !important;
  min-width: unset !important;
  height: auto !important;
}

.forward-details .ant-form-item {
  width: 100% !important;
  margin-bottom: 0 !important;
  padding-bottom: 0 !important;
}

.forward-details .ant-form-item-control {
  width: 100% !important;
  margin-bottom: 0 !important;
}

.forward-details .ant-form-item-control-input {
  width: 100% !important;
  border: none !important;
}
.forward-details .ant-input-affix-wrapper {
  border: none !important;
}

.forward-details .editor-container .aie-container {
  border: none !important;
}

.email-input-wrapper .requester-picker-selector {
  border: none !important;
}

.outgoing-mail-picker .ant-input-affix-wrapper {
  border: none !important;
}
</style>
