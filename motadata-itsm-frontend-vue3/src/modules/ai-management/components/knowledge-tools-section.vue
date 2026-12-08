<template>
  <!-- Attach Knowledge Collections -->
  <MRow :gutter="0">
    <MCol :size="12">
      <FlotoFormItem
        id="knowledge-collections"
        v-model="formData.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds"
        :label="t('attach_knowledge_collections')"
      >
        <FlotoTreePicker
          v-model:value="formData.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds"
          :options="knowledgeCollectionOptions"
          as-input
          multiple
          searchable
          only-leaf-node-selectable
          :placeholder="t('select_knowledge_collections')"
          :disabled="disabled"
          placement="bottomLeft"
        >
          <template #expand-icon="{ isExpanded }">
            <span class="relative flex items-center cursor-pointer">
              <MIcon
                name="chevron-right"
                size="lg"
                class="transition-transform"
                :class="{ 'rotate-90': isExpanded }"
              />
            </span>
          </template>
          <template #item="{ item, isExpanded }">
            <div class="flex items-center min-w-0">
              <template v-if="item.children && item.children.length">
                <MIcon
                  :name="isExpanded ? 'folder-open' : 'folder'"
                  class="mr-2 text-neutral-light"
                />
              </template>
              <span class="min-w-0 text-ellipsis">{{ item.name }}</span>
            </div>
          </template>
        </FlotoTreePicker>
      </FlotoFormItem>
    </MCol>
  </MRow>

  <!-- Numeric controls and Scope Threshold -->
  <MRow :gutter="16">
    <MCol :size="6">
      <FlotoFormItem
        id="top-k"
        v-model="formData.aiKnowledgeRetrievalConfig.topK"
        type="number"
        :min="1"
        :max="10"
        :precision="0"
        :disabled="disabled"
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
    </MCol>
    <MCol :size="6">
      <AiThresholdSlider
        v-model="formData.aiKnowledgeRetrievalConfig.vectorScore"
        :label="t('scope_threshold')"
        :tooltip-hint="t('scope_threshold_hint')"
        :min="0"
        :max="1"
        :step="0.1"
        :disabled="disabled"
      />
    </MCol>
  </MRow>

  <!-- Tools selection box -->
  <MCard class="!my-2 knowledge-tools-card">
    <div class="flex items-center justify-between">
      <div class="flex items-center">
        <MButton
          :id="1"
          tabindex="0"
          variant="transparent"
          aria-label="Knowledge Tools"
          class="section-icon-button knowledge-tools-icon"
        >
          <MIcon name="knowledge-tools" size="lg" />
        </MButton>
        <div class="ml-2">
          <div class="text-md">
            {{
              getToolsCount > 0 ? getToolsCount + ' ' + t('tools_selected') : t('no_tools_selected')
            }}
          </div>
          <div class="text-sm text-neutral">
            {{ toolsEmptySubtitle }}
          </div>
        </div>
      </div>
      <MButton
        v-if="!toolsDisabled || getToolsCount > 0"
        variant="default"
        class="!flex items-center justify-center"
        @click="handleAddTools"
      >
        <MIcon name="plus" />
        <span class="ml-1">{{ getToolsCount > 0 ? t('manage_tools') : t('add_tools') }}</span>
      </MButton>
    </div>
  </MCard>

  <!-- Tools Selection Drawer -->
  <ToolsSelectionDrawer
    v-model:open="drawerOpen"
    :selected-tools="convertToolsToArray(formData?.tools)"
    :modules="modules"
    :disabled-tools="aiGovernanceConfig?.disableTools || []"
    :tools="toolsByModule"
    :groups="groupsByModule"
    :disabled="toolsDisabled"
    @add="handleToolsAdded"
  />
</template>

<script setup>
import { computed, onMounted, ref, watchEffect } from 'vue'
import AiThresholdSlider from './ai-threshold-slider.vue'
import ToolsSelectionDrawer from './tools-selection-drawer.vue'
import { useI18n } from '@/composables/useI18n'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import {
  getAiStudioToolsSupportedDataApi,
  getAiKnowledgeSetTreeApi,
} from '@/modules/ai-management/ai-management-api.js'
import { useAiGovernanceComputed } from '@/state/ai-governance/helpers'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  oobMode: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()
const { aiGovernanceConfig } = useAiGovernanceComputed()

// Tools are disabled in oobMode or when disabled prop is true
const toolsDisabled = computed(() => props.disabled || props.oobMode)

const formData = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const createDefaultAiKnowledgeRetrievalConfig = () => ({
  aiKnowledgeSetIds: [],
  topK: 5,
  vectorScore: 0.6,
})

watchEffect(() => {
  if (!formData.value) {
    return
  }

  if (!formData.value.aiKnowledgeRetrievalConfig) {
    formData.value = {
      ...formData.value,
      aiKnowledgeRetrievalConfig: createDefaultAiKnowledgeRetrievalConfig(),
    }
  }
})

// Collections and supported modules/tools
const knowledgeCollectionOptions = ref()
const modules = ref()
const toolsByModule = ref()
const groupsByModule = ref({})

const toolsEmptySubtitle = computed(() =>
  t('from_available_modules', { count: modules.value?.length || 0 })
)

// Drawer state
const drawerOpen = ref(false)

const getToolsCount = computed(() => {
  if (!formData.value?.tools) return 0

  const externalToolIds = new Set(
    Object.values(toolsByModule.value || {})
      .flat()
      .map((tool) => tool.id)
  )

  if (externalToolIds.size === 0) return 0

  if (typeof formData.value.tools === 'object' && !Array.isArray(formData.value.tools)) {
    return Object.values(formData.value.tools).reduce(
      (sum, ids) =>
        sum + (Array.isArray(ids) ? ids.filter((id) => externalToolIds.has(id)).length : 0),
      0
    )
  }

  if (Array.isArray(formData.value.tools)) {
    return formData.value.tools.filter((id) => externalToolIds.has(id)).length
  }

  return 0
})

const convertToolsToArray = (tools) => {
  if (!tools) return []

  if (Array.isArray(tools)) {
    return tools
  }

  if (typeof tools === 'object') {
    return Object.values(tools).flat()
  }

  return []
}

const fetchSupportedData = async () => {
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

const fetchTreeData = async () => {
  try {
    const quals = []
    quals.push(buildRelationalQualificationStructure('enabled', 'equal', true, 'boolean', 'db'))

    const qualDetails = quals.length ? buildFlatQualificationStructure(quals) : undefined

    const treeResponse = await getAiKnowledgeSetTreeApi(qualDetails)
    if (treeResponse) {
      knowledgeCollectionOptions.value = treeResponse.filter(
        (item) => item.children && item.children.length > 0
      )
    }
  } catch (error) {
    console.error('Failed to fetch tree data', error)
  }
}

onMounted(() => {
  fetchSupportedData()
  fetchTreeData()
})

// Handlers
const handleAddTools = () => {
  drawerOpen.value = true
}

const handleToolsAdded = (tools) => {
  const updatedFormData = {
    ...formData.value,
    tools,
  }

  formData.value = updatedFormData
}
</script>

<style scoped>
.knowledge-tools-card {
  background: var(--gradient-bg) !important;
  border: 1px solid var(--border-color) !important;
}
.knowledge-tools-icon,
.knowledge-tools-icon:hover,
.knowledge-tools-icon:focus,
.knowledge-tools-icon:active {
  background-color: var(--ai-agent-knowledge-bg) !important;
  color: var(--indigo-600) !important;
  box-shadow: none !important;
  cursor: default !important;
}
.ant-slider-handle {
  top: -4px !important;
}
.ant-slider-horizontal .ant-slider-rail {
  height: '8px' !important;
}
.ant-slider-track {
  height: '8px' !important;
}
</style>
