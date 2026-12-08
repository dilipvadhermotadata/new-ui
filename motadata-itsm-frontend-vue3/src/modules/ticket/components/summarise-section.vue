<template>
  <div v-if="showSummarySection" id="summarise-section" class="mb-3">
    <MCollapse v-model:activeKey="activeKeys" :bordered="false" class="summarise-section-collapse">
      <template #expandIcon="{ isActive }">
        <MIcon name="chevron-right" size="sm" :rotate="isActive ? '90' : undefined" />
      </template>
      <MCollapsePanel key="summary">
        <template #header>
          <div class="flex items-center w-full">
            <AiGradientIcon name="ask-ai" class="summary-title-icon mr-2" />
            <span class="font-medium" style="color: var(--primary)">
              {{
                isRegenerating && summaryData.summary
                  ? t('regenerating_summary')
                  : isRegenerating && !summaryData.summary
                    ? t('generating_summary')
                    : summaryData.summary
                      ? t('ai_summary')
                      : isLoading
                        ? ''
                        : t('summary_with_ai')
              }}
            </span>
            <div
              v-if="summaryData.summary && !isEditing"
              class="flex items-center gap-1 ml-auto mr-2"
              @click.stop
            >
              <MTooltip v-if="isSummarizerEnabled && moduleName !== Constants.APPROVAL_STAGE">
                <template #trigger>
                  <MIcon
                    name="refresh"
                    size="sm"
                    class="summary-header-action"
                    @click="handleGenerate"
                  />
                </template>
                {{ t('regenerate_summary') }}
              </MTooltip>

              <MDropdown placement="bottomRight" v-if="moduleName !== Constants.APPROVAL_STAGE">
                <template #trigger>
                  <MIcon name="lucide-more-vertical" size="sm" class="summary-header-action" />
                </template>
                <template #menu>
                  <MMenu class="action-menu p-1-5" :selectable="false">
                    <MMenuItem @click="handleAddAsNote">
                      <div id="action-menu-child">
                        <MIcon name="clipboard" class="action-menu-icon" />
                        <span class="ml-1 action-menu-text">{{ t('add_as_note') }}</span>
                      </div>
                    </MMenuItem>
                    <MMenuItem @click="handleAddAsCollaborate">
                      <div id="action-menu-child">
                        <MIcon name="handshake" class="action-menu-icon" />
                        <span class="ml-1 action-menu-text">{{ t('add_as_collaborate') }}</span>
                      </div>
                    </MMenuItem>
                    <MMenuItem @click="handleReply">
                      <div id="action-menu-child">
                        <MIcon name="reply" class="action-menu-icon" />
                        <span class="ml-1 action-menu-text">{{ t('reply') }}</span>
                      </div>
                    </MMenuItem>
                    <MMenuItem @click="handleForward">
                      <div id="action-menu-child">
                        <MIcon name="lucide-forward" class="action-menu-icon" />
                        <span class="ml-1 action-menu-text">{{ t('forward') }}</span>
                      </div>
                    </MMenuItem>
                    <MMenuItem @click="handleEdit">
                      <div id="action-menu-child">
                        <MIcon name="lucide-square-pen" class="action-menu-icon" />
                        <span class="ml-1 action-menu-text">{{ t('edit') }}</span>
                      </div>
                    </MMenuItem>
                    <MMenuItem @click="triggerDeleteAction">
                      <div id="action-menu-child">
                        <MIcon name="lucide-trash-2" class="action-menu-icon" />
                        <span class="ml-1 action-menu-text">
                          {{ t('delete') }}
                        </span>
                      </div>
                      <FlotoConfirmModal
                        :open="showModal"
                        prevent-auto-close-on-confirm
                        :processing="processing"
                        @cancel="showModal = false"
                        @confirm="handleConfirmAction"
                      >
                        <template v-slot:icon>
                          <MIcon
                            name="lucide-trash-2"
                            class="w-full text-secondary-red"
                            size="2x"
                          />
                        </template>
                        <template v-slot:message>
                          {{ t('confirm_delete_summary') }}
                        </template>
                      </FlotoConfirmModal>
                    </MMenuItem>
                  </MMenu>
                </template>
              </MDropdown>
            </div>
          </div>
        </template>

        <FlotoContentLoader :loading="isRegenerating || isLoading" skeleton="ai">
          <!-- Content State -->
          <div v-if="summaryData" class="pt-3">
            <!-- Edit Mode -->
            <div class="px-4" v-if="isEditing">
              <FlotoForm @submit="handleSaveEdit">
                <FlotoFormItem
                  ref="editSummaryRef"
                  v-model="editedSummary"
                  type="textarea"
                  rules="required"
                  :auto-size="{ minRows: 4, maxRows: 8 }"
                  :placeholder="t('enter_summary')"
                  class="bg-transparent"
                />

                <template v-slot:submit>
                  <div class="flex justify-end w-full gap-x-2 mb-2">
                    <MButton variant="default" @click="handleCancelEdit">
                      {{ t('cancel') }}
                    </MButton>
                    <MButton type="submit" :loading="isSaving">
                      {{ t('save') }}
                    </MButton>
                  </div>
                </template>
              </FlotoForm>
            </div>

            <!-- background: linear-gradient( 265deg, rgba(61, 139, 208, 0.03) 49.27%,
          rgba(108, 229, 232, 0.03) 55.93%, rgba(28, 229, 177, 0.03) 59.45% ); -->
            <!-- View Mode -->
            <div v-else>
              <div class="summary-body px-4 min-h-[70px] !whitespace-break-spaces">
                {{ summaryData.summary }}
              </div>
              <div v-if="summaryTimeline" class="summary-provenance px-4 pt-3">
                {{ t(summaryTimeline?.latestField) }}
                <FlotoUserDrawer :user-id="summaryTimeline?.latestBy" :disabled="isPortalLogin" />
                {{ t('at_time', { time: formatDateTime(summaryTimeline?.latestDate) }) }}
              </div>
              <div
                v-if="summaryData.summary"
                class="flex items-center flex-wrap gap-2 px-4 pt-4 pb-4"
              >
                <div class="ai-gradient-border-btn ai-action-btn--lead">
                  <div
                    class="ai-gradient-btn-inner"
                    role="button"
                    tabindex="0"
                    @click="askAi(leadAction.prompt)"
                    @keydown.enter.space.prevent="askAi(leadAction.prompt)"
                  >
                    <AiGradientIcon name="ask-ai" />
                    {{ leadAction.label }}
                  </div>
                </div>
                <MButton
                  v-for="action in secondaryActions"
                  :key="action.key"
                  variant="default"
                  class="ai-action-btn"
                  @click="askAi(action.prompt)"
                >
                  <MIcon :name="action.icon" />
                  {{ action.label }}
                </MButton>
              </div>
            </div>
          </div>

          <!-- Empty State -->
          <div v-else class="px-4 py-6">
            <div class="flex flex-col items-center justify-center gap-2">
              <div class="empty-state-icon">
                <MIcon
                  name="ai-summarizer"
                  size="3x"
                  style="color: var(--ai-color-primary); opacity: 0.8"
                />
              </div>
              <div class="text-center">
                <div class="text-base font-medium mb-2" style="color: var(--ai-color-primary)">
                  {{ t('no_summary_available') }}
                </div>
              </div>
              <MButton
                v-if="isSummarizerEnabled"
                variant="primary"
                class="!flex items-center"
                size="default"
                @click="handleGenerate"
              >
                <MIcon name="tone-enhancer" />
                {{ t('generate_summary') }}
              </MButton>
            </div>
          </div>
        </FlotoContentLoader>
      </MCollapsePanel>
    </MCollapse>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getSummaryApi,
  runSummarizerApi,
  deleteSummaryApi,
  updateSummaryApi,
} from '@/modules/ai-management/ai-management-api'
import Bus from '@/utils/emitter'
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'
import { askAi } from '@/components/ai-chatbot'
import { updateApi } from '../ticket-api'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import { useAuthComputed } from '@/state/auth'
import Constants from '@/constants'
import { formatDateTime } from '@/utils/date'
import { usePreserveTextSpacingHtml } from '@/composables/usePreserveTextSpacingHtml'

defineOptions({
  name: 'SummariseSection',
})

const props = defineProps({
  defaultExpanded: {
    type: Boolean,
    default: false,
  },
  moduleName: {
    type: String,
    default: undefined,
  },
  id: {
    type: Number,
    default: undefined,
  },
})

const emit = defineEmits(['regenerate', 'generate', 'copy'])
const { textToHtml } = usePreserveTextSpacingHtml()

const { isEnabled: isSummarizerEnabled, hasAiLicense } = useAiTextIntelligenceComputed(
  Constants.AI_SUMMARIZER
)

const { isPortalLogin } = useAuthComputed()
const { t } = useI18n()

// State
const activeKeys = ref(props.defaultExpanded ? ['summary'] : [])

const isRegenerating = ref(false)
const isLoading = ref(false)
const isEditing = ref(false)
const editedSummary = ref('')
const isSaving = ref(false)
const editSummaryRef = ref(null)
const showModal = ref(false)
const processing = ref(false)
const summaryData = ref({ summary: '' })

const summaryTimeline = computed(() => {
  const data = summaryData.value

  if (!data) {
    return null
  }

  const fields = [
    { key: 'generated_by', date: data.generatedDate, by: data.generatedBy },
    { key: 'updated_by', date: data.updatedDate, by: data.updatedBy },
  ].filter((f) => !!f.date) // keep only those with valid dates

  if (!fields.length) {
    return null
  }

  const latest = fields.sort((a, b) => b.date - a.date)[0]

  return {
    latestField: latest.key,
    latestDate: latest.date,
    latestBy: latest.by,
  }
})

const leadAction = computed(() => ({
  label: t('investigate_with_ai'),
  prompt: t('investigate_with_ai_prompt'),
}))

const secondaryActions = computed(() => [
  {
    key: 'similar',
    icon: 'search',
    label: t('find_similar_requests'),
    prompt: t('find_similar_requests_prompt'),
  },
  {
    key: 'suggest_kb',
    icon: 'file-alt',
    label: t('suggest_kb'),
    prompt: t('suggest_kb_prompt'),
  },
])

const showSummarySection = computed(() => {
  if (!hasAiLicense.value || isPortalLogin.value) {
    return false
  }

  const isAllowedModule = [
    Constants.REQUEST,
    Constants.SERVICE_CATALOG,
    Constants.APPROVAL_STAGE,
    Constants.PROBLEM,
  ].includes(props.moduleName)

  return isAllowedModule && (summaryData.value.summary || isSummarizerEnabled.value)
})

const onShortcutToggle = () => {
  activeKeys.value = activeKeys.value.length ? [] : ['summary']
}
watch(
  showSummarySection,
  (shown) => {
    if (shown) Bus.on('detail_shortcut:toggle_ai_summary', onShortcutToggle)
    else Bus.off('detail_shortcut:toggle_ai_summary', onShortcutToggle)
  },
  { immediate: true }
)
onBeforeUnmount(() => Bus.off('detail_shortcut:toggle_ai_summary', onShortcutToggle))

const handleGenerate = async () => {
  if (!props.moduleName || !props.id) return

  isRegenerating.value = true

  try {
    const result = await runSummarizerApi(props.moduleName, props.id)

    if (result?.summary) {
      summaryData.value = result
    } else {
      activeKeys.value = []
    }
  } catch (error) {
    // ignore
  } finally {
    isRegenerating.value = false
  }
}

const fetchSummary = async () => {
  if (isPortalLogin.value || !props.moduleName || !props.id) return

  isLoading.value = true
  try {
    const moduleName =
      props.moduleName === Constants.APPROVAL_STAGE ? Constants.REQUEST : props.moduleName
    const result = await getSummaryApi(moduleName, props.id)
    if (result?.summary) {
      summaryData.value = result
    }
  } catch (error) {
    // ignore
  } finally {
    isLoading.value = false
  }
}

watch(activeKeys, (newKeys) => {
  if (newKeys?.includes('summary') && !summaryData.value.summary) {
    handleGenerate()
  }
})

onMounted(() => {
  hasAiLicense.value && fetchSummary()
})

const addToConversation = (conversationType) => {
  if (!summaryData.value.summary) return

  Bus.emit(`app:conversation:${conversationType}:content`, {
    text: textToHtml(summaryData.value.summary),
  })

  Bus.emit('conversation', null, null, null, conversationType)
}

const handleAddAsNote = () => addToConversation('note')
const handleAddAsCollaborate = () => addToConversation('collaborate')
const handleReply = () => addToConversation('technician_to_requester')
const handleForward = () => addToConversation('forward_notification')

const handleEdit = () => {
  // The edit form lives in the panel body; the header menu stays usable while collapsed.
  activeKeys.value = ['summary']
  isEditing.value = true
  editedSummary.value = summaryData.value.summary || ''

  nextTick(() => {
    setTimeout(() => {
      if (editSummaryRef.value?.focus) {
        editSummaryRef.value.focus()

        setTimeout(() => {
          const textarea = document.querySelector('[ref="editSummaryRef"] textarea')
          if (textarea?.setSelectionRange) {
            const length = textarea.value.length
            textarea.setSelectionRange(length, length)
          }
        }, 50)
      }
    }, 100)
  })
}

const handleCancelEdit = () => {
  isEditing.value = false
  editedSummary.value = ''
}

const handleSaveEdit = async () => {
  if (!editedSummary.value?.trim()) return

  isSaving.value = true

  try {
    await updateSummaryApi(props.moduleName, props.id, editedSummary.value)
    await fetchSummary()
    isEditing.value = false
  } catch (error) {
    // Error handling
  } finally {
    isSaving.value = false
  }
}

const triggerDeleteAction = () => {
  showModal.value = true
}

const handleConfirmAction = async () => {
  processing.value = true

  try {
    await deleteSummaryApi(props.moduleName, props.id)
    activeKeys.value = []
    setTimeout(() => {
      summaryData.value = { summary: '' }
      showModal.value = false
    })
  } catch (error) {
    // Error handling
  } finally {
    processing.value = false
    showModal.value = false
  }
}
</script>

<style lang="less">
#summarise-section .summarise-section-collapse {
  .ant-collapse-item {
    position: relative;
    border-radius: 10px;
    border: 1px solid var(--ai-summary-border);
    background:
      linear-gradient(
        90deg,
        rgba(76, 177, 254, 0.03) 0%,
        rgba(115, 30, 251, 0.03) 24.52%,
        rgba(249, 17, 227, 0.03) 100%
      ),
      var(--page-background-color);

    .ant-collapse-header {
      padding: 12px 16px !important;
      align-items: center;
      position: relative;
      z-index: 1;

      .ant-collapse-expand-icon {
        order: 2;
        margin-left: auto;
        color: var(--secondary-text-color) !important;
      }

      .ant-collapse-header-text {
        order: 1;
        flex: 1;
      }

      .summary-title-icon {
        width: 18px;
        height: 18px;
      }
    }

    .ant-collapse-content {
      border-top: none;
      position: relative;
      z-index: 1;
    }

    .ant-collapse-content-box {
      padding: 0;
    }
  }

  .summary-body {
    font-size: var(--text-body);
    color: var(--page-text-color);
  }
}

.summary-provenance {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-caption);
  line-height: 16px;
  color: var(--ai-summary-caption);

  a,
  .user-name {
    font-size: var(--text-caption);
  }
}

.summary-header-action {
  box-sizing: content-box;
  width: 14px !important;
  height: 14px !important;
  padding: 4px;
  border-radius: 4px;
  color: var(--secondary-text-color);
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: var(--neutral-lightest);
  }
}
</style>
