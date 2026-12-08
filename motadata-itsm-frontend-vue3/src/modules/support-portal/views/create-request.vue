<template>
  <FlotoFixedView>
    <FlotoContentLoader v-if="!formConsumerLoaded" loading />
    <FormRulesProvider :module-name="Constants.REQUEST">
      <div class="flex flex-col h-full">
        <!-- Fixed Header -->
        <div class="flex-shrink-0">
          <MRow :gutter="0">
            <MCol :sm="8" :size="12">
              <FlotoPageHeader
                :back-link="backRoute"
                :title="`${t('create_incident')}`"
                use-divider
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
                    <FlotoLink id="cancel-btn" :to="backRoute" variant="default" as-button>
                      {{ t('cancel') }}
                    </FlotoLink>
                  </div>
                </template>
              </FlotoPageHeader>
            </MCol>
            <MCol
              v-if="showRelatedKnowledge && Object.keys(relatedKnowledgeSearchText).length"
              class="px-4 flex flex-col m-hide"
            >
              <h5 class="font-semibold !mt-2">
                {{ t('suggested_knowledge') }}
              </h5>
              <MDivider class="mt-4" />
            </MCol>
          </MRow>
        </div>

        <!-- Scrollable Content -->
        <div class="flex-1 min-h-0">
          <FlotoScrollView class="h-full">
            <MRow :gutter="0">
              <MCol :sm="8" :size="12">
                <SupportPortalTicketForm
                  ref="formRef"
                  :key="formConsumerKey"
                  :module-name="Constants.REQUEST"
                  with-submit
                  :focus-event-brodcast="false"
                  :use-transition-model="false"
                  :use-template="loggedIn"
                  @reset-form="handleResetForm"
                  @subject-blur="handleSubjectBlur"
                  @description-blur="handleDescriptionBlur"
                  @submit="handleFormSubmitted"
                  @templateSelected="handleTemplateSelected"
                  @startDate-update="handleStartDateUpdate"
                  @endDate-update="handleEndDateUpdate"
                  @form-consumer-mounted="formConsumerLoaded = true"
                  @data-fetching="(event) => (dataFetching = event)"
                />
              </MCol>
              <MCol
                v-if="showRelatedKnowledge && Object.keys(relatedKnowledgeSearchText).length"
                :size="4"
                class="flex px-4 flex-col pb-2"
              >
                <RelatedKnowledge :related-knowledge-search-text="relatedKnowledgeSearchText" />
              </MCol>
            </MRow>
          </FlotoScrollView>
        </div>
      </div>
    </FormRulesProvider>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { successToast } from '@ui'
import RelatedKnowledge from '@modules/knowledge/components/related-knowledge.vue'
import { createApi } from '@modules/ticket/ticket-api'
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import SupportPortalTicketForm from '../components/support-portal-ticket-form.vue'

// Composables
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useCurrentModule } from '@/composables/useCurrentModule'
import { useAuthComputed } from '@/state/auth/helpers'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config/helpers'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({
  name: 'CreateIncident',
})

// Router and route
const router = useRouter()
const route = useRoute()

// Composables
const { t, tc } = useI18n()
const currentModule = useCurrentModule()

// Store composables
const { loggedIn, user } = useAuthComputed()
const { showRelatedKnowledge } = useSupportPortalConfigComputed()
const { availableModules } = useLicenseComputed()

// Reactive data
const creatingRequest = ref(false)
const relatedKnowledgeSearchText = ref({})
const formConsumerKey = ref(1)
const formConsumerLoaded = ref(false)
const formRef = ref(null)
const changeDates = ref({})
const dataFetching = ref(true)

// Computed properties
const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const backRoute = computed(() => {
  if (loggedIn.value) {
    return {
      name: 'support-portal.my-requests',
    }
  }
  return {
    name: 'support-portal',
  }
})
// Methods
const submitForm = () => {
  formRef.value?.submit()
}

const handleResetForm = () => {
  formConsumerKey.value++
}

const handleFormSubmitted = (data, captcha) => {
  creatingRequest.value = true
  createApi(Constants.REQUEST, data, true, captcha)
    .then((data) => {
      if (loggedIn.value) {
        if (data.requesterId === (user.value || {}).id) {
          router.push({
            name: 'support-portal.view-request',
            params: { id: data.id },
          })
        } else {
          router.push({
            name: 'support-portal.my-requests',
          })
        }
      } else {
        router.push({
          name: 'support-portal',
        })
        successToast(
          t('created_successfully', {
            resource: `${tc(Constants.REQUEST, 1)} (${data.name})`,
          })
        )
      }
    })
    .catch(() => {
      formRef.value?.handleRefreshCaptcha()
    })
    .finally(() => (creatingRequest.value = false))
}

const handleSubjectBlur = (event) => {
  if (event.target.value && event.target.value.length > 1) {
    relatedKnowledgeSearchText.value = {
      ...relatedKnowledgeSearchText.value,
      subjectText: event.target.value,
    }
  }
}

const handleDescriptionBlur = (content) => {
  relatedKnowledgeSearchText.value = {
    ...relatedKnowledgeSearchText.value,
    descriptionText: content,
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
</script>
