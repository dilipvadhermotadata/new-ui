<template>
  <!-- Timeline row: avatar rail · content · hover actions (prototype design) -->
  <div v-if="!isEditing" class="cv2-item group relative flex gap-3">
    <div class="cv2-item-rail shrink-0 pt-0.5">
      <FlotoUserAvatar
        size="small"
        :disabled="isPortalLogin"
        :user-id="ownerTechnician.id || owner"
      />
    </div>

    <div class="cv2-item-body min-w-0 flex-1 pb-6">
      <!-- Header: author · time · type/internal badges · sentiment -->
      <div class="cv2-item-head flex flex-wrap items-center gap-2">
        <FlotoUserDrawer
          class="cv2-item-author"
          :user-id="owner"
          v-bind="
            type === 'requestor_to_technician' ? { userId: owner } : { user: ownerTechnician }
          "
          :disabled="isPortalLogin"
        />
        <MTooltip>
          <template #trigger>
            <span class="cv2-item-time">{{ timeago(createdAt) }}</span>
          </template>
          {{ datetime(createdAt) }}
        </MTooltip>

        <span v-if="isDraft" class="cv2-badge cv2-badge-draft">{{ `[${tc('draft')}]` }}</span>

        <span v-if="showTypeBadge" class="cv2-badge" :style="badgeStyle">
          <MIcon :name="conversation.icon" size="xs" />
          {{ toolTipText }}
        </span>
        <span v-if="showInternalBadge" class="cv2-badge cv2-badge-internal">
          <MIcon name="lock-alt" size="xs" />
          <!-- prototype label; no guaranteed i18n key -->
          Internal
        </span>

        <span v-if="hasAiLicense && !isPortalLogin" class="cv2-item-sentiment">
          <SentimentIndicator
            :sentiment="normalizedSentiment"
            model="conversation"
            :resource-id="id"
            @retry-success="handleSentimentRetrySuccess"
          />
        </span>
      </div>

      <!-- Recipients line (reply / forward email types). One truncated line with
           the whole list behind a hover popup, as the prototype does — a wrapped
           list of twelve addresses pushed the message body off screen. -->
      <MTooltip v-if="isEmailType && hasRecipients">
        <template #trigger>
          <!-- Plain arrow, not `cursor-help`: the line itself does nothing on
               click; copying happens per address inside the popup. -->
          <div class="cv2-item-recipients cursor-default truncate pr-24">
            {{ recipientsText }}
          </div>
        </template>
        <!-- Every address is its own copy target: the popup is the only place the
             full list is readable, so copying has to work from here. -->
        <div class="cv2-recipients-tip">
          <div v-if="emailIds.length" class="cv2-recipients-group">
            <div class="cv2-recipients-lead font-medium">
              {{ recipientVerb.trim() }}
              <span class="cv2-recipients-mail" @click="copyMail(emailIds[0])">
                {{ emailIds[0] }}
              </span>
            </div>
            <div v-for="(mail, i) in emailIds.slice(1)" :key="`to-${i}`" class="pl-4">
              <span class="cv2-recipients-mail" @click="copyMail(mail)">{{ mail }}</span>
            </div>
          </div>
          <div v-if="ccEmailIds.length" class="cv2-recipients-group">
            <div class="cv2-recipients-lead font-medium">
              {{ t('cc') }}:
              <span class="cv2-recipients-mail" @click="copyMail(ccEmailIds[0])">
                {{ ccEmailIds[0] }}
              </span>
            </div>
            <div v-for="(mail, i) in ccEmailIds.slice(1)" :key="`cc-${i}`" class="pl-4">
              <span class="cv2-recipients-mail" @click="copyMail(mail)">{{ mail }}</span>
            </div>
          </div>
        </div>
      </MTooltip>

      <!-- Subject (forward/email) -->
      <div v-if="isEmailType && subject" class="cv2-item-subject">{{ subject }}</div>

      <!-- Body bubble -->
      <template v-if="conversation.type === 'feedback'">
        <div class="cv2-bubble cv2-bubble-public">
          <Feedback v-bind="{ feedback: $props }" />
        </div>
      </template>
      <div v-else class="cv2-bubble" :class="bubbleClass" :style="bubbleStyle">
        <!-- Read-only display renders sanitized HTML directly, NOT a disabled
             FlotoRichEditor. The editor is only needed for edit mode; mounting one
             per message (×2 with the trail) made large threads render 300+ editor
             instances → ~20k DOM nodes, ~1GB, 25s freeze. A plain sanitized div is
             visually identical for display and O(text) cheap. -->
        <!-- Names what opens rather than the generic action, as the reference
             does. Hardcoded like the rest of this page's new reference copy:
             messages come from getLocaleDataApi, so a key the backend bundle
             does not carry yet renders as raw snake_case. -->
        <FlotoReadMore
          :height="richBoxRows * 20"
          :read-more-title="t('view_full_message')"
          :read-less-title="t('view_less')"
        >
          <div class="cv2-rich" v-html="latestTextSafe" />
        </FlotoReadMore>
        <div v-if="trailText" class="cv2-trail">
          <FlotoAnchorLink
            :aria-label="t(trailExpanded ? 'hide_expanded_content' : 'show_trimmed_content')"
            @click="toggleTrail"
          >
            <MTooltip>
              <template #trigger>
                <MIcon name="ellipsis-h" size="2x" />
              </template>
              {{ t(trailExpanded ? 'hide_expanded_content' : 'show_trimmed_content') }}
            </MTooltip>
          </FlotoAnchorLink>
          <div v-if="trailExpanded" class="cv2-trail-text">
            <div class="cv2-rich fr-view" v-html="trailTextSafe" />
          </div>
        </div>
      </div>

      <!-- Attachments — the same chip AND the same shared track definition the
           description area uses (.attachment-chip-grid, design/upload.less), so
           a chip is one width everywhere. Content-sized chips here made the same
           file render narrower in a message than in the description. -->
      <div v-if="attachments.length > 0" class="cv2-attachments attachment-chip-grid mt-3">
        <AttachmentChip
          v-for="file in attachments"
          :key="file.refFileName || file.realName"
          :file="file"
          class="cv2-attachment-chip"
        />
      </div>
    </div>

    <!-- Hover row-actions. The reveal utilities MUST carry `!`: @motadata/ui
         ships an unlayered `.opacity-0 { opacity: 0 }` (ui/style/index.less),
         and unlayered CSS outranks anything in a cascade layer — so the layered
         `group-hover:opacity-100` lost to it and the actions never appeared.
         An important declaration flips that, putting unlayered last.
         pointer-events while hidden: an opacity-0 overlay still eats clicks. -->
    <div
      class="cv2-item-actions pointer-events-none absolute top-0 right-6 flex items-center gap-0.5 opacity-0 transition-opacity duration-150 focus-within:pointer-events-auto focus-within:opacity-100! group-hover:pointer-events-auto group-hover:opacity-100!"
    >
      <MTooltip v-if="canReplyForward">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="cv2-action-btn"
            @click="emit('reply', { text, attachments, createdAt, owner, emailIds, ccEmailIds })"
          >
            <MIcon name="reply" size="lg" />
          </MButton>
        </template>
        {{ t('reply') }}
      </MTooltip>
      <MTooltip v-if="canReplyForward">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="cv2-action-btn"
            @click="emit('forward', { text, attachments, createdAt, owner, subject })"
          >
            <MIcon name="lucide-forward" size="lg" />
          </MButton>
        </template>
        {{ t('forward') }}
      </MTooltip>
      <MTooltip v-if="!disabled && canEdit">
        <template #trigger>
          <MButton variant="transparent" :shadow="false" class="cv2-action-btn" @click="handleEdit">
            <MIcon name="lucide-square-pen" size="lg" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <FlotoDeleteBtn
        v-if="canDeleteReview || canDeleteNote"
        :message="t('confirm_remove_item', { item: toolTipText })"
        :border="false"
        only-icon
        size="lg"
        @confirm="emit('delete')"
      />
    </div>
  </div>

  <!-- Inline edit -->
  <AddBox
    v-else
    :id="id"
    class="cv2-edit-box"
    :processing="processing"
    :conversation-type="conversation"
    :resource="resource"
    :allow-save-in-draft="conversation.type !== 'note' && allowSaveInDraft"
    v-bind="formData"
    :is-private="isPrivate && usePrivateIndicator"
    :allow-templates="allowTemplates"
    :allow-subject="allowSubject"
    :allow-email="allowEmail"
    :allow-cc-email="allowCcEmail"
    :allow-outgoing-email="allowOutgoingEmail"
    :default-email-send-config-id="defaultEmailSendConfigId"
    :module-name="moduleName"
    :allow-knowledges="allowKnowledges"
    :form-data="{ subject, emailIds, ccEmailIds }"
    :is-draft="isDraft"
    @submit="updateConversation"
    @remove="resetConversation"
  >
    <template #editor-actions>
      <div class="cv2-edit-actions absolute top-0 right-0 z-[1] flex p-1">
        <MTooltip v-if="isAddingPrivateConversation">
          <template #trigger>
            <MButton variant="default" class="button-neutral-lighter rounded p-0">
              <MIcon name="lock-alt" size="lg" class="text-light p-1" />
            </MButton>
          </template>
          {{ t('not_visible_to_requester') }}
        </MTooltip>
        <MTooltip>
          <template #trigger>
            <MButton
              variant="default"
              class="button-neutral-lighter rounded p-0"
              @click.stop="handleClose"
            >
              <MIcon name="lucide-x" size="lg" class="text-light p-1" />
            </MButton>
          </template>
          {{ t('cancel') }}
        </MTooltip>
      </div>
    </template>
  </AddBox>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import { useNotifications } from '@/composables/useNotifications'
import { sanitizeHtml } from '@/composables/useSanitize'
import { ConversationType } from '../conversation-types'
import AddBox from '../conversation-add-box.vue'
import Feedback from '../feedback.vue'
import SentimentIndicator from '../../sentiment-indicator.vue'
// Lives under the ticket module because that is where the redesign landed
// first; this V2 thread is only mounted by that module's detail page.
import AttachmentChip from '@/components/attachments/attachment-chip.vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'

defineOptions({ name: 'ConversationItemV2' })

const props = defineProps({
  id: { type: Number, default: undefined },
  update: { type: Function, default: undefined },
  type: { type: String, required: true },
  text: { type: String, default: undefined },
  attachments: { type: Array, required: true },
  rating: { type: Number, default: 0 },
  fieldValueDetails: { type: Object, default: () => ({}) },
  subject: { type: String, default: undefined },
  emailIds: { type: Array, default: () => [] },
  ccEmailIds: { type: Array, default: () => [] },
  createdAt: { type: Number, required: true },
  owner: { type: Number, default: undefined },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  isPrivate: { type: Boolean, default: false },
  inlineEdit: { type: Boolean, default: false },
  usePrivateIndicator: { type: Boolean, required: true },
  disabled: { type: Boolean, default: false },
  richBoxRows: { type: Number, default: 8 },
  resource: { type: Object, default: () => ({}) },
  allowSaveInDraft: { type: Boolean, default: false },
  isDraft: { type: Boolean, default: false },
  allowKnowledges: { type: Boolean, default: false },
  allowTemplates: { type: Boolean, default: false },
  moduleName: { type: String, default: undefined },
  defaultEmailSendConfigId: { type: Number, default: 0 },
  isDeletable: { type: Boolean, default: true },
  sentiment: { type: String, default: undefined },
})

const emit = defineEmits(['delete', 'reply', 'forward', 'edit', 'remove', 'retry-sentiment'])

const { t, tc } = useI18n()
const { successNotification } = useNotifications()
const { isPortalLogin, myAllowedModules } = useAuthComputed()
const { technician } = useTechnicianComputed()
const { hasAiLicense } = useAiTextIntelligenceComputed()

const processing = ref(false)
const isEditing = ref(false)
const formData = ref({})
const trailExpanded = ref(false)

const conversation = computed(() => ConversationType()[props.type] || {})
const ownerTechnician = computed(() => technician.value(props.owner))

const toolTipText = computed(() => {
  if (isPortalLogin.value && props.type === 'technician_to_requester') {
    return t('reply_from_technician')
  }
  if (!isPortalLogin.value && props.type === 'requestor_to_technician') {
    return t('reply_from_requester')
  }
  return conversation.value.name
})

const normalizedSentiment = computed(() => props.sentiment?.toLowerCase() || null)

const isEmailType = computed(() =>
  [
    'forward_notification',
    'technician_to_requester',
    'requestor_to_technician',
    'other_user_to_requster',
  ].includes(props.type)
)

const hasRecipients = computed(() => props.emailIds.length > 0 || props.ccEmailIds.length > 0)

// Prototype-specific phrasing; the app has no guaranteed i18n key for these.
const recipientVerb = computed(() =>
  props.type === 'forward_notification' ? 'Forwarded to ' : 'Replied to '
)

// The single visible line. Clipped by CSS rather than sliced here: where the cut
// falls depends on the rendered width, which only the browser knows.
const recipientsText = computed(() => {
  const to = props.emailIds.join(', ')
  const cc = props.ccEmailIds.length
    ? `, ${t('cc_recipients', { emails: props.ccEmailIds.join(', ') })}`
    : ''
  return `${recipientVerb.value}${to}${cc}`
})

// Reply / forward icons only for outgoing email types, technician side, non-draft.
const canReplyForward = computed(() => isEmailType.value && !isPortalLogin.value && !props.isDraft)

// Internal (private) types render a warning-tinted bubble with a left accent;
// public reply/forward render a flat neutral bubble — matching the prototype.
const isInternal = computed(() =>
  ['note', 'collaborate', 'diagnosis', 'solution', 'conclusion', 'comment_on_task'].includes(
    props.type
  )
)

const showTypeBadge = computed(() =>
  ['note', 'collaborate', 'diagnosis', 'solution', 'conclusion'].includes(props.type)
)
const showInternalBadge = computed(() => props.isPrivate && props.usePrivateIndicator)

// Type accent → CSS var, derived from the type config's bg class the same way
// the legacy item does, so the V2 badge/bubble share one color language.
const typeColorVar = computed(() => {
  const base = (conversation.value.activeBgClass || 'bg-neutral').replace('bg-', '')
  let name = base === 'neutral' ? 'neutral-darker' : base
  name = name.replace(/([a-z])([A-Z])(ark|ight)/g, '$1-$2$3').replace(/([a-z])([A-Z])/g, '$1-$2')
  return `--${name.toLowerCase()}`
})

const bubbleClass = computed(() => (isInternal.value ? 'cv2-bubble-internal' : 'cv2-bubble-public'))

// Amber is the privacy signal, not a per-type colour. Hueless type colours
// (bg-primary/bg-neutral are near-black here) fall back to it, not to black.
const HUELESS_TYPE_COLORS = ['--primary', '--primary-alt', '--neutral-darker']
const bubbleAccentVar = computed(() => {
  if (props.isPrivate) return '--secondary-orange'
  const typeVar = typeColorVar.value
  return HUELESS_TYPE_COLORS.includes(typeVar) ? '--secondary-orange' : typeVar
})

// Prototype tints the type pill with its own colour at low opacity rather than
// a flat grey. Hueless type colours (--primary is near-black in light and
// near-white in dark) would wash out to grey — and vanish against the dark
// theme — so those borrow the detail blue, which is what the prototype shows
// for diagnosis.
const badgeColorVar = computed(() =>
  HUELESS_TYPE_COLORS.includes(typeColorVar.value) ? '--detail-accent' : typeColorVar.value
)

const badgeStyle = computed(() => ({
  color: `var(${badgeColorVar.value})`,
  background: `color-mix(in srgb, var(${badgeColorVar.value}) 8%, transparent)`,
}))

const bubbleStyle = computed(() =>
  isInternal.value
    ? {
        borderLeftColor: `var(${bubbleAccentVar.value})`,
        background: `color-mix(in srgb, var(${bubbleAccentVar.value}) 10%, transparent)`,
      }
    : {}
)

const allowSubject = computed(() =>
  ['forward_notification', 'other_user_to_requster'].includes(conversation.value.type)
)
const allowEmail = computed(() =>
  ['forward_notification', 'other_user_to_requster', 'technician_to_requester'].includes(
    conversation.value.type
  )
)
const allowCcEmail = computed(() => allowEmail.value)
const allowOutgoingEmail = computed(() => allowEmail.value)

const isAddingPrivateConversation = computed(() => props.isPrivate && props.usePrivateIndicator)

const canDeleteNote = computed(() => {
  if (!props.isDeletable && conversation.value.type === 'note') {
    return !props.disabled && props.canDelete
  }
  return !props.disabled && props.canDelete && props.isDeletable
})

const canDeleteReview = computed(() => {
  if (conversation.value.type === 'review') {
    return (
      (!props.disabled && props.canDelete) ||
      myAllowedModules.indexOf('knowledge.can_manage_review') >= 0
    )
  }
  return !props.disabled && props.canDelete && props.isDeletable
})

// Split the new message from quoted email history on the <hr> the server injects.
const HR_REGEX = /<hr(?:[^>]*)\/?>/
const latestText = computed(() => {
  const arr = (props.text || '').split(HR_REGEX)
  return arr.filter(Boolean).length > 1 ? arr[0] : props.text
})
const trailText = computed(() => {
  const arr = (props.text || '').split(HR_REGEX)
  if (arr.filter(Boolean).length > 1) {
    arr.shift()
    return arr.join('')
  }
  return ''
})
// Sanitized for direct v-html render (read-only display).
const latestTextSafe = computed(() => sanitizeHtml(latestText.value))
const trailTextSafe = computed(() => sanitizeHtml(trailText.value))

const toggleTrail = () => {
  trailExpanded.value = !trailExpanded.value
}

// Confirms with the address itself, as the reference does — the popup lists a
// dozen of them, so "Copied" alone would not say which one landed.
const copyMail = (mail) => {
  copyToClipboard(mail)
  successNotification({ message: `Copied ${mail}`, duration: 2 })
}

const handleEdit = () => {
  if (props.inlineEdit) {
    formData.value = {
      value: props.text,
      fileAttachments: props.attachments.map((a) => ({ ...a })),
      ...(allowSubject.value ? { subject: props.subject } : {}),
      ...(allowEmail.value ? { emailIds: props.emailIds } : {}),
      ...(allowCcEmail.value ? { ccEmailIds: props.ccEmailIds } : {}),
      ...(allowOutgoingEmail.value ? { emailSendConfigId: props.defaultEmailSendConfigId } : {}),
    }
    isEditing.value = true
  } else {
    emit('edit')
  }
}

const updateConversation = (conversationData) => {
  if (!props.update) {
    throw new Error('update function not found for conversation')
  }
  processing.value = true
  props
    .update(conversationData)
    .then((response) => {
      isEditing.value = false
      return response
    })
    .finally(() => {
      processing.value = false
    })
}

const handleClose = () => {
  isEditing.value = false
  formData.value = {}
  emit('remove')
}

const resetConversation = () => {
  formData.value = {}
  isEditing.value = false
}

const handleSentimentRetrySuccess = (result) => {
  if (result) emit('retry-sentiment', result)
}
</script>

<style scoped>
.cv2-item-head {
  /* FlotoUserDrawer inlines `color: inherit` on the anchor for non-clickable
     users, so the head has to carry the author colour for that case. */
  /* color: var(--detail-text); */
}

/* FlotoUserDrawer's root element IS the anchor, so a descendant selector never
   matched it and the global link colour leaked through. */
.cv2-item-author,
.cv2-item-author:hover,
.cv2-item-author :deep(.user-name) {
  font-size: var(--text-base);
  line-height: 21px;
  font-weight: 600;
  color: var(--primary);
  cursor: pointer;
  &:hover {
    text-decoration: underline;
  }
}

/* The drawer's default slot wraps the name in `mx-1`; the prototype seats the
   name flush against the avatar rail gap. */
.cv2-item-author :deep(.mx-1) {
  margin-inline: 0;
}

.cv2-item-time {
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--detail-text-muted);
  /* cursor: help; */
}

.cv2-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: var(--text-caption);
  line-height: 16px;
  font-weight: 500;
  text-transform: capitalize;
  background: var(--neutral-lighter);
}

.cv2-badge-internal {
  background: var(--conversation-internal-badge-bg);
  color: var(--conversation-internal-badge-text);
}

.cv2-badge-draft {
  background: transparent;
  color: var(--secondary-red);
}

.cv2-item-sentiment {
  display: inline-flex;
  font-size: var(--text-lg);
}

/* One line, ellipsised. The right gutter is the prototype's `pr-24` — it keeps
   the clipped text from running under the hover row-actions. */
.cv2-item-recipients {
  margin-top: 2px;
  margin-bottom: 4px;
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--detail-text-muted);
}

/* Full list in the hover popup: To/Cc lead the group, the rest are indented
   under their label the way the prototype stacks them. */
.cv2-recipients-tip {
  font-size: var(--text-sm);
  text-align: left;
}
.cv2-recipients-group + .cv2-recipients-group {
  margin-top: 8px;
}
/* Each address reads as clickable only under the pointer — a permanently
   underlined list of twelve is noise. */
.cv2-recipients-mail {
  cursor: pointer;
}
.cv2-recipients-mail:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}
.cv2-item-subject {
  margin-top: 2px;
  margin-bottom: 4px;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--detail-text);
}

.cv2-bubble {
  margin-top: 8px;
  padding: 16px;
  border-radius: 8px;
  font-size: var(--text-base);
  color: var(--detail-text);
}

.cv2-bubble-public {
  background: var(--conversation-bubble-public-bg);
}

.cv2-bubble-internal {
  background: var(--conversation-bubble-internal-bg);
  border-left: 2px solid var(--secondary-orange);
}

/* Mentions in the read-only bubble: the editor's own `.mention` chip styling is
   scoped to .editor-container, which this sanitized-HTML view never mounts, so
   an @name rendered as plain body text. Both selectors are needed — the class
   comes from the editor preset, data-type from the tiptap node itself. */
.cv2-rich :deep(.mention),
.cv2-rich :deep([data-type='mention']) {
  font-weight: 600;
  color: var(--primary);
  white-space: nowrap;
}

/* Flatten the embedded read-only editor so the bubble reads as one flat fill
   (prototype public bubbles have no inner border/background). */
.cv2-bubble :deep(.editor-container),
.cv2-bubble :deep(.editor-container.disabled) {
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
}

/* Rule between the truncated message and the ••• trail toggle — the prototype's
   `border-t border-[#DFE5ED] my-3`. */
.cv2-trail {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--detail-border);
}
.cv2-trail-text {
  padding-left: 2px;
  border-left: 1px solid var(--detail-border);
}

/* Prototype: `mt-3 flex items-center gap-2`, wrapping once a message carries
   more files than the column fits. */
/* Bounded so a long filename truncates inside the chip instead of stretching it
   across the bubble. No right gutter for the hover actions on purpose — the chip
   overlays them behind a gradient rather than reserving space. */
.cv2-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px !important;
  min-width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 4px !important;
  background: transparent !important;
  color: var(--detail-text-muted) !important;
}
.cv2-action-btn:hover {
  background: var(--neutral-lighter) !important;
  color: var(--detail-text) !important;
}

/* Inline edit reuses the shared AddBox, whose comment chrome (16px vertical inner
   padding, 24px side padding) the bottom composer already strips; mirror that here. */
.cv2-edit-box :deep(.ant-comment-inner) {
  padding: 0 !important;
}
.cv2-edit-box :deep(.box-container) {
  padding: 0 !important;
  overflow: hidden;
}
</style>
