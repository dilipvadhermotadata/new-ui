<template>
  <MModal
    :visible="visible"
    :title="modalTitle"
    @cancel="handleCancel"
    width="600px"
    closable
    centered
    maskClosable
    overlayClassName="collapse-modal"
  >
    <template #title>
      <div class="flex flex-col">
        <h5 class="mb-0 font-medium">{{ modalTitle }}</h5>
        <p class="text-neutral-light font-normal text-sm mb-0">
          {{ t(modalDescription) }}
        </p>
      </div>
    </template>
    <div class="flex flex-col">
      <div class="flex-1 overflow-hidden p-1">
        <keep-alive>
          <component
            :is="activeComponent"
            ref="componentRef"
            :key="currentStep"
            v-bind="componentProps"
            @update:modelValue="handleUpdateData"
            @update:selection="handleUpdateSelection"
            @continue="nextStep"
            @reset="handleReset"
          />
        </keep-alive>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-3">
        <template v-if="currentStep === 1">
          <!-- <MButton @click="handleReset">{{ t("reset") }}</MButton> -->
          <MButton type="primary" :loading="staging" @click="nextStep">
            {{ t('continue') }}
          </MButton>
        </template>
        <template v-else-if="currentStep === 2">
          <MButton type="primary" @click="handleUpload" :disabled="selectedPages.length === 0">
            {{ t('upload_pages_count', { count: selectedPages.length }) }}
          </MButton>
        </template>
      </div>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Step1Config from './Step1Config.vue'
import Step3Index from './Step3Index.vue'
import {
  addAiKnowledgeSourceApi,
  crawlStagedApi,
  processStagedPagesApi,
  createAiKnowledgeScheduleApi,
} from '@/modules/ai-management/ai-management-api'
import { useRagCrawling } from './useRagCrawling'
import { tranformFlotoScheduleForServer } from '@/data/report'
import { transformAddAiKnowledgeSourceForServer } from '@/data/ai-management'

const props = defineProps({
  visible: Boolean,
  aiKnowledgeSetId: [String, Number],
  aiKnowledgeSourceId: [String, Number], // alias for documentId
  url: String,
  initialStep: {
    type: Number,
    default: 1,
  },
  hideStatistics: Boolean,
})
const emit = defineEmits(['update:visible', 'finish', 'staged'])

const { t } = useI18n()
const currentStep = ref(props.initialStep)

// Shared crawling state
const {
  ragPages,
  crawledData,
  currentDocumentId,
  isCrawling,
  startListening,
  resetState,
  loadPages,
} = useRagCrawling(props.aiKnowledgeSourceId)

// Watch for initialStep changes when modal becomes visible
watch(
  () => props.visible,
  (val) => {
    if (val) {
      currentStep.value = props.initialStep
      if (props.url) {
        formData.value.url = props.url
      }
      // If opened in preview mode, ensure we are listening
      if (currentStep.value === 2) {
        if (props.aiKnowledgeSourceId) {
          currentDocumentId.value = props.aiKnowledgeSourceId
        }

        if (props.hideStatistics) {
          loadPages(currentDocumentId.value)
        } else {
          startListening(currentDocumentId.value)
        }
      }
    }
  }
)

onUnmounted(() => {
  // The composable should handle its own unmount cleanup
})

const componentRef = ref(null)
const formData = ref({
  url: '',
  schedulerEnabled: false,
  depth: 2,
  maxUrls: 10,
  workers: 10,
  delay: 200,
  chunkSize: 1028,
  chunkOverlap: 128,
  sitemapDiscovery: true,
  javascriptRendering: true,
  useSitemap: false,
  deepCrawl: false,
})
const selectedPages = ref([])

const staging = ref(false)
const stepConfig = computed(() => {
  switch (currentStep.value) {
    case 1:
      return {
        title: t('website_crawling'),
        description: t('provide_website_url_desc'),
        component: Step1Config,
      }

    case 2:
      return {
        title: t('select_pages_to_index'),
        description: t('select_pages_desc'),
        component: Step3Index,
      }

    default:
      return {
        title: t('website_crawling'),
        description: t('provide_website_url_desc'),
        component: Step1Config,
      }
  }
})

const modalTitle = computed(() => stepConfig.value.title)
const modalDescription = computed(() => stepConfig.value.description)
const activeComponent = computed(() => stepConfig.value.component)

const componentProps = computed(() => {
  switch (currentStep.value) {
    case 1:
      return {
        modelValue: formData.value,
        loading: staging.value,
        aiKnowledgeSourceId: props.aiKnowledgeSourceId,
      }
    case 2:
      return {
        crawledData: crawledData.value,
        pages: ragPages.value,
        loading: isCrawling.value,
        hideStatistics: props.hideStatistics,
      }
    default:
      return {}
  }
})

const handleUpdateData = (val) => {
  formData.value = { ...formData.value, ...val }
}

const handleUpdateSelection = (val) => {
  selectedPages.value = val
}

const nextStep = async () => {
  if (componentRef.value?.validate) {
    const isValid = await componentRef.value.validate()
    if (!isValid) return
  }

  if (currentStep.value === 1) {
    staging.value = true
    try {
      const requestData = {
        aiKnowledgeSetId: props.aiKnowledgeSetId,
        aiKnowledgeSource: 'website',
        formData: formData.value,
      }

      const response = await addAiKnowledgeSourceApi(requestData)
      const documentId = response.id

      // Sync document ID to the composable
      currentDocumentId.value = documentId

      // Create scheduler if enabled and schedule data exists
      if (formData.value.schedulerEnabled && formData.value.schedule) {
        try {
          const schedulePayload = {
            flotoSchedule: tranformFlotoScheduleForServer(formData.value.schedule),
          }
          await createAiKnowledgeScheduleApi(documentId, schedulePayload)
        } catch (scheduleError) {
          console.error('Failed to create schedule:', scheduleError)
          // Continue with crawling even if schedule creation fails
        }
      }

      // After success call crawl-staged with empty body (config is already saved)
      await crawlStagedApi(documentId, {})
      resetState(documentId)
      startListening(documentId)

      // When user clicks continue, after successful staging, close modal and show preview in accordion
      emit('staged', {
        ...transformAddAiKnowledgeSourceForServer(requestData),
        id: documentId,
      })
      handleCancel()
    } catch (error) {
      console.error('Failed to stage website crawling:', error)
    } finally {
      staging.value = false
    }
  } else if (currentStep.value < 2) {
    currentStep.value++
  }
}

const prevStep = () => {
  if (currentStep.value > 1) currentStep.value--
}

const handleReset = () => {
  formData.value = {
    url: '',
    schedulerEnabled: false,
    depth: 2,
    maxUrls: 10,
    workers: 10,
    delay: 200,
    chunkSize: 1028,
    chunkOverlap: 128,
    sitemapDiscovery: true,
    javascriptRendering: true,
    useSitemap: false,
    deepCrawl: false,
  }
}

const handleCancel = () => {
  emit('update:visible', false)
  setTimeout(() => {
    currentStep.value = 1
    handleReset()
    selectedPages.value = []
  }, 300)
}

const handleUpload = async () => {
  try {
    const documentId = currentDocumentId.value

    if (documentId) {
      // Send selectedPages directly as an array of URLs
      await processStagedPagesApi(documentId, selectedPages.value)
    }

    emit('finish', {
      config: formData.value,
      pages: selectedPages.value,
      sourceId: currentDocumentId.value,
    })
    handleCancel()
  } catch (error) {
    console.error('Failed to process staged pages:', error)
  }
}
</script>
