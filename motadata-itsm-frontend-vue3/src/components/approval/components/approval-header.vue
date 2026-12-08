<template>
  <div class="approval-header">
    <MRow :gutter="0" class="flex items-center">
      <MCol class="approval-header__info mx-1 flex min-w-0 flex-col">
        <h5
          class="approval-header__subject mt-0 mr-0 mb-2 ml-0 overflow-hidden text-ellipsis"
          :style="{ maxWidth: 'calc(100vw - 650px)' }"
        >
          <MTooltip>
            <template #trigger>
              <span>{{ approval.subject }}</span>
            </template>
            {{ approval.subject }}
          </MTooltip>
        </h5>
        <small class="text-neutral-light flex items-center">
          <FlotoUserDrawer :disabled="disabled" show-avatar :user-id="approval.owner" />
          <FlotoDotSeparator class="mx-1" />
          <MIcon name="lucide-clock" size="lg" class="text-primary mx-1" />
          <small class="text-neutral">
            {{ datetime(approval.createdAt) }}
          </small>
        </small>
      </MCol>
      <MCol class="approval-header__actions mr-2 ml-1 flex items-center justify-end gap-2">
        <MTag
          v-if="assetMovementStageTag && resource.returnableType === 'temporary_transfer'"
          variant="neutral-lighter"
          class="cursor-default"
          :closable="false"
        >
          {{ assetMovementStageTag }}
        </MTag>
        <MTag
          v-if="approval.approvalType && approval.totalStage === 1"
          class="cursor-default"
          :closable="false"
          :style="currentTypeStyle"
        >
          {{ t(approval.approvalType) }}
        </MTag>
        <StatusIcon :status="approval.status" />
        <MTag
          v-if="approval.status === 'referred_back' && !disabled"
          class="primay-action-tag"
          :closable="false"
          :style="{ ...currentStyle, maxWidth: '200px' }"
          @click.stop.prevent="handleReRequestApproval"
        >
          <slot name="prefix-text"></slot>
          <MTooltip>
            <template #trigger>
              <span class="text-ellipsis">
                {{ t('re_request_approval') }}
              </span>
            </template>
            {{ t('re_request_approval') }}
          </MTooltip>
        </MTag>
        <MButton
          v-if="approval.totalStage === 1 && approval.id"
          variant="neutral-lighter"
          class="flex! h-8! w-8! min-w-0! items-center! justify-center! p-0! leading-none!"
          @click.stop.prevent="showCommentDrawer = true"
        >
          <MIcon name="lucide-message-square" />
        </MButton>
        <FlotoDrawer
          :open="showCommentDrawer"
          :scrolled-content="false"
          :width="600"
          @update:open="showCommentDrawer = $event"
        >
          <template #title>{{ t('comment', 2) }}</template>
          <template v-if="approval.subject" #subtitle>
            {{ approval.subject }}
          </template>
          <div v-if="currentStage.id" class="flex h-full min-h-0 flex-col">
            <div
              v-if="currentStage.description"
              class="approval-comment-desc bordered border-neutral-lighter mb-2 shrink-0 rounded-lg p-2"
            >
              <small class="text-neutral-light">
                {{ t('description') }}
              </small>
              <FlotoReadMore>
                <FlotoRichEditor
                  :model-value="currentStage.description"
                  disabled
                  :max-height="200"
                  :min-height="200"
                  class="flex-1 border-none mb-1"
                />
              </FlotoReadMore>
            </div>
            <!-- Same thread the new detail page's Work tab renders; `compact`
                 drops the audience tabs and type filter a single-type thread
                 has nothing to do with. -->
            <ConversationContainerV2
              compact
              :disabled="disabledConversation"
              :allowed-types="['comment_on_approval']"
              module-name="approval_stage"
              :resource-id="currentStage.id"
              :rich-box-rows="4"
              :empty-title="t('no_data')"
              empty-subtitle=""
            />
          </div>
        </FlotoDrawer>
        <small v-if="approval.totalStage > 1" class="mr-2 flex items-center">
          <ProgressViewer
            :model-value="(approval.activeStage / approval.totalStage) * 100"
            :size="16"
            :stroke-width="16"
            :show-info="false"
            stroke-color="var(--secondary-green)"
          />
          <small class="mx-1 text-light">
            {{ approval.activeStage }}/{{ approval.totalStage }}
            {{ t('level', approval.totalStage) }}
          </small>
        </small>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import StatusIcon from './approval-status-icon.vue'
import ProgressViewer from '@/components/numeric-slider/progress-viewer.vue'
import ConversationContainerV2 from '@/components/conversation/v2/conversation-container-v2.vue'
import { useStatusComputed } from '@/state/status/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import Constants from '@constants'
import { getTagStyleFromColor, colors } from '@/utils/color'
import { getApprovalStageInformationApi } from '../approval-api'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({ name: 'ApprovalHeader' })

const { asset_movementStatus } = useStatusComputed()
const { theme } = usePreferenceComputed()
const { t, tc } = useI18n()

const props = defineProps({
  approval: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  disabledConversation: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['re-request-approval'])

const showCommentDrawer = ref(false)
const currentStage = ref({})
const loading = ref(true)

const color = computed(() => {
  switch (props.approval.status) {
    case 'pending':
    case 'referred_back':
      return colors.orange
    case 'ignored':
    case 'rejected':
      return colors.error
    case 'approved':
    case 'pre_approved':
      return colors.success
    default:
      return colors['neutral-light']
  }
})

const currentStyle = computed(() => getTagStyleFromColor(color.value, theme.value) || {})

// Every approval condition reads in the same accent blue, whatever its type.
const currentTypeStyle = computed(
  () => getTagStyleFromColor('var(--detail-accent)', theme.value) || {}
)

const assetMovementStageTag = computed(() => {
  if (props.approval.refModel === Constants.ASSET_MOVEMENT) {
    const assetMovementOptions = asset_movementStatus.value
    const assetMovementStage = (
      assetMovementOptions.find((f) => f.key === props.approval.approvalAskOnStatusId) || {}
    ).stage
    return props.resource.movementType === 'asset_transfer' ? tc(assetMovementStage) : undefined
  }
  return undefined
})

const formatDateTime = (date) => {
  return new Date(date).toLocaleString()
}

const handleReRequestApproval = () => {
  if (!props.disabled) {
    emit('re-request-approval')
  }
}

onMounted(async () => {
  const data = await getApprovalStageInformationApi(props.approval.id, props.approval.activeStage, {
    ...([Constants.CHANGE, Constants.RELEASE].includes(props.moduleName) ? { archived: true } : {}),
  })
  loading.value = false
  currentStage.value = data
})
</script>
