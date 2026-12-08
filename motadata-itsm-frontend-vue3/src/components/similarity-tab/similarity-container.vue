<template>
  <div class="flex flex-col flex-1 min-w-0">
    <CustomTabs
      :model-value="currentTab"
      :tabs="
        leftSideTabOptions.map((tab) => ({
          key: tab.moduleName,
          label: `${tab.title} `,
          count: similarityCount[tab.moduleName] || 0,
          icon: getIcon(tab.moduleName),
        }))
      "
      @update:model-value="currentTab = $event"
    >
      <SimilarityContent
        v-if="currentTabDetails.moduleName === currentTab"
        :key="renderCount"
        :disabled="disabled"
        :source-module-name="moduleName"
        :destination-module-name="currentTabDetails.moduleName"
        :source-id="resourceId"
        :source="resource"
        :title="currentTabDetails.title"
        :is-approval="isApproval"
        no-height
      />
    </CustomTabs>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import SimilarityContent from './similarity-content.vue'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import {
  useAiTextIntelligenceComputed,
  useAiTextIntelligenceMethods,
} from '@/state/ai-text-intelligence/helpers'
import { getIcon } from '@utils/get-icon'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license'

// Props
const props = defineProps({
  allowedModules: {
    type: Array,
    default: () => [],
  },
  excludedModules: {
    type: Array,
    default: () => [],
  },
  resourceId: {
    type: Number,
    required: true,
  },
  resource: {
    type: Object,
    default: () => ({}),
  },
  moduleName: {
    type: String,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  defaultActive: {
    type: String,
    default: undefined,
  },
  isApproval: {
    type: Boolean,
    default: false,
  },
  noHeight: {
    type: Boolean,
    default: false,
  },
})

const { tc } = useI18n()
const { availableModules } = useLicenseComputed()
const { isEnabled: isSimilarityEnabled } = useAiTextIntelligenceComputed(constants.AI_SIMILARITY)
const { fetchAllAiConfigs } = useAiTextIntelligenceMethods()

// Reactive state
const renderCount = ref(1)
const currentTab = ref(props.defaultActive)
const similarityCount = ref({})
const enabledModules = ref([])

// All available tabs configuration
const allAvailableTabs = [
  {
    moduleName: constants.REQUEST,
    title: tc('incident'),
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.REQUEST) >= 0,
  },
  {
    moduleName: constants.PROBLEM,
    title: tc('problem'),
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.PROBLEM) >= 0,
  },
  {
    moduleName: constants.CHANGE,
    title: tc('change'),
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.CHANGE) >= 0,
  },
]

// Computed
const allTabs = computed(() => {
  return allAvailableTabs.filter(
    (t) =>
      enabledModules.value.includes(t.moduleName) &&
      t.isModuleAvailable(availableModules.value || [])
  )
})

const tabs = computed(() => {
  let result = allTabs.value || []
  if (props.allowedModules && props.allowedModules.length) {
    result = result.filter((t) => props.allowedModules.indexOf(t.moduleName) >= 0)
  }
  if (props.excludedModules && props.excludedModules.length) {
    result = result.filter((t) => props.excludedModules.indexOf(t.moduleName) < 0)
  }
  return result
})

const leftSideTabOptions = computed(() => {
  return (tabs.value || [])
    .filter((tab) => tab.moduleName !== constants.SERVICE_CATALOG)
    .map((tab) => ({
      ...tab,
      title: tab.moduleName === constants.REQUEST ? tc('request') : tab.title,
    }))
})

const currentTabDetails = computed(() => {
  return (leftSideTabOptions.value || []).find((t) => t.moduleName === currentTab.value) || {}
})

// Methods
const init = async () => {
  try {
    await fetchAllAiConfigs()
    if (isSimilarityEnabled.value) {
      enabledModules.value = [constants.REQUEST, constants.PROBLEM, constants.CHANGE]
    }
  } catch (error) {
    console.error('Error fetching similarity config:', error)
  }
}

// Watchers
watch(
  tabs,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      currentTab.value = currentTab.value || (tabs.value[0] || {}).moduleName || constants.REQUEST
    }
  },
  { immediate: true }
)

watch(
  currentTab,
  () => {
    renderCount.value++
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  init()
})
</script>

<style lang="less">
.relation-header {
  background-color: var(--page-background-color);
}
</style>
