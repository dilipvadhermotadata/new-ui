<template>
  <FlotoContentLoader :loading="loading">
    <template #waiting>
      <FlotoOverviewSkeleton
        :sections="[
          { kind: 'card', count: 1 },
          { kind: 'card', count: 1 },
        ]"
      />
    </template>
    <!-- Details take 60% so their facts read three across, the install
         breakdown the rest; stacks to one column in a narrow panel. -->
    <div class="overview-grid overview-grid--wide-aside">
      <!-- The former Properties tab: its one record reads inside the details
           card and edits through the list's own form. -->
      <PropertyComponentListContainer
        class="min-w-0"
        headerless
        :can-edit="!disabled"
        :type="SOFTWARE_PROPERTY_GROUP"
        :fetch-fn="fetchProperties"
        :update-fn="updatePropertyGroup"
        :resource-id="resourceId"
        :resource="resource"
        :module-name="moduleName"
      >
        <template #item="{ item, edit, canEdit }">
          <SoftwareDetailsCard
            :resource="resource"
            :property="item"
            :license="primaryLicense"
            :can-edit="canEdit"
            @edit="edit(item)"
          />
        </template>
        <!-- No property record yet: the card still carries the asset facts. -->
        <template #no-data>
          <SoftwareDetailsCard :resource="resource" :license="primaryLicense" />
        </template>
      </PropertyComponentListContainer>
      <OverviewLayout class="min-w-0" :sections="sections" @navigate="navigate" />
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCurrencyMethods } from '@/state/currency/helpers'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { searchByQualApi } from '@/modules/software-license/software-license-api'
import { usePropertyGroupUpdate } from '@modules/asset/composables/usePropertyGroupUpdate'
import {
  getPropertyGroupApi,
  searchAssetInstallationApi,
  searchAssetPropertiesApi,
} from '../../asset-api'
import PropertyComponentListContainer from '../propery-component-list/propery-component-list-container.vue'
import SoftwareDetailsCard from './software-details-card.vue'
import OverviewLayout from '@components/overview/overview-layout.vue'

defineOptions({ name: 'AssetSoftwareOverview' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  pendingApprovalCount: { type: Number, default: 0 },
  visibleTabIds: { type: Array, default: () => [] },
  assetConfigInfo: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['navigate-tab', 'refresh', 'property-group-loaded'])

const { t, tc } = useI18n()
const { fetchCurrency } = useCurrencyMethods()

const SOFTWARE_PROPERTY_GROUP = 'software_property_group'

const loading = ref(true)
const licenses = ref([])
const installationCount = ref(null)
// [{ assetTypeId, count }] of the installed hardware, for the donut.
const installationByType = ref([])
const { assetTypes } = useAssetTypeComputed()

const canOpen = (tabId) => (props.visibleTabIds || []).includes(tabId)

const navigate = (tabId) => {
  if (canOpen(tabId)) {
    emit('navigate-tab', tabId)
  }
}

// One software asset can be covered by several licenses; the one expiring
// first is what the Software Details card shows.
const primaryLicense = computed(() => {
  const dated = licenses.value.filter((l) => l.expiryDate)
  if (dated.length) {
    return dated.reduce((a, b) => (a.expiryDate <= b.expiryDate ? a : b))
  }
  return licenses.value[0] || {}
})

const fetchProperties = (criterias, limit, offset) =>
  searchAssetPropertiesApi(
    props.moduleName,
    props.resourceId,
    SOFTWARE_PROPERTY_GROUP,
    limit,
    offset,
    criterias
  )

const { updatePropertyGroup } = usePropertyGroupUpdate({
  moduleName: () => props.moduleName,
  resource: () => props.resource,
  onRefresh: (tabs) => emit('refresh', tabs),
})

const LEGEND_COLORS = [
  'var(--page-link-color)',
  'var(--secondary-green)',
  'var(--secondary-orange)',
  'var(--chart-neon-purple)',
  'var(--secondary-yellow)',
  'var(--neutral-regular)',
]

// The store holds the type tree (Hardware > Windows Desktop, ...), so the
// installed hardware's leaf types live in `children`.
const findAssetType = (types, id) => {
  for (const type of types || []) {
    if (type.id === id) return type
    const child = findAssetType(type.children, id)
    if (child) return child
  }
  return null
}

const assetTypeName = (id) => {
  const type = findAssetType(assetTypes.value, id)
  return type ? type.name : tc('asset')
}

const installationLegend = computed(() =>
  [...installationByType.value]
    .sort((a, b) => b.count - a.count)
    .map((entry, index) => ({
      label: assetTypeName(entry.assetTypeId),
      count: entry.count,
      color: LEGEND_COLORS[index % LEGEND_COLORS.length],
    }))
)

const sections = computed(() =>
  [
    {
      type: 'breakdown',
      id: 'usage',
      columns: 1,
      cards: [
        {
          id: 'installs',
          icon: 'download',
          title: t('installation_snapshot'),
          variant: 'donut',
          total: installationCount.value,
          legend: installationLegend.value,
          tab: canOpen('installation') ? 'installation' : undefined,
        },
      ],
    },
  ].filter(Boolean)
)

// Every source is optional — a failure blanks its card rather than the tab.
const loadLicenses = () => {
  if (!canOpen('software_license')) {
    return Promise.resolve()
  }
  return searchByQualApi(
    {
      quals: [
        buildRelationalQualificationStructure(
          'softwareAssetIds',
          'any_member_or_all_members_exist',
          [props.resourceId],
          'listLong',
          'db'
        ),
      ],
      type: 'BatchQualificationRest',
    },
    100,
    0
  )
    .then((data) => {
      licenses.value = data.items || []
    })
    .catch(() => {})
}

const loadInstallationCount = () => {
  if (!canOpen('installation')) {
    return Promise.resolve()
  }
  // One bounded page: the rows are grouped by hardware type for the donut,
  // so the breakdown covers the first 1000 installs while the total is exact.
  return searchAssetInstallationApi(props.resourceId, undefined, 1000, 0)
    .then((data) => {
      installationCount.value = data.total || 0
      const counts = {}
      ;(data.items || []).forEach((item) => {
        counts[item.assetTypeId] = (counts[item.assetTypeId] || 0) + 1
      })
      installationByType.value = Object.entries(counts).map(([assetTypeId, count]) => ({
        assetTypeId: Number(assetTypeId),
        count,
      }))
    })
    .catch(() => {})
}

// detail.vue reads the EOSL group out of this list to decide whether the EOSL
// Insight tab exists; the Properties tab used to be what reported it.
const loadPropertyGroups = () =>
  getPropertyGroupApi(props.moduleName, props.resourceId)
    .then((data) => {
      emit('property-group-loaded', data.assetPropertyGroupList || [])
    })
    .catch(() => {})

// Currency codes resolve from a lazily loaded store; nothing else on this page loads it.
onMounted(() => {
  fetchCurrency()
  loadPropertyGroups()
  Promise.all([loadLicenses(), loadInstallationCount()]).finally(() => {
    loading.value = false
  })
})
</script>

<style lang="less" scoped>
/* The property list wraps its one item in a plain block, so the details card
   stopped at its own content while the grid row ran to the snapshot's height. */
.overview-grid--wide-aside :deep(.detail-card--section) {
  height: 100%;
}
</style>
