<template>
  <RelationshipProvider>
    <AutoRefreshProvider
      :interval="((tenantPrefrences || {}).assetRelationshipAutoRefreshInterval || {}).value || 0"
      @refresh="handleRefresh"
      @timer-count-change="handleTimerCountChange"
    >
      <div class="flex flex-col flex-1 w-full relation-tab">
        <FlotoContentLoader :loading="loading">
          <!-- Same bleed and surface as the loaded canvas (relationship-graph.vue). -->
          <template #waiting>
            <div class="-mx-6 -my-3 flex flex-1 flex-col bg-[var(--detail-surface)]">
              <FlotoGraphSkeleton variant="radial" />
            </div>
          </template>
          <MRow class="flex-1">
            <MCol :size="12" class="flex">
              <!-- subModuleName: moduleName is just 'asset' here, but the graph's
                   display settings are saved per asset type (asset_hardware, …). -->
              <RelationshipGraph
                :module-name="subModuleName"
                :disabled="disabled"
                :relations="loadedRelations"
                :source="{
                  ...resource,
                  model: subModuleName,
                  assetIconName,
                  colourCode: sourceData.colourCode,
                  mainNodeId: sourceData.mainNodeId,
                  mainNodeModel: sourceData.mainNodeModel,
                  expanded: true,
                  expandable: false,
                }"
                :can-add-relation="canAddRelation"
                :node-details="nodeDetailRows"
                @add-relation="showAddRelationshipForm = true"
                @node-click="handleNodeClick"
                @node-open="openNodeInNewTab"
              >
                <template #list-view>
                  <!-- Always the opened asset: expanding a node explores the
                       graph, it does not change whose relations are listed. -->
                  <RelationshipList
                    :source="rootNode"
                    :module-name="moduleName"
                    @remove="refreshLevelOf(rootNode)"
                  />
                </template>

                <template #toolbar-lead>
                  <span v-if="timerCounter" class="flex items-center whitespace-nowrap mr-2">
                    {{ tc('auto_refresh_timer') }}
                    <CallTimer
                      :key="resetTimerCount"
                      class="mx-2"
                      type="decrement"
                      :start-time="timerCounter"
                    />
                  </span>
                  <!-- the graph is already on screen and still filling in -->
                  <span v-if="crawling" class="flex items-center whitespace-nowrap mr-2">
                    <MIcon name="spinner-third" class="fa-spin mr-1" />
                    {{ t('loading') }}...
                  </span>
                </template>

                <template #toolbar-extra>
                  <!-- Actions on the selected node. V1 spelled these out as
                       labelled buttons in its own toolbar row; the V2 graph owns
                       the toolbar, so they ride along as icon buttons here. -->
                  <FlotoUserDrawer
                    v-if="canViewNode && activeNode.model === 'user'"
                    :key="activeNode.resourceId"
                    :user-id="activeNode.resourceId"
                  >
                    <template v-slot="{ open }">
                      <MTooltip>
                        <template #trigger>
                          <MButton
                            shape="circle"
                            variant="neutral-lighter"
                            :shadow="false"
                            @click="open"
                          >
                            <MIcon name="user" size="md" />
                          </MButton>
                        </template>
                        {{ t('view_name', { name: activeNode.name }) }}
                      </MTooltip>
                    </template>
                  </FlotoUserDrawer>
                  <MTooltip v-if="canViewNode && activeNode.model !== 'user'">
                    <template #trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        :shadow="false"
                        @click="viewAsset"
                      >
                        <MIcon name="external-link" size="md" />
                      </MButton>
                    </template>
                    {{ t('view_name', { name: activeNode.name }) }}
                  </MTooltip>
                  <ExportButton
                    v-if="(loadedRelations || []).length"
                    :button-text="t('download')"
                    :header="`${t('download')}`"
                    :file-name="tc(subModuleName, 2)"
                    allow-pdf
                    :options="[
                      { text: t('pdf'), value: 'pdf' },
                      { text: t('excel'), value: 'excel' },
                      { text: t('csv'), value: 'csv' },
                    ]"
                    :default-data="{ exportFormat: 'pdf' }"
                    :download-fn="handleDownloadAssetDepreciationDetails"
                  >
                    <!-- Icon-only trigger — the default trigger renders its label. -->
                    <template #trigger>
                      <MTooltip>
                        <template #trigger>
                          <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                            <MIcon name="download" size="md" />
                          </MButton>
                        </template>
                        {{ t('download') }}
                      </MTooltip>
                    </template>
                  </ExportButton>
                </template>
              </RelationshipGraph>
            </MCol>
          </MRow>
          <AddRelationshipForm
            v-if="showAddRelationshipForm"
            :create-fn="handleAddRelation"
            :resource="activeNode"
            :excluded-ids-map="excludedIdsMap"
            :module-name="moduleName"
            @hide="showAddRelationshipForm = false"
            @target-type-changed="handleTargetTypeChanged"
          />
        </FlotoContentLoader>
      </div>
    </AutoRefreshProvider>
  </RelationshipProvider>
</template>
<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import Constants from '@/constants'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { findValueObject } from '@data/recursive'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import { useImpactComputed } from '@/state/impact/helpers'
import { useDepartmentComputed } from '@/state/department/helpers'
import { useUserCacheMethods } from '@/state/user/helpers'
import { getEncryptedPassword } from '@utils/password'
import { transformSearchCriteriasForServer } from '@data/search'
import AddRelationshipForm from './add-relationship-form.vue'
import RelationshipProvider from './relationship-provider.vue'
import RelationshipGraph from './relationship-graph.vue'
import RelationshipList from './relationship-list.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import Throttle from 'lodash/throttle'
import CallTimer from '@components/call-timer.vue'
import { useI18n } from '@/composables/useI18n'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'

import {
  getApi,
  getAssetRelationshipsAsLevelApi,
  createAssetRelationshipBulkApi,
  downloadAssetRelationApi,
} from '../../asset-api'
import { customFieldAttributesTypePrefix } from '@src/modules/asset/helpers/asset-custom-fields'
import AutoRefreshProvider from './relationship-auto-refresh-provider.vue'
import { selectedNodeFrom } from './asset-graph.js'

defineOptions({ name: 'RelationShip' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  subModuleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

const { tenantPrefrences } = usePreferenceComputed()
const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()
const { assetStatus, cmdbStatus } = useStatusComputed()
const { impacts } = useImpactComputed()
const { departments } = useDepartmentComputed()
const { fetchCachedUser } = useUserCacheMethods()

const loading = ref(true)
// true while the graph is still being crawled level by level — the graph itself
// is already visible, so this drives a small inline indicator, not the loader
const crawling = ref(false)
const showAddRelationshipForm = ref(false)
// Lazy graph model: the tree is never fetched in one go. `relationsByNode` holds
// the direct relations of every node we have already asked the server for, and
// `expandedNodes` decides which of those branches are currently drawn.
const relationsByNode = ref({})
const expandedNodes = ref({})
const loadingNodes = ref({})
const leafNodes = ref({})
const excludedIdsMap = ref({
  asset_hardware: [],
  asset_software: [],
  asset_non_it: [],
  asset_consumable: [],
  department: [],
  user_group: [],
  user: [],
})
const currentTargetType = ref(undefined)
const assetIconName = ref(null)
const rootNode = computed(() => {
  const isCi = props.moduleName === Constants.CMDB
  return {
    resourceId: props.resource.id,
    model: props.subModuleName,
    name: isCi ? props.resource.ciName : props.resource.name,
    displayName: isCi ? props.resource.ciDisplayName : props.resource.displayName,
    assetTypeId: isCi ? props.resource.ciTypeId : props.resource.assetTypeId,
  }
})
const activeNode = ref({ ...rootNode.value })
const sourceData = ref({})
const timerCounter = ref(0)
const resetTimerCount = ref(1)

const nodeKey = (model, resourceId) => `${model}-${resourceId}`

const rootKey = computed(() => nodeKey(props.subModuleName, props.resource.id))

// Tenant switch. Only when it is on does the graph load one level at a time and
// offer expand/collapse; absent or off, it behaves exactly as it always has —
// the whole tree in a single call, everything already drawn.
// Tenant prefs arrive in two shapes: entries from the `preferences[]` array are
// transformed to `{ value, valueType }`, while top-level fields land as plain
// values. Read either, so this does not hinge on where the backend puts it.
const onlyImmediateRelations = computed(() => {
  const flag = (tenantPrefrences.value || {}).onlyImmediateAssetRelation
  return Boolean(flag && typeof flag === 'object' ? flag.value : flag)
})

// Hover card rows per model. Only records with a detail record are fetched;
// groups and departments show just their type.
const DETAIL_MODELS = [
  Constants.ASSET_HARDWARE,
  Constants.ASSET_SOFTWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
  Constants.CMDB,
]
let nodeDetailCache = {}

const detailRowsFor = (model, record) => {
  const isCi = model === Constants.CMDB
  const statusList = (isCi ? cmdbStatus.value : assetStatus.value) || []
  const status = statusList.find((s) => s.key === (isCi ? record.ciStatusId : record.statusId))
  const impact = (impacts.value || []).find((i) => i.id === record.impactId)
  const managedBy = {
    key: 'managed_by',
    label: tc('managed_by'),
    ...(record.managedById ? { userId: record.managedById } : { value: t('unassigned') }),
  }
  const rows = []
  if (status)
    rows.push({ key: 'status', label: t('status'), value: status.text, color: status.color })
  if (model === Constants.ASSET_HARDWARE) {
    rows.push(managedBy)
    if (impact)
      rows.push({ key: 'impact', label: t('impact'), value: impact.name, color: impact.color })
  } else if (model === Constants.ASSET_SOFTWARE) {
    if (record.version) rows.push({ key: 'version', label: t('version'), value: record.version })
  } else if (isCi) {
    if (record.ipAddress) rows.push({ key: 'ip', label: t('ip_address'), value: record.ipAddress })
    rows.push(managedBy)
  }
  return rows
}

// Technician and requester nodes both arrive as 'user'; the shared user cache
// already resolves either by id.
const userRowsFor = (user) => {
  const department = (departments.value || []).find((d) => d.id === user.departmentId)
  const rows = [
    user.blocked
      ? { key: 'status', label: t('status'), value: tc('blocked'), color: 'var(--secondary-red)' }
      : { key: 'status', label: t('status'), value: t('active'), color: 'var(--secondary-green)' },
  ]
  if (department) rows.push({ key: 'department', label: tc('department'), value: department.name })
  rows.push({ key: 'vip', label: t('vip'), value: user.vip ? tc('yes') : tc('no') })
  return rows
}

const nodeDetailRows = (node) => {
  const isUser = node.model === 'user'
  if (!isUser && !DETAIL_MODELS.includes(node.model)) return Promise.resolve([])
  const key = nodeKey(node.model, node.resourceId)
  if (!nodeDetailCache[key]) {
    nodeDetailCache[key] = (
      isUser
        ? fetchCachedUser(node.resourceId).then(userRowsFor)
        : getApi(node.model, node.resourceId, {}, false).then((record) =>
            detailRowsFor(node.model, record)
          )
    ).catch(() => {
      delete nodeDetailCache[key]
      return []
    })
  }
  return nodeDetailCache[key]
}

// Relations carry only the type id; the graph's hover card wants its name.
const typeNameOf = (relation) => {
  const types = relation.model === Constants.CMDB ? ciTypes.value : assetTypes.value
  return (findValueObject(types || [], relation.assetTypeId) || {}).name
}

// Rebuilds the nested shape the graph consumes out of the flat, per-node
// responses — only expanded branches are walked, and `ancestors` stops a
// relation that points back up the chain from recursing forever.
const buildBranch = (key, ancestors) => {
  return (relationsByNode.value[key] || []).map((relation) => {
    const childKey = nodeKey(relation.model, relation.resourceId)
    const expanded = Boolean(expandedNodes.value[childKey])
    const node = {
      ...relation,
      assetTypeName: typeNameOf(relation),
      expanded,
      loading: Boolean(loadingNodes.value[childKey]),
      // No chevrons in load-all mode: everything is already drawn. Otherwise, a
      // relation pointing back up its own chain is already on screen higher up,
      // so expanding it could never reveal anything — no chevron there either.
      expandable:
        onlyImmediateRelations.value && !leafNodes.value[childKey] && !ancestors.has(childKey),
    }
    if (expanded && !ancestors.has(childKey)) {
      node.children = buildBranch(childKey, new Set([...ancestors, childKey]))
    }
    return node
  })
}

// Both modes render from the same per-node model. The only difference is how
// much of it has been fetched: one level, or the whole graph crawled up front.
const loadedRelations = computed(() => buildBranch(rootKey.value, new Set([rootKey.value])))

const directRelationsOf = (model, resourceId) => relationsByNode.value[nodeKey(model, resourceId)]

const canAddRelation = computed(() => canAddOrViewRelationship.value && !props.disabled)

// The root is already the page you are on, so it offers no "view" action.
const canViewNode = computed(() => {
  const node = activeNode.value
  if (node.model === props.subModuleName && node.resourceId === props.resource.id) return false
  return (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.CMDB,
      'user',
    ].indexOf(node.model) >= 0
  )
})

const viewAsset = () => openNodeInNewTab(activeNode.value)

const openNodeInNewTab = (node) => {
  if (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
    ].indexOf(node.model) >= 0
  ) {
    const route = router.resolve(
      modulesStore.getModuleRoute('asset', 'view', {
        params: { id: node.resourceId, assetType: node.model },
      })
    )
    window.open(route.href, '_blank')
  }
  if ([Constants.CMDB].indexOf(node.model) >= 0) {
    const route = router.resolve(
      modulesStore.getModuleRoute('cmdb', 'view', {
        params: { id: node.resourceId, ciType: node.model },
      })
    )
    window.open(route.href, '_blank')
  }
}

const typyPrefix = computed(() => customFieldAttributesTypePrefix(props.moduleName))

const canAddOrViewRelationship = computed(() => {
  const node = activeNode.value
  return (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.CMDB,
    ].indexOf(node.model) >= 0
  )
})

const handleTimerCountChange = (count) => {
  resetTimerCount.value += 1
  timerCounter.value = count
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : ''
  return data.enabled ? availableAttachmentPassword : ''
}

const handleDownloadAssetDepreciationDetails = (data) => {
  const requestData = {}
  requestData.model = props.subModuleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  requestData.qualification = transformSearchCriteriasForServer(props.subModuleName, [
    {
      operator: { value: 'in' },
      paramName: 'id',
      value: [props.resource.id],
      valueType: 'long',
    },
    ...(props.resource.archived
      ? [
          {
            operator: { value: 'equal' },
            paramName: 'removed',
            value: true,
            valueType: 'boolean',
          },
          {
            operator: { value: 'equal' },
            paramName: 'removed',
            value: false,
            valueType: 'boolean',
          },
        ]
      : []),
  ])
  requestData.columns = []
  requestData.type = 'ExportGridDataRest'
  requestData.assetDepreciationScheduleType = undefined
  return downloadAssetRelationApi(props.subModuleName, requestData).catch((e) => e)
}

const getExcludedIds = (data) => {
  ;(data || []).forEach((obj) => {
    if (!excludedIdsMap.value[obj.model]) {
      excludedIdsMap.value[obj.model] = []
    }
    excludedIdsMap.value[obj.model].push(obj.resourceId)
  })
}

const resetOldExcludedIds = () => {
  excludedIdsMap.value = {
    asset_hardware: [],
    asset_software: [],
    asset_non_it: [],
    asset_consumable: [],
    cmdb: [],
    department: [],
    user_group: [],
    user: [],
  }
}

// One request per node, returning that node's direct relations only. The root
// is fetched on mount, every deeper level when the user clicks.
// One POST covers many nodes of the same model, so a whole wave of the crawl is
// a handful of requests rather than one per node.
const requestLevels = (model, resourceIds) => {
  return (
    getAssetRelationshipsAsLevelApi(model, resourceIds, props.moduleName)
      .then(({ relationsById, sourceDataById, missing }) => {
        const unanswered = new Set(missing)
        return resourceIds.map((resourceId) =>
          // treat an unanswered id like a failure: keep the branch as it was so
          // it stays expandable and the next click retries
          unanswered.has(resourceId)
            ? { key: nodeKey(model, resourceId), failed: true }
            : {
                key: nodeKey(model, resourceId),
                relationData: relationsById[resourceId] || [],
                src: sourceDataById[resourceId],
              }
        )
      })
      // A failure must NOT read as "these nodes have no relations" — that would
      // mark them leaves, drop their chevrons and make the miss permanent. They
      // stay expandable so the next click retries.
      .catch(() =>
        resourceIds.map((resourceId) => ({
          key: nodeKey(model, resourceId),
          failed: true,
        }))
      )
  )
}

const requestLevel = (model, resourceId) =>
  requestLevels(model, [resourceId]).then((results) => results[0])

// Every reactive write here happens in one synchronous block: each separate
// mutation costs a full graph teardown + rebuild, so the spinner flag is
// cleared alongside the data rather than in a later `.finally`.
// `expandNodes` is applied here rather than in the caller's `.then` — marking a
// branch open one tick after its data lands would cost a second rebuild.
const applyLevels = (results, expandNodes = []) => {
  const relations = { ...relationsByNode.value }
  const leaves = { ...leafNodes.value }
  const pending = { ...loadingNodes.value }
  results.forEach(({ key, relationData, src, failed }) => {
    delete pending[key]
    // A failed level leaves the branch exactly as it was: not cached, not a
    // leaf, still expandable — so the next click retries it.
    if (failed) return
    if (key === rootKey.value && src) {
      sourceData.value = src
    }
    relations[key] = relationData
    leaves[key] = relationData.length === 0
  })
  relationsByNode.value = relations
  leafNodes.value = leaves
  loadingNodes.value = pending
  if (expandNodes.length) {
    const open = { ...expandedNodes.value }
    expandNodes.forEach(({ model, resourceId }) => {
      open[nodeKey(model, resourceId)] = { model, resourceId }
    })
    expandedNodes.value = open
  }
}

// Non-reactive: de-duplicates concurrent clicks without redrawing the graph.
const inFlight = new Set()
// A response that lands sooner than this never flips the spinner, so a quick
// expand costs one rebuild instead of two.
const SPINNER_DELAY = 250

const fetchLevel = (model, resourceId, { expand = false } = {}) => {
  const key = nodeKey(model, resourceId)
  if (inFlight.has(key)) {
    return Promise.resolve(relationsByNode.value[key] || [])
  }
  inFlight.add(key)
  const spinnerTimer = setTimeout(() => {
    if (inFlight.has(key)) {
      loadingNodes.value = { ...loadingNodes.value, [key]: true }
    }
  }, SPINNER_DELAY)
  return (
    requestLevel(model, resourceId)
      .then((result) => {
        clearTimeout(spinnerTimer)
        inFlight.delete(key)
        applyLevels(
          [result],
          expand && !result.failed && result.relationData.length ? [{ model, resourceId }] : []
        )
        return result.relationData || []
      })
      // requestLevels already turns API failures into a `failed` result, so this
      // only fires if applying the result throws. Clean up and hand back what the
      // branch already had — rethrowing would surface as an unhandled rejection,
      // since the callers only chain .then().
      .catch(() => {
        clearTimeout(spinnerTimer)
        inFlight.delete(key)
        return relationsByNode.value[key] || []
      })
  )
}

const markExpanded = (model, resourceId) => {
  expandedNodes.value = {
    ...expandedNodes.value,
    [nodeKey(model, resourceId)]: { model, resourceId },
  }
}

// Exclusions are per source node: the add-relationship form must hide whatever
// the *selected* node is already related to, not the root's relations.
const recomputeExcludedIds = () => {
  resetOldExcludedIds()
  const node = activeNode.value || {}
  getExcludedIds(directRelationsOf(node.model, node.resourceId))
}

// Load-all mode. The whole graph is still shown, but it is assembled from many
// small per-node requests instead of the one recursive `treeview=true` call the
// backend cannot complete on large graphs. Each level is drawn as it lands, so
// the graph fills in progressively rather than blocking on the whole crawl.
const CRAWL_CONCURRENCY = 5
const CRAWL_BATCH_SIZE = 50
const CRAWL_MAX_NODES = 500
const CRAWL_MAX_DEPTH = 15

// A wave is grouped by model and chunked, so N nodes cost ceil(N / batch)
// requests per model rather than N. Whatever is left after batching is still
// capped at CRAWL_CONCURRENCY in flight, so a wide graph cannot flood the
// server the way `nodes.map(request)` would.
const runWave = async (nodes) => {
  const batches = []
  const byModel = new Map()
  nodes.forEach((node) => {
    if (!byModel.has(node.model)) byModel.set(node.model, [])
    byModel.get(node.model).push(node)
  })
  byModel.forEach((modelNodes, model) => {
    for (let i = 0; i < modelNodes.length; i += CRAWL_BATCH_SIZE) {
      batches.push({ model, nodes: modelNodes.slice(i, i + CRAWL_BATCH_SIZE) })
    }
  })

  const fetched = []
  let cursor = 0
  const worker = async () => {
    while (cursor < batches.length) {
      const batch = batches[cursor++]
      const results = await requestLevels(
        batch.model,
        batch.nodes.map((node) => node.resourceId)
      )
      batch.nodes.forEach((node, index) => fetched.push({ node, result: results[index] }))
    }
  }
  await Promise.all(Array.from({ length: Math.min(CRAWL_CONCURRENCY, batches.length) }, worker))
  return fetched
}

const crawlFrom = async (startNodes) => {
  const visited = new Set(startNodes.map((node) => nodeKey(node.model, node.resourceId)))
  let frontier = startNodes
  let depth = 0
  let truncated = false

  crawling.value = true
  try {
    while (frontier.length && depth < CRAWL_MAX_DEPTH) {
      const wave = await runWave(frontier)
      const results = []
      const expandNodes = []
      const next = []
      wave.forEach(({ node, result }) => {
        results.push(result)
        if (result.failed) return
        expandNodes.push(node)
        result.relationData.forEach((relation) => {
          const key = nodeKey(relation.model, relation.resourceId)
          if (visited.has(key)) return
          if (visited.size >= CRAWL_MAX_NODES) {
            truncated = true
            return
          }
          visited.add(key)
          next.push({ model: relation.model, resourceId: relation.resourceId })
        })
      })
      // Draw each level as it lands rather than waiting for the whole crawl:
      // the graph grows in front of the user, and whatever is already on screen
      // stays visible while the rest streams in.
      applyLevels(results, expandNodes)
      loading.value = false
      frontier = next
      depth += 1
    }
  } finally {
    crawling.value = false
  }
  if (truncated || frontier.length) {
    // eslint-disable-next-line no-console
    console.warn(
      `[relationship] graph crawl stopped at ${visited.size} nodes / depth ${depth}; deeper relations are not shown`
    )
  }
}

const getWholeTree = () => {
  return crawlFrom([{ model: props.subModuleName, resourceId: props.resource.id }])
    .catch(() => {})
    .then(() => {
      loading.value = false
      recomputeExcludedIds()
    })
}

// Only the branches currently drawn — a node collapsed earlier keeps its entry
// in `expandedNodes` (so re-expanding is instant) but must not be re-fetched.
const collectOpenNodes = () => {
  const openNodes = [{ model: props.subModuleName, resourceId: props.resource.id }]
  const seen = new Set([rootKey.value])
  const walk = (nodes) => {
    ;(nodes || []).forEach((node) => {
      const key = nodeKey(node.model, node.resourceId)
      if (!node.expanded || seen.has(key)) return
      seen.add(key)
      openNodes.push({ model: node.model, resourceId: node.resourceId })
      walk(node.children)
    })
  }
  walk(loadedRelations.value)
  return openNodes
}

const getRelations = () => {
  if (!onlyImmediateRelations.value) {
    return getWholeTree()
  }
  return fetchLevel(props.subModuleName, props.resource.id, {
    expand: true,
  }).then(() => {
    loading.value = false
    recomputeExcludedIds()
  })
}

const relationRecordOf = (model, resourceId) =>
  Object.values(relationsByNode.value)
    .flat()
    .find((r) => r && r.model === model && r.resourceId === resourceId)

const handleNodeClick = (data) => {
  activeNode.value = selectedNodeFrom(data, relationRecordOf(data.model, data.resourceId))
  const key = nodeKey(data.model, data.resourceId)
  recomputeExcludedIds()
  // whole-tree mode: everything is already drawn, so a click only selects
  if (!onlyImmediateRelations.value) {
    return
  }
  // the root is the graph's anchor — it stays expanded
  if (key === rootKey.value) {
    return
  }
  if (expandedNodes.value[key]) {
    const next = { ...expandedNodes.value }
    delete next[key]
    expandedNodes.value = next
    return
  }
  if (relationsByNode.value[key]) {
    if ((relationsByNode.value[key] || []).length) {
      markExpanded(data.model, data.resourceId)
    }
    return
  }
  fetchLevel(data.model, data.resourceId, { expand: true }).then(() => recomputeExcludedIds())
}

// Re-reads the level a mutation happened on, so an added/removed relation shows
// up without re-fetching the branches around it.
const refreshLevelOf = (node = {}) => {
  if (!onlyImmediateRelations.value) {
    // a new relation can bring a whole subtree with it, so crawl from the node
    // that changed rather than re-crawling the entire graph
    return crawlFrom([{ model: node.model, resourceId: node.resourceId }])
      .catch(() => {})
      .then(() => recomputeExcludedIds())
  }
  return fetchLevel(node.model, node.resourceId, { expand: true }).then(() =>
    recomputeExcludedIds()
  )
}

const refreshActiveNodeLevel = () => refreshLevelOf(activeNode.value || {})

const handleAddRelation = (data) => {
  const d = {
    ...data,
    sourceId: activeNode.value.resourceId,
    sourceModel: activeNode.value.model,
  }
  const p = createAssetRelationshipBulkApi(d, props.moduleName)
  p.then(() => refreshActiveNodeLevel())
  return p
}

const handleTargetTypeChanged = (targetType) => {
  currentTargetType.value = targetType
  if (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.CMDB,
    ].indexOf(targetType) >= 0 &&
    activeNode.value.model === targetType
  ) {
    if (!excludedIdsMap.value[targetType]) {
      excludedIdsMap.value[targetType] = []
    }
    excludedIdsMap.value[targetType].push(activeNode.value.resourceId)
  }
}

const handleRefresh = () => {
  throttledRefresh()
}

// Every expanded level is re-read, otherwise an auto-refresh would silently
// collapse the graph back to the root.
const performRefresh = () => {
  nodeDetailCache = {}
  if (!onlyImmediateRelations.value) {
    return getWholeTree()
  }
  // always contains the root, plus every branch open on screen — batched, so a
  // deeply expanded graph refreshes in a couple of requests
  return runWave(collectOpenNodes()).then((fetched) => {
    applyLevels(fetched.map(({ result }) => result))
    loading.value = false
    recomputeExcludedIds()
  })
}

// IMPORTANT: Rapid consecutive refreshes (e.g., clicking refresh 5-7 times within a few seconds) can disrupt the UI state, causing issues with maintaining the correct position or selection.
// To prevent this, we apply throttling to the refresh action, ensuring state consistency and a smoother user experience.
const throttledRefresh = Throttle(performRefresh, 1000, {
  leading: true,
  trailing: false,
})

// Tenant preferences are fetched without the router waiting on them, so on a
// hard reload straight onto this tab the flag can arrive AFTER the first fetch
// — and an admin can toggle it while the tab is open. Either way the two modes
// read from different state, so switching without reloading would leave the
// graph blank.
watch(onlyImmediateRelations, () => {
  relationsByNode.value = {}
  expandedNodes.value = {}
  leafNodes.value = {}
  loadingNodes.value = {}
  inFlight.clear()
  loading.value = true
  getRelations()
})

onMounted(() => {
  getRelations()
  const types = (typyPrefix.value === 'asset' ? assetTypes.value : ciTypes.value) || []
  const item = findValueObject(types, props.resource[`${typyPrefix.value}TypeId`]) || {}
  let icon = 'otherIcon'
  if (item.systemName) {
    const systemName = item.systemName.replace(/[() -]/g, '')
    icon = `${(systemName || '').split(' ').join('').toLowerCase() || ''}Icon`
  }
  if (item.iconSrc) {
    icon = item.iconSrc
  }
  assetIconName.value = icon
})
</script>
