<template>
  <div class="solution-popover-wrapper">
    <MPopover
      :open="isVisible"
      trigger=""
      placement="bottomLeft"
      overlay-class-name="picker-overlay solution-preview-popover"
      :get-popup-container="getPopupContainer"
      @open-change="handleOpenChange"
    >
      <template #trigger>
        <slot />
      </template>

      <template #content>
        <div class="solution-preview-container w-[600px] max-w-full p-1">
          <!-- Header -->
          <div class="solution-header flex items-center gap-3">
            <MIcon name="lucide-sparkles" class="text-xl text-white" />
            <div class="flex-1 min-w-0">
              <h4 class="text-base font-semibold mb-0">
                {{
                  solutionData?.solution
                    ? solutionData.title || t('solution_assistant')
                    : t('solution_assistant')
                }}
              </h4>
            </div>
          </div>

          <div class="solution-content mb-4 px-2">
            <div
              v-if="solutionData?.solution"
              class="text-sm text-[var(--page-text-color)] max-h-[300px] overflow-y-auto pr-2 solution-assist-content"
              v-html="formattedSolution"
            ></div>
            <div v-else class="text-sm text-[var(--neutral-regular)] text-center py-4">
              {{ t('problem_generating_solution') }}
            </div>
          </div>

          <!-- Source Citations -->
          <SourceCitations
            v-if="solutionData?.solution && solutionData?.sources?.length"
            :sources="solutionData.sources"
          />

          <!-- Actions -->
          <div
            class="flex items-center justify-end gap-2 mt-2 pt-3 border-t border-[var(--neutral-lighter)]"
          >
            <MButton variant="secondary" @click="$emit('regenerate')">
              <MIcon name="lucide-refresh-cw" class="mr-2" />
              {{ t('regenerate') }}
            </MButton>

            <div class="flex items-center gap-2">
              <MButton variant="default" @click="handleCancel">
                {{ t('cancel') }}
              </MButton>

              <MButton
                variant="primary"
                size="default"
                :disabled="!solutionData?.solution"
                @click="handleInsert"
              >
                <MIcon name="paper-send" size="sm" class="mr-1" />
                {{ t('insert') }}
              </MButton>
            </div>
          </div>
        </div>
      </template>
    </MPopover>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { renderMarkdownSimple } from '@/components/ai-chatbot/utils/markdown'
import SourceCitations from './SourceCitations.vue'

defineOptions({
  name: 'SolutionPreviewPopover',
})

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  solutionData: {
    type: Object,
    default: () => ({}),
  },
  getPopupContainer: {
    type: Function,
    default: undefined,
  },
})

const emit = defineEmits(['update:visible', 'insert', 'cancel', 'regenerate'])

const { t } = useI18n()

const isVisible = ref(props.visible)
const triggerRef = ref(null)

// Watch for prop changes
watch(
  () => props.visible,
  (newVal) => {
    isVisible.value = newVal
  },
  { immediate: true }
)

// Watch for internal changes
watch(isVisible, (newVal) => {})

/**
 * Handle popover visibility change from MPopover
 */
function handleOpenChange(open) {
  isVisible.value = open
  emit('update:visible', open)
}

/**
 * Get solution text for display (markdown rendered)
 */
const formattedSolution = computed(() => {
  return renderMarkdownSimple(props.solutionData?.solution || '')
})

/**
 * Handle insert button click
 */
function handleInsert() {
  if (!props.solutionData?.solution) return

  // Pass formatted HTML to editor to preserve styling
  emit('insert', formattedSolution.value)
  isVisible.value = false
}

/**
 * Handle cancel button click
 */
function handleCancel() {
  isVisible.value = false
  emit('cancel')
}
</script>
