<template>
  <div class="w-[60%]">
    <FlotoForm>
      <MRow :gutter="0">
        <MCol :size="12" class="!px-2">
          <FlotoFormItem
            id="enable-ai-agents-globally"
            :label="tc('enable_ai_agents_globally')"
            :help="tc('enable_ai_agents_globally_helper')"
          >
            <MSwitch
              :checked="settings.enable"
              :disabled="loading"
              size="small"
              @change="handleToggleAiAgents"
            />
          </FlotoFormItem>
        </MCol>

        <!-- Portal Selection -->
        <MCol :size="12" class="!px-2">
          <FlotoFormItem id="portal-selection">
            <template #label>
              <div class="flex items-center">
                <span class="text-neutral-darker">{{ tc('portal_selection') }}</span>
                <MTooltip class="ml-1">
                  <template #trigger>
                    <MIcon name="info-circle" class="text-primary" />
                  </template>
                  {{ tc('portal_selection_helper') }}
                </MTooltip>
              </div>
            </template>
            <div class="space-y-2">
              <div v-for="portal in availablePortals" :key="portal.key" class="flex items-center">
                <MCheckbox
                  :checked="
                    settings.activePortalType === portal.key || settings.activePortalType === 'both'
                  "
                  :disabled="loading || !settings.enable"
                  @change="handlePortalToggle(portal.key, $event)"
                >
                  {{ portal.label }}
                </MCheckbox>
              </div>
            </div>
          </FlotoFormItem>
        </MCol>

        <!-- Global Long-Term Memory Retention -->
        <MCol :size="12" class="!px-2">
          <FlotoFormItem id="memory-retention-period">
            <template #label>
              <div class="flex items-center">
                <span class="text-neutral-darker">{{
                  tc('long_term_memory_retention_period')
                }}</span>
                <MTooltip class="ml-1">
                  <template #trigger>
                    <MIcon name="info-circle" class="text-primary" />
                  </template>
                  {{ tc('long_term_memory_retention_period_helper') }}
                </MTooltip>
              </div>
            </template>
            <div class="flex">
              <div
                :class="settings.memoryRetentionPeriod === 'custom' ? 'w-3/4' : 'w-full'"
                class="transition-all duration-300 ease-in-out"
              >
                <FlotoDropdownPicker
                  v-model="settings.memoryRetentionPeriod"
                  :disabled="loading"
                  as-input
                  searchable
                  :allow-clear="false"
                  :options="memoryRetentionOptions"
                  @change="handleMemoryRetentionChange"
                />
              </div>
              <div
                :class="
                  settings.memoryRetentionPeriod === 'custom'
                    ? 'w-1/4 ml-2 opacity-100'
                    : 'w-0 ml-0 opacity-0 pointer-events-none'
                "
                class="transition-all duration-300 ease-in-out overflow-hidden"
              >
                <MInputGroup compact class="!flex w-full">
                  <MInputNumber
                    v-model="settings.customMemoryRetentionDays"
                    :disabled="loading"
                    :min="1"
                    :max="365"
                    :precision="0"
                    :placeholder="tc('enter_days')"
                    class="!w-full flex-1 !rounded-r-none !border-r-0"
                  />
                  <div
                    class="!inline-flex h-8 px-4 bg-neutral-lightest items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                  >
                    {{ tc('days', 2) }}
                  </div>
                </MInputGroup>
              </div>
            </div>
          </FlotoFormItem>
        </MCol>

        <!-- Global Chat History Retention -->
        <MCol :size="12" class="!px-2">
          <FlotoFormItem id="chat-history-retention-period">
            <template #label>
              <div class="flex items-center">
                <span class="text-neutral-darker">{{ tc('chat_history_retention_period') }}</span>
                <MTooltip class="ml-1">
                  <template #trigger>
                    <MIcon name="info-circle" class="text-primary" />
                  </template>
                  {{ tc('chat_history_retention_period_helper') }}
                </MTooltip>
              </div>
            </template>
            <div class="flex">
              <div
                :class="settings.chatHistoryRetentionPeriod === 'custom' ? 'w-3/4' : 'w-full'"
                class="transition-all duration-300 ease-in-out"
              >
                <FlotoDropdownPicker
                  v-model="settings.chatHistoryRetentionPeriod"
                  :disabled="loading"
                  as-input
                  searchable
                  :allow-clear="false"
                  :options="chatHistoryRetentionOptions"
                  @change="handleChatHistoryRetentionChange"
                />
              </div>
              <div
                :class="
                  settings.chatHistoryRetentionPeriod === 'custom'
                    ? 'w-1/4 ml-2 opacity-100'
                    : 'w-0 ml-0 opacity-0 pointer-events-none'
                "
                class="transition-all duration-300 ease-in-out overflow-hidden"
              >
                <MInputGroup compact class="!flex w-full">
                  <MInputNumber
                    v-model="settings.customChatHistoryRetentionDays"
                    :disabled="loading"
                    :min="1"
                    :max="365"
                    :precision="0"
                    :placeholder="tc('enter_days')"
                    class="!w-full flex-1 !rounded-r-none !border-r-0"
                  />
                  <div
                    class="!inline-flex h-8 px-4 bg-neutral-lightest items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                  >
                    {{ tc('days', 2) }}
                  </div>
                </MInputGroup>
              </div>
            </div>
          </FlotoFormItem>
        </MCol>

        <!-- Tool Access Policy Section Divider -->
        <!-- Tool Access Policy -->
        <MCol :size="12" class="!px-2">
          <FlotoFormItem id="tool-access-policy">
            <template #label>
              <div class="flex items-center">
                <span class="text-neutral-darker">{{ tc('tool_access_policy') }}</span>
                <MTooltip class="ml-1">
                  <template #trigger>
                    <MIcon name="info-circle" class="text-primary" />
                  </template>
                  {{ tc('tool_access_policy_helper') }}
                </MTooltip>
              </div>
            </template>
            <FlotoDropdownPicker
              v-model="settings.disableTools"
              :disabled="loading"
              as-input
              multiple
              :options="allToolsFlattened"
              :placeholder="tc('select_disabled_tools')"
              @change="handleDisableToolsChange"
            >
              <template #trigger>
                <div class="relative cursor-pointer">
                  <MultipleTrigger
                    :selected-items="settings.disableTools"
                    :options="allToolsFlattened"
                    :disabled="loading"
                    :placeholder="tc('select_disabled_tools')"
                  />
                  <div
                    class="absolute inset-0 z-[1] cursor-pointer"
                    @click.stop="toolSelectionDrawerOpen = true"
                  ></div>
                </div>
              </template>
            </FlotoDropdownPicker>
          </FlotoFormItem>
        </MCol>

        <!-- Restricted Topics & Words Section Divider -->
        <MCol :size="12" class="!px-2 mt-2">
          <h5 class="font-semibold text-[var(--text-color-common-primery)]">
            {{ tc('responsible_ai') }}
          </h5>
          <span class="text-neutral-darker">
            {{ tc('responsible_ai_description') }}
          </span>
        </MCol>
        <!-- PII Detection Toggle -->
        <MCol :size="12" class="!px-2 mt-2">
          <MCard class="pii-card">
            <div class="flex items-center justify-between">
              <div>
                <div class="font-medium mb-1">
                  {{ tc('enable_pii_detection') || 'Enable PII Detection' }}
                </div>
                <div class="text-secondary text-sm">
                  {{
                    tc('enable_pii_detection_hint') ||
                    'Detect and protect personally identifiable information'
                  }}
                </div>
              </div>
              <MSwitch
                :checked="settings.piiConfig?.enabled"
                class="ml-auto"
                size="small"
                :disabled="loading"
                @update:checked="(val) => updatePiiConfigEnabled(val)"
              />
            </div>
          </MCard>
        </MCol>

        <!-- PII Detection Section (shown when enabled) -->
        <MCol v-if="settings.piiConfig?.enabled" :size="12" class="!px-2 pt-2 mb-4">
          <MCard class="manage-pii-card">
            <div class="flex flex-col items-center text-center">
              <div class="font-medium mb-2">
                {{ tc('pii_detection') || 'PII Detection' }}
              </div>
              <div v-if="!settings.piiConfig.entities?.length" class="text-secondary mb-3 text-sm">
                {{
                  tc('no_pii_patterns_yet') ||
                  "You haven't added any PII patterns or identifiers yet."
                }}
              </div>
              <div v-else class="mb-3 w-full">
                <p class="text-sm">
                  {{ settings.piiConfig.entities.length }}
                  {{ tc('pii_patterns_added') || 'PII patterns added' }}
                </p>
              </div>
              <MButton
                variant="default"
                class="!flex items-center w-fit"
                @click="piiDrawerOpen = true"
              >
                <MIcon name="plus" class="mr-1" />
                {{ settings.piiConfig.entities.length > 0 ? tc('manage_pii') : tc('add_pii') }}
              </MButton>
            </div>
          </MCard>
        </MCol>

        <!-- Restricted Topics Config Toggle -->
        <MCol :size="12" class="!px-2 mt-2">
          <MCard class="pii-card">
            <div class="flex items-center justify-between">
              <div>
                <div class="font-medium mb-1">
                  {{ tc('enable_restricted_topics') || 'Enable Restricted Topics' }}
                </div>
                <div class="text-secondary text-sm">
                  {{
                    tc('enable_restricted_topics_hint') ||
                    'Restrict AI agents from discussing specific topics'
                  }}
                </div>
              </div>
              <MSwitch
                :checked="settings.topicConfig?.enabled"
                class="ml-auto"
                size="small"
                :disabled="loading"
                @update:checked="(val) => updateTopicConfigEnabled(val)"
              />
            </div>
          </MCard>
        </MCol>

        <MCol v-if="settings.topicConfig?.enabled" :size="12" class="!px-2 mb-4 pt-2">
          <MCard class="manage-pii-card">
            <div class="flex flex-col items-center text-center">
              <div class="font-medium mb-2">
                {{ tc('restricted_topics') || 'Restricted Topics' }}
              </div>
              <div v-if="!settings.topicConfig.topics?.length" class="text-secondary mb-3 text-sm">
                {{
                  tc('no_restricted_topics_yet') || "You haven't added any restricted topics yet."
                }}
              </div>
              <div v-else class="mb-3 w-full">
                <p class="text-sm">
                  {{ settings.topicConfig.topics.length }}
                  {{ tc('topics_added') }}
                </p>
              </div>
              <MButton
                variant="default"
                class="!flex items-center w-fit"
                :disabled="loading"
                @click="topicsDrawerOpen = true"
              >
                <MIcon name="plus" class="mr-1" />
                {{
                  settings.topicConfig.topics?.length > 0 ? tc('manage_topics') : tc('add_topics')
                }}
              </MButton>
            </div>
          </MCard>
        </MCol>

        <MCol :size="12" class="!px-2 mt-2">
          <MCard class="pii-card">
            <div class="flex items-center justify-between">
              <div>
                <div class="font-medium mb-1">
                  {{ tc('enable_blocked_words') || 'Enable Blocked Words' }}
                </div>
                <div class="text-secondary text-sm">
                  {{
                    tc('enable_blocked_words_hint') ||
                    'Prevent AI agents from using specific words or phrases'
                  }}
                </div>
              </div>
              <MSwitch
                :checked="settings.blockedWordsConfig?.enabled"
                class="ml-auto"
                size="small"
                :disabled="loading"
                @update:checked="(val) => updateBlockedWordsConfigEnabled(val)"
              />
            </div>
          </MCard>
        </MCol>

        <!-- Blocked Words Section (shown when enabled) -->
        <MCol v-if="settings.blockedWordsConfig?.enabled" :size="12" class="!px-2 mb-4 pt-2">
          <MCard class="manage-pii-card">
            <div class="flex flex-col items-center text-center">
              <div class="font-medium mb-2">
                {{ tc('blocked_words') || 'Blocked Words' }}
              </div>
              <div
                v-if="!settings.blockedWordsConfig.blockedWords?.length"
                class="text-secondary mb-3 text-sm"
              >
                {{ tc('no_blocked_words_yet') || "You haven't added any blocked words yet." }}
              </div>
              <div v-else class="mb-3 w-full">
                <p class="text-sm">
                  {{ settings.blockedWordsConfig.blockedWords.length }}
                  {{ tc('words_added') }}
                </p>
              </div>
              <MButton
                variant="default"
                class="!flex items-center w-fit"
                :disabled="loading"
                @click="wordsDrawerOpen = true"
              >
                <MIcon name="plus" class="mr-1" />
                {{
                  settings.blockedWordsConfig.blockedWords?.length > 0
                    ? tc('manage_words')
                    : tc('add_word')
                }}
              </MButton>
            </div>
          </MCard>
        </MCol>
      </MRow>
      <template #submit><span></span></template>
    </FlotoForm>
  </div>

  <RestrictedTopicsDrawer
    v-model:open="topicsDrawerOpen"
    v-model:modelValue="settings.topicConfig.topics"
    @save="onTopicsSave"
  />
  <RestrictedWordsDrawer
    v-model:open="wordsDrawerOpen"
    v-model:modelValue="settings.blockedWordsConfig.blockedWords"
    @save="onBlockedWordsSave"
  />
  <AddPiiDrawer
    v-model:open="piiDrawerOpen"
    :modelValue="settings.piiConfig?.entities || []"
    @update:modelValue="(val) => updatePiiConfigEntities(val)"
    @save="onPiiSave"
  />
  <ToolsSelectionDrawer
    v-model:open="toolSelectionDrawerOpen"
    :selected-tools="settings.disableTools"
    :modules="modules"
    :tools="toolsByModule"
    :groups="groupsByModule"
    @add="handleToolsAdded"
  />
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { cloneDeep } from 'lodash-es'
import { useI18n } from '@/composables/useI18n'
import { getChangedProperties } from '@utils/object-difference'
import RestrictedTopicsDrawer from '@/components/restricted-topics/restricted-topics-drawer.vue'
import RestrictedWordsDrawer from '@/components/restricted-topics/restricted-words-drawer.vue'
import AddPiiDrawer from '@/components/restricted-topics/add-pii-drawer.vue'
import ToolsSelectionDrawer from '@/modules/ai-management/components/tools-selection-drawer.vue'
import MultipleTrigger from '@/components/tree-picker/multiple-trigger.vue'
import {
  getAiGovernanceConfigApi,
  updateAiGovernanceConfigApi,
  getAiStudioToolsSupportedDataApi,
} from '@/modules/ai-management/ai-management-api'
import { useAiGovernanceMethods, useAiGovernanceComputed } from '@/state/ai-governance/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { watch } from 'vue'
import constants from '@/constants'

defineOptions({
  name: 'AiAgentSettings',
})

const { tc } = useI18n()
const { availableModules } = useLicenseComputed()

// Reactive data
const loading = ref(false)
const wordsDrawerOpen = ref(false)
const topicsDrawerOpen = ref(false)
const piiDrawerOpen = ref(false)
const blockedWordsDrawerOpen = ref(false)
const toolSelectionDrawerOpen = ref(false)
const modules = ref([])
const toolsByModule = ref({})
const groupsByModule = ref({})
const originalSettings = ref(null)

const settings = reactive({
  enable: false,
  activePortalType: null,
  memoryRetentionPeriod: '90',
  customMemoryRetentionDays: null,
  chatHistoryRetentionPeriod: '90',
  customChatHistoryRetentionDays: null,
  modelAccessPolicyMode: 'blocked',
  blockedModels: [],
  disableTools: [],
  piiConfig: {
    enabled: false,
    entities: [],
  },
  topicConfig: {
    enabled: false,
    topics: [],
  },
  blockedWordsConfig: {
    enabled: false,
    blockedWords: [],
  },
})

const availablePortals = [
  {
    key: 'support_portal',
    label: 'Support Portal',
  },
  {
    key: 'technician_portal',
    label: 'Technician Portal',
  },
]

const retentionPeriodOptions = [
  { label: tc('days_duration', 2, { duration: 30 }), value: '30' },
  { label: tc('days_duration', 2, { duration: 90 }), value: '90' },
  { label: tc('days_duration', 2, { duration: 180 }), value: '180' },
  { label: tc('custom'), value: 'custom' },
]

const memoryRetentionOptions = retentionPeriodOptions
const chatHistoryRetentionOptions = retentionPeriodOptions

const allToolsFlattened = computed(() => {
  return Object.values(toolsByModule.value)
    .flat()
    .map((tool) => ({
      label: tool.name,
      value: tool.id,
    }))
})

// Methods
const handleToggleAiAgents = (enabled) => {
  settings.enable = enabled

  // Reset portal selection if disabling
  if (!enabled) {
    settings.activePortalType = null
  }
}

const handlePortalToggle = (portalKey, checked) => {
  const current = settings.activePortalType

  if (checked) {
    if (!current) {
      settings.activePortalType = portalKey
    } else if (current !== portalKey && current !== 'both') {
      settings.activePortalType = 'both'
    }
  } else {
    if (current === 'both') {
      settings.activePortalType =
        portalKey === 'support_portal' ? 'technician_portal' : 'support_portal'
    } else if (current === portalKey) {
      settings.activePortalType = null
    }
  }
}

const handleMemoryRetentionChange = (value) => {
  settings.memoryRetentionPeriod = value

  // Reset custom days if not custom
  if (value !== 'custom') {
    settings.customMemoryRetentionDays = null
  }
}

const handleChatHistoryRetentionChange = (value) => {
  settings.chatHistoryRetentionPeriod = value

  // Reset custom days if not custom
  if (value !== 'custom') {
    settings.customChatHistoryRetentionDays = null
  }
}

const handleModelAccessPolicyChange = (value) => {
  settings.modelAccessPolicyMode = value
}

const handleBlockedModelsChange = (models) => {
  settings.blockedModels = models
  // TODO: Send alert to running sessions if their model becomes restricted
}

const handleDisableToolsChange = (tools) => {
  settings.disableTools = tools
  // TODO: Send alert to running sessions if their tools become restricted
}

const handleToolsAdded = (tools) => {
  settings.disableTools = tools || []
}

const fetchToolsSupportedData = async () => {
  try {
    const response = await getAiStudioToolsSupportedDataApi()

    if (response.modules?.length) {
      modules.value = response.modules
    }

    if (response.toolsByModule && Object.keys(response.toolsByModule).length > 0) {
      toolsByModule.value = response.toolsByModule
      groupsByModule.value = response.groupsByModule || {}
    }
  } catch (error) {
    console.error('Failed to fetch supported knowledge tools data', error)
  }
}

const onTopicsSave = (topics) => {
  settings.topicConfig.topics = topics || []
  topicsDrawerOpen.value = false
}

const onBlockedWordsSave = (words) => {
  settings.blockedWordsConfig.blockedWords = words || []
  wordsDrawerOpen.value = false
}

const removeBlockedWord = async (index) => {
  try {
    loading.value = true
    // TODO: Call API to remove blocked word
    await new Promise((resolve) => setTimeout(resolve, 300))
    settings.blockedWordsConfig.blockedWords.splice(index, 1)
  } catch (error) {
    // silently ignore
  } finally {
    loading.value = false
  }
}

const updatePiiConfigEnabled = (val) => {
  if (!settings.piiConfig) {
    settings.piiConfig = { enabled: false, entities: [] }
  }
  settings.piiConfig.enabled = val
}

const updatePiiConfigEntities = (val) => {
  if (!settings.piiConfig) {
    settings.piiConfig = { enabled: false, entities: [] }
  }
  settings.piiConfig.entities = val
}

const onPiiSave = (list) => {
  if (!settings.piiConfig) {
    settings.piiConfig = { enabled: true, entities: [] }
  }
  settings.piiConfig.entities = list.slice()
  piiDrawerOpen.value = false
}

const updateTopicConfigEnabled = (val) => {
  if (!settings.topicConfig) {
    settings.topicConfig = { enabled: false, topics: [] }
  }
  settings.topicConfig.enabled = val
}

const updateBlockedWordsConfigEnabled = (val) => {
  if (!settings.blockedWordsConfig) {
    settings.blockedWordsConfig = { enabled: false, blockedWords: [] }
  }
  settings.blockedWordsConfig.enabled = val
}

const { setAiGovernanceConfig, fetchAiGovernanceConfig } = useAiGovernanceMethods()
const { aiGovernanceConfig } = useAiGovernanceComputed()

// Watch for store changes (like socket refresh) and update local settings
watch(
  aiGovernanceConfig,
  (newConfig) => {
    if (newConfig && !loading.value) {
      const cloned = cloneDeep(newConfig)
      Object.assign(settings, cloned)
      originalSettings.value = cloneDeep(settings)
    }
  },
  { deep: true }
)

// Main update handler
const handleUpdateSettings = async () => {
  try {
    loading.value = true

    // Identify changed settings using the standard utility
    const changedSettings = originalSettings.value
      ? getChangedProperties(originalSettings.value, settings)
      : settings

    if (
      'memoryRetentionPeriod' in changedSettings ||
      'customMemoryRetentionDays' in changedSettings
    ) {
      changedSettings.memoryRetentionPeriod = settings.memoryRetentionPeriod
      changedSettings.customMemoryRetentionDays = settings.customMemoryRetentionDays
    }
    if (
      'chatHistoryRetentionPeriod' in changedSettings ||
      'customChatHistoryRetentionDays' in changedSettings
    ) {
      changedSettings.chatHistoryRetentionPeriod = settings.chatHistoryRetentionPeriod
      changedSettings.customChatHistoryRetentionDays = settings.customChatHistoryRetentionDays
    }

    // Only call API if there are changes
    if (Object.keys(changedSettings).length === 0) {
      loading.value = false
      return
    }

    const updated = await updateAiGovernanceConfigApi(changedSettings)
    if (updated) {
      Object.assign(settings, updated)
      originalSettings.value = cloneDeep(settings)
      setAiGovernanceConfig(updated)
    }
  } catch (error) {
    console.error('Failed to update AI governance settings:', error)
  } finally {
    loading.value = false
  }
}

// Lifecycle
onMounted(async () => {
  if (!availableModules.value.includes(constants.AI_STUDIO)) {
    return
  }

  try {
    loading.value = true
    await fetchToolsSupportedData()
    const config = await fetchAiGovernanceConfig()

    // Use clone so local settings don't share refs with store (mutations would trigger watch and wipe diff)
    const cloned = cloneDeep(config)
    Object.assign(settings, cloned)
    originalSettings.value = cloneDeep(settings)
  } catch (error) {
    console.error('Failed to load AI governance config:', error)
    // Settings will use default values
  } finally {
    loading.value = false
  }
})

defineExpose({
  loading,
  handleUpdateSettings,
})
</script>
