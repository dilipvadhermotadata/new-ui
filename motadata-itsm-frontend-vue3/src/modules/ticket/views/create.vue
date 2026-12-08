<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div class="flex-shrink-0">
        <MRow :gutter="0">
          <MCol :size="12">
            <FlotoPageHeader
              :back-link="
                modulesStore.getModuleRoute('ticket', undefined, {
                  params: { ticketType: route.params.ticketType },
                })
              "
              use-divider
              :title="`${
                route.params.ticketType === Constants.REQUEST
                  ? t('create_incident')
                  : t('create_type', { type: t(route.params.ticketType) })
              }`"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="create-btn"
                    :loading="creatingRequest"
                    :disabled="dataFetching"
                    type="submit"
                    @click="submitForm"
                  >
                    {{ t('create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="
                      modulesStore.getModuleRoute('ticket', undefined, {
                        params: { ticketType: route.params.ticketType },
                      })
                    "
                    variant="default"
                    as-button
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>

      <!-- Scrollable Content Section -->
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <div class="flex flex-col h-full">
            <MRow :gutter="0" class="px-2 flex-1">
              <MCol :size="8" class="form-left-container">
                <TicketForm
                  ref="formRef"
                  :key="formConsumerKey"
                  :module-name="route.params.ticketType"
                  with-submit
                  focus-event-brodcast
                  @reset-form="handleResetForm"
                  @subject-blur="handleSubjectBlur"
                  @description-blur="handleDescriptionBlur"
                  @submit="handleFormSubmitted"
                  @templateSelected="handleTemplateSelected"
                  @startDate-update="handleStartDateUpdate"
                  @endDate-update="handleEndDateUpdate"
                  @field-blur-with-data="handleFieldBlur"
                  @data-fetching="(event) => (dataFetching = event)"
                />
              </MCol>
              <MCol :size="4" class="flex px-4 flex-col pb-2">
                <template
                  v-if="
                    embeddingParameters &&
                    Object.keys(embeddingParametersRequestedData).length &&
                    (enabledSimilarityModules || []).indexOf(route.params.ticketType) >= 0
                  "
                >
                  <h5 class="font-semibold mt-2">
                    {{ t('similar') }}
                    {{
                      t(
                        route.params.ticketType === Constants.REQUEST
                          ? 'incident'
                          : route.params.ticketType
                      )
                    }}
                  </h5>
                  <MDivider class="mt-0" />
                  <SimilarTicket
                    :embedding-parameters-requested-data="embeddingParametersRequestedData"
                    :module-name="route.params.ticketType"
                  />
                </template>
                <template
                  v-if="
                    $route.params.ticketType === Constants.REQUEST &&
                    Object.keys(relatedKnowledgeSearchText).length
                  "
                >
                  <h5 class="font-semibold !mt-2">
                    {{ t('suggested_knowledge') }}
                  </h5>
                  <MDivider class="mt-0" />
                  <RelatedKnowledge :related-knowledge-search-text="relatedKnowledgeSearchText" />
                </template>
                <template v-if="hasChangeScheduleConflict">
                  <h5 class="font-semibold mt-2">
                    {{ t('change_schedule_conflict') }}
                  </h5>
                  <MDivider class="mt-0" />
                  <MRow class="flex-1" :gutter="0">
                    <MCol :size="12" class="flex flex-col">
                      <ChangeScheduleConflict
                        :key="`${changeDates.startDate}${changeDates.endDate}`"
                        :change-dates="changeDates"
                        show-page-link
                      />
                    </MCol>
                  </MRow>
                </template>
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import RelatedKnowledge from '@modules/knowledge/components/related-knowledge.vue'
import { getSimilaryConfigParametersApi } from '@modules/ai-management/ai-management-api'
import { createApi } from '../ticket-api'
import TicketForm from '../components/ticket-form.vue'
import { useModulesStore } from '@/state/modulesStore'
import SimilarTicket from '../components/similar-ticket.vue'
import ChangeScheduleConflict from '../components/change-schedule-conflict/change-schedule-conflict.vue'
import {
  useAiTextIntelligenceComputed,
  useAiTextIntelligenceMethods,
} from '@/state/ai-text-intelligence/helpers'

defineOptions({
  name: 'TicketCreate',
})
// Composables
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()
const { isEnabled: isSimilarityEnabled } = useAiTextIntelligenceComputed(Constants.AI_SIMILARITY)
const { fetchAllAiConfigs } = useAiTextIntelligenceMethods()

// Template refs
const formRef = ref(null)

// Reactive data
const creatingRequest = ref(false)
const changeDates = ref({})
const formConsumerKey = ref(1)
const relatedKnowledgeSearchText = ref({})
const embeddingParameters = ref(undefined)
const enabledSimilarityModules = ref([])
const embeddingParametersRequestedData = ref({})
const dataFetching = ref(false)

// Computed properties
const hasChangeScheduleConflict = computed(() => {
  return (
    route.params.ticketType === Constants.CHANGE &&
    changeDates.value.startDate &&
    changeDates.value.endDate &&
    changeDates.value.endDate >= changeDates.value.startDate
  )
})

// Methods
const init = async () => {
  if (route.params.ticketType !== Constants.RELEASE) {
    try {
      await fetchAllAiConfigs()
      if (isSimilarityEnabled.value) {
        enabledSimilarityModules.value = [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE]
        const embeddingParams = await getSimilaryConfigParametersApi(route.params.ticketType)
        embeddingParameters.value = embeddingParams
      }
    } catch (error) {
      console.error('Error initializing similarity config:', error)
    }
  }
}

const submitForm = () => {
  formRef.value?.submit()
}

const handleResetForm = () => {
  formConsumerKey.value++
}

const handleFormSubmitted = async (formData) => {
  creatingRequest.value = true
  try {
    const data = await createApi(route.params.ticketType, formData)
    router.push(
      modulesStore.getModuleRoute('ticket', 'view', {
        params: { id: data.id, ticketType: route.params.ticketType },
      })
    )
  } catch (error) {
    console.error('Error creating ticket:', error)
    creatingRequest.value = false
  }
}

const handleSubjectBlur = (event) => {
  if (event.target.value && event.target.value.length > 1) {
    relatedKnowledgeSearchText.value = {
      ...relatedKnowledgeSearchText.value,
      subjectText: event.target.value,
    }
    if (embeddingParameters.value) {
      embeddingParametersRequestedData.value = {
        ...embeddingParametersRequestedData.value,
        subject: event.target.value,
      }
    }
  }
}

const handleDescriptionBlur = (content) => {
  relatedKnowledgeSearchText.value = {
    ...relatedKnowledgeSearchText.value,
    descriptionText: content,
  }
  if (embeddingParameters.value) {
    embeddingParametersRequestedData.value = {
      ...embeddingParametersRequestedData.value,
      description: content,
    }
  }
}

const handleTemplateSelected = (templateData) => {
  relatedKnowledgeSearchText.value = {
    ...relatedKnowledgeSearchText.value,
    subjectText: templateData.subject || '',
    descriptionText: templateData.description || '',
  }
}

const handleStartDateUpdate = (change) => {
  changeDates.value = {
    ...changeDates.value,
    ...change,
  }
}

const handleEndDateUpdate = (change) => {
  changeDates.value = {
    ...changeDates.value,
    ...change,
  }
}

const handleFieldBlur = ({ field, args }) => {
  if (
    embeddingParameters.value &&
    ['text', 'textarea', 'richtextarea'].indexOf(field.type) >= 0 &&
    embeddingParameters.value.indexOf(`customfield.${field.id}`) >= 0
  ) {
    embeddingParametersRequestedData.value = {
      ...embeddingParametersRequestedData.value,
      [`${field.id}`]: field.type === 'richtextarea' ? args[0] : args[0].target.value,
    }
  }
}

// Lifecycle
onMounted(() => {
  init()
})
</script>

<style lang="less" scoped>
.form-left-container {
  padding-right: 1rem;
  border-right: 1px solid var(--border-color);
}
</style>
