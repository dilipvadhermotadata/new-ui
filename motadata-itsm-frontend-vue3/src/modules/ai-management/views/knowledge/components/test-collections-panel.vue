<template>
  <div class="p-4 test-collection-panel flex flex-col h-full">
    <!-- Header -->
    <div class="mb-4">
      <h5 class="mb-0 text-primary">{{ t('test_collections') }}</h5>
      <p class="text-md opacity-80 mb-0">
        {{ t('test_collection_description') }}
      </p>
    </div>

    <FlotoForm>
      <!-- Query Input: Enter triggers retrieve -->
      <div @keydown.enter.exact.prevent="handleRetrieve">
        <FlotoFormItem
          vid="test-collections-query"
          v-model="query"
          type="textarea"
          :rows="3"
          :placeholder="t('type_query_instruction_placeholder')"
        >
          <template #label>
            <span class="text-sm">
              {{ t('type_query_instruction') }}
            </span>
          </template>
        </FlotoFormItem>
      </div>

      <!-- Settings Row -->
      <div class="flex gap-4">
        <!-- Top K Values -->
        <div class="flex-1">
          <FlotoFormItem
            vid="test-collections-topk"
            v-model="topK"
            type="number"
            :min="1"
            :max="10"
            :precision="0"
            class="w-full"
          >
            <template #label>
              <span class="text-sm">
                {{ t('top_k_values') }}
                <MTooltip class="ml-1">
                  <template #trigger>
                    <MIcon name="info-circle" class="text-primary" />
                  </template>
                  {{ t('top_k_values_info') }}
                </MTooltip>
              </span>
            </template>
          </FlotoFormItem>
        </div>
      </div>
      <template #submit><span></span></template>
    </FlotoForm>

    <!-- Scope Threshold -->
    <div class="mb-4">
      <AiThresholdSlider
        v-model="scopeThreshold"
        :label="t('scope_threshold')"
        :tooltip-hint="t('scope_threshold_hint')"
        :min="0"
        :max="1"
        :step="0.1"
      />
    </div>

    <!-- Action Buttons -->
    <div class="flex items-center justify-end gap-2 mb-4">
      <MButton variant="default" @click="handleReset">
        {{ t('reset') }}
      </MButton>
      <MButton variant="primary" :loading="loading" @click="handleRetrieve">
        {{ t('retrieve') }}
      </MButton>
    </div>

    <!-- Results Area -->
    <div
      v-if="searchResults.length === 0"
      class="flex flex-col items-center justify-center flex-1 border border-dashed border-neutral-lighter rounded-lg"
    >
      <MIcon name="search" size="xl" class="text-neutral-lighter mb-2" />
      <p class="text-neutral-light text-sm mb-0">
        {{ t('enter_query_to_test') }}
      </p>
    </div>

    <div v-else class="space-y-4 flex-1">
      <MCollapse
        :bordered="false"
        class="bg-neutral-lightest collapse-menu grey-header tc-results-collapse"
        accordion
      >
        <MCollapsePanel v-for="(group, groupIndex) in searchResults" :key="groupIndex" class="mb-3">
          <template #header>
            <div class="flex items-center justify-between w-full pr-2">
              <div class="flex items-center gap-3 overflow-hidden min-w-0 flex-1">
                <MIcon
                  v-if="!group.isKnowledge"
                  :name="group.sourceType === 'website' ? 'globe' : 'conversation-note'"
                  class="text-primary shrink-0"
                />
                <div class="flex flex-col overflow-hidden min-w-0 flex-1">
                  <div class="flex items-center gap-2 min-w-0 overflow-hidden">
                    <span
                      v-if="group.isKnowledge"
                      class="resource-name-pill !mr-0 flex-shrink-0 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <MIcon name="knowledge-article" size="xs" />
                      {{ group.label }}
                    </span>
                    <div class="min-w-0 flex-1 overflow-hidden">
                      <MTooltip placement="top">
                        <template #trigger>
                          <span class="text-sm font-semibold truncate block cursor-default">
                            {{
                              group.isKnowledge
                                ? group.subject || group.label
                                : ['knowledge_base', 'other'].includes(group.label)
                                  ? t(group.label)
                                  : group.label
                            }}
                          </span>
                        </template>
                        {{
                          group.isKnowledge
                            ? group.subject || group.label
                            : ['knowledge_base', 'other'].includes(group.label)
                              ? t(group.label)
                              : group.label
                        }}
                      </MTooltip>
                    </div>
                  </div>
                  <span
                    v-if="!group.isKnowledge"
                    class="text-[10px] text-neutral-light tracking-wider"
                  >
                    {{ t(group.sourceType) || t('unknown_source') }}
                  </span>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0 ml-2">
                <MTag
                  :closable="false"
                  variant="success"
                  class="!py-0.5 !px-2 whitespace-nowrap"
                  :title="t('score')"
                >
                  <span class="text-sm">{{ group.maxScore.toFixed(4) }}</span>
                </MTag>
              </div>
            </div>
          </template>

          <!-- Group Content: Direct list of chunks -->
          <div class="space-y-6">
            <div
              v-for="(item, itemIndex) in group.items"
              :key="itemIndex"
              class="border-b border-neutral-lighter last:border-0 pb-4 last:pb-0"
            >
              <!-- Chunk Body -->
              <div
                class="bg-neutral-lightest-fade rounded p-3 text-xs border border-neutral-lightest"
              >
                <div class="flex items-center justify-between mb-3">
                  <div class="flex items-center gap-2">
                    <MIcon name="chunk" class="text-neutral-light" />
                    <h6 class="mb-0 font-medium">{{ t('chunk') }} #{{ itemIndex + 1 }}</h6>
                    <MTag :closable="false" variant="default" class="!py-0">
                      {{
                        t('chunk_length_info', {
                          length: item.charCount || item.content?.length || 0,
                        })
                      }}
                    </MTag>
                  </div>
                </div>
                <p class="mb-0 whitespace-pre-wrap leading-relaxed text-sm">
                  {{ item.content }}
                </p>
              </div>
            </div>
          </div>
        </MCollapsePanel>
      </MCollapse>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AiThresholdSlider from '@/modules/ai-management/components/ai-threshold-slider.vue'
import { searchAiKnowledgeSetApi } from '@/modules/ai-management/ai-management-api'

defineOptions({
  name: 'TestCollectionsPanel',
})

const props = defineProps({
  datasetId: {
    type: [Number, String],
    required: true,
  },
})

const { t } = useI18n()

// State
const query = ref('')
// const numberOfChunks = ref(5);
const topK = ref(5)
const scopeThreshold = ref(0.6)
const loading = ref(false)
const searchResults = ref([])

// Methods
const handleReset = () => {
  query.value = ''
  topK.value = 5
  scopeThreshold.value = 0.6
  searchResults.value = []
}

const handleRetrieve = async () => {
  if (!query.value.trim()) {
    return
  }

  loading.value = true
  try {
    const payload = {
      query: query.value,
      datasetId: parseInt(props.datasetId, 10),
      topK: topK.value,
      vectorScore: scopeThreshold.value,
    }
    const response = await searchAiKnowledgeSetApi(props.datasetId, payload)
    searchResults.value = response || []
  } catch (error) {
    console.error('Failed to search knowledge set:', error)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* Ant's collapse header-text wrapper has flex:1 but min-width:auto, so it floors
   at the content's intrinsic width and pushes the score badge out of the panel.
   Allow it to shrink so the result label truncates responsively.
   Scoped under .tc-results-collapse so it only affects this panel's collapse. */
.tc-results-collapse :deep(.ant-collapse-header-text) {
  min-width: 0;
  overflow: hidden;
}
</style>
