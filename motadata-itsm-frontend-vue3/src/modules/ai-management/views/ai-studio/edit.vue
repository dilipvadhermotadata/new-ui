<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0">
          <MCol :size="12">
            <FlotoPageHeader :back-link="backLink" use-divider :title="t('edit_agent')">
              <template #after-title>
                <div class="inline-flex justify-end gap-2">
                  <MButton
                    variant="default"
                    @click="handleVersionHistory"
                    class="!flex items-center"
                  >
                    <MIcon name="history" size="md" />
                    <span>{{ t('version_history') }}</span>
                  </MButton>
                  <MButton variant="primary" @click="handleSaveDraft">
                    {{ t('update_agent') }}
                  </MButton>
                  <MButton
                    v-if="showPublishButton"
                    id="publish-btn"
                    variant="primary"
                    :loading="publishing"
                    @click="handlePublish"
                  >
                    {{ t('publish') }}
                  </MButton>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>

      <!-- Scrollable Content Section -->
      <div class="flex-1 min-h-0">
        <FlotoContentLoader :loading="loading" classes="pr-4 !h-full">
          <div class="flex flex-col h-full">
            <MRow :gutter="0" class="px-2 flex-1 h-full">
              <MCol
                :size="12"
                class="pr-2 border-r border-[var(--border-color)] h-full flex flex-col"
              >
                <FlotoScrollView class="h-full">
                  <CreateAgentForm
                    v-if="!loading"
                    ref="formRef"
                    v-model="formData"
                    :is-oob="isOobAgent"
                    @submit="handleFormSubmitted"
                  />
                </FlotoScrollView>
              </MCol>
              <!-- <MCol
                :size="3"
                class="flex bg-[var(--page-background-color)] px-2 flex-col h-full"
              >
                <AgentBuilderChat
                  v-if="!loading"
                  v-model="formData"
                  @agent-type-selected="handleAgentTypeSelected"
                />
              </MCol> -->
            </MRow>
          </div>
        </FlotoContentLoader>
      </div>
    </div>

    <!-- Version History Drawer -->
    <VersionHistoryDrawer
      :module-name="constants.AI_AGENT"
      v-model:open="versionHistoryOpen"
      :agent-uuid="agentUuid"
      :form-data="formData"
      @update:formData="formData = $event"
      @view="handleViewVersion"
      @restore="handleRestoreVersion"
    />
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { getChangedProperties } from '@/utils/object-difference'
import { generateId } from '@/utils/id'
import CreateAgentForm from '../../components/create-agent-form.vue'
import AgentBuilderChat from '../../components/agent-builder-chat.vue'
import VersionHistoryDrawer from '../../components/version-history-drawer.vue'
import { getAiModelApi, updateAiModelApi } from '../../ai-management-api'
import constants from '@/constants'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()

// Computed
const backLink = computed(() => {
  return modulesStore.getModuleRoute('ai-studio')
})

// Template refs
const formRef = ref(null)

// Reactive data
const loading = ref(true)
const publishing = ref(false)
const versionHistoryOpen = ref(false)
const agentUuid = ref('')
const isOobAgent = ref(false)
const formData = ref({
  // General Section
  name: '',
  description: '',
  avatar: null,
  iconAttachment: null,
  icon: '',
  tags: [],
  modelProviderId: undefined,
  accessLevel: 'public',
  groupIds: [],
  userIds: [],

  // Operating Principles Section
  persona: '',
  goal: '',
  instruction: '',

  // Knowledge Tools Section
  aiKnowledgeRetrievalConfig: {
    aiKnowledgeSetIds: [],
    topK: 5,
    vectorScore: 0.6,
  },
  tools: [],

  // Interactive Actions Section
  welcomeMessage: 'Hi! I can help you raise new requests or check status. How can I assist today?',
  suggestedActions: [],

  // Responsible AI Section
  guardrailsInstruction: '',
  restrictedWords: [],
  restrictedTopics: [],
  piiConfig: {
    enabled: false,
    entities: [],
  },
})
const originalFormData = ref(null)

const hasFormChanges = computed(() => {
  if (!originalFormData.value) {
    return false
  }
  return !!Object.keys(getChangedProperties(originalFormData.value, formData.value)).length
})

const showPublishButton = computed(() => formData.value.versionStatus !== 'published')

const mapTransformedDataToFormData = (transformedData) => {
  const aiKnowledgeRetrievalConfig =
    transformedData.aiKnowledgeRetrievalConfig || transformedData.documentInfo || {}
  return {
    // General Section
    name: transformedData.name || '',
    description: transformedData.description || '',
    avatar: transformedData.avatar || null,
    iconAttachment: transformedData.iconAttachment || null,
    icon: transformedData.icon || '',
    tags: transformedData.tags || [],
    modelProviderId: transformedData.modelProviderId,
    accessLevel: transformedData.accessLevel || 'public',
    groupIds: transformedData.groupIds || [],
    userIds: transformedData.userIds || [],

    // Operating Principles Section
    persona: transformedData.persona || '',
    goal: transformedData.goal || '',
    instruction: transformedData.instruction || '',

    // Knowledge Tools Section
    aiKnowledgeRetrievalConfig: {
      aiKnowledgeSetIds:
        aiKnowledgeRetrievalConfig.aiKnowledgeSetIds || transformedData.knowledgeCollections || [],
      topK: aiKnowledgeRetrievalConfig.topK ?? transformedData.topK ?? 5,
      vectorScore: aiKnowledgeRetrievalConfig.vectorScore ?? transformedData.vectorScore ?? 0.6,
    },
    tools: transformedData.tools || [],

    // Interactive Actions Section
    welcomeMessage: transformedData.welcomeMessage,
    suggestedActions: Array.isArray(transformedData.suggestedActions)
      ? transformedData.suggestedActions.map((action) => ({
          ...action,
          guid: action.guid || generateId(),
        }))
      : [],

    // Responsible AI Section
    guardrailsInstruction: transformedData.guardrailsInstruction || '',
    restrictedWords: transformedData.restrictedWords || [],
    restrictedTopics: transformedData.restrictedTopics || [],
    piiConfig: transformedData.piiConfig || {
      enabled: false,
      entities: [],
    },
    versionStatus: transformedData.versionStatus,
    canDelete: transformedData.canDelete,
  }
}

// Methods
const handlePublish = () => {
  publishing.value = true
  formRef.value?.submit()
}

const handleSaveDraft = () => {
  publishing.value = false
  formRef.value?.submit()
}

const handleVersionHistory = () => {
  versionHistoryOpen.value = true
}

const handleFormSubmitted = async (data) => {
  if (!originalFormData.value) {
    publishing.value = false
    return
  }

  const payload = getChangedProperties(originalFormData.value, data)
  delete payload.modelProviderId
  if (publishing.value) {
    payload.versionStatus = 1
  }

  if (!Object.keys(payload).length) {
    publishing.value = false
    return
  }

  try {
    await updateAiModelApi(constants.AI_AGENT, route.params.id, payload)

    if (publishing.value) {
      await router.push(backLink.value)
      return
    }
    await loadAgentData({ showLoader: false, redirectOnError: false })
  } catch (error) {
    console.error('Error updating agent:', error)
  } finally {
    publishing.value = false
  }
}

const handleAgentTypeSelected = (agentType) => {
  // Auto-fill form based on selected agent type
  if (agentType.value === 'request_specialist') {
    formData.value.role = t('request_specialist_role')
    formData.value.description = t('request_specialist_description')
  } else if (agentType.value === 'asset_manager') {
    formData.value.role = t('asset_manager_role')
    formData.value.description = t('asset_manager_description')
  } else if (agentType.value === 'knowledge_specialist') {
    formData.value.role = t('knowledge_specialist_role')
    formData.value.description = t('knowledge_specialist_description')
  } else if (agentType.value === 'it_operations') {
    formData.value.role = t('it_operations_role')
    formData.value.description = t('it_operations_description')
  }
}

const handleViewVersion = async (version) => {
  // await loadAgentData({ showLoader: true, redirectOnError: false });
}

const handleRestoreVersion = async () => {
  await loadAgentData({ showLoader: true, redirectOnError: false })
}

const loadAgentData = async ({ showLoader = true, redirectOnError = true } = {}) => {
  try {
    if (showLoader) {
      loading.value = true
    }
    const agentData = await getAiModelApi(constants.AI_AGENT, route.params.id)

    // Map transformed data to form data
    formData.value = mapTransformedDataToFormData(agentData)
    originalFormData.value = cloneDeep(formData.value)
    agentUuid.value = agentData.uuid || ''
    isOobAgent.value = agentData.canDelete === false
  } catch (error) {
    console.error('Error loading agent:', error)
    if (redirectOnError) {
      router.replace({ name: '404' })
    }
  } finally {
    if (showLoader) {
      loading.value = false
    }
  }
}

// Load agent data on mount
onMounted(async () => {
  await loadAgentData()
})
</script>
