<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="12">
            <FlotoPageHeader :back-link="backLink" use-divider :title="t('view_team')">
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
                  <MButton variant="primary" @click="handleEdit">
                    {{ t('edit') }}
                  </MButton>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>

      <!-- Scrollable Content Section -->
      <div class="flex-1 min-h-0">
        <FlotoContentLoader :loading="loading" class="pr-4 !h-full">
          <div class="flex flex-col h-full">
            <MRow :gutter="0" class="px-4 flex-1 h-full">
              <MCol
                :size="12"
                class="pr-2 border-r border-[var(--border-color)] h-full flex flex-col"
              >
                <FlotoScrollView class="h-full">
                  <CreateTeamForm v-if="!loading" :model-value="formData" :disabled="true" />
                </FlotoScrollView>
              </MCol>
            </MRow>
          </div>
        </FlotoContentLoader>
      </div>
    </div>

    <!-- Version History Drawer -->
    <VersionHistoryDrawer
      :module-name="constants.AI_TEAM"
      v-model:open="versionHistoryOpen"
      :agent-uuid="teamUuid"
      :form-data="formData"
      @update:formData="formData = $event"
      @view="handleViewVersion"
      @restore="handleRestoreVersion"
    />
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { generateId } from '@/utils/id'
import CreateTeamForm from '../../components/create-team-form.vue'
import VersionHistoryDrawer from '../../components/version-history-drawer.vue'
import { getAiModelApi } from '../../ai-management-api'
import constants from '@/constants'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()

// Computed
const backLink = computed(() => {
  return modulesStore.getModuleRoute('ai-studio', '', {
    query: { tab: 'teams' },
  })
})

// Reactive data
const loading = ref(true)
const versionHistoryOpen = ref(false)
const teamUuid = ref('')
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
    members: transformedData.members || [],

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
  }
}

// Methods
const handleEdit = () => {
  router.push(
    modulesStore.getModuleRoute('ai-studio', 'edit-team', {
      params: { id: route.params.id },
    })
  )
}

const handleVersionHistory = () => {
  versionHistoryOpen.value = true
}

const handleViewVersion = () => {}

const handleRestoreVersion = async () => {
  await loadTeamData({ showLoader: false, redirectOnError: false })
}

const loadTeamData = async ({ showLoader = true, redirectOnError = true } = {}) => {
  try {
    if (showLoader) {
      loading.value = true
    }
    const teamData = await getAiModelApi(constants.AI_TEAM, route.params.id)

    // Map transformed data to form data
    formData.value = mapTransformedDataToFormData(teamData)
    teamUuid.value = teamData.uuid || ''
  } catch (error) {
    console.error('Error loading team:', error)
    if (redirectOnError) {
      router.replace({ name: '404' })
    }
  } finally {
    if (showLoader) {
      loading.value = false
    }
  }
}

// Load team data on mount
onMounted(async () => {
  await loadTeamData()
})
</script>
