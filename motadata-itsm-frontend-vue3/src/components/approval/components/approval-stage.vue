<template>
  <FlotoContentLoader :loading="loading" skeleton="audit">
    <MRow>
      <MCol v-if="showSubject" :size="12" class="mt-1 mb-0">
        <MRow :gutter="0" class="px-2 pt-3 pb-2 rounded flex min-w-0 flex-no-wrap">
          <MCol auto-size style="min-width: 60px; flex: none">
            <h6 class="text-ellipsis">{{ t('level_stage', { stage: stage }) }}:</h6>
          </MCol>
          <MCol class="min-w-0 flex">
            <h6 class="text-ellipsis">
              {{ currentStage.subject }}
            </h6>
          </MCol>
          <MCol auto-size class="flex items-center justify-end">
            <StatusIcon v-if="currentStage.status" :status="currentStage.status" />
            <MTag class="cursor-default" :closable="false" :style="currentTypeStyle">
              {{ t(currentStage.approvalType) }}
            </MTag>
            <MButton
              v-if="currentStage.id && !disabled"
              variant="neutral-lighter"
              class="flex! h-8! w-8! min-w-0! items-center! justify-center! p-0! leading-none!"
              @click="showCommentDrawer = true"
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
              <template v-if="currentStage.subject" #subtitle>
                {{ currentStage.subject }}
              </template>
              <div v-if="currentStage.id && !disabled" class="flex h-full min-h-0 flex-col">
                <div
                  v-if="currentStage.description"
                  class="p-2 bordered border-neutral-lighter rounded mb-2 shrink-0"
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
                <!-- Same thread the new detail page's Work tab renders;
                     `compact` drops the audience tabs and type filter a
                     single-type thread has nothing to do with. -->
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
          </MCol>
        </MRow>
      </MCol>
      <MCol v-if="currentStage?.id" :size="12">
        <ApproverList
          :stage="currentStage"
          :disabled="disabled"
          :module-name="moduleName"
          :approval-settings="approvalSettings"
          v-bind="$attrs"
          @refresh-page="$emit('refresh-page')"
          @approver-action-taken="handleApprovalActionTaken"
        />
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getApprovalStageInformationApi } from '../approval-api'
import StatusIcon from './approval-status-icon.vue'
import ApproverList from './approver-list.vue'
import ConversationContainerV2 from '@/components/conversation/v2/conversation-container-v2.vue'
import { usePreferenceComputed } from '@/state/preference'
import { getTagStyleFromColor, colors } from '@/utils/color'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ApprovalStage',
})

const { t } = useI18n()

const props = defineProps({
  approvalId: { type: Number, required: true },
  stage: { type: Number, required: true },
  showSubject: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  disabledConversation: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  approvalSettings: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['refresh', 'refresh-page'])

const loading = ref(true)
const currentStage = ref({})
const showCommentDrawer = ref(false)
const preference = usePreferenceComputed()

const color = computed(() => {
  switch (currentStage.value.status) {
    case 'pending':
      return colors.orange
    case 'approved':
      return colors.success
    default:
      return colors['neutral-light']
  }
})

const colorType = computed(() => {
  switch (currentStage.value.approvalType) {
    case 'majority':
      return colors.success
    default:
      return colors['neutral-light']
  }
})

const currentStyle = computed(() => {
  return getTagStyleFromColor(color.value, preference.theme) || {}
})

const currentTypeStyle = computed(() => {
  return getTagStyleFromColor(colorType.value, preference.theme) || {}
})

const fetchStageInformation = async () => {
  const options = [constants.CHANGE, constants.RELEASE].includes(props.moduleName)
    ? { archived: true }
    : {}
  const data = await getApprovalStageInformationApi(props.approvalId, props.stage, options)
  loading.value = false
  currentStage.value = data
}

const handleApprovalActionTaken = async () => {
  const options = [constants.CHANGE, constants.RELEASE].includes(props.moduleName)
    ? { archived: true }
    : {}
  const data = await getApprovalStageInformationApi(props.approvalId, props.stage, options)
  if (data.status !== currentStage.value.status) {
    emit('refresh')
    currentStage.value = data
  }
}

onMounted(fetchStageInformation)
</script>
