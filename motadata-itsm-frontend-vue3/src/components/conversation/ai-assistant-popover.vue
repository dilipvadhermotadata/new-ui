<template>
  <!-- Merged AI Assist menu: reply generation (conditional) + refine actions -->
  <MDropdown
    v-if="props.type === 'response_generator'"
    placement="topLeft"
    :get-popup-container="props.getPopupContainer"
  >
    <template #trigger>
      <MTooltip>
        <template #trigger>
          <div
            class="ai-assist-trigger relative inline-flex w-fit h-fit items-center justify-center px-3 py-1.5 transition-all duration-300"
            :class="{ 'cursor-wait opacity-80': isLoading }"
          >
            <div class="flex items-center gap-x-2 cursor-pointer">
              <AiGradientIcon
                class="text-base"
                :name="iconName"
                role="button"
                :aria-label="t('ai_assist')"
              />
              <span class="text-sm font-medium">{{ t('ai_assist') }}</span>
              <MIcon name="chevron-down" size="xs" />
            </div>
          </div>
        </template>
        {{ isLoading ? t('generating') : t('ai_assist') }}
      </MTooltip>
    </template>
    <template #menu>
      <MMenu class="action-menu ai-assist-menu p-1-5" :selectable="false">
        <template v-if="canGenerateSolution">
          <div class="ai-assist-section-label">{{ t('generate_a_solution') }}</div>
          <MMenuItem key="solutions-assistant" @click="handleDirectGenerate">
            <div id="action-menu-child">
              <MIcon name="check-circle" size="1x" fixed-width class="action-menu-icon" />
              <span class="action-menu-text">{{ t('solutions_assistant') }}</span>
            </div>
          </MMenuItem>
          <MDivider class="!my-1" />
        </template>

        <template v-if="canGenerateReply">
          <div class="ai-assist-section-label">{{ t('generate_a_reply') }}</div>
          <MMenuItem
            v-for="option in toneOptions"
            :key="option.id"
            @click="handleToneSelect(option.id)"
          >
            <div id="action-menu-child">
              <MIcon :name="option.icon" size="1x" fixed-width class="action-menu-icon" />
              <span class="action-menu-text">{{ option.name }}</span>
            </div>
          </MMenuItem>
          <MDivider class="!my-1" />
        </template>

        <div class="ai-assist-section-label">{{ t('refine') }}</div>
        <MMenuItem
          v-for="action in refineActions"
          :key="action.id"
          @click="handleRefine(action.id)"
        >
          <div id="action-menu-child">
            <MIcon :name="action.icon" size="1x" fixed-width class="action-menu-icon" />
            <span class="action-menu-text">{{ action.name }}</span>
          </div>
        </MMenuItem>

        <MSubMenu key="change-tone" popup-class-name="ai-assist-menu">
          <template #title>
            <div id="action-menu-child">
              <MIcon name="tone-enhancer" size="1x" fixed-width class="action-menu-icon" />
              <span class="action-menu-text">{{ t('change_tone') }}</span>
            </div>
          </template>
          <MMenuItem v-for="tone in toneActions" :key="tone.id" @click="handleRefine(tone.id)">
            <div id="action-menu-child">
              <MIcon :name="tone.icon" size="1x" fixed-width class="action-menu-icon" />
              <span class="action-menu-text">{{ tone.name }}</span>
            </div>
          </MMenuItem>
        </MSubMenu>
      </MMenu>
    </template>
  </MDropdown>

  <!-- For solution_assistant: Direct click with preview popover -->
  <SolutionPreviewPopover
    v-if="
      (props.type === 'solution_assistant' || (canGenerateSolution && showSolutionPreview)) &&
      !isLoading
    "
    v-model:visible="showSolutionPreview"
    :solution-data="solutionResponse"
    :get-popup-container="props.getPopupContainer"
    @insert="handleInsertSolution"
    @cancel="handleCancelSolution"
    @regenerate="handleDirectGenerate"
  >
    <MTooltip>
      <template #trigger>
        <div
          class="relative inline-flex w-fit h-fit items-center justify-center rounded-sm bg-transparent p-1.5 transition-all duration-300 hover:bg-[var(--neutral-lightest)]"
          :class="{ 'cursor-wait opacity-80': isLoading }"
          @click="handleDirectGenerate"
        >
          <div
            class="ai-trigger-glow absolute -top-0.5 -left-0.5 -right-0.5 -bottom-0.5 rounded-full bg-[var(--ai-color-primary)] opacity-0 blur-[8px] transition-opacity duration-300 -z-[1]"
          ></div>
          <AiGradientIcon
            v-if="!isLoading"
            :name="iconName"
            class="relative z-[1] text-2xl"
            role="button"
            :aria-label="tooltipText"
          />
          <MIcon
            v-else
            name="spinner"
            class="relative z-[1] text-white animate-spin"
            role="status"
          />
        </div>
      </template>
      {{ isLoading ? t('generating') : tooltipText }}
    </MTooltip>
  </SolutionPreviewPopover>

  <!-- Fallback for other types -->
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  runResponseGeneratorApi,
  runSolutionAssistantApi,
} from '@/modules/ai-management/ai-management-api'
import AiGradientIcon from '../ai/ai-gradient-icon.vue'
import SolutionPreviewPopover from './SolutionPreviewPopover.vue'

defineOptions({
  name: 'AiAssistantPopover',
})

const props = defineProps({
  type: {
    type: String,
    required: true,
    validator: (value) => ['response_generator', 'solution_assistant'].includes(value),
  },
  // Generation (reply/solution) needs these; Refine does not. The editor mounts
  // this menu everywhere, so requiring them would warn on every editor.
  moduleName: {
    type: String,
    default: undefined,
  },
  resourceId: {
    type: [String, Number],
    default: undefined,
  },
  conversationType: {
    type: String,
    default: undefined,
  },
  getPopupContainer: {
    type: Function,
    default: undefined,
  },
  // Reply generation is separately gated; refine is not.
  canGenerateReply: {
    type: Boolean,
    default: false,
  },
  // Solution generation replaces the reply section on resolution-type surfaces.
  canGenerateSolution: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['insert', 'loading-change', 'refine'])

const { t } = useI18n()

// State
const isLoading = ref(false)
const canCallGeneration = computed(
  () => Boolean(props.moduleName) && props.resourceId !== undefined && props.resourceId !== null
)
const selectedTone = ref(null)
const solutionResponse = ref(null)
const showSolutionPreview = ref(false)

// Tone options for response generator
const toneOptions = computed(() => [
  { id: 'acknowledge', name: t('acknowledge'), icon: 'check-circle' },
  {
    id: 'request_additional_details',
    name: t('request_additional_details'),
    icon: 'lucide-file-text',
  },
  { id: 'follow_up', name: t('follow_up'), icon: 'lucide-mail' },
  {
    id: 'request_closure_confirmation',
    name: t('request_closure_confirmation'),
    icon: 'times-circle',
  },
])

// Reply generation is licence/config gated; refine is always available, so the
// menu keeps its second section even when this whole group is hidden.
const canGenerateReply = computed(() => props.canGenerateReply)

// Same action ids the editor's own AI menu uses (createAiMenuConfig).
const refineActions = computed(() => [
  { id: 'rephrase', name: t('rephrase'), icon: 'lucide-refresh-cw' },
  { id: 'expand', name: t('expand'), icon: 'lucide-maximize2' },
  { id: 'shrink', name: t('shrink'), icon: 'collapse' },
])

// Icon names must exist in the MIcon registry (src/assets/icons/*.js) — an
// unregistered name renders blank rather than erroring.
const toneActions = computed(() => [
  { id: 'professional', name: t('professional'), icon: 'clipboard' },
  { id: 'empathetic', name: t('empathetic'), icon: 'handshake' },
  { id: 'concise', name: t('concise'), icon: 'align-left' },
  { id: 'formal', name: t('formal'), icon: 'file-signature' },
  { id: 'friendly', name: t('friendly'), icon: 'thumbs-up' },
])

const handleRefine = (action) => {
  emit('refine', action)
}

// Computed
// Sparkle, not the chat-bubble glyph: AI Assist is the same capability the app
// header offers, and the two now read as one feature.
const iconName = computed(() => (props.type === 'response_generator' ? 'ask-ai' : 'ai-solution'))

const tooltipText = computed(() =>
  props.type === 'response_generator' ? t('ai_response_generator') : t('ai_solution_assistant')
)

// Methods
const handleToneSelect = async (tone) => {
  if (!tone || !canCallGeneration.value) return

  isLoading.value = true
  emit('loading-change', true)

  try {
    const result = await runResponseGeneratorApi(
      props.moduleName,
      props.resourceId,
      props.conversationType,
      tone
    )

    if (result) {
      emit('insert', result)
    }
  } catch (error) {
    console.error('Error generating response with tone:', error)
  } finally {
    isLoading.value = false
    emit('loading-change', false)
    selectedTone.value = null // Reset after API call
  }
}

const handleDirectGenerate = async () => {
  if (isLoading.value || !canCallGeneration.value) return

  isLoading.value = true
  emit('loading-change', true)

  try {
    const result = await runSolutionAssistantApi(props.moduleName, props.resourceId)

    // Handle new API format (object with title, solution, sources)
    if (result && typeof result === 'object') {
      // Store the full response and show preview popover (even if hasSolution is false)
      solutionResponse.value = result
      showSolutionPreview.value = true
    }
    // Handle old API format (plain string) - for backward compatibility
    else if (result && typeof result === 'string') {
      // Directly emit the string without preview
      emit('insert', result)
    }
  } catch (error) {
    console.error('Error generating solution:', error)
  } finally {
    isLoading.value = false
    emit('loading-change', false)
  }
}

const handleInsertSolution = (content) => {
  const textToInsert = content || solutionResponse.value?.solution

  if (textToInsert) {
    emit('insert', textToInsert)
    showSolutionPreview.value = false
    solutionResponse.value = null
  }
}

const handleCancelSolution = () => {
  showSolutionPreview.value = false
  solutionResponse.value = null
}

defineExpose({ runReply: (tone) => handleToneSelect(tone) })
</script>

<style scoped>
.ai-assist-section-label {
  padding: 8px 14px 4px;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--secondary-text-color);
}

/* .ai-assist-trigger lives in design/ai-chatbot.less so it can share the
   .ai-gradient-tint() mixin with the other AI pills. */
</style>

<style lang="less">
/* Unscoped: the menu is teleported out of this component's tree, so scoped
   attributes do not reach it. */
.ai-assist-menu {
  .action-menu-text {
    font-size: var(--text-body);
  }

  .action-menu-icon {
    font-size: var(--text-base);
    color: var(--page-text-color);
  }

  #action-menu-child {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}
</style>
