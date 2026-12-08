<template>
  <div
    class="workflow-node"
    :class="{
      'is-selected': isSelected || isActiveEdit,
      'is-hovered': isHovered && !shouldShowUnconfiguredHighlight,
      'error-hovered': isHovered && shouldShowUnconfiguredHighlight,
      'is-unconfigured': shouldShowUnconfiguredHighlight,
      'is-warning': validationState === 'warning',
    }"
    :data-node-type="node.type"
    :data-node-id="node.id"
    :aria-label="nodeAriaLabel"
    @mouseenter="handleHover(true)"
    @mouseleave="handleHover(false)"
  >
    <!-- Detached type pill + validation badge (float above the card). -->
    <FlotoPill class="wf-node-pill" :label="typeLabel" :selected="isSelected || isActiveEdit" />
    <!-- Error-only validation badge (there is no warning state). -->
    <span
      v-if="validationState !== 'none'"
      class="wf-node-badge wf-validation-badge wf-validation-badge__pill inline-flex items-center justify-center rounded p-1.5"
    >
      <MIcon name="exclamation-triangle" size="xs" class="text-secondary-red" />
    </span>

    <!-- Header section -->
    <div class="node-header flex items-center justify-between gap-[6px] p-2">
      <div class="header-content flex items-center gap-[6px]">
        <div
          class="node-icon flex h-6 w-6 items-center justify-center rounded-md"
          :style="currentTypeStyle"
        >
          <MIcon :name="nodeIcon" type="fal" size="sm" />
        </div>
        <div
          class="node-title max-w-[120px] overflow-hidden text-(length:--text-sm) font-medium leading-[1.5em] text-(--text-color-common-primery) text-ellipsis whitespace-nowrap"
          :class="{ 'node-title--muted text-(--neutral-regular)': isStructuralTitle }"
        >
          {{ displayTitle }}
        </div>
      </div>
      <div class="node-actions action-menu flex items-center opacity-0">
        <NodeActionMenu
          :can-delete="node.type !== NODE_TYPES.trigger"
          :view-mode="viewMode"
          @edit="$emit('edit-node', node)"
          @delete="$emit('delete-node', node)"
          @view="$emit('view-node', node)"
        />
      </div>
    </div>

    <!-- Description section -->

    <!-- Bordered chip body for conditional-flow nodes (IF/Else, Branch): each
         group is a bordered chip label with a tinted condition box below it. -->
    <div
      v-if="bodyChips"
      class="node-chip-body flex flex-col gap-[16px] p-2"
      :class="{ 'node-chip-body--ports-only': isPathPortsOnly }"
    >
      <!-- Merge / wait-until: the card body shows the node DESCRIPTION (like a
           normal node) — NOT the path labels — while the per-path output ports on
           the right (success / timeout pills + "+") are kept below. -->
      <MTooltip v-if="isPathPortsOnly && node.description" class="node-description">
        <template #trigger>
          <div>{{ node.description }}</div>
        </template>
        <div class="break-words whitespace-pre-line">{{ node.description }}</div>
      </MTooltip>
      <!-- No description → same muted placeholder as a normal node. -->
      <div v-else-if="isPathPortsOnly" class="node-description node-description--empty">
        {{ __t('no_description') }}
      </div>
      <div
        v-for="(chip, i) in bodyChips"
        :key="i"
        class="node-chip-group relative flex flex-col items-start gap-[4px]"
        :class="{ 'node-chip-group--port-only': isPathPortsOnly }"
        :style="isPathPortsOnly ? portRowStyle(i) : undefined"
      >
        <MTooltip v-if="!isPathPortsOnly" placement="bottom">
          <template #trigger>
            <div class="w-full min-w-0">
              <span
                class="node-chip-label inline-block max-w-full overflow-hidden rounded-[10px] border border-solid border-(--border-color) px-2 py-0.5 text-(length:--wf-text-10) font-medium leading-[1.4em] text-(--neutral-regular) text-ellipsis whitespace-nowrap"
                >{{ chip.label }}</span
              >
            </div>
          </template>
          <div class="node-chip-tooltip max-w-70 wrap-break-word whitespace-pre-line">
            {{ chip.label }}
          </div>
        </MTooltip>
        <!-- Catch-all paths (Else / Default): no value box at all — just the label. -->
        <template v-if="!chip.catchAll">
          <!-- Condition summary: clamp to 2 lines on the card; full text on hover. -->
          <MTooltip v-if="chip.text" placement="bottom">
            <template #trigger>
              <div
                class="node-chip-box node-chip-box--clamp box-border line-clamp-2 w-full min-h-6 overflow-hidden rounded-md bg-(--neutral-lightest) px-2 py-1 text-(length:--wf-text-10) leading-[1.4em] text-(--text-color-common-primery) text-ellipsis"
              >
                {{ chip.text }}
              </div>
            </template>
            <div class="node-chip-tooltip max-w-70 wrap-break-word whitespace-pre-line">
              {{ chip.text }}
            </div>
          </MTooltip>
          <!-- No condition set yet: show a muted placeholder ("If condition" /
               "Branch N condition") instead of a blank box. -->
          <div
            v-else
            class="node-chip-box node-chip-box--placeholder box-border w-full min-h-6 overflow-hidden rounded-md bg-(--neutral-lightest) px-2 py-1 text-(length:--wf-text-10) leading-[1.4em] text-(--neutral-light) text-ellipsis whitespace-nowrap"
          >
            {{ chip.placeholder }}
          </div>
        </template>

        <!-- Per-path output port: the "+" lives INSIDE its source Handle so a
             mousedown-drag from it (not just the dot) starts a Vue Flow connection,
             while a plain click opens the picker. Connected paths render their edge. -->
        <Handle
          :id="chip.portId || chip.key"
          type="source"
          :position="Position.Right"
          :class="['wf-path-port', 'nodrag', 'nopan', { 'is-connected': chip.connected }]"
          :style="{ '--wf-port-color': chip.color }"
          @mousedown.capture="onSourceHandleMouseDown"
          @click.stop="onPortClick(chip)"
        >
          <div
            v-if="!chip.connected"
            class="wf-path-add nodrag nopan"
            role="button"
            tabindex="0"
            :aria-label="t('add_node')"
            @click.stop="onPortClick(chip)"
            @keydown.enter.space.prevent="onPortClick(chip)"
          >
            <span class="wf-path-add__line" :style="{ backgroundColor: chip.color }" />
            <MTooltip placement="bottom">
              <template #trigger>
                <span
                  class="wf-path-add__label"
                  :style="{ color: chip.color, borderColor: chip.color }"
                  >{{ chip.pathLabel }}</span
                >
              </template>
              <div class="node-chip-tooltip max-w-70 wrap-break-word whitespace-pre-line">
                {{ chip.pathLabel }}
              </div>
            </MTooltip>
            <span
              class="wf-path-add__line wf-path-add__line--mid"
              :style="{ backgroundColor: chip.color }"
            />
            <span class="wf-path-add__box"><MIcon name="plus" size="xs" aria-hidden="true" /></span>
          </div>
        </Handle>
      </div>
    </div>

    <!-- Multi-line (e.g. Multiple Triggers / multi-condition): numbered rows with
         a +N more / Collapse affordance. -->
    <div
      v-else-if="isMultiLine"
      class="node-multiline px-2 pt-1 pb-2 text-(length:--wf-text-10) leading-[1.6em] !node-description"
    >
      <div
        v-for="(line, i) in visibleDescLines"
        :key="i"
        class="node-multiline-row flex max-w-55 items-center gap-1.5 overflow-hidden"
      >
        <span
          class="node-multiline-num inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[10px] border border-solid border-(--border-color) text-(length:--wf-text-7) text-(--neutral-regular)"
          >{{ i + 1 }}</span
        >
        <span
          class="node-multiline-text overflow-hidden text-(length:--wf-text-10) text-ellipsis whitespace-nowrap"
          >{{ line }}</span
        >
      </div>
      <MTooltip v-if="hiddenDescCount" placement="bottom">
        <template #trigger>
          <div class="node-more nodrag nopan mt-0.5 cursor-help text-(--neutral-regular)">
            {{ __t('plus_n_more', { count: hiddenDescCount }) }}
          </div>
        </template>
        <div class="node-more-tooltip break-words whitespace-pre-line">
          <div v-for="(line, i) in hiddenDescLines" :key="i">
            {{ visibleDescLines.length + i + 1 }}. {{ line }}
          </div>
        </div>
      </MTooltip>
    </div>

    <!-- Single-line description. A trigger with < 3 triggers shows no tooltip (product
         decision); every other node keeps the hover tooltip that reveals truncated text. -->
    <template v-else-if="node.description">
      <div v-if="node.type === NODE_TYPES.trigger" class="node-description">
        {{ node.description }}
      </div>
      <MTooltip v-else class="node-description">
        <template #trigger>
          <div>
            {{ node.description }}
          </div>
        </template>
        <div class="break-words whitespace-pre-line">
          {{ node.description }}
        </div>
      </MTooltip>
    </template>

    <!-- No description → show a muted "No Description" placeholder (blank space looked bad). -->
    <div v-else class="node-description node-description--empty">{{ __t('no_description') }}</div>

    <!-- Merge only: one row PER incoming connection. Each row carries its own left-edge
         target dot (Position.Left → the row's left-center, since the row is position:
         relative and starts at the node edge) plus an INPUT badge + the source node's
         title. The card grows one row taller per input; edges anchor to their own dot
         via `input-<connId>` (see flattenEdges). -->
    <div v-if="hasMergeInputs" class="wf-merge-inputs">
      <div
        v-for="input in mergeInputs"
        :key="input.id"
        class="wf-merge-input-row relative flex items-center gap-1.5"
      >
        <Handle
          :id="input.handleId"
          type="target"
          :position="Position.Left"
          class="connection-point input wf-merge-input-dot nodrag nopan"
        />
        <span class="wf-merge-input-badge">{{ t('input') }} {{ input.index + 1 }}</span>
        <span class="wf-merge-input-title">{{ input.title }}</span>
      </div>
    </div>

    <!-- Vue Flow Handles. Per docs: use style="opacity: 0" to hide but keep in DOM.
         DO NOT override width/height/position — Vue Flow's defaults are required
         so getBoundingClientRect returns valid bounds for edge routing. -->
    <!-- Single default target dot. Merge switches to per-input dots (below) once it
         has incoming connections; until then it keeps this one as the drop target. -->
    <Handle
      v-if="showInputPoint && !hasMergeInputs"
      id="default"
      type="target"
      :position="Position.Left"
      class="connection-point input nodrag nopan"
    />
    <!-- Multi-path nodes (if_else / branch): the per-row ports above ARE the
         source handles. Here we only host the picker they open, plus hidden
         ghost handles for any orphaned connection label so its edge still anchors. -->
    <template v-if="usesPathPorts">
      <Handle
        v-for="k in extraPortKeys"
        :id="k"
        :key="'ghost-' + k"
        type="source"
        :position="Position.Right"
        class="wf-path-port wf-path-port--ghost nodrag nopan"
      />
      <WorkflowNodePicker
        ref="triggerPicker"
        :is-dragging="isDragging"
        :disabled="viewMode"
        replaces-panel
        @node-selected="handleAddNodeAfter"
      />
    </template>

    <!-- Source Handle doubles as the "add node" button. Mousedown starts a
         Vue Flow connection drag; click-without-drag fires @click on the
         inner .add-node-btn and opens the picker/dropdown. -->
    <Handle
      v-else
      id="default"
      type="source"
      :position="Position.Right"
      class="add-node-overlay nodrag nopan"
      @mousedown.capture="onSourceHandleMouseDown"
    >
      <!-- Multi-output nodes (if_else / branch / merge / wait_node) share one
           labeled-dropdown component. Each computes its own options list. -->
      <template v-if="labeledDropdownOptions">
        <AddNodeLabeledDropdown :options="labeledDropdownOptions" @select="onLabelSelect" />
        <WorkflowNodePicker
          ref="triggerPicker"
          :is-dragging="isDragging"
          :disabled="viewMode"
          replaces-panel
          @node-selected="handleAddNodeAfter"
        />
      </template>

      <!-- Branch with no user-defined branches: render no + at all. -->
      <template v-else-if="node.type === NODE_TYPES.branch" />

      <!-- All other nodes: direct add-node picker. Multi-output types (trigger)
           keep their "+" so they can fan out to several next nodes; single-output
           types only show it until they have one next step (matches the provider's
           connection rule, which would otherwise reject the extra edge). -->
      <template v-else-if="(allowsMultipleOutputs || !hasOutgoingConnection) && !viewMode">
        <WorkflowNodePicker replaces-panel @node-selected="handleAddNodeAfter">
          <template #trigger="{ open }">
            <div
              class="add-node-btn"
              role="button"
              tabindex="0"
              :aria-label="t('add_node')"
              @click.stop="open"
              @keydown.enter.space.prevent="open"
            >
              <MIcon name="plus" size="xs" aria-hidden="true" />
            </div>
          </template>
        </WorkflowNodePicker>
      </template>
    </Handle>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch, nextTick } from 'vue'
import { Handle, Position, useVueFlow } from '@vue-flow/core'
import { NODE_TYPES } from '@constants/workflowTypes'
import { NODE_TYPE_ICON_MAP } from './helpers/option-map'
// New-UI cover: drop-in replacement for the legacy picker (same data + emit).
import WorkflowNodePicker from './new-ui/WfNodePicker.vue'
import NodeActionMenu from './NodeActionMenu.vue'
import AddNodeLabeledDropdown from './AddNodeLabeledDropdown.vue'
import { getTagStyleFromColor, colors } from '@utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useI18n } from '@/composables/useI18n'
import { getNodeConfigMeta } from './new-ui/data/node-config-meta'
import { getPortColor, getNodeIconStyle, getNodeColor } from './new-ui/tokens'
import { convertExpressionToDisplay } from './nodes/helpers/description-format'

defineOptions({ name: 'WorkflowNode' })

const { t, __t } = useI18n()
const { theme } = usePreferenceComputed()
const { updateNodeInternals, connectionStartHandle } = useVueFlow()

const workflowContext = inject('workflowContext', () => ({}), true)
const canvasContext = inject('canvasContext', () => ({}), true)

const props = defineProps({
  node: {
    type: Object,
    required: true,
  },
  isSelected: {
    type: Boolean,
    default: false,
  },
  hoveredConnection: {
    type: Object,
    default: null,
  },
  viewMode: {
    type: Boolean,
    default: false,
  },
  disableDrag: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'edit-node',
  'delete-node',
  'view-node',
  'node-hover',
  'node-leave',
  'add-node-after',
])

// Refs
const triggerPicker = ref(null)

// State
const isDragging = ref(false)
const isHovered = ref(false)
const triggerConnectionLabel = ref(null)
// Branch ports are keyed on branchId, so carry it alongside the label through the
// picker/add-node flow (descriptions collide, branchId doesn't).
const triggerConnectionBranchId = ref(null)
const ifElseOptions = ['true', 'false']
const mergeOptions = ['success', 'timeout']
const waitNodeOptions = ['success', 'timeout']

// Computed
// The node being edited stays "selected" (blue) while its drawer is open. Vue
// Flow's transient `selected` clears when the split-view drawer opens and the
// cursor leaves the node, which made an active node look deselected — keying off
// canvasContext.selectedNode keeps the active node highlighted.
const isActiveEdit = computed(() => {
  const sel = canvasContext?.selectedNode
  return Boolean(sel && sel.id === props.node.id)
})

const shouldShowUnconfiguredHighlight = computed(() => {
  return workflowContext?.validationAttempted && !props.node.isConfigured
})

// Detached type-pill label + validation state for the redesigned card.
// A periodic workflow's trigger reads "Periodic Trigger" (Figma); else the type.
const typeLabel = computed(() => {
  if (props.node.type === NODE_TYPES.trigger && workflowContext?.workflow?.type === 'periodic') {
    return __t('periodic_trigger')
  }
  return t(getNodeConfigMeta(props.node.type).labelKey)
})

// Canvas trigger-card title states (Figma):
//   unconfigured → "Add a trigger", multiple triggers → "Multiple Triggers",
//   otherwise the node's own title.
const displayTitle = computed(() => {
  if (props.node.type === NODE_TYPES.trigger) {
    if (!props.node.isConfigured) {
      return __t('add_a_trigger')
    }
    const triggers = props.node.configuration?.triggers || []
    if (triggers.length > 1) {
      return __t('multiple_triggers')
    }
  }
  return props.node.title
})

const validationState = computed(() => (shouldShowUnconfiguredHighlight.value ? 'error' : 'none'))

// Accessible name announced by Vue Flow's focusable node wrapper: the node's
// display title plus its type label (e.g. "Send Email — Action").
const nodeAriaLabel = computed(() => `${displayTitle.value} — ${typeLabel.value}`)

// Multi-line description (Multiple Triggers / multi-condition). Show the first 3
// rows inline; any overflow is revealed on hover via a tooltip (no click-collapse).
const descLines = computed(() =>
  (props.node.description || '')
    .split('\n')
    .map((l) => l.trim().replace(/^\d+\.\s*/, ''))
    .filter(Boolean)
)
const isMultiLine = computed(() => descLines.value.length > 1)
const visibleDescLines = computed(() => descLines.value.slice(0, 3))
const hiddenDescLines = computed(() => descLines.value.slice(3))
const hiddenDescCount = computed(() => hiddenDescLines.value.length)

const nodeIcon = computed(() => {
  return NODE_TYPE_ICON_MAP[props.node.type] || 'question'
})

// Title is "structural" (the bare type name) when the node is unconfigured —
// render it muted/gray per Figma. Configured nodes keep the primary text colour.
const isStructuralTitle = computed(() => !props.node.isConfigured)

// Bordered chip body for conditional-flow nodes. Driven by the node's existing
// config (branches/defaultBranch); condition summaries fall back to empty when
// the structured condition data isn't available on the card.
// Neutral port colour for branch/default paths (if_else paths use getPortColor).
// CSS var string — resolved by the browser when applied as an inline style value,
// keeping the port colour theme-reactive (maps to the medium-dark neutral grey).
const NEUTRAL_PORT = 'var(--neutral-regular)'

const bodyChips = computed(() => {
  const outgoing = (connections.value || []).filter((c) => c.from === props.node.id)
  const usedLabels = new Set(outgoing.map((c) => c.label))

  if (props.node.type === NODE_TYPES.if_else) {
    // IF shows the condition summary (node.description is built by IfElseList);
    // Else is the catch-all path, so it shows a muted "Otherwise" instead of blank.
    // Each row carries its output port: key = connection label ('true' / 'false'),
    // colour matches the edge label (green / red).
    const condition = props.node.description || ''
    return [
      {
        label: __t('if') || 'If',
        text: condition,
        // Placeholder shown in the empty box when no condition is set yet.
        placeholder: `${__t('if') || 'If'} ${t('condition')}`,
        key: 'true',
        pathLabel: __t('is_true') || 'Is True',
        color: getPortColor('true'),
        connected: usedLabels.has('true'),
      },
      {
        // Catch-all path: label pill only — no "Otherwise" value box.
        label: __t('else') || 'Else',
        catchAll: true,
        key: 'false',
        pathLabel: __t('is_false') || 'Is False',
        color: getPortColor('false'),
        connected: usedLabels.has('false'),
      },
    ]
  }
  if (props.node.type === NODE_TYPES.branch) {
    const branches = props.node.configuration?.branches || []
    if (branches.length === 0) return null
    // Ports are keyed on the unique branchId, NOT the description — descriptions can be
    // blank/duplicate, which collapsed every port onto one id and misrouted connections.
    // `key` stays the description (the connection label / display); `portId` is the
    // Vue Flow handle id that flattenEdges anchors edges to.
    const usedBranchIds = new Set(outgoing.map((c) => c.branchId).filter(Boolean))
    const chips = branches.map((b, i) => {
      const condition = branchConditionText(b)
      const name = b.description || `${t('branch') || 'Branch'} ${i + 1}`
      return {
        label: name,
        text: condition,
        // Placeholder shown in the empty box when no condition is set yet
        // (e.g. "Branch 1 condition").
        placeholder: `${name} ${t('condition')}`,
        key: b.description,
        portId: b.branchId,
        branchId: b.branchId,
        pathLabel: name,
        color: NEUTRAL_PORT,
        connected: usedBranchIds.has(b.branchId),
      }
    })
    const defaultBranch = props.node.configuration?.defaultBranch
    if (defaultBranch) {
      const name = defaultBranch.description || t('default') || 'Default'
      chips.push({
        // Catch-all default branch: label pill only — no value box. Keeps the 'Default'
        // sentinel as its port id (unique already); branchId carried for matching.
        label: name,
        catchAll: true,
        key: 'Default',
        portId: 'Default',
        branchId: defaultBranch.branchId,
        pathLabel: name,
        color: NEUTRAL_PORT,
        connected: usedLabels.has('Default') || usedBranchIds.has(defaultBranch.branchId),
      })
    }
    return chips
  }
  if (
    props.node.type === NODE_TYPES.merge ||
    (props.node.type === NODE_TYPES.wait_node &&
      props.node.configuration?.waitType === 'wait_until_condition_met')
  ) {
    // Merge + "wait until condition" have TWO output paths (success / timeout) —
    // render them as per-path ports + pills, the same pattern as if_else
    // true/false. No per-path condition box (catchAll); colours from getPortColor
    // (success→green, timeout→amber). Replaces the old single "+" dropdown. (A
    // plain duration wait keeps its single "+", so it falls through to null.)
    // wait_until's TIMEOUT path only exists when a valid maxWaitTime is set — so
    // the rendered port matches the provider's connect gate (otherwise a timeout
    // port would show but reject/misroute connections). Success always shows;
    // merge always shows both.
    const isWait = props.node.type === NODE_TYPES.wait_node
    const labels = isWait && !waitNodeHasMaxWaitTime.value ? ['success'] : ['success', 'timeout']
    return labels.map((lbl) => ({
      label: t(lbl) || lbl,
      catchAll: true,
      key: lbl,
      pathLabel: t(lbl) || lbl,
      color: getPortColor(lbl),
      connected: usedLabels.has(lbl),
    }))
  }
  return null
})

const PORT_GAP = 40

function portRowStyle(i) {
  const offset = (i - (bodyChips.value.length - 1) / 2) * PORT_GAP
  return { top: `calc(50% + ${offset}px)` }
}

// True when this node renders per-row output ports (if_else / branch) instead of
// the single + / labeled dropdown.
const usesPathPorts = computed(() => Boolean(bodyChips.value))

// Merge + "wait until" use per-path ports but show the node DESCRIPTION in the
// card body instead of in-card path labels (if_else / branch keep their labels).
const isPathPortsOnly = computed(
  () =>
    props.node.type === NODE_TYPES.merge ||
    (props.node.type === NODE_TYPES.wait_node &&
      props.node.configuration?.waitType === 'wait_until_condition_met')
)

const hasOutgoingConnection = computed(() =>
  (connections.value || []).some((c) => c.from === props.node.id)
)

// Mirror WorkflowProvider's connection rule (`multiOutputNodeTypes`): only these
// node types may fan out to more than one next node. Every other node is
// single-output, so its "+" must disappear once it already has a next step.
const allowsMultipleOutputs = computed(() =>
  [NODE_TYPES.if_else, NODE_TYPES.trigger, NODE_TYPES.branch, NODE_TYPES.merge].includes(
    props.node.type
  )
)

// Safety net: any outgoing connection whose label isn't covered by a chip row
// (e.g. an orphaned/renamed branch) still needs a matching source handle or its
// edge would lose its anchor. Render those as hidden ghost ports.
const extraPortKeys = computed(() => {
  if (!bodyChips.value) return []
  const chipKeys = new Set(bodyChips.value.map((c) => c.portId || c.key))
  const isBranch = props.node.type === NODE_TYPES.branch
  const outgoing = (connections.value || []).filter((c) => c.from === props.node.id)
  // Ghost handle ids must equal flattenEdges' sourceHandle: branch non-default → the
  // branchId, everything else → the label.
  const handleIdOf = (c) => (isBranch && c.label !== 'Default' ? c.branchId || c.label : c.label)
  return [...new Set(outgoing.map(handleIdOf).filter((h) => h && !chipKeys.has(h)))]
})

// Open the node-selection drawer pre-scoped to a path (unconnected ports only).
function onPortClick(chip) {
  if (chip.connected) return
  onLabelSelect({ key: chip.key, branchId: chip.branchId })
}

// Build a readable condition summary for a branch from the per-operand descriptions
// already stored on its qualification groups (same text the drawer shows).
function branchConditionText(branch) {
  // Expression branch: no operands to join — show the expression itself, with
  // reference tokens resolved to readable "Node > field" paths.
  if (branch?.conditionType === 'expression' || branch?.expression != null) {
    const expr = branch.expression
    const raw = (typeof expr === 'object' ? expr?.expression : expr) || ''
    return convertExpressionToDisplay(raw, { allNodes: canvasContext?.allNodes || [] })
  }
  const groups = branch?.condition?.groups || []
  const parts = []
  groups.forEach((group) => {
    const operandTexts = (group.operands || [])
      .map((operand) => operand.description)
      .filter((desc) => desc && desc.trim().length)
    if (operandTexts.length) {
      const joiner = t(group.operator || 'and') || group.operator || 'and'
      parts.push(operandTexts.join(` ${joiner} `))
    }
  })
  return parts.join(' ; ')
}

const color = computed(() => {
  const primaryColor =
    typeof window !== 'undefined'
      ? window.getComputedStyle(document.documentElement).getPropertyValue('--primary')
      : '#3b82f6'

  switch (props.node.type) {
    case NODE_TYPES.trigger:
      return colors.primary
    case NODE_TYPES.if_else:
      return colors.orange
    case NODE_TYPES.wait_node:
      return colors.yellow
    case NODE_TYPES.action:
      return colors.success
    case NODE_TYPES.branch:
      return colors.orange
    case NODE_TYPES.merge:
      // Merge = blue per design; glyph colour comes from the shared token.
      return getNodeColor(NODE_TYPES.merge)
    case NODE_TYPES.loop:
      return primaryColor
    default:
      return colors.primary
  }
})

const showInputPoint = computed(() => {
  // Always hide input for the initial trigger nodes
  if (props.node.type === 'trigger') return false

  return true
})

const currentTypeStyle = computed(() => {
  // Per-type design override (e.g. merge: #579FDD@12% tile + #64A2D9 glyph) wins
  // over the generic accent tint.
  return (
    getNodeIconStyle(props.node.type) ||
    getTagStyleFromColor(color.value, theme.value, color.value) ||
    {}
  )
})

const connections = computed(() => {
  // Use allConnections so inner-loop edges count too: a node INSIDE a loop stores
  // its outgoing connections in the loop's configuration.connections, not the
  // top-level list. Without this, connected inner paths still showed the "+" box.
  return canvasContext?.allConnections || canvasContext?.connections || []
})

// Merge only: one visual row + one target dot per INCOMING connection. Each dot's id
// is `input-<connId>`, matched by flattenEdges so every incoming edge anchors to its
// own dot instead of the single shared target. Rows show INPUT N + the source title.
const mergeInputs = computed(() => {
  if (props.node.type !== NODE_TYPES.merge) return []
  const nodesList = canvasContext?.getAllNodes?.() || canvasContext?.allNodes || []
  const titleById = {}
  nodesList.forEach((n) => {
    titleById[n.id] = n.title
  })
  return (connections.value || [])
    .filter((c) => c.to === props.node.id)
    .map((c, i) => ({
      id: c.id,
      handleId: `input-${c.id}`,
      index: i,
      title: titleById[c.from] || c.from,
    }))
})

const hasMergeInputs = computed(() => mergeInputs.value.length > 0)

const usedLabelsFor = (nodeId) =>
  new Set(connections.value.filter((c) => c.from === nodeId).map((c) => c.label))

const availableIfElseOptions = computed(() => {
  if (props.node.type !== NODE_TYPES.if_else) return []
  const usedLabels = usedLabelsFor(props.node.id)
  // Return only unused options
  return ifElseOptions.filter((opt) => !usedLabels.has(opt))
})

const showIfElsePlus = computed(() => {
  // Only show plus if there are available options
  return props.node.type === NODE_TYPES.if_else && availableIfElseOptions.value.length > 0
})

const availableBranchLabels = computed(() => {
  // Options carry branchId (the real identity) plus the description as the label.
  // Filter by branchId — descriptions collide when branches are unnamed.
  const branches = props.node.configuration?.branches || []
  const defaultBranch = props.node.configuration?.defaultBranch
  const outgoing = connections.value.filter((c) => c.from === props.node.id)
  const usedBranchIds = new Set(outgoing.map((c) => c.branchId).filter(Boolean))
  const usedLabels = new Set(outgoing.map((c) => c.label))
  const opts = branches
    // Exclude by branchId (new connections) OR a non-empty matching description
    // (older connections without branchId). Blank descriptions only filter by branchId
    // — matching blanks is what collapsed unnamed branches together.
    .filter(
      (b) => !usedBranchIds.has(b.branchId) && !(b.description && usedLabels.has(b.description))
    )
    .map((b) => ({ label: b.description, branchId: b.branchId }))
  if (defaultBranch && !usedBranchIds.has(defaultBranch.branchId) && !usedLabels.has('Default')) {
    opts.push({ label: 'Default', branchId: defaultBranch.branchId })
  }
  return opts
})

const showBranchPlus = computed(() => {
  if (props.node.type !== NODE_TYPES.branch) return false
  // Require at least one USER-defined branch (Default alone doesn't count).
  const userBranches = props.node.configuration?.branches || []
  if (userBranches.length === 0) return false
  return availableBranchLabels.value.length > 0
})

const availableMergeOptions = computed(() => {
  if (props.node.type !== NODE_TYPES.merge) return []
  const usedLabels = usedLabelsFor(props.node.id)
  // Return only unused options
  return mergeOptions.filter((opt) => !usedLabels.has(opt))
})

const showMergePlus = computed(() => {
  return props.node.type === NODE_TYPES.merge && availableMergeOptions.value.length > 0
})

// Check if wait node is of type wait_until_condition_met
const isWaitUntilConditionMet = computed(() => {
  if (props.node.type !== NODE_TYPES.wait_node) return false
  const config = props.node.configuration || {}
  return config.waitType === 'wait_until_condition_met'
})

// Wait node has maxWaitTime configured - enables timeout path
const waitNodeHasMaxWaitTime = computed(() => {
  if (!isWaitUntilConditionMet.value) return false
  const config = props.node.configuration || {}
  const maxWait = config.maxWaitTime
  if (maxWait === null || maxWait === undefined || maxWait === '') return false
  if (typeof maxWait === 'number') return maxWait > 0
  if (typeof maxWait === 'string') return maxWait.length > 0
  if (typeof maxWait === 'object') return true
  return false
})

const availableWaitNodeOptions = computed(() => {
  // Show options for wait_until_condition_met type (even without maxWaitTime)
  if (!isWaitUntilConditionMet.value) return []
  // Get all outgoing connections from this node
  const outgoing = connections.value.filter((c) => c.from === props.node.id)
  const usedLabels = outgoing.map((c) => c.label)
  // Return unused options with disabled flag for timeout if no maxWaitTime
  return waitNodeOptions
    .filter((opt) => !usedLabels.includes(opt))
    .map((opt) => ({
      key: opt,
      label: opt.charAt(0).toUpperCase() + opt.slice(1),
      disabled: opt === 'timeout' && !waitNodeHasMaxWaitTime.value,
    }))
})

const showWaitNodePlus = computed(() => {
  return (
    props.node.type === NODE_TYPES.wait_node &&
    isWaitUntilConditionMet.value &&
    availableWaitNodeOptions.value.length > 0
  )
})

// Unified options list driving the single AddNodeLabeledDropdown. Returns
// null when this node type doesn't need the labeled dropdown (falls through
// to the default picker, or — for a branch with no user-defined branches —
// renders nothing).
const labeledDropdownOptions = computed(() => {
  if (showIfElsePlus.value) {
    return availableIfElseOptions.value.map((opt) => ({
      key: opt,
      label: opt.charAt(0).toUpperCase() + opt.slice(1),
    }))
  }
  if (showBranchPlus.value) {
    return availableBranchLabels.value.map((o) => ({
      key: o.label,
      label: truncateLabel(o.label),
      branchId: o.branchId,
    }))
  }
  if (showMergePlus.value) {
    return availableMergeOptions.value.map((opt) => ({
      key: opt,
      label: opt.charAt(0).toUpperCase() + opt.slice(1),
    }))
  }
  if (showWaitNodePlus.value) {
    return availableWaitNodeOptions.value
  }
  return null
})

// Methods
function handleHover(val) {
  if (val) {
    isHovered.value = val
    emit('node-hover', props.node.id)
  } else {
    isHovered.value = false
    emit('node-leave', props.node.id)
  }
}

// Vue Flow starts a connection on the handle's mousedown, so a plain click on the
// "+" briefly drags an edge toward the cursor. Gate it: swallow the handle's
// mousedown until the pointer has moved DRAG_THRESHOLD px, then replay it so Vue
// Flow starts the drag from there. Under the threshold it stays a click → the
// picker opens and no edge appears.
const DRAG_THRESHOLD = 5
let bypassHandleGate = false
function onSourceHandleMouseDown(e) {
  if (bypassHandleGate || e.button !== 0) return
  const handleEl = e.currentTarget
  const startX = e.clientX
  const startY = e.clientY
  // Block Vue Flow's own mousedown-to-connect for now; leaves the click intact.
  e.stopImmediatePropagation()

  const onMove = (moveEvent) => {
    if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < DRAG_THRESHOLD) return
    cleanup()

    canvasContext?.setPendingSourceHandle?.(
      (handleEl && handleEl.getAttribute('data-handleid')) || null
    )
    bypassHandleGate = true
    handleEl.dispatchEvent(
      new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        clientX: moveEvent.clientX,
        clientY: moveEvent.clientY,
        button: 0,
        buttons: 1,
      })
    )
    bypassHandleGate = false

    try {
      const pressedId = handleEl && handleEl.getAttribute('data-handleid')
      if (connectionStartHandle && connectionStartHandle.value && pressedId) {
        connectionStartHandle.value = { ...connectionStartHandle.value, id: pressedId }
      }
    } catch {}
  }
  function cleanup() {
    window.removeEventListener('mousemove', onMove, true)
    window.removeEventListener('mouseup', cleanup, true)
  }
  window.addEventListener('mousemove', onMove, true)
  window.addEventListener('mouseup', cleanup, true)
}

function onLabelSelect(opt) {
  triggerConnectionLabel.value = opt.key
  triggerConnectionBranchId.value = opt.branchId ?? null
  triggerPicker.value?.show?.()
}

function handleAddNodeAfter(node) {
  // Pass the label if set (for if_else, branch, merge, or wait_node with maxWaitTime)
  if (
    [NODE_TYPES.if_else, NODE_TYPES.branch, NODE_TYPES.merge, NODE_TYPES.wait_node].indexOf(
      props.node.type
    ) !== -1 &&
    triggerConnectionLabel.value
  ) {
    emit(
      'add-node-after',
      {
        ...node,
        connectionLabel: triggerConnectionLabel.value,
        connectionBranchId: triggerConnectionBranchId.value,
      },
      props.node.id
    )
    triggerConnectionLabel.value = null
    triggerConnectionBranchId.value = null
  }
  // For all other node types, just add the node after
  else {
    emit('add-node-after', node, props.node.id)
  }
}

function truncateLabel(label) {
  return label && label.length > 20 ? label.slice(0, 20) + '\u2026' : label
}

defineExpose({ show: () => triggerPicker.value && triggerPicker.value.show() })

// The per-path source handles are positioned with CSS (aligned to their pill row,
// not the node centre), so Vue Flow's cached handle bounds must be refreshed after
// they (re)render — otherwise CONNECTED edges anchor to the handle's stale measured
// position and visibly detach from the moved port. Re-measure on mount and whenever
// the path rows change (adding/removing a path shifts every row's vertical offset).
// NOTE: kept at the end of setup — `watch(bodyChips)` reads bodyChips eagerly, which
// touches `connections` (declared above); registering it earlier hit its TDZ.
const refreshHandleBounds = () => {
  if (usesPathPorts.value || hasMergeInputs.value)
    nextTick(() => updateNodeInternals([props.node.id]))
}
onMounted(refreshHandleBounds)
watch(bodyChips, refreshHandleBounds, { flush: 'post' })
// Adding/removing a merge input adds/removes a dot and shifts every row's offset —
// re-measure so connected edges re-anchor to the moved dots.
watch(mergeInputs, refreshHandleBounds, { flush: 'post' })
</script>

<style lang="less" scoped src="./WorkflowNode.less"></style>
