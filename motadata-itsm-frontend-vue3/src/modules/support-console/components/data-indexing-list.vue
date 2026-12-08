<template>
  <FlotoForm :open="isOpen" width="40%" @submit="handleSubmitReindex">
    <template v-slot:trigger>
      <FlotoAnchorLink
        :aria-label="__t('reindex')"
        class="inline-flex items-center justify-center"
        @click="triggerAction"
      >
        <MIcon name="sync" class="text-neutral-light mr-2" size="lg" />
        <span class="ml-1 action-menu-text">{{ __t('reindex') }}</span>
      </FlotoAnchorLink>
    </template>
    <template v-slot:header>{{ __t('reindex') }}</template>
    <MRow class="my-2" :gutter="0">
      <MCol>
        <MRow :gutter="0">
          <MCol class="mb-1">
            <MCheckbox id="all-checkbox" :checked="selectedAll" @change="handleSelectAll">
              {{ __t('all') }}
            </MCheckbox>
          </MCol>
        </MRow>
        <MCheckboxGroup v-model="selectedModules" class="flex flex-col">
          <MRow v-for="moduleName in allAvailableModules" :key="moduleName.key" :gutter="0">
            <MCol class="mb-1">
              <MCheckbox :id="moduleName.key" :value="moduleName.key">
                {{ moduleName.text }}
              </MCheckbox>
            </MCol>
          </MRow>
        </MCheckboxGroup>
      </MCol>
    </MRow>
    <template v-slot:submit="{ hide, submit }">
      <MButton
        id="reindex-btn"
        type="button"
        :title="t('update')"
        class="mr-2"
        :disabled="!selectedModules.length"
        @click="submit"
      >
        {{ tc('reindex') }}
      </MButton>
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { reindexApi } from '../support-console-api'

defineOptions({ name: 'DataIndexingList' })

const emit = defineEmits(['trigger'])

const { t, tc, __t } = useI18n()
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

// Reactive data
const isOpen = ref(false)
const selectedAll = ref(false)
const selectedModules = ref([])
const reindexProcessing = ref(false)
const recreateIndexProcessing = ref(false)

// Computed — matches Vue 2 logic exactly
const allAvailableModules = computed(() => {
  const licenseModules = availableModules.value || []
  const allowedModules = myAllowedModules.value || []

  const modules = [
    ...(licenseModules.indexOf(Constants.REQUEST) >= 0
      ? [{ text: tc('request'), key: Constants.REQUEST }]
      : []),
    ...(licenseModules.indexOf(Constants.PROBLEM) >= 0
      ? [{ text: tc('problem'), key: Constants.PROBLEM }]
      : []),
    ...(licenseModules.indexOf(Constants.CHANGE) >= 0
      ? [{ text: tc('change'), key: Constants.CHANGE }]
      : []),
    ...(licenseModules.indexOf(Constants.RELEASE) >= 0
      ? [{ text: tc('release'), key: Constants.RELEASE }]
      : []),
    ...(licenseModules.indexOf(Constants.ASSET) >= 0
      ? [
          { text: tc('asset_hardware'), key: Constants.ASSET_HARDWARE },
          { text: tc('asset_software'), key: Constants.ASSET_SOFTWARE },
          { text: tc('asset_non_it'), key: Constants.ASSET_NON_IT },
          { text: tc('asset_consumable'), key: Constants.ASSET_CONSUMABLE },
        ]
      : []),
    ...(licenseModules.indexOf(Constants.CMDB) >= 0
      ? [{ text: tc('cmdb'), key: Constants.CMDB }]
      : []),
    ...(licenseModules.indexOf(Constants.TASK) >= 0
      ? [{ text: tc('task'), key: Constants.TASK }]
      : []),
    ...(licenseModules.indexOf(Constants.CONTRACT) >= 0
      ? [{ text: tc('contract'), key: Constants.CONTRACT }]
      : []),
    ...(licenseModules.indexOf(Constants.PURCHASE) >= 0
      ? [{ text: tc('purchase'), key: Constants.PURCHASE }]
      : []),
    ...(licenseModules.indexOf(Constants.PROJECT) >= 0
      ? [{ text: tc('project'), key: Constants.PROJECT }]
      : []),
    ...(allowedModules.indexOf('admin.user_survey_management') >= 0
      ? [{ text: tc('user_survey'), key: Constants.USER_SURVEY }]
      : []),
    ...(allowedModules.indexOf('admin.knowledge_management') >= 0
      ? [{ text: tc('knowledge'), key: Constants.KNOWLEDGE }]
      : []),
    { text: tc('announcement'), key: Constants.ANNOUNCEMENT },
    { text: tc('user_data'), key: Constants.USER_DATA },
    ...(licenseModules.indexOf(Constants.AI_STUDIO) >= 0
      ? [{ text: tc('organizational_data'), key: Constants.ORGANIZATIONAL_DATA }]
      : []),
  ]

  return modules
})

// Watch selectedModules to update selectedAll
watch(selectedModules, (newValue) => {
  if (newValue.length !== allAvailableModules.value.length) {
    selectedAll.value = false
    return
  }
  if (newValue.length === allAvailableModules.value.length) {
    selectedAll.value = true
  }
})

// Methods
function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    isOpen.value = true
  }, 300)
}

function handleSelectAll(e) {
  const checked = e.target ? e.target.checked : e
  selectedAll.value = checked
  if (checked) {
    selectedModules.value = allAvailableModules.value.map((m) => m.key)
  } else {
    selectedModules.value = []
  }
}

function transformIndexingData(modules) {
  const result = []
  modules.forEach((key) => {
    if (key === Constants.USER_DATA) {
      result.push('user')
    } else if (key === Constants.ORGANIZATIONAL_DATA) {
      result.push(
        'user_group',
        'urgency',
        'status',
        'priority',
        'category',
        'source',
        'vendor',
        'location',
        'department',
        'impact',
        'service_catalog',
        'dependent_value',
        'task_type',
        'form',
        'business_service',
        'risk_type',
        'release_type',
        'reason_type',
        'change_type',
        'target_enviroment',
        'asset_type',
        'ci_type',
        'asset_group',
        'product',
        'manufacturer',
        'software_type'
      )
    } else {
      result.push(key)
    }
  })
  return result
}

function handleSubmitReindex() {
  reindexProcessing.value = true
  const dataToIndex = transformIndexingData(selectedModules.value)
  reindexApi(dataToIndex)
    .then(() => {
      reindexProcessing.value = false
      selectedAll.value = false
      selectedModules.value = []
      isOpen.value = false
    })
    .finally(() => {
      reindexProcessing.value = false
    })
}
</script>
