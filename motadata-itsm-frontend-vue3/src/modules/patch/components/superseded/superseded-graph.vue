<template>
  <GraphShell
    ref="shellRef"
    class="superseded-graph flex min-h-0 flex-1 flex-col overflow-hidden"
    :is-fullscreen="isFullscreen"
    windowed-class="-mx-6 -my-3"
    v-on="canvasListeners"
  >
    <div
      class="superseded-graph__canvas relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--detail-surface)]"
    >
      <FlotoContentLoader :loading="loading" skeleton="graph">
        <FlotoNoData v-if="isEmpty" />
        <VueFlow
          v-else
          ref="flowRef"
          :nodes="nodes"
          :edges="edges"
          :node-types="nodeTypes"
          :edge-types="edgeTypes"
          :min-zoom="0.2"
          :max-zoom="2"
          :nodes-connectable="false"
          @nodes-initialized="fitOnce"
          @node-mouse-enter="hoveredId = $event.node.id"
          @node-mouse-leave="hoveredId = null"
        >
          <Background :gap="12" :size="1" :pattern-color="dotColour" />
        </VueFlow>

        <GraphControls
          v-if="!isEmpty"
          help-scope="superseded-graph"
          show-fullscreen
          :is-fullscreen="isFullscreen"
          @fullscreen="toggleFullscreen"
          @fit="fitAnimated"
          @zoom-in="zoomInAnimated"
          @zoom-out="zoomOutAnimated"
          @pan="panBy"
        />
      </FlotoContentLoader>
    </div>
  </GraphShell>
</template>

<script setup>
import { computed, markRaw, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { VueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@/components/graph/graph-flow-styles.js'
import GraphControls from '@/components/graph/graph-controls.vue'
import GraphShell from '@/components/graph/graph-shell.vue'
import { useGraphShortcutScope } from '@/components/graph/use-graph-shortcuts.js'
import { useGraphViewport, PAN_STEP } from '@/components/graph/use-graph-viewport.js'
import { useGraphFullscreen } from '@/components/graph/use-graph-fullscreen.js'
import { useGraphColour } from '@/components/graph/use-graph-colour.js'
import { useI18n } from '@/composables/useI18n'
import { useSupersededChildren } from './superseded-children.js'
import SupersededNode from './superseded-node.vue'
import SupersededCenterNode from './superseded-center-node.vue'
import SupersededBusLabel from './superseded-bus-label.vue'
import SupersededEdge from './superseded-edge.vue'
import {
  BUS_LABEL_WIDTH,
  DOWN,
  LEVEL_GAP,
  NODE_HEIGHT,
  NODE_WIDTH,
  UP,
  layoutBranch,
} from './superseded-layout.js'

defineOptions({ name: 'SupersededGraph' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()

const dotColour = useGraphColour('var(--border-color)')

const nodeTypes = {
  patchCenter: markRaw(SupersededCenterNode),
  patchItem: markRaw(SupersededNode),
  busLabel: markRaw(SupersededBusLabel),
}
const edgeTypes = { elbow: markRaw(SupersededEdge) }

const flowRef = ref(null)

// A wide branch would otherwise zoom out until the cards are unreadable;
// below this the user pans instead.
const MIN_FIT_ZOOM = 0.55

const { fitView, fitViewSoon, zoomIn, zoomOut, panBy } = useGraphViewport(flowRef, {
  padding: 0.2,
  minZoom: MIN_FIT_ZOOM,
})
const { isFullscreen, toggleFullscreen } = useGraphFullscreen(fitViewSoon)

// Timings match the prototype, so camera moves glide rather than snap.
const FIT_DURATION = 300
const FOCUS_DURATION = 500
const ZOOM_DURATION = 150
// Gives Vue Flow time to measure freshly expanded cards before framing them.
const TOGGLE_FIT_DELAY = 150

const fitAnimated = () => fitView({ duration: FIT_DURATION })
const zoomInAnimated = () => zoomIn({ duration: ZOOM_DURATION })
const zoomOutAnimated = () => zoomOut({ duration: ZOOM_DURATION })

// nodes-initialized re-fires whenever new cards mount; re-fitting there snapped
// the camera on every expand, so later fits come from toggle() instead.
let hasFitInitially = false
const fitOnce = () => {
  if (hasFitInitially) return
  hasFitInitially = true
  fitAnimated()
}

const shellRef = ref(null)

// Indexed by the key that fired — see shortcuts.js for the combos.
const PAN_DELTAS = [
  [0, PAN_STEP],
  [0, -PAN_STEP],
  [PAN_STEP, 0],
  [-PAN_STEP, 0],
]

// Back to the view the tab opens on: nothing expanded.
const resetLayout = () => {
  expandedPaths.value = new Set()
  fitViewSoon({ duration: FIT_DURATION })
}

const { canvasListeners } = useGraphShortcutScope(
  'superseded-graph',
  {
    pan_graph: (i) => panBy(...PAN_DELTAS[i]),
    zoom_in_out: (i) => (i ? zoomOutAnimated() : zoomInAnimated()),
    fit_center_nodes: () => fitViewSoon({ duration: FIT_DURATION }),
    toggle_fullscreen: () => toggleFullscreen(),
    reset_layout: resetLayout,
  },
  () => shellRef.value?.rootEl
)

const loading = ref(true)
const roots = ref({ [DOWN]: [], [UP]: [] })
// Expansion is keyed by path, not uuid: the same patch can appear under two
// parents, and expanding one instance must not expand the other.
const expandedPaths = ref(new Set())

const { load, childrenOf, fetchFor } = useSupersededChildren()

onMounted(async () => {
  const uuid = props.resource?.uuid
  if (!uuid) {
    loading.value = false
    return
  }
  const [down, up] = await Promise.all([fetchFor(DOWN, uuid), fetchFor(UP, uuid)])
  roots.value = { [DOWN]: down.items, [UP]: up.items }
  loading.value = false
})

const isEmpty = computed(
  () => !loading.value && !roots.value[DOWN].length && !roots.value[UP].length
)

const toggle = (path) => {
  const next = new Set(expandedPaths.value)
  if (next.has(path)) next.delete(path)
  else next.add(path)
  expandedPaths.value = next
  const expanded = next.has(path)
  clearTimeout(toggleFitTimer)
  toggleFitTimer = setTimeout(() => fitAfterToggle(path, expanded), TOGGLE_FIT_DELAY)
}

let toggleFitTimer
onBeforeUnmount(() => clearTimeout(toggleFitTimer))

// Direct children only: their ids are the parent path plus one segment.
const childIdsOf = (path) => {
  const prefix = `${path}/`
  return nodes.value
    .map((n) => n.id)
    .filter((id) => id.startsWith(prefix) && !id.slice(prefix.length).includes('/'))
}

// Frames the toggled card with the children it just opened; a collapse
// frames the card alone.
const fitAfterToggle = (path, expanded) =>
  fitView({
    nodes: [path, ...(expanded ? childIdsOf(path) : [])],
    padding: 0.35,
    minZoom: 0.6,
    maxZoom: 1.15,
    duration: FOCUS_DURATION,
  })

// Card click: a collapsed branch opens; anything else glides the camera onto
// the card (and its open children) at a readable zoom.
const onCardClick = (node) => {
  const expanded = expandedPaths.value.has(node.path)
  if (node.resolved && node.childCount && !expanded) {
    toggle(node.path)
    return
  }
  fitView({
    nodes: [node.path, ...(expanded ? childIdsOf(node.path) : [])],
    padding: 0.35,
    minZoom: 0.85,
    maxZoom: 1.15,
    duration: FOCUS_DURATION,
  })
}

/**
 * Rendered tree for one direction. Children hang off a node only while it is
 * expanded, so collapsing a branch collapses everything beneath it.
 */
const buildBranch = (direction) => {
  const build = (item, parentPath, seen) => {
    const path = `${parentPath}/${item.uuid}`
    const kids = childrenOf(direction, item.uuid)
    // A patch already on this path would recurse forever.
    const cyclic = seen.has(item.uuid)
    const node = {
      item,
      path,
      direction,
      childCount: cyclic ? 0 : (kids || []).length,
      // undefined until the probe answers, which is what hides the badge.
      resolved: cyclic || kids !== undefined,
      children: [],
    }
    if (!cyclic && expandedPaths.value.has(path) && kids?.length) {
      const nextSeen = new Set(seen).add(item.uuid)
      node.children = kids.map((kid) => build(kid, path, nextSeen))
    }
    return node
  }
  return roots.value[direction].map((item) => build(item, direction, new Set()))
}

const branchTrees = computed(() => ({
  [DOWN]: buildBranch(DOWN),
  [UP]: buildBranch(UP),
}))

// Probe every node the user can actually see, so its badge shows a real count.
// No `deep`: buildBranch allocates a fresh tree on every recompute, so the
// identity change alone fires this.
watch(
  branchTrees,
  (trees) => {
    const visit = (node) => {
      load(node.direction, node.item.uuid)
      node.children.forEach(visit)
    }
    Object.values(trees).forEach((roots) => roots.forEach(visit))
  },
  { immediate: true }
)

const kidsOf = (node) => node.children

const branches = computed(() => [
  { direction: DOWN, placed: layoutBranch(branchTrees.value[DOWN], DOWN, kidsOf) },
  { direction: UP, placed: layoutBranch(branchTrees.value[UP], UP, kidsOf) },
])

const hoveredId = ref(null)

const nodes = computed(() => {
  const list = [
    {
      id: 'center',
      type: 'patchCenter',
      position: { x: -NODE_WIDTH / 2, y: -NODE_HEIGHT / 2 },
      draggable: false,
      selectable: false,
      data: { title: props.resource?.title, displayId: props.resource?.name },
    },
  ]

  branches.value.forEach(({ direction, placed }) => {
    if (!placed.length) return

    const sign = direction === UP ? -1 : 1
    list.push({
      id: `bus-${direction}`,
      type: 'busLabel',
      position: {
        x: -BUS_LABEL_WIDTH / 2,
        y: sign * (NODE_HEIGHT / 2 + LEVEL_GAP / 2) - 10,
      },
      draggable: false,
      selectable: false,
      data: {
        label: direction === UP ? t('superseded_by') : tc('superseded'),
        hint: direction === UP ? t('superseded_by_hint') : t('superseded_hint'),
      },
    })

    placed.forEach(({ item: node, x, y }) => {
      list.push({
        id: node.path,
        type: 'patchItem',
        position: { x, y },
        draggable: false,
        // The hover card hangs below the node; lift it over the row beneath.
        zIndex: node.path === hoveredId.value ? 1000 : undefined,
        data: {
          ...node.item,
          hovered: node.path === hoveredId.value,
          childCount: node.resolved ? node.childCount : 0,
          expanded: expandedPaths.value.has(node.path),
          onToggle: () => toggle(node.path),
          onCardClick: () => onCardClick(node),
        },
      })
    })
  })

  return list
})

const edges = computed(() => {
  const list = []
  branches.value.forEach(({ direction, placed }) => {
    placed.forEach(({ item: node, depth }) => {
      // The path is parent path + uuid, so trimming the last segment is the parent.
      const parent = depth === 1 ? 'center' : node.path.slice(0, node.path.lastIndexOf('/'))
      // Edges always run centre-outwards, so the elbow bows the right way.
      const [source, target] = direction === UP ? [node.path, parent] : [parent, node.path]
      list.push({
        id: `e-${node.path}`,
        type: 'elbow',
        source,
        target,
      })
    })
  })
  return list
})
</script>

<style lang="less" scoped>
// Colour only: Tailwind never generates arbitrary text/border colour utilities
// in this project, so themed colours have to live in CSS.
.superseded-graph {
  &__canvas {
    // Nodes stay selectable only so Vue Flow keeps pointer events on them (it
    // drops them otherwise, which kills the expand button) — selection itself
    // should not be visible.
    :deep(.vue-flow__node) {
      cursor: default;

      &.selected,
      &:focus,
      &:focus-visible {
        outline: none;
        box-shadow: none;
      }
    }
  }
}
</style>
