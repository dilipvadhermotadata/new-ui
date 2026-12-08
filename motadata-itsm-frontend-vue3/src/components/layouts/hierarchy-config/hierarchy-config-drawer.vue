<template>
  <FlotoAnchorLink
    :aria-label="t('value_configuration', { value: tc(moduleName) })"
    @click="trigger"
    class="!flex !items-center"
  >
    <slot>
      {{ t('value_configuration', { value: tc(moduleName) }) }}
      <MIcon name="cog" size="lg" class="mx-1" />
    </slot>
    <FlotoDrawerForm
      ref="drawerRef"
      :open="isDrawerOpen"
      width="60%"
      @show="onShow"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ t('value_configurations', { value: tc(moduleName) }) }}
      </template>
      <MRow :gutter="0" class="px-2">
        <MCol v-if="hasRequestModule" :size="12" class="m-1">
          <MCheckbox
            :checked="formData.allowedRequestLeafNode"
            @change="(val) => (formData.allowedRequestLeafNode = val)"
          >
            {{ tc('request_leaf_node') }}
          </MCheckbox>
        </MCol>
        <MCol v-if="hasProblemModule" :size="12" class="m-1">
          <MCheckbox
            :checked="formData.allowedProblemLeafNode"
            @change="(val) => (formData.allowedProblemLeafNode = val)"
          >
            {{ tc('problem_leaf_node') }}
          </MCheckbox>
        </MCol>
        <MCol v-if="hasChangeModule" :size="12" class="m-1">
          <MCheckbox
            :checked="formData.allowedChangeLeafNode"
            @change="(val) => (formData.allowedChangeLeafNode = val)"
          >
            {{ tc('change_leaf_node') }}
          </MCheckbox>
        </MCol>
        <MCol v-if="hasReleaseModule" :size="12" class="m-1">
          <MCheckbox
            :checked="formData.allowedReleaseLeafNode"
            @change="(val) => (formData.allowedReleaseLeafNode = val)"
          >
            {{ tc('release_leaf_node') }}
          </MCheckbox>
        </MCol>
        <MCol v-if="hasAssetModule && moduleName === Constants.CATEGORY" :size="12" class="m-1">
          <MCheckbox
            :checked="formData.allowedAssetLeafNode"
            @change="(val) => (formData.allowedAssetLeafNode = val)"
          >
            {{ tc('asset_leaf_node') }}
          </MCheckbox>
        </MCol>
        <MCol :size="12" class="m-1">
          <MCheckbox
            :checked="formData.reportHierarchy"
            @change="(val) => (formData.reportHierarchy = val)"
          >
            {{ t('hierarchy_report', { modulename: tc(moduleName) }) }}
          </MCheckbox>
        </MCol>
        <template v-if="moduleName === Constants.CATEGORY">
          <MCol :size="24" class="my-4">
            <MTab v-model:activeKey="activeModule">
              <MTabPane v-if="hasRequestModule" :key="Constants.REQUEST" :tab="tc('request')" />
              <MTabPane v-if="hasProblemModule" :key="Constants.PROBLEM" :tab="tc('problem')" />
              <MTabPane v-if="hasChangeModule" :key="Constants.CHANGE" :tab="tc('change')" />
              <MTabPane v-if="hasReleaseModule" :key="Constants.RELEASE" :tab="tc('release')" />
            </MTab>
          </MCol>
          <MCol v-if="activeModuleIndex !== -1" :key="activeModule" :size="12">
            <FlotoFormItem
              id="content"
              v-model="formData.categoryPrefixList[activeModuleIndex].defaultCategoryPrefix"
              :label="t('default_category_prefix')"
              class="category-prefix-style block"
              :placeholder="t('default_category_prefix')"
              :rules="categoryPrefixValidationRules"
            >
              <template v-slot:before-input>
                <KeywordSelector
                  ref="keywordPopup"
                  :available-keywords="availableKeywords"
                  :module-name="moduleName"
                  placement="bottomRight"
                  @selected="insertKeywordForCategoryPrefix"
                  @hide="prefixKeywordSelectorHide"
                />
              </template>
              <template v-slot:after-input>
                <span class="my-4">
                  <b> {{ `${tc('preview')}: ` }} </b>
                  <span style="text-transform: uppercase">
                    {{
                      resolveKeywords(
                        formData.categoryPrefixList[activeModuleIndex].defaultCategoryPrefix
                      )
                    }}
                  </span>
                </span>
              </template>
            </FlotoFormItem>
          </MCol>
          <MCol v-if="activeModuleIndex !== -1" :key="`${activeModule}-starting`" :size="12">
            <FlotoFormItem
              :id="`${activeModule}-starting-number`"
              v-model="formData.categoryPrefixList[activeModuleIndex].startingNumber"
              :label="t('starting_number')"
              :placeholder="t('starting_number')"
              type="number"
              :precision="0"
              :rules="validationRules"
            >
              <template v-slot:after-input>
                <span class="my-4">
                  <b>{{ t('current_value_number', { value: tc(activeModule) }) }}</b>
                  <span style="text-transform: uppercase">
                    {{ formData.categoryPrefixList[activeModuleIndex].currentTicketNumber }}
                  </span>
                </span>
              </template>
            </FlotoFormItem>
          </MCol>
          <MCol v-if="activeModuleIndex !== -1" :key="`${activeModule}-padding`" :size="12">
            <FlotoFormItem
              :id="`${activeModule}-padding-number`"
              v-model="formData.categoryPrefixList[activeModuleIndex].numberPadding"
              :label="`${t('value_sequence_number_padding', {
                value: t(activeModule),
              })} `"
              :placeholder="
                t('value_sequence_number_padding', {
                  value: tc(activeModule),
                })
              "
              type="number"
              :rules="validationRulesNumberPadding"
              :precision="0"
            />
          </MCol>
          <MCol v-if="activeModuleIndex !== -1" :key="`${activeModule}-company`">
            <CompanyWiseCategoryMapping
              v-if="enableMsp && activeModule === Constants.REQUEST"
              :value="formData.categoryPrefixList[activeModuleIndex].companyWisePrefix"
              :module-name="activeModule"
              :label="tc('default_add_company_prefix')"
              :available-company-category-keywords="availableKeywords"
              @change="onCompanyWisePrefixChange"
            />
          </MCol>
        </template>
      </MRow>
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useMspConfigComputed, useMspConfigMethods } from '@/state/msp-config/helpers'
import { useCategoryConfigComputed, useCategoryConfigMethods } from '@/state/category/helpers'
import { useDepartmentConfigComputed, useDepartmentConfigMethods } from '@/state/department/helpers'
import { useLocationConfigComputed, useLocationConfigMethods } from '@/state/location/helpers'
import { updateHierarchyConfigApi } from '@/components/layouts/hierarchy-config/hierarchy-api'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import CompanyWiseCategoryMapping from '@/modules/category/components/company-wise-category-mapping.vue'

defineOptions({ name: 'HierarchyConfigDrawer' })

const { t, tc, __t } = useI18n()
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { enableMsp } = useMspConfigComputed()
const { fetchMspConfigs } = useMspConfigMethods()
const { categoryConfig } = useCategoryConfigComputed()
const { fetchCategoryConfig } = useCategoryConfigMethods()
const { departmentConfig } = useDepartmentConfigComputed()
const { fetchDepartmentConfig } = useDepartmentConfigMethods()
const { locationConfig } = useLocationConfigComputed()
const { locationConfigFetch } = useLocationConfigMethods()

const props = defineProps({
  moduleName: { type: String, required: true },
  availableKeywords: { type: Object, default: undefined },
})

// fetchMspConfigs is called here (not at top-level) because enableMsp is needed only when the
// drawer renders — MSP config is used to conditionally show the company-wise prefix section.
// Top-level script setup runs before the component mounts, which can cause race conditions
// with store hydration; onMounted guarantees the component tree is ready.
onMounted(() => {
  fetchMspConfigs()
})

const isDrawerOpen = ref(false)
const formData = ref({})
const prefixCount = ref(0)
const unTouchedData = ref({})
const activeModule = ref('request')

const hasRequestModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.REQUEST) >= 0
)
const hasProblemModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.PROBLEM) >= 0
)
const hasChangeModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.CHANGE) >= 0
)
const hasReleaseModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.RELEASE) >= 0
)
const hasAssetModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.ASSET) >= 0
)

const activeModuleIndex = computed(() => {
  if (props.moduleName === Constants.CATEGORY && formData.value.categoryPrefixList) {
    return formData.value.categoryPrefixList.findIndex(
      (item) => item.managedModel === activeModule.value
    )
  }
  return -1
})

const activeModuleConfig = computed(() => {
  if (activeModuleIndex.value !== -1) {
    return formData.value.categoryPrefixList[activeModuleIndex.value]
  }
  return {}
})

const currentNumberKey = computed(() => {
  return `curruent${activeModule.value.charAt(0).toUpperCase()}${activeModule.value.slice(1)}Number`
})

const moduleConfigItems = computed(() => {
  const items = []
  if (hasRequestModule.value) {
    items.push({
      name: Constants.REQUEST,
      key: 'allowedRequestLeafNode',
      labelKey: 'request_leaf_node',
    })
  }
  if (hasProblemModule.value) {
    items.push({
      name: Constants.PROBLEM,
      key: 'allowedProblemLeafNode',
      labelKey: 'problem_leaf_node',
    })
  }
  if (hasChangeModule.value) {
    items.push({
      name: Constants.CHANGE,
      key: 'allowedChangeLeafNode',
      labelKey: 'change_leaf_node',
    })
  }
  if (hasReleaseModule.value) {
    items.push({
      name: Constants.RELEASE,
      key: 'allowedReleaseLeafNode',
      labelKey: 'release_leaf_node',
    })
  }
  if (hasAssetModule.value && props.moduleName === Constants.CATEGORY) {
    items.push({
      name: Constants.ASSET,
      key: 'allowedAssetLeafNode',
      labelKey: 'asset_leaf_node',
    })
  }
  return items
})

const validationRules = computed(() => {
  const rules = {}
  const config = activeModuleConfig.value
  const unTouchedConfig = ((unTouchedData.value || {}).categoryPrefixList || []).find(
    (item) => item.managedModel === activeModule.value
  )

  const currentNumber = formData.value[currentNumberKey.value] || config.currentTicketNumber

  if (
    unTouchedConfig &&
    unTouchedConfig.startingNumber !== config.startingNumber &&
    config.startingNumber <= currentNumber
  ) {
    rules.min_value = (currentNumber || 0) + 1
  }
  if (unTouchedConfig && unTouchedConfig.startingNumber !== 0 && config.startingNumber === 0) {
    rules.nonzero = true
  }
  return rules
})

const validationRulesNumberPadding = computed(() => ({
  min_value: 1,
  max_value: 14,
}))

const categoryPrefixValidationRules = computed(() => {
  const rules = {
    string_without_space: true,
    required: true,
  }
  if (prefixCount.value < 2) {
    rules.min_value = 2
  }
  if (prefixCount.value > 24) {
    rules.max_value = 24
  }
  return rules
})

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 250)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function onShow() {
  activeModule.value = 'request'
  if (props.moduleName === Constants.CATEGORY) {
    const config = JSON.parse(JSON.stringify(categoryConfig.value))
    const modules = [
      {
        name: Constants.REQUEST,
        prefix: 'REQUEST',
        start: 1000,
        padding: 2,
      },
      {
        name: Constants.PROBLEM,
        prefix: 'PROBLEM',
        start: 500,
        padding: 2,
      },
      {
        name: Constants.CHANGE,
        prefix: 'CHANGE',
        start: 250,
        padding: 2,
      },
      {
        name: Constants.RELEASE,
        prefix: 'RELEASE',
        start: 100,
        padding: 2,
      },
    ]

    if (!config.categoryPrefixList) {
      config.categoryPrefixList = []
    }

    modules.forEach((m) => {
      const exists = config.categoryPrefixList.find((item) => item.managedModel === m.name)
      if (!exists) {
        config.categoryPrefixList.push({
          managedModel: m.name,
          defaultCategoryPrefix:
            (m.name === Constants.REQUEST && config.requestDefaultCategoryPrefix) || m.prefix,
          startingNumber: (m.name === Constants.REQUEST && config.requestStartingNumber) || m.start,
          numberPadding: (m.name === Constants.REQUEST && config.requestNumberPadding) || m.padding,
          companyWisePrefix: (m.name === Constants.REQUEST && config.companyWisePrefix) || [],
          currentTicketNumber:
            m.name === Constants.REQUEST ? config.currentTicketNumber : undefined,
        })
      }
    })

    formData.value = config
    unTouchedData.value = JSON.parse(JSON.stringify(config))
  } else if (props.moduleName === Constants.DEPARTMENT) {
    formData.value = { ...departmentConfig.value }
  } else if (props.moduleName === Constants.LOCATION) {
    formData.value = { ...locationConfig.value }
  }
}

// transformHierarchyConfigForServer sends companyWisePrefix in two places:
//   1. categoryPrefixList[x].companyWisePrefix  — per-module field (newer structure)
//   2. top-level companyWisePrefix              — legacy field kept for backward compatibility
// The @change handler from CompanyWiseCategoryMapping only updated field (1). Field (2) stayed
// stale from onShow(), so the server silently saved the old data. Both must be kept in sync.
function onCompanyWisePrefixChange(value) {
  formData.value.categoryPrefixList[activeModuleIndex.value].companyWisePrefix = value
  formData.value.companyWisePrefix = value
}

function handleSubmit() {
  return updateHierarchyConfigApi(props.moduleName, formData.value).then(() => {
    if (props.moduleName === Constants.CATEGORY) {
      fetchCategoryConfig()
    } else if (props.moduleName === Constants.DEPARTMENT) {
      fetchDepartmentConfig()
    } else if (props.moduleName === Constants.LOCATION) {
      locationConfigFetch()
    }
    cancelAction()
  })
}

function insertKeywordForCategoryPrefix(keyword) {
  const el = document.querySelector('#content input')
  if (!el) return
  const currentSelection = el.selectionStart
  const requestBody = `${(el.value || '').substr(
    0,
    currentSelection
  )}#$#${keyword.keyword}#$#${(el.value || '').substr(currentSelection)}`

  const config = activeModuleConfig.value
  config.defaultCategoryPrefix = requestBody.split('#$#').join('')

  setTimeout(() => {
    el.focus()
    el.selectionStart = currentSelection + keyword.keyword.length + 2
  })
}

function resolveKeywords(catPrefix) {
  catPrefix = (catPrefix || '').toUpperCase()
  if (catPrefix.length > 0) {
    const keywordRegex = /({#).*?(#})/g
    const extractFormat = /(?<={#)(.*?)(?=#})/g
    const correction = {
      '#M#': '#MM#',
      '#D#': '#DD#',
    }
    Object.keys(correction).forEach((key) => {
      catPrefix = catPrefix.replaceAll(key, correction[key])
    })
    let addedKeywords = catPrefix.match(keywordRegex) || []
    let resolvedKeywords = []
    addedKeywords.forEach((keyword) => {
      let currentKeyword = keyword.match(extractFormat)
      if (currentKeyword[0]) {
        resolvedKeywords.push(Moment().format(currentKeyword[0]))
      } else {
        resolvedKeywords.push('')
      }
    })
    let previewText = catPrefix
    for (let i = 0; i < addedKeywords.length; i++) {
      let newRegex = new RegExp(addedKeywords[i], 'g')
      previewText = previewText.replace(newRegex, resolvedKeywords[i])
    }
    prefixCount.value = previewText.length
    return previewText
  }
}

function prefixKeywordSelectorHide() {
  const el = document.querySelector('#content input')
  if (el) el.focus()
}

unTouchedData.value = categoryConfig.value
if (props.moduleName === Constants.CATEGORY) {
  fetchCategoryConfig()
} else if (props.moduleName === Constants.DEPARTMENT) {
  fetchDepartmentConfig()
} else if (props.moduleName === Constants.LOCATION) {
  locationConfigFetch()
}
</script>

<style lang="less">
.category-prefix-style {
  input {
    text-transform: uppercase;
  }
}
</style>
