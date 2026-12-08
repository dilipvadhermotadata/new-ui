<template>
  <div class="flex flex-col flex-1">
    <!-- FlotoComputerList rather than ComputerSelectionList: same table and
         fetch contract, plus the card/list ViewModeToggle patch's endpoint
         tab already ships. -->
    <FlotoComputerList
      :key="renderCount"
      searchable
      :module-name="getModuleName"
      :selectable="false"
      :show-no-data="true"
      :fetch-fn="fetchFn"
      :remote-office-id="selectedRemoteOfficeId"
      :hidden-columns="[
        'patchEnabled',
        moduleName !== constants.PATCH_REMOTE_DEPLOYMENT ? 'healthType' : '',
      ]"
      card-view
      view-mode-storage-key="remote-deployment-endpoint-tab-view-mode"
      :empty-subtitle="t('no_deployment_endpoints_subtitle')"
    >
      <template #header-controls>
        <AutomationFilterPicker
          class="m-0"
          :model-value="selectedRemoteOfficeId"
          :search-fn="searchRemoteOfficeOptions"
          :transform-options-fn="transformRemoteOfficeOptions"
          searchable
          immediate-search
          :all-label="t('all')"
          @change="handleRemoteOfficeChange"
        />
      </template>
    </FlotoComputerList>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { transformComputerScopeRestsForServer } from '@/data/remote-deployment'
import { computerTargetPreviewApi } from '@/modules/computer/computer-api'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api.js'
import { buildRelationalQualificationStructure } from '@data/qualification'
import constants from '@/constants'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'

// Component name
defineOptions({
  name: 'ComputerTab',
  inheritAttrs: false,
})

const { t } = useI18n()

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: {
    type: Object,
    default: () => ({}),
  },
  moduleName: { type: String, default: undefined },
})

const renderCount = ref(1)
const selectedRemoteOfficeId = ref(undefined)

// Computed properties
const targetData = computed(() => {
  return {
    preview: false,
    endPointIds: props.resource.endPointIds,
    computerScopeRests: transformComputerScopeRestsForServer(
      props.resource.computerScopeRests || []
    ),
  }
})

const getModuleName = computed(() => {
  if (props.moduleName === constants.PATCH_REMOTE_DEPLOYMENT) {
    return constants.PATCH_COMPUTERS
  } else if (
    props.moduleName === constants.PACKAGES_REMOTE_DEPLOYMENT ||
    props.moduleName === constants.REGISTRY_REMOTE_DEPLOYMENT
  ) {
    return constants.PACKAGES_COMPUTERS
  }
  return props.moduleName
})

// Methods
const handleRemoteOfficeChange = (remoteOfficeId) => {
  selectedRemoteOfficeId.value = remoteOfficeId
  renderCount.value++
}

const searchRemoteOfficeOptions = (name) => {
  return getRemoteOfficesApi({ name }).then((data) => ({
    items: [{ id: undefined, name: t('all') }, ...data.items],
  }))
}

const transformRemoteOfficeOptions = ({ items }) => {
  return items.map((m) => ({ text: m.name, key: m.id }))
}

// The target-preview API takes no filters, so the base list's remoteOfficeId
// filter has to travel as a qual alongside the search criteria.
const fetchFn = (filters, criterias, limit, offset) => {
  if (!filters?.remoteOfficeId) {
    return computerTargetPreviewApi(criterias, limit, offset, targetData.value)
  }
  const quals = [
    ...(criterias?.quals || []),
    buildRelationalQualificationStructure(
      'remoteOfficeId',
      'equal',
      filters.remoteOfficeId,
      'long',
      'db'
    ),
  ]
  return computerTargetPreviewApi({ ...criterias, quals }, limit, offset, targetData.value)
}
</script>
