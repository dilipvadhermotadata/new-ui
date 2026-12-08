<template>
  <FlotoFixedView>
    <FlotoPageHeader class="px-4 dashboard-page-header" :use-padding="false">
      <!-- <template #title>
        <div class="flex flex-col">
          {{ t('vector_store') }}
          <span class="text-neutral-darker font-normal text-sm">
            {{ t('vector_store_description') }}
          </span>
        </div>
      </template> -->

      <template #after-title>
        <div class="inline-flex items-center gap-2">
          <MTooltip>
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="init"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>

          <MDropdown :open="regenDropdownOpen" trigger="click" @openChange="setRegenDropdownOpen">
            <template #trigger>
              <MButton
                variant="neutral-lighter"
                :loading="isProcessRunning"
                :disabled="!similarityC.isEnabled.value"
              >
                {{ tc('regenerate_embedding', 2) }}
                <MIcon name="chevron-down" size="xs" class="ml-1" />
              </MButton>
            </template>
            <template #menu>
              <!-- Custom #menu slot replaces MMenu, so the surface background must be set here
                   or the overlay renders transparent over the page. -->
              <div
                class="rounded-md shadow-lg p-2 min-w-[200px]"
                style="background-color: var(--dropdown-background)"
              >
                <div
                  v-for="moduleName in enabledModuleNames"
                  :key="moduleName"
                  class="px-3 py-1.5 rounded cursor-pointer"
                  @click.stop="selectedModulesMap[moduleName] = !selectedModulesMap[moduleName]"
                >
                  <MCheckbox
                    :checked="selectedModulesMap[moduleName]"
                    @click.stop
                    @change="(val) => (selectedModulesMap[moduleName] = val)"
                  >
                    {{ tc(moduleName) }}
                  </MCheckbox>
                </div>
                <div class="mt-2 pt-2 border-t border-neutral-lighter flex justify-end px-1">
                  <MButton
                    variant="primary"
                    :loading="isProcessRunning"
                    :disabled="!Object.values(selectedModulesMap).some((v) => v)"
                    @click="handleRegenerate"
                  >
                    {{ t('regenerate') }}
                  </MButton>
                </div>
              </div>
            </template>
          </MDropdown>

          <EmbeddingHistoryDrawer />
        </div>
      </template>
    </FlotoPageHeader>

    <FlotoContentLoader :loading="loading" class="h-full">
      <FlotoScrollView class="h-full">
        <div class="px-6 py-4 w-full md:w-2/3 lg:w-1/2">
          <!-- Similarity Config Accordion -->
          <MCollapse v-model:activeKey="similarityActiveKey" class="mb-4">
            <MCollapsePanel key="similarity" :header="t('similarity_settings')">
              <div class="py-4 px-2">
                <div class="flex gap-4 mb-4 vector-field-container">
                  <MFormItem required class="flex-1">
                    <template #label>
                      <div class="flex items-center">
                        <span class="text-neutral-darker">{{ `${t('similarity_score')}` }}</span>
                        <MTooltip class="ml-1">
                          <template #trigger>
                            <MIcon name="info-circle" class="text-primary" />
                          </template>
                          {{ t('similarity_score_info') }}
                        </MTooltip>
                      </div>
                    </template>
                    <MInputNumber
                      v-model="similarityConfig.similarityScore"
                      :min="0"
                      :max="1"
                      :step="0.1"
                      :precision="2"
                      class="w-full"
                    />
                  </MFormItem>

                  <MFormItem class="flex-1">
                    <template #label>
                      <div class="flex items-center">
                        <span class="text-neutral-darker">{{ t('maximum_results') }}</span>
                        <MTooltip class="ml-1">
                          <template #trigger>
                            <MIcon name="info-circle" class="text-primary" />
                          </template>
                          {{ t('max_result_count_info') }}
                        </MTooltip>
                      </div>
                    </template>
                    <MInputNumber
                      v-model="similarityConfig.resultCount"
                      :max="999"
                      :precision="0"
                      class="w-full"
                    />
                  </MFormItem>
                </div>
                <div class="flex justify-end">
                  <MButton type="primary" :loading="savingSimilarity" @click="handleSaveSimilarity">
                    {{ t('update') }}
                  </MButton>
                </div>
              </div>
            </MCollapsePanel>
          </MCollapse>

          <MCollapse v-if="enabledModuleNames.length" v-model:activeKey="activeKeys">
            <MCollapsePanel
              v-for="moduleName in enabledModuleNames"
              :key="moduleName"
              :header="tc(moduleName)"
            >
              <div class="py-2">
                <FlotoDropdownPicker
                  v-model="formData.model[moduleName]"
                  :options="moduleSupportedData[moduleName] || []"
                  as-input
                  multiple
                  searchable
                  :allow-clear="false"
                  @change="(val) => handleChangeParameter(val, moduleName)"
                />
                <div class="flex justify-end mt-3">
                  <MButton
                    :loading="processingMap[moduleName]"
                    :disabled="
                      !formData.model[moduleName] || formData.model[moduleName].length === 0
                    "
                    @click="handleUpdateParameters(moduleName)"
                  >
                    {{ t('update') }}
                  </MButton>
                </div>
              </div>
            </MCollapsePanel>
          </MCollapse>
          <div v-else class="text-center text-gray-500 mt-10">
            {{ t('no_module_enabled') }}
          </div>
        </div>
      </FlotoScrollView>
    </FlotoContentLoader>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import {
  useAiTextIntelligenceComputed,
  useAiTextIntelligenceMethods,
} from '@/state/ai-text-intelligence'
import {
  getSimilarityConfigApi,
  getSupportedDataApi,
  getSimilaryConfigParametersApi,
  updateSimilarityConfiParametergApi,
  updateSimilarityConfigApi,
  regenerateEmbeddingsApi,
  isProcessRunningApi,
} from '../../../ai-management-api'
import EmbeddingHistoryDrawer from './embedding-history-drawer.vue'

defineOptions({
  name: 'ConfigurationTab',
})

const { t, tc } = useI18n()

const { availableModules } = useLicenseComputed()

// State
const loading = ref(true)
const enabledModuleNames = computed(() => {
  const licensedModules = [
    constants.REQUEST,
    constants.PROBLEM,
    constants.CHANGE,
    constants.RELEASE,
  ]
  const filtered = licensedModules.filter((mod) => (availableModules.value || []).includes(mod))

  return [...filtered, constants.KNOWLEDGE]
})
const activeKeys = ref([])

watch(
  enabledModuleNames,
  (newVal) => {
    if (newVal.length > 0 && activeKeys.value.length === 0) {
      activeKeys.value = [...newVal]
    }
  },
  { immediate: true }
)
const formData = ref({
  model: {},
})
const moduleSupportedData = ref({})
const processingMap = ref({})

const isProcessRunning = ref(false)
const similarityActiveKey = ref([])
const regenDropdownOpen = ref(false)
const selectedModulesMap = ref({
  [constants.REQUEST]: false,
  [constants.PROBLEM]: false,
  [constants.CHANGE]: false,
  [constants.RELEASE]: false,
  [constants.KNOWLEDGE]: false,
})

// AI Text Intelligence helpers
const { fetchAllAiConfigs } = useAiTextIntelligenceMethods()
const similarityC = useAiTextIntelligenceComputed(constants.AI_SIMILARITY)

const similarityConfig = ref({
  similarityScore: 0.7,
  resultCount: 5,
  model: [],
})
const savingSimilarity = ref(false)

// Validation Logic
const requiredParameters = {
  [constants.REQUEST]: ['description', 'subject'],
  [constants.PROBLEM]: ['description', 'subject'],
  [constants.CHANGE]: ['description', 'subject'],
  [constants.KNOWLEDGE]: ['content', 'subject'],
}

// Methods
const init = async () => {
  try {
    loading.value = true
    const [config] = await Promise.all([
      getSimilarityConfigApi(),
      checkIsProcessRunning(),
      fetchAllAiConfigs(),
    ])

    similarityConfig.value = {
      ...config,
      similarityScore: config.similarityScore ?? 0.7,
      resultCount: config.resultCount ?? 5,
      model: config.model || [],
    }
    similarityActiveKey.value = ['similarity']

    // Fetch data for all hardcoded modules
    await Promise.all(enabledModuleNames.value.map((mod) => fetchModelData(mod)))
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const checkIsProcessRunning = async () => {
  try {
    const isRunning = await isProcessRunningApi()
    isProcessRunning.value = isRunning
  } catch (error) {
    // ignore
  }
}

const setRegenDropdownOpen = (open) => {
  regenDropdownOpen.value = open
  if (!open) {
    Object.keys(selectedModulesMap.value).forEach((key) => {
      selectedModulesMap.value[key] = false
    })
  }
}

const handleRegenerate = async () => {
  const selectedModules = Object.keys(selectedModulesMap.value).filter(
    (key) => selectedModulesMap.value[key]
  )

  if (selectedModules.length === 0) return

  try {
    isProcessRunning.value = true
    await regenerateEmbeddingsApi(selectedModules)
    await checkIsProcessRunning()
  } catch (error) {
    isProcessRunning.value = false
  } finally {
    setRegenDropdownOpen(false)
  }
}

const handleSaveSimilarity = async () => {
  try {
    savingSimilarity.value = true
    await updateSimilarityConfigApi({
      ...similarityConfig.value,
      enabled: similarityC.isEnabled.value,
    })
    // Refresh modules if needed, though only score/count changed here
  } catch (error) {
    // ignore
  } finally {
    savingSimilarity.value = false
  }
}

const fetchModelData = async (moduleName) => {
  try {
    // 1. Fetch current selected parameters
    const currentParamsPromise = getSimilaryConfigParametersApi(moduleName)

    // 2. Fetch supported parameters (options)
    // Note: getSupportedDataApi returns objectList or similar
    const supportedData = await getSupportedDataApi(moduleName)
    if (supportedData) {
      moduleSupportedData.value[moduleName] = supportedData.map((item) => ({
        text: item?.displayName || '',
        value: item?.fieldName || '',
        key: item?.fieldName || '',
      }))
    }

    const currentParams = await currentParamsPromise
    formData.value.model[moduleName] = currentParams || []
  } catch (err) {
    console.error(`Error fetching data for ${moduleName}`, err)
    // Initialize empty if failed
    if (!formData.value.model[moduleName]) {
      formData.value.model[moduleName] = []
    }
  }
}

const handleChangeParameter = (newValue, moduleName) => {
  const reqItems = (requiredParameters[moduleName] || []).map((item) => `${moduleName}.${item}`)

  // Check if any required item is missing in newValue
  const isMissingRequired = reqItems.some((req) => !newValue.includes(req))

  // Logic from Vue 2: prevent removal if it was previously present?
  // Actually Vue 2 says: if missing required AND we are potentially removing something (length check)
  // We can just strict check: if required items are missing, warn and revert.

  if (isMissingRequired) {
    // Check if we provided valid value?
    // Revert logic is tricky with v-model.
    // We will show error. The v-model already updated. We should revert it manually?
    // Since function is called on @change, we can check.

    // Ideally we should keep `oldValue`.
    // For simplicity, just error toast. The user will see the value changed but can't save?
    // API might reject or we validate on save too.
    // But Vue 2 logic blocked the update.

    console.error(
      `${(requiredParameters[moduleName] || [])
        .map((item) => tc(item))
        .join(', ')} ${t('required')}`
    )

    // Hack to revert: fetch or store previous.
    // We will just reload params from memory backup if we had one.
    // Or just re-add the missing ones?

    // Let's just re-add missing required params to `newValue`
    const fix = [...new Set([...newValue, ...reqItems])]
    formData.value.model[moduleName] = fix
  }
}

const handleUpdateParameters = async (moduleName) => {
  try {
    processingMap.value[moduleName] = true
    const params = formData.value.model[moduleName] || []
    await updateSimilarityConfiParametergApi(moduleName, params)

    // Refresh
    const data = await getSimilaryConfigParametersApi(moduleName)
    formData.value.model[moduleName] = data
  } catch (err) {
    console.error(err)
  } finally {
    processingMap.value[moduleName] = false
  }
}

onMounted(() => {
  init()
})
</script>
