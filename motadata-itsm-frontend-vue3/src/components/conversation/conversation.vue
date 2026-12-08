<template>
  <MComment v-if="!isEditing" class="work-conversation">
    <!-- <template v-slot:avatar>
      <FlotoUserAvatar
        size="large"
        :disabled="isPortalLogin"
        :user-id="ownerTechnician.id || owner"
      />
    </template> -->
    <template v-slot:content>
      <MRow :gutter="0">
        <MCol
          class="box-container"
          :class="isDraft ? 'border-secondary-red' : conversation.borderClass"
        >
          <MRow :gutter="0" class="p-2 pr-0 flex justify-between items-center w-full">
            <MCol auto-size class="flex items-center">
              <FlotoUserAvatar
                size="small"
                :disabled="isPortalLogin"
                :user-id="ownerTechnician.id || owner"
              />
              <FlotoUserDrawer
                :user-id="owner"
                v-bind="{
                  ...(type === 'requestor_to_technician'
                    ? { userId: owner }
                    : {
                        user: ownerTechnician,
                      }),
                }"
                :disabled="isPortalLogin"
              />
            </MCol>
            <MCol style="flex: none" :class="conversation.textClass" class="flex items-center">
              <!-- Sentiment Start -->
              <span v-if="hasAiLicense && !isPortalLogin" class="inline-flex text-xl mx-1.5">
                <SentimentIndicator
                  :sentiment="sentiment"
                  model="conversation"
                  :resource-id="id"
                  @retry-success="handleSentimentRetrySuccess"
                />
              </span>
              <!-- Sentiment End -->
              <div v-if="isDraft" class="draft-text">
                {{ `[${tc('draft')}]` }}
              </div>
              <div class="text-neutral">
                <small> {{ datetime(createdAt) }} ({{ timeago(createdAt) }}) </small>
              </div>
              <!-- Conversation Pills using div -->
              <div class="conversation-pills mr-2 flex items-center gap-2">
                <div
                  class="pill"
                  :class="{
                    [conversation.textClass]: true,
                    [conversation.activeBgClass]: true,
                  }"
                  :style="currentStyle"
                >
                  {{ toolTipText }}
                </div>
              </div>
              <a
                v-if="!disabled && canEdit"
                href="javascript:;"
                class="text-neutral mr-1"
                @click="handleEdit"
              >
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton variant="default" class="button-neutral-lighter rounded p-0">
                      <MIcon name="lucide-square-pen" class="text-light p-1" size="lg" />
                    </MButton>
                  </template>
                  {{ t('edit') }}
                </MTooltip>
              </a>
              <FlotoDeleteBtn
                v-if="canDeleteReview || canDeleteNote"
                :message="t('confirm_remove_item', { item: toolTipText })"
                class="mr-1"
                :border="false"
                only-icon
                :size="'lg'"
                @confirm="$emit('delete')"
              />
            </MCol>
          </MRow>
          <MDivider />
          <!-- <MTooltip v-if="isPrivate && usePrivateIndicator">
            <template v-slot:trigger>
              <MIcon
                name="lock-alt"
                class="mr-2 text-neutral absolute"
                :style="
                  isRtl
                    ? { top: '15px', right: '0px' }
                    : { top: '15px', left: '4px' }
                "
              />
            </template>
            {{ t('not_visible_to_requester') }}
          </MTooltip> -->
          <template v-if="conversation.type === 'feedback'">
            <Feedback v-bind="{ feedback: $props }" />
          </template>
          <template v-else>
            <MCol class="editor-row p-2">
              <MRow :gutter="0" class="flex-no-wrap items-start">
                <MCol class="mr-2">
                  <template
                    v-if="
                      [
                        'forward_notification',
                        'technician_to_requester',
                        'requestor_to_technician',
                        'other_user_to_requster',
                      ].indexOf(conversation.type) >= 0
                    "
                  >
                    <div class="flex flex-col">
                      <small
                        class="font-500 flex items-center justify-between"
                        :class="emailIds.length > 0 ? '' : 'mb-2'"
                      >
                        <h6>
                          {{ subject }}
                        </h6>
                        <span class="flex items-center">
                          <MTooltip
                            v-if="
                              [
                                'technician_to_requester',
                                'requestor_to_technician',
                                'forward_notification',
                                'other_user_to_requster',
                              ].indexOf(type) >= 0 &&
                              !isPortalLogin &&
                              !isDraft &&
                              !disabled &&
                              canReply
                            "
                          >
                            <template v-slot:trigger>
                              <MIcon
                                name="reply"
                                class="cursor-pointer text-light"
                                size="lg"
                                @click="
                                  emit('reply', {
                                    text,
                                    attachments,
                                    createdAt,
                                    owner,
                                    emailIds,
                                    ccEmailIds,
                                  })
                                "
                              />
                            </template>
                            {{ t('reply') }}
                          </MTooltip>
                          <MTooltip
                            v-if="
                              [
                                'technician_to_requester',
                                'requestor_to_technician',
                                'forward_notification',
                                'other_user_to_requster',
                              ].indexOf(type) >= 0 &&
                              !isPortalLogin &&
                              !isDraft &&
                              !disabled &&
                              canForward
                            "
                          >
                            <template v-slot:trigger>
                              <MIcon
                                name="lucide-forward"
                                class="cursor-pointer text-light ml-2"
                                size="lg"
                                @click="
                                  $emit('forward', {
                                    text,
                                    attachments,
                                    createdAt,
                                    owner,
                                  })
                                "
                              />
                            </template>
                            {{ t('forward') }}
                          </MTooltip>
                        </span>
                      </small>
                      <FlotoFormItemReadOnly v-if="(emailIds || []).length > 0" class="mb-1">
                        <small class="flex items-center pt-1">
                          {{ t('to') }} :
                          <FlotoTagsPicker :model-value="emailIds" disabled type="email" />
                        </small>
                      </FlotoFormItemReadOnly>
                      <FlotoFormItemReadOnly v-if="(ccEmailIds || []).length > 0" class="mb-1">
                        <small class="flex items-center">
                          {{ t('cc') }} :
                          <FlotoTagsPicker :model-value="ccEmailIds" disabled type="email" />
                        </small>
                      </FlotoFormItemReadOnly>
                      <MDivider />
                    </div>
                  </template>
                  <div class="flex flex-col">
                    <FlotoReadMore :height="richBoxRows * 20">
                      <EmailHtmlView v-if="isIncomingEmail" :html="latestText" />
                      <FlotoRichEditor
                        v-else
                        :model-value="latestText"
                        :disabled="true"
                        :enable-mention="true"
                        class="flex-1 border-none mb-1"
                      />
                    </FlotoReadMore>
                  </div>
                  <div v-if="trailText" class="flex flex-col">
                    <FlotoAnchorLink
                      :aria-label="
                        t(trailExpanded ? 'hide_expanded_content' : 'show_trimmed_content')
                      "
                      @click="toggleTrail"
                    >
                      <MTooltip>
                        <template v-slot:trigger>
                          <MIcon name="ellipsis-h" size="3x" />
                        </template>
                        {{ t(trailExpanded ? 'hide_expanded_content' : 'show_trimmed_content') }}
                      </MTooltip>
                    </FlotoAnchorLink>
                    <div v-if="trailExpanded" class="trail-text">
                      <EmailHtmlView v-if="isIncomingEmail" :html="trailText" />
                      <FlotoRichEditor
                        v-else
                        :model-value="trailText"
                        :disabled="true"
                        :enable-mention="true"
                        class="flex-1 border-none mb-1"
                      />
                    </div>
                  </div>
                </MCol>
              </MRow>
            </MCol>
          </template>

          <MCol v-if="attachments.length > 0" class="mb-2">
            <div class="px-2 border-top">
              <FlotoAttachment :model-value="attachments" disabled />
            </div>
          </MCol>
        </MCol>
      </MRow>
    </template>
  </MComment>
  <AddBox
    v-else
    :id="id"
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
    <template v-slot:editor-actions>
      <div class="floating-actions absolute top-0 right-0 z-[1] flex gap-0 p-1">
        <MTooltip v-if="isAddingPrivateConversation">
          <template v-slot:trigger>
            <MButton variant="default" class="button-neutral-lighter rounded p-0">
              <MIcon name="lock-alt" size="lg" class="text-light p-1" />
            </MButton>
          </template>
          {{ t('not_visible_to_requester') }}
        </MTooltip>
        <MTooltip>
          <template v-slot:trigger>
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
import { getTagStyleFromColor } from '@/utils/color'
import { ConversationType } from './conversation-types'
import AddBox from './conversation-add-box.vue'
import EmailHtmlView from './email-html-view.vue'
import Feedback from './feedback.vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed, useTechnicianMethods } from '@/state/technician'
import { usePreferenceComputed } from '@/state/preference'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { useAuthStore } from '@/state/auth/authStore'
import { SENTIMENT_CONFIG } from '@/data/ticket'
import SentimentIndicator from '../sentiment-indicator.vue'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'

const { t, tc } = useI18n()
const { isRtl } = useAuthStore()
const { hasAiLicense } = useAiTextIntelligenceComputed()

const props = defineProps({
  id: { type: Number, default: undefined },
  update: { type: Function, default: undefined },
  type: { type: String, required: true },
  text: { type: [String], default: undefined },
  attachments: { type: Array, required: true },
  rating: { type: Number, default: 0 },
  fieldValueDetails: {
    type: Object,
    default: () => ({}),
  },
  subject: { type: [String], default: undefined },
  emailIds: {
    type: Array,
    default: () => [],
  },
  ccEmailIds: {
    type: Array,
    default: () => [],
  },
  createdAt: { type: Number, required: true },
  owner: { type: Number, default: undefined },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  canReply: { type: Boolean, default: true },
  canForward: { type: Boolean, default: true },
  isPrivate: { type: Boolean, default: false },
  inlineEdit: { type: Boolean, default: false },
  usePrivateIndicator: { type: Boolean, required: true },
  disabled: { type: Boolean, default: false },
  richBoxRows: { type: Number, default: 8 },
  resource: {
    type: Object,
    default: () => ({}),
  },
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

const { isPortalLogin, myAllowedModules } = useAuthComputed()
const tech = useTechnicianComputed()
const pref = usePreferenceComputed()

const processing = ref(false)
const isEditing = ref(false)
const formData = ref({})
const trailExpanded = ref(false)

const conversation = computed(() => {
  return ConversationType()[props.type] || {}
})

const toolTipText = computed(() => {
  if (isPortalLogin.value && props.type === 'technician_to_requester') {
    return t('reply_from_technician')
  }
  if (!isPortalLogin.value && props.type === 'requestor_to_technician') {
    return t('reply_from_requester')
  }
  return conversation.value.name
})

const sentiment = computed(() => {
  if (!props.sentiment) return null
  return props.sentiment?.toLowerCase()
})

const { technician } = useTechnicianComputed()

const ownerTechnician = computed(() => technician.value(props.owner))

const allowSubject = computed(() => {
  return ['forward_notification', 'other_user_to_requster'].indexOf(conversation.value.type) >= 0
})

const allowEmail = computed(() => {
  return (
    ['forward_notification', 'other_user_to_requster', 'technician_to_requester'].indexOf(
      conversation.value.type
    ) >= 0
  )
})

const allowCcEmail = computed(() => {
  return (
    ['forward_notification', 'other_user_to_requster', 'technician_to_requester'].indexOf(
      conversation.value.type
    ) >= 0
  )
})

const allowOutgoingEmail = computed(() => {
  return (
    ['forward_notification', 'other_user_to_requster', 'technician_to_requester'].indexOf(
      conversation.value.type
    ) >= 0
  )
})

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

const latestText = computed(() => {
  const regEx = /<hr(?:[^>]*)\/?>/
  const arr = (props.text || '').split(regEx)
  const filteredArr = arr.filter((e) => e)
  if (filteredArr.length > 1) {
    return arr[0]
  }
  return props.text
})

// Received mail is shown verbatim: the editor schema turns <div style> into bare <p> and
// <td align> into inherited text-align, which breaks email layouts (TFS-48911).
const INCOMING_EMAIL_TYPES = ['email_content', 'requestor_to_technician']
const isIncomingEmail = computed(() => INCOMING_EMAIL_TYPES.includes(props.type))

const trailText = computed(() => {
  const regEx = /<hr(?:[^>]*)\/?>/
  const arr = (props.text || '').split(regEx)
  const filteredArr = arr.filter((e) => e)
  if (filteredArr.length > 1) {
    arr.shift()
    return arr.join('')
  }
  return ''
})

const currentStyle = computed(() => {
  let cssVarName = conversation.value.activeBgClass.replace('bg-', '')
  if (cssVarName === 'neutral') {
    cssVarName = 'neutral-darker'
  } else {
    cssVarName = cssVarName
      .replace(/([a-z])([A-Z])(ark|ight)/g, '$1-$2$3')
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .toLowerCase()
  }
  const bgColor = getComputedStyle(document.documentElement).getPropertyValue(`--${cssVarName}`)
  return getTagStyleFromColor(bgColor, pref.theme)
})

const toggleTrail = () => {
  trailExpanded.value = !trailExpanded.value
}

const handleEdit = () => {
  if (props.inlineEdit) {
    formData.value = {
      value: props.text,
      fileAttachments: props.attachments.map((a) => ({ ...a })),
      ...(allowSubject.value ? { subject: props.subject } : {}),
      ...(allowEmail.value ? { emailIds: props.emailIds } : {}),
      ...(allowCcEmail.value ? { ccEmailIds: props.ccEmailIds } : {}),
      ...(allowOutgoingEmail.value ? { emailSendConfigId: props.defaultEmailSendConfigId } : {}), // Assuming emailSendConfigId from props
    }
    isEditing.value = true
  } else {
    emit('edit')
  }
}

const updateConversation = (conversation) => {
  if (!props.update) {
    throw new Error('update function not found for conversation')
  }
  processing.value = true
  props
    .update(conversation)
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
  // Emit event to parent to refresh conversation data
  if (result) {
    emit('retry-sentiment', result)
  }
}
</script>

<style scoped>
.work-conversation .ant-comment-content {
  padding: 0;
}

.box-container {
  /* Replacing @apply border-solid border rounded px-6 */
  border-style: solid;
  border-width: 1px;
  border-radius: 8px;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  border-color: var(--border-color);
}

.box-container .ant-divider {
  margin: 0 !important;
}

.draft-text {
  margin-right: 10px;
  color: var(--secondary-red);
}

i.info-icon {
  position: absolute;
  top: -26px;
  right: -19px;
  padding: 4px;
  font-size: 9px;
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-radius: 50%;
}

.trail-text {
  padding-left: 2px;
  border-left: 1px solid var(--border-color);
}

.pill {
  padding: 4px 12px;
  margin-left: 10px;
  font-size: 12px;
  color: var(--text-color);
  border-radius: 4px;
}

.pill:hover {
  opacity: 0.8;
}
</style>
