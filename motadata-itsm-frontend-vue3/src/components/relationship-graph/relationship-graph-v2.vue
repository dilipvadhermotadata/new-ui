<template>
  <GraphShell
    ref="shellRef"
    class="relationship-canvas relative flex flex-col w-full h-full min-h-[420px]"
    :is-fullscreen="isFullscreen"
    :style="{ '--relationship-label-width': `${config.labelWidth}px` }"
    v-on="canvasListeners"
    @pointerdown="markUserMoved"
    @wheel="markUserMoved"
  >
    <div
      class="relationship-toolbar relative z-[2] flex flex-wrap items-center justify-between gap-3 py-3 px-6 border-b border-[color:var(--border-color)] bg-[var(--page-background-color)]"
    >
      <div class="relationship-toolbar__left flex items-center gap-2">
        <GraphSearch
          ref="searchRef"
          v-model="search"
          class="relationship-search w-[260px] h-8"
          :placeholder="t('search_placeholder')"
          icon-size="sm"
        />

        <RelationshipFilter
          v-model="filters"
          :node-types="nodeTypeOptions"
          :relation-types="relationTypes"
          :get-popup-container="popupContainer"
        />
      </div>
      <div class="relationship-toolbar__right flex items-center gap-2">
        <!-- Host status (auto-refresh countdown), left of the buttons. -->
        <slot name="toolbar-lead" />
        <!-- Segmented control: the active view is the filled key. Held to the
             32px of the neighbouring buttons; keys shrink to fit inside the inset. -->
        <span
          class="relationship-toolbar__group box-border inline-flex h-8 items-center gap-0.5 rounded border border-[color:var(--border-color)] bg-[var(--page-background-color)] p-0.5"
        >
          <MTooltip v-for="mode in VIEW_MODES" :key="mode.id">
            <template #trigger>
              <MButton
                shape="circle"
                :variant="layout === mode.id ? 'primary' : 'transparent'"
                :shadow="false"
                class="relationship-toolbar__mode !h-[26px] !w-[26px] !min-w-0"
                :class="{ 'relationship-toolbar__mode--on': layout === mode.id }"
                :aria-label="t(mode.label)"
                :aria-pressed="layout === mode.id"
                @click="setLayout(mode.id)"
              >
                <MIcon :name="mode.icon" size="md" fixed-width />
              </MButton>
            </template>
            {{ t(mode.label) }}
          </MTooltip>
        </span>

        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              @click="toggleExpandAll"
            >
              <MIcon :name="anyExpanded ? 'chevrons-down-up' : 'chevrons-up-down'" size="md" />
            </MButton>
          </template>
          {{ anyExpanded ? t('collapse_all') : t('expand_all') }}
        </MTooltip>

        <MTooltip>
          <template #trigger>
            <MButton shape="circle" variant="neutral-lighter" :shadow="false" @click="refreshGraph">
              <MIcon name="refresh-cw" size="md" />
            </MButton>
          </template>
          {{ t('refresh') }}
        </MTooltip>

        <!-- Host-supplied actions (download). -->
        <slot name="toolbar-extra" />

        <RelationshipSettings
          v-if="!disabled"
          :model-value="config"
          :get-popup-container="popupContainer"
          :source="source"
          :tree="tree"
          @update:model-value="applyConfig"
        />

        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              @click="toggleFullscreen"
            >
              <MIcon :name="isFullscreen ? 'minimize-2' : 'maximize-2'" size="md" />
            </MButton>
          </template>
          {{ t('fullscreen') }}
        </MTooltip>
      </div>
    </div>

    <!-- The controls overlay anchors here, not on the shell, so it cannot reach
         up over the toolbar. -->
    <div v-if="!isListView" class="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <VueFlow
        ref="flowRef"
        :nodes="nodes"
        :edges="edges"
        :node-types="nodeTypes"
        :edge-types="edgeTypes"
        :min-zoom="config.minZoom"
        :max-zoom="config.maxZoom"
        :nodes-draggable="!config.locked"
        :nodes-connectable="false"
        :elements-selectable="false"
        fit-view-on-init
        @nodes-initialized="onNodesInitialized"
        @node-click="onNodeClick"
        @node-mouse-enter="hoveredId = $event.node.id"
        @node-mouse-leave="hoveredId = null"
      >
        <!-- Minimap nodes are SVG rects — they size from attributes, not CSS. -->
        <RelationshipPanels
          v-model:legend-open="showLegend"
          v-model:minimap-open="showMinimap"
          :legend="legend"
        >
          <template #minimap>
            <MiniMap
              :node-color="getColor"
              :mask-color="maskColour"
              :width="218"
              :height="138"
              node-border-radius="50%"
              node-class-name="!w-[60px] !h-[60px]"
              pannable
              zoomable
            />
          </template>
        </RelationshipPanels>
        <Background :gap="18" :size="1" :pattern-color="dotColour" />
      </VueFlow>

      <GraphControls
        help-scope="relationship-graph"
        @fit="fitWholeGraph"
        @zoom-in="zoomIn"
        @zoom-out="zoomOut"
        @pan="panBy"
      />
    </div>

    <div v-else class="flex flex-col flex-1 min-h-0 overflow-y-auto pt-2 px-6 pb-6">
      <slot name="list-view" />
    </div>
  </GraphShell>
</template>

<script setup>
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { VueFlow } from '@vue-flow/core'
import { MiniMap } from '@vue-flow/minimap'
import { Background } from '@vue-flow/background'
// Ahead of every component import: Vue Flow's base CSS has to land before the
// scoped styles that lean on it.
import '@/components/graph/graph-flow-styles.js'
import '@vue-flow/minimap/dist/style.css'
import { useI18n } from '@/composables/useI18n'
import { useGraphViewport, PAN_STEP } from '@/components/graph/use-graph-viewport.js'
import { useGraphFullscreen } from '@/components/graph/use-graph-fullscreen.js'
import { useGraphShortcutScope } from '@/components/graph/use-graph-shortcuts.js'
import { useGraphColour } from '@/components/graph/use-graph-colour.js'
import { resolveCssVar } from '@/utils/color'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import {
  RELATIONSHIP_ADD_RELATION,
  RELATIONSHIP_MODEL_COLOURS,
  RELATIONSHIP_NODE_DETAILS,
  RELATIONSHIP_NODE_TYPES,
  RELATIONSHIP_OPEN_NODE,
  resolveGraphConfig,
} from './graph-config.js'
import {
  buildGraph,
  focusSet,
  matchSet,
  nodeKey,
  childrenOf,
  NODE_DEFAULT_COLOUR,
  EDGE_FOCUS_COLOUR,
} from './radial-layout.js'
import GraphShell from '@/components/graph/graph-shell.vue'
import GraphSearch from '@/components/graph/graph-search.vue'
import GraphControls from '@/components/graph/graph-controls.vue'
import RelationshipNode from './relationship-node.vue'
import RelationshipEdge from './relationship-edge.vue'
import RelationshipSettings from './relationship-settings.vue'
import RelationshipFilter from './relationship-filter.vue'
import RelationshipPanels from './relationship-panels.vue'

defineOptions({ name: 'RelationshipGraphV2' })

const props = defineProps({
  tree: { type: Array, default: () => [] },
  // The centre node.
  source: { type: Object, default: null },
  canAddRelation: { type: Boolean, default: false },
  // Read-only hosts (approval) hide the display settings; the graph itself still renders.
  disabled: { type: Boolean, default: false },
  // Named to avoid Vue Flow's own `nodeTypes` (its component registry).
  nodeTypeOptions: { type: Array, default: () => [] },
  // { [model]: colour } — node disc and minimap colour.
  modelColours: { type: Object, default: () => ({}) },
  // [{ id, colour, labelKey }] — rows for the legend panel.
  legend: { type: Array, default: () => [] },
  // Display settings are saved per module in the user preference (graphViewSetting).
  moduleName: { type: String, required: true },
  // (nodeData) => Promise<[{ key, label, value, color?, userId? }]> — rows the
  // hover card shows under the type; the host owns the fetch and its cache.
  nodeDetails: { type: Function, default: null },
})

const emit = defineEmits(['add-relation', 'node-click', 'node-open'])

// Vue Flow renders nodes itself — provide, not props, reaches the custom node.
provide(RELATIONSHIP_ADD_RELATION, () => emit('add-relation'))
provide(RELATIONSHIP_OPEN_NODE, (data) => emit('node-open', data))
provide(
  RELATIONSHIP_NODE_DETAILS,
  computed(() => props.nodeDetails)
)
provide(
  RELATIONSHIP_NODE_TYPES,
  computed(() => props.nodeTypeOptions)
)
provide(
  RELATIONSHIP_MODEL_COLOURS,
  computed(() => props.modelColours)
)

const { t } = useI18n()
const flowRef = ref(null)

// SVG presentation attributes, where var() is never substituted.
const dotColour = useGraphColour('var(--border-color)')
const maskColour = useGraphColour('var(--relationship-minimap-mask)')

const VIEW_MODES = [
  { id: 'radial', icon: 'orbit', label: 'graph_view' },
  { id: 'tree', icon: 'network', label: 'tree_view' },
  // Not a Vue Flow layout: renders the host's row list instead of the canvas.
  { id: 'list', icon: 'list', label: 'list_view' },
]
const isListView = computed(() => layout.value === 'list')
const layout = ref('radial')
// Independent cards: the legend and minimap can both be open.
const showLegend = ref(false)
const showMinimap = ref(true)

const PANELS = { legend: showLegend, minimap: showMinimap }
const togglePanel = (id) => {
  PANELS[id].value = !PANELS[id].value
}

const { fitView, fitViewSoon, getViewport, zoomIn, zoomOut, panBy } = useGraphViewport(flowRef, {
  padding: 0.2,
  duration: 300,
})

// A fit asked for while new nodes are still unmeasured frames only the old
// ones, so it is honoured again once nodes-initialized says they have landed.
const FIT_PENDING_MS = 500
let fitPending = false
let fitPendingTimer
const fitWholeGraph = () => {
  fitPending = true
  clearTimeout(fitPendingTimer)
  // No new nodes means no nodes-initialized, and the first fit was already right.
  fitPendingTimer = setTimeout(() => (fitPending = false), FIT_PENDING_MS)
  fitViewSoon()
}

const { isFullscreen, toggleFullscreen } = useGraphFullscreen(fitWholeGraph)

const resetLayout = () => {
  expandedIds.value = new Set()
  search.value = ''
  clearAllFilters()
  fitWholeGraph()
}

// Indexed by the key that fired — see shortcuts.js for the combos.
const PAN_DELTAS = [
  [0, PAN_STEP],
  [0, -PAN_STEP],
  [PAN_STEP, 0],
  [-PAN_STEP, 0],
]
const LAYOUT_KEYS = ['radial', 'tree', 'list']

const shellRef = ref(null)
const canvasEl = () => shellRef.value?.rootEl

const { canvasListeners, blurWithin } = useGraphShortcutScope(
  'relationship-graph',
  {
    pan_graph: (i) => panBy(...PAN_DELTAS[i]),
    zoom_in_out: (i) => (i ? zoomOut() : zoomIn()),
    fit_center_nodes: () => fitWholeGraph(),
    graph_tree_list_view: (i) => setLayout(LAYOUT_KEYS[i]),
    toggle_fullscreen: () => toggleFullscreen(),
    toggle_minimap: () => togglePanel('minimap'),
    toggle_legend: () => togglePanel('legend'),
    reset_layout: resetLayout,
    focus_search: () => searchRef.value?.focus(),
    clear_search_deselect: () => {
      search.value = ''
      blurWithin()
    },
  },
  canvasEl
)

// The fullscreen panel sits at z-index 2000, above Ant's popups (~1050) —
// render them inside it or they paint behind.
const popupContainer = () => (isFullscreen.value && canvasEl()) || document.body
const search = ref('')
const searchRef = ref(null)
// Applied filters; RelationshipFilter keeps its own draft and only emits on Done.
const filters = ref({ models: [], relations: [], activeIssues: false })
const clearAllFilters = () => {
  filters.value = { models: [], relations: [], activeIssues: false }
}

const relationTypes = computed(() =>
  [...new Set(graph.value.edges.map((e) => e.data.relation).filter(Boolean))].sort()
)

const filteredIds = computed(() => matchSet(graph.value, { term: search.value, ...filters.value }))

// The minimap needs a literal colour, not a var() token.
const getColor = (node) =>
  resolveCssVar(props.modelColours[node.data?.model] || NODE_DEFAULT_COLOUR)

// Walk the whole tree — `graph.nodes` only holds visible nodes.
const expandableIds = computed(() => {
  const out = []
  const walk = (list, seen) => {
    for (const rel of list || []) {
      const id = nodeKey(rel)
      if (seen.has(id)) continue // Impacts / Impacted By can cycle
      const next = new Set(seen).add(id)
      const kids = childrenOf(rel)
      if (kids.length) {
        out.push(id)
        walk(kids, next)
      }
    }
  }
  walk(props.tree, new Set())
  return out
})
// "Any open", not "all open" — collapsing one node must not flip the button.
const anyExpanded = computed(() => expandedIds.value.size > 0)

const toggleExpandAll = () => {
  expandedIds.value = anyExpanded.value ? new Set() : new Set(expandableIds.value)
  fitWholeGraph()
}

const refreshGraph = () => {
  expandedIds.value = new Set()
  fitWholeGraph()
}

const { graphViewSetting } = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const savedConfig = computed(() => graphViewSetting.value(props.moduleName))
const config = ref(resolveGraphConfig(savedConfig.value))
watch(savedConfig, (saved) => {
  config.value = resolveGraphConfig(saved)
})
const expandedIds = ref(new Set())
const hoveredId = ref(null)

const nodeTypes = { rgNode: markRaw(RelationshipNode) }
const edgeTypes = { swirl: markRaw(RelationshipEdge) }

// Applied optimistically so the graph relayouts at once; a failed save rolls back.
const applyConfig = async (next) => {
  const previous = config.value
  config.value = next
  fitWholeGraph()
  try {
    await updateModulePreference({ moduleName: props.moduleName, graphViewSetting: next })
  } catch {
    config.value = previous
    fitWholeGraph()
  }
}

const setLayout = async (mode) => {
  if (layout.value === mode) return
  layout.value = mode
  await nextTick()
  // Vue Flow caches handle bounds — without this, edges keep the old routing.
  flowRef.value?.updateNodeInternals?.()
  fitWholeGraph()
}

const graph = computed(() =>
  buildGraph({
    source: props.source,
    tree: props.tree,
    expandedIds: expandedIds.value,
    layout: layout.value,
    force: {
      nodeDistance: config.value.nodeDistance,
      repulsion: config.value.repulsion,
      gravity: config.value.gravity,
    },
  })
)

const nodes = computed(() => {
  const hover = focusSet(graph.value.edges, hoveredId.value)
  const filtered = filteredIds.value
  const keep =
    hover && filtered ? new Set([...hover].filter((id) => filtered.has(id))) : hover || filtered
  return graph.value.nodes.map((n) => ({
    ...n,
    // The hover card hangs below the node; lift it over its neighbours.
    zIndex: n.id === hoveredId.value ? 1000 : undefined,
    data: {
      ...n.data,
      hovered: n.id === hoveredId.value,
      dimmed: keep ? !keep.has(n.id) : false,
      // The add form has no room over the fullscreen canvas.
      canAddRelation: n.data.isCentre && props.canAddRelation && !isFullscreen.value,
    },
  }))
})

const edges = computed(() => {
  const hover = focusSet(graph.value.edges, hoveredId.value)
  const filtered = filteredIds.value
  const keep =
    hover && filtered ? new Set([...hover].filter((id) => filtered.has(id))) : hover || filtered
  return graph.value.edges.map((e) => {
    const lit = !keep || (keep.has(e.data.from) && keep.has(e.data.to))
    return {
      ...e,
      // Labels only on focused edges — at rest a dense graph stays readable.
      label: lit && keep ? e.data.relation : undefined,
      animated: lit && !!keep,
      style:
        lit && keep
          ? {
              stroke: EDGE_FOCUS_COLOUR,
              strokeWidth: 2,
              strokeDasharray: '7 5',
              opacity: 1,
            }
          : { opacity: keep ? 0.12 : 1, strokeWidth: 1.5 },
    }
  })
})

// fitView filters its nodes option with includes(node.id) — plain string ids only.
const panToNode = (id) => {
  requestAnimationFrame(() => {
    const vp = getViewport()
    if (!vp) return
    const kids = graph.value.edges.filter((e) => e.data.from === id).map((e) => e.data.to)
    // min === max pins the scale, making this a pure pan.
    fitView({
      nodes: [id, ...kids],
      padding: 0.3,
      duration: 400,
      minZoom: vp.zoom,
      maxZoom: vp.zoom,
    })
  })
}

// Keep re-fitting while the canvas is still being sized; the user's first
// pan/zoom ends it, so we never fight a view they positioned themselves.
let userMovedView = false
// Only a genuine canvas pan/zoom counts — a toolbar click must not disable auto-fit.
const markUserMoved = (e) => {
  const el = e?.target
  if (!el?.closest || !el.closest('.vue-flow')) return
  if (el.closest('.vue-flow__panel, .vue-flow__controls')) return
  userMovedView = true
}

// An explicit fit (expand all, layout switch…) still lands after the user has
// panned — the moved-view guard only stops the automatic ones.
const onNodesInitialized = () => {
  if (!fitPending && userMovedView) return
  fitPending = false
  fitViewSoon()
}

let canvasResizeObserver
onMounted(() => {
  const el = canvasEl()
  if (!el || typeof ResizeObserver === 'undefined') return
  canvasResizeObserver = new ResizeObserver(() => {
    if (!userMovedView) fitViewSoon()
  })
  canvasResizeObserver.observe(el)
})
onBeforeUnmount(() => {
  canvasResizeObserver?.disconnect()
  clearTimeout(fitPendingTimer)
})

// The payload can carry the same node twice; reuse buildGraph's resolved count
// so the click and the render can never disagree.
const childCount = (id) => graph.value.nodes.find((n) => n.id === id)?.data.count ?? 0

const onNodeClick = ({ node }) => {
  const id = node.id
  // The host tracks the selection (add-relationship exclusions, list view) and
  // in lazy mode fetches the node's own level; the centre is never either.
  if (!node.data.isCentre) emit('node-click', node.data)

  if (node.data.isCentre) return

  if (expandedIds.value.has(id)) {
    const next = new Set(expandedIds.value)
    next.delete(id)
    expandedIds.value = next
    fitWholeGraph()
    return
  }

  // `expandable` marks a node whose children the host has not fetched yet:
  // open it now so they appear as soon as the level lands.
  if (!childCount(id) && !node.data.expandable) return
  expandedIds.value = new Set(expandedIds.value).add(id)
  panToNode(id)
}
</script>
