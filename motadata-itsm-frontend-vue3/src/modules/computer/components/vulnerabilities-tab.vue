<template>
  <div class="flex flex-col flex-1">
    <CustomTabs v-model="subTabKey" :tabs="tabs" bare class="mb-3" />
    <!-- Keyed on the pill so switching remounts the list with the new scope
         instead of reusing the previous tab's page and selection. -->
    <FlotoCrudContainer
      :key="subTabKey"
      :ref="setListRef"
      :selectable="!disabled"
      :fetch-fn="fetchVulnerabilities"
      :scrollable="false"
      :resource-name="tc('vulnerability', 2)"
      :columns="tableColumns"
      as-table
    >
      <template #add-controls="{ refreshList }">
        <MRow class="mb-2">
          <MCol>
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="searchModuleName"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
        </MRow>
      </template>
      <template
        #bulk-actions="{ selectedItemIds, selectedItemFullDetails, toggleSelectAll, refreshList }"
      >
        <BulkActions
          :module-name="searchModuleName"
          :hide-actions="bulkHideActions"
          :selected-item-ids="selectedItemIds"
          :selected-items="selectedItemFullDetails"
          :toggle-select-all="toggleSelectAll"
          :refresh-list="refreshList"
        />
      </template>

      <!-- Same empty state as every other detail tab, rather than the crud
           container's generic inline "No Data Found". -->
      <template #no-data>
        <DetailEmptyState
          icon="vulnerability"
          :title="t('no_vulnerabilities_found')"
          :subtitle="t(`no_${subTabKey}_vulnerabilities_subtitle`)"
        />
      </template>

      <!-- CVE ID Column -->
      <template v-slot:name="{ item }">
        <td :class="columnClass.name">
          <ResourceListTitle
            :name="item.name"
            external-link
            internal-link
            :link="
              modulesStore.getModuleRoute('vulnerability', 'view', {
                params: { id: item.cveId },
              })
            "
            :open-in-new-tab="true"
          />
        </td>
      </template>

      <!-- Description Column -->
      <template v-slot:description="{ item }">
        <td class="text-ellipsis" :class="columnClass.description">
          <span v-if="item.description">{{ item.description }}</span>
          <span v-else>---</span>
        </td>
      </template>

      <!-- Exploit Status Column -->
      <template v-slot:exploited="{ item }">
        <td :class="columnClass.exploited">
          {{ item.exploited ? t('yes') : t('no') }}
        </td>
      </template>

      <!-- Severity Column -->
      <template v-slot:severity="{ item }">
        <td :class="columnClass.severity">
          <FlotoDropdownPicker
            disabled
            :as-input="false"
            :options="severityOptions"
            :model-value="item.severity"
            placeholder="---"
          />
        </td>
      </template>

      <!-- Published Date Column -->
      <template v-slot:publishedDate="{ item }">
        <td :class="columnClass.publishedDate">
          <span v-if="item.publishedDate">{{ formatDateTime(item.publishedDate) }}</span>
          <span v-else>---</span>
        </td>
      </template>

      <!-- Discovered Date Column -->
      <template v-slot:createdTime="{ item }">
        <td :class="columnClass.createdTime">
          <span v-if="item.createdTime">{{ formatDateTime(item.createdTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>

      <!-- Vulnerability Type Column -->
      <template v-slot:vulnType="{ item }">
        <td :class="columnClass.vulnType">
          <span v-if="item.vulnType">{{ t(item.vulnType) }}</span>
          <span v-else>---</span>
        </td>
      </template>

      <!-- Status Column -->
      <template v-slot:vulnStatus="{ item }">
        <td :class="columnClass.vulnStatus">
          <span v-if="item.vulnStatus">{{ t(item.vulnStatus) }}</span>
          <span v-else>---</span>
        </td>
      </template>

      <!-- Patch Availability Column -->
      <template v-slot:patchAvailability="{ item }">
        <td :class="columnClass.patchAvailability">
          {{ item.patchAvailability ? t('yes') : t('no') }}
        </td>
      </template>

      <!-- Reboot Required Column -->
      <template v-slot:rebootRequired="{ item }">
        <td :class="columnClass.rebootRequired">
          {{ item.rebootRequired ? t('yes') : t('no') }}
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import { searchVulnerabilitiesApi } from '@modules/vulnerability-endpoint-scope/vulnerability-endpoint-scope-api'
import { formatDateTime } from '@/utils/date'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { useModulesStore } from '@/state/modulesStore'
import CloneDeep from 'lodash/cloneDeep'
import Constants from '@/constants'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { cveSeverityColor, cveSeverityOptions } from '@/modules/vulnerability/helpers/options-map'
import BulkActions from '@/modules/vulnerability/components/bulk-actions.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'

defineOptions({ name: 'ComputerVulnerabilitiesTab' })

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

// Same dot + label as the deployment Patches tab, coloured by the shared CVE severity tokens.
const SEVERITY_COLOR = cveSeverityColor()
const severityOptions = cveSeverityOptions().map((o) => ({ ...o, color: SEVERITY_COLOR[o.key] }))
const modulesStore = useModulesStore()

const list = ref(null)
const searchBar = ref(null)
const searchCriterias = ref({})
const searchModuleName = Constants.CVE
const subTabKey = ref('approved')
const tabCounts = ref({ approved: 0, declined: 0 })

const tabs = computed(() => [
  { label: t('approved'), key: 'approved', count: tabCounts.value.approved },
  { label: t('declined'), key: 'declined', count: tabCounts.value.declined },
])

const bulkHideActions = computed(() => {
  if (subTabKey.value === 'approved') return ['approve']
  if (subTabKey.value === 'declined') return ['decline']
  return []
})

// Function ref: the list is keyed on the pill, so this always points at the
// currently mounted FlotoCrudContainer (or null between remounts).
const setListRef = (el) => {
  list.value = el
}

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

// Approval statuses to scope the list to the active sub-tab. If the user searched
// Approval Status, intersect their selection with the tab's status so the tab
// boundary always holds (a cross-tab selection narrows to an empty set).
const resolveApprovalStatuses = (existingQuals) => {
  const userApprovalQual = existingQuals.find(
    (qual) => qual?.leftOperand?.key === 'cve.approvalStatus'
  )
  if (!userApprovalQual) return [subTabKey.value]
  const selected = userApprovalQual.rightOperand?.value?.value || []
  return selected.filter((status) => status === subTabKey.value)
}

// Returns the criteria scoped to the active sub-tab, or `null` when the user's
// Approval Status search can't overlap the tab (empty intersection) — the caller
// then skips the request since an `in []` qual makes the API error.
const mergeApprovalStatusFilter = (criterias) => {
  const existingQuals = criterias?.quals || []
  const values = resolveApprovalStatuses(existingQuals)
  if (!values.length) return null
  const approvalQual = buildRelationalQualificationStructure(
    'cve.approvalStatus',
    'in',
    values,
    'enum',
    'property'
  )
  const otherQuals = existingQuals.filter((qual) => qual?.leftOperand?.key !== 'cve.approvalStatus')
  if (!otherQuals.length) {
    return buildFlatQualificationStructure([approvalQual])
  }
  return { ...criterias, quals: [...otherQuals, approvalQual] }
}

const fetchVulnerabilities = async (limit, offset) => {
  try {
    const searchQuals = (searchCriterias.value || {}).quals || []
    const criterias = mergeApprovalStatusFilter(CloneDeep(searchCriterias.value))
    if (!criterias) {
      return { items: [], total: 0 }
    }
    const filters = { endpointId: props.resourceId }
    const data = await searchVulnerabilitiesApi(
      props.moduleName,
      filters,
      criterias,
      limit,
      offset,
      'id'
    )
    // Only count an un-narrowed list — a searched total would shrink the badge
    // to the search instead of the tab's real count.
    const otherQuals = searchQuals.filter((qual) => qual?.leftOperand?.key !== 'cve.approvalStatus')
    if (!otherQuals.length) {
      tabCounts.value = { ...tabCounts.value, [subTabKey.value]: data.total || 0 }
    }
    return data
  } catch (error) {
    return { items: [], total: 0 }
  }
}

const refresh = () => {
  list.value?.refresh()
}

const tableColumns = computed(() => [
  {
    name: t('cve_id'),
    key: 'name',
    minWidth: '180px',
    class: 'w-40',
  },
  {
    name: t('description'),
    key: 'description',
    minWidth: '200px',
    class: 'w-80',
  },
  {
    name: t('exploit_status'),
    key: 'exploited',
    minWidth: '120px',
    class: 'w-32',
  },
  {
    name: t('severity'),
    key: 'severity',
    minWidth: '100px',
    class: 'w-24',
  },
  {
    name: t('status'),
    key: 'vulnStatus',
    minWidth: '100px',
    class: 'w-24',
  },
  {
    name: t('vulnerability_type'),
    key: 'vulnType',
    minWidth: '140px',
    class: 'w-36',
  },
  {
    name: t('patch_availability'),
    key: 'patchAvailability',
    minWidth: '140px',
    class: 'w-36',
  },
  {
    name: t('reboot_required'),
    key: 'rebootRequired',
    minWidth: '120px',
    class: 'w-32',
  },
  {
    name: t('published_date'),
    key: 'publishedDate',
    minWidth: '140px',
    class: 'w-36',
  },
  {
    name: t('discovered_date'),
    key: 'createdTime',
    minWidth: '140px',
    class: 'w-36',
  },
])

// key -> width class, derived from the same column config used for the header.
// Applied to body <td>s so columns keep their width when the <thead> is removed
// on bulk-select (table-layout:fixed reads widths from the first row).
const columnClass = computed(() =>
  Object.fromEntries(tableColumns.value.map((c) => [c.key, c.class || '']))
)

defineExpose({
  refresh,
})
</script>
