<template>
  <AdminPage :remove-scroll="true">
    <div class="px-6 pt-2 pb-6">
      <FlotoContentLoader :loading="loading" skeleton="card">
        <!-- Features Grid -->
        <div class="grid grid-cols-6 lg:grid-cols-9 gap-6">
          <div
            v-for="feature in features"
            :key="feature.key"
            class="p-6 col-span-3 rounded-xl border border-solid bg-[var(--page-background-color)] border-[var(--border-color)] shadow-[var(--shadow-feature-card)] hover:shadow-[var(--shadow-feature-card-hover)] transition-all duration-200"
          >
            <!-- Header: icon left, switch right -->
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center">
                <div
                  class="w-8 h-8 rounded-lg flex items-center justify-center mr-3 border border-[var(--border-color)] transition-colors duration-200"
                  :class="feature.iconClass"
                >
                  <MIcon :name="feature.icon" class="text-base" />
                </div>
              </div>
              <MSwitch
                :checked="feature.enabled"
                :disabled="feature.loading"
                class="ml-2 scale-90"
                @change="handleToggleFeature(feature, $event)"
              />
            </div>
            <!-- Title -->
            <h6 class="mb-2 font-semibold !text-base text-[var(--text-color-common-primery)]">
              {{ feature.title }}
            </h6>

            <!-- Description -->
            <p class="mb-0 !text-[15px] leading-relaxed text-[var(--text-color-common-secondary)]">
              {{ feature.description }}
            </p>
          </div>
        </div>
      </FlotoContentLoader>
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'

import {
  useAiTextIntelligenceComputed,
  useAiTextIntelligenceMethods,
} from '@/state/ai-text-intelligence'
import {
  getSimilarityConfigApi,
  updateSimilarityConfigApi,
} from '@/modules/ai-management/ai-management-api'
import Constants from '@/constants'

defineOptions({
  name: 'TextIntelligence',
})

// Composables
const { tc } = useI18n()

// Reactive data
const loading = ref(true)

// AI Text Intelligence helpers (computed + methods)
const { fetchAllAiConfigs, updateAiConfig } = useAiTextIntelligenceMethods()

// Per-feature computed refs (reactive) - now returns computed refs, not functions
const similarityC = useAiTextIntelligenceComputed(Constants.AI_SIMILARITY)
const sentimentC = useAiTextIntelligenceComputed(Constants.AI_SENTIMENT_ANALYSIS)
const toneC = useAiTextIntelligenceComputed(Constants.AI_TONE_ENHANCER)
const summarizerC = useAiTextIntelligenceComputed(Constants.AI_SUMMARIZER)
const responseC = useAiTextIntelligenceComputed(Constants.AI_RESPONSE_GENERATOR)
const solutionC = useAiTextIntelligenceComputed(Constants.AI_SOLUTION_ASSISTANT)

// Computed
const features = computed(() => {
  // Don't compute features until data is loaded
  if (loading.value) return []

  return [
    {
      key: Constants.AI_SIMILARITY,
      title: tc('enable_similarity'),
      description: tc('enable_similarity_helper'),
      enabled: similarityC.isEnabled.value,
      loading: similarityC.isLoading.value,
      icon: 'knowledge-tools',
      iconClass: 'text-[#10B981] bg-[rgba(16,185,129,0.12)]',
    },
    {
      key: Constants.AI_SENTIMENT_ANALYSIS,
      title: tc('sentiment_analysis'),
      description: tc('sentiment_analysis_description'),
      enabled: sentimentC.isEnabled.value,
      loading: sentimentC.isLoading.value,
      icon: 'sentiment-analysis',
      iconClass: 'text-[#155DFC] bg-[rgba(21,93,252,0.12)]',
    },
    {
      key: Constants.AI_SOLUTION_ASSISTANT,
      title: tc('ai_solution_assistant'),
      description: tc('ai_solution_assistant_description'),
      enabled: solutionC.isEnabled.value,
      loading: solutionC.isLoading.value,
      icon: 'ai-solution',
      iconClass: 'text-[#00A63E] bg-[rgba(0,166,62,0.12)]',
    },
    {
      key: Constants.AI_TONE_ENHANCER,
      title: tc('ai_tone_enhancer'),
      description: tc('ai_tone_enhancer_description'),
      enabled: toneC.isEnabled.value,
      loading: toneC.isLoading.value,
      icon: 'tone-enhancer',
      iconClass: 'text-[#9810FA] bg-[rgba(152,16,250,0.12)]',
    },
    {
      key: Constants.AI_SUMMARIZER,
      title: tc('ai_summarizer'),
      description: tc('ai_summarizer_description'),
      enabled: summarizerC.isEnabled.value,
      loading: summarizerC.isLoading.value,
      icon: 'ai-summarizer',
      iconClass: 'text-[#4F39F6] bg-[rgba(79,57,246,0.12)]',
    },
    {
      key: Constants.AI_RESPONSE_GENERATOR,
      title: tc('ai_response_generator'),
      description: tc('ai_response_generator_description'),
      enabled: responseC.isEnabled.value,
      loading: responseC.isLoading.value,
      icon: 'response-generator',
      iconClass: 'text-[#F54A00] bg-[rgba(245,74,0,0.12)]',
    },
  ]
})

// Methods
const loadAllConfigurations = async () => {
  try {
    await fetchAllAiConfigs()
  } catch (error) {
    // silently ignore to keep console clean
  } finally {
    loading.value = false
  }
}

const handleToggleFeature = async (feature, enabled) => {
  try {
    await updateAiConfig(feature.key, { enabled })
  } catch (error) {
    // silently ignore to keep console clean
  }
}

// Lifecycle
onMounted(() => {
  loadAllConfigurations()
})
</script>
