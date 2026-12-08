<template>
  <FlotoDrawerForm
    ref="drawerForm"
    :open="open"
    class="node-edit-drawer"
    width="40%"
    :closable="false"
    @cancel="handleCancel"
    @submit="handleSubmit"
  >
    <template #header>
      <WfConfigHeader
        :node-type="node.type"
        :doc-link="docLink"
        :source-label="sourceLabel"
        :back-label="backLabel"
        :can-delete="canDeleteNode"
        :can-close="true"
        :view-mode="viewMode"
        :collapsed="headerCollapsed"
        @back="handleGoToSource"
        @delete="handleDeleteFromDrawer"
        @close="handleCancel"
      />
    </template>

    <!-- Anchor to find the drawer's scroll container so node-switch resets it to top -->
    <div ref="drawerTop" />

    <FlotoFormItem
      :key="`title-${formKey}`"
      v-model="formData.title"
      :label="t('title')"
      rules="required"
    />
    <FlotoFormItem
      :key="`desc-${formKey}`"
      v-model="formData.description"
      :label="t('Description')"
      :placeholder="t('Description')"
      type="textarea"
      :rows="3"
      @change="handleDescriptionManualEdit"
    />
    <!-- Loop Node Execution Reference Selector -->
    <FlotoFormItem
      v-if="node.type === NODE_TYPES.loop"
      :model-value="executionNodeIdentifier"
      class="!mt-1"
      :label="tc('record', 2)"
      rules="required"
    >
      <LoopExecutionReferenceSelector
        ref="loopSelector"
        v-model="executionNodeIdentifier"
        :loop-items-reference-type="formData.configuration.loopItemsReferenceType"
        :execution-node-identifier-options="executionNodeIdentifierFilterOptions"
        :loop-attribute-reference="formData.configuration.loopAttributeReference"
        @update:loop-items-reference-type="formData.configuration.loopItemsReferenceType = $event"
        @loop-reference-identifier-change="handleLoopReferenceIdentifierChange"
        @loop-attribute-reference-change="handleLoopAttributeReferenceChange"
        @output-change="handleLoopOutputChange"
      />
      <!-- One-liner helper below the Records selector (mirrors the reference-node
           field's helper text) — explains what to pick for the loop's records. -->
      <p
        class="mt-1 text-(length:--wf-text-11) leading-snug page-secondary-text-color break-words whitespace-normal"
      >
        {{ tc('reference_info') }}
      </p>
    </FlotoFormItem>

    <!-- Non-Loop Node Execution Reference Dropdown -->
    <FlotoFormItem
      v-if="
        node.type !== NODE_TYPES.loop &&
        !(
          [
            NODE_TYPES.trigger,
            NODE_TYPES.merge,
            NODE_TYPES.wait_node,
            NODE_TYPES.wait_for,
            NODE_TYPES.wait_until,
          ].indexOf(node.type) >= 0 ||
          [
            'get_record',
            'get_records',
            'get_service_request',
            'get_service_requests',
            'create_entry',
            'create_incident',
            'create_service_request',
            'create_announcement',
            'enable_announcement',
            'disable_announcement',
          ].indexOf(node.attributes && node.attributes.nodeActionPropKey) >= 0
        )
      "
      :model-value="formData.executionNodeIdentifier"
      :validation-label="t('reference_node')"
      class="!mt-1"
      :rules="requiredReference ? 'required' : ''"
    >
      <template #label>
        <div class="mb-1 flex">
          <label
            class="text-sm wf-reference-label"
            :class="{
              'field-lable-required': requiredReference,
            }"
          >
            {{ tc('reference_node') }}
          </label>
        </div>
      </template>

      <FlotoDropdownPicker
        v-model="formData.executionNodeIdentifier"
        validate-archived-value
        :options="executionNodeIdentifierFilterOptions"
        :placeholder="tc('select')"
        :searchable="true"
        as-input
        :clearable="true"
        :multiple="false"
      />
      <!-- One-liner below the field replaces the old info-icon tooltip. Wrap long
           text so the note never scrolls horizontally in the narrow drawer. -->
      <p
        class="mt-1.5 mb-1 text-(length:--wf-text-11) leading-snug page-secondary-text-color break-words whitespace-normal"
      >
        {{ tc('reference_info') }}
      </p>
    </FlotoFormItem>
    <FlotoContentLoader :key="`body-${formKey}`" :loading="loading">
      <TriggerNode
        v-if="node.type === NODE_TYPES.trigger"
        :model-value="formData.configuration"
        :trigger-options="triggerOptions"
        @update:model-value="handleChange"
        @description-change="handleDescriptionChange"
        @fetch-asset-type-support-data="handleAssetTypeChange"
      />
      <IfElseNode
        v-if="node.type === NODE_TYPES.if_else"
        :available-asset-type="availableAssetType"
        :model-value="formData.configuration"
        :supported-qualification-data="supportedQualificationData"
        :source-node-model="selectedNode && selectedNode.output ? selectedNode.output.model : ''"
        @update:model-value="handleChange"
        @description-change="handleDescriptionChange"
      />
      <BranchNode
        v-if="node.type === NODE_TYPES.branch"
        :available-asset-type="availableAssetType"
        :model-value="formData.configuration"
        :supported-qualification-data="supportedQualificationData"
        :source-node-model="selectedNode && selectedNode.output ? selectedNode.output.model : ''"
        @update:model-value="handleChange"
      />
      <WaitNode
        v-if="node.type === NODE_TYPES.wait_node"
        :model-value="formData.configuration"
        @update:model-value="handleChange"
        @description-change="handleDescriptionChange"
      />
      <MergeNode
        v-if="node.type === NODE_TYPES.merge"
        :model-value="formData.configuration"
        @update:model-value="handleChange"
      />
      <ActionNode
        v-if="node.type === NODE_TYPES.action"
        :available-asset-type="availableAssetType"
        :model-value="formData.configuration"
        :use-cc-email="true"
        :selected-execution-reference-node="formData.executionNodeIdentifier"
        :selected-execution-reference-output="selectedNode?.output"
        @output-change="formData.output = $event"
        @update:model-value="handleChange"
        @description-change="handleDescriptionChange"
      />
    </FlotoContentLoader>

    <!-- LOOP: "Add node to the loop" → First Node section (Figma).
         Shows BEFORE the "When loop completes" next-step section. Adds the
         chosen node as the loop's FIRST INNER node, mirroring LoopNode's flow. -->
    <div v-if="!viewMode && node.type === NODE_TYPES.loop" class="wf-loop-first-node mt-4">
      <p class="m-0 text-(length:--wf-text-14) font-medium wf-text-primary">
        {{ __t('add_node_to_the_loop') }}
      </p>

      <div class="mt-3">
        <div class="rounded-lg px-2 py-2 bg-(--neutral-lightest-fade)">
          <label class="text-(length:--wf-text-13) font-medium wf-text-primary">
            {{ __t('first_node') }}
          </label>

          <div class="mt-2">
            <!-- Filled: the loop already has a first inner node — click to open it -->
            <WfNodeRow
              v-if="loopFirstInnerNode"
              :target="loopFirstInnerNode"
              @activate="emit('go-to-node', loopFirstInnerNode.id)"
            />

            <!-- Empty: dashed add box opens the Node Selection picker -->
            <WfNodePicker v-else @node-selected="handleAddLoopFirstNode">
              <template #trigger="{ open }">
                <WfNodeRow :hint="__t('add_first_node_to_run_inside_this_loop')" @activate="open" />
              </template>
            </WfNodePicker>
          </div>
        </div>
        <p class="mt-2 mb-0 text-sm !font-normal page-secondary-text-color">
          {{ __t('click_the_first_node_to_view_its_configuration') }}
        </p>
      </div>
    </div>

    <!-- Divider between the node's config and the Next Node Selection — shown for
         every node since this drawer hosts the section for all node types.
         Figma: ~24px above the line, 0 below (the Next Node section provides its
         own top spacing). ponytail: plain full-width — the old full-bleed breakout
         (-mx-3 + w/min-w calc(100%+1.5rem)) overflowed the scroll container by 12px
         into the scrollbar gutter and scrolled the whole drawer horizontally. -->
    <MDivider v-if="!viewMode" class="wf-edge-divider !mt-4 !mb-0" />

    <WfNextNodeSelection
      v-if="!viewMode"
      :node="liveNode"
      :before-add-validate="validateForm"
      @add-node-after="handleAddNodeAfter"
      @go-to-node="emit('go-to-node', $event)"
    />

    <template #actions="{ hide, submit }">
      <div class="flex w-full items-center justify-between pl-3">
        <div class="flex items-center gap-2">
          <MButton type="button" variant="default" class="floto-btn" @click="handleReset">
            {{ t('reset') }}
          </MButton>
          <!-- "Back to loop" moved into the header back-link (WfConfigHeader) — it
               now shows on the loop's first inner node, which has no source node.
          <MButton
            v-if="node.parentNodeId"
            type="button"
            variant="default"
            class="floto-btn flex items-center gap-1"
            @click="emit('go-to-node', node.parentNodeId)"
          >
            <MIcon name="chevron-left" size="sm" />
            {{ t('back_to_loop') }}
          </MButton> -->
        </div>
        <div class="flex items-center gap-2">
          <MButton type="button" variant="default" class="floto-btn" @click="hide">
            {{ t('Cancel') }}
          </MButton>
          <MButton
            type="button"
            class="floto-btn floto-btn-primary"
            :disabled="viewMode"
            @click="submit"
          >
            {{ __t('Save') }}
          </MButton>
        </div>
      </div>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
/**
 * NodeEditDrawer - Drawer for editing workflow node configuration
 * @prop {Boolean} open - Controls drawer visibility
 * @prop {Object} node - The node object to edit (reactive, single source of truth)
 * @event cancel - Emitted when drawer is closed
 * @event submit - Emitted with updated node data
 */
import { ref, computed, watch, inject, nextTick, onBeforeUnmount } from 'vue'
import TriggerNode from './nodes/trigger/trigger-node.vue'
import IfElseNode from './nodes/if_else/if-else-node.vue'
import ActionNode from './nodes/action/action-node.vue'
import WaitNode from './nodes/wait_node/wait-node.vue'
import BranchNode from './nodes/branch/branch-node.vue'
import MergeNode from './nodes/merge/merge-node.vue'
import LoopExecutionReferenceSelector from './nodes/loop-execution-reference-selector.vue'
import WfConfigHeader from './new-ui/WfConfigHeader.vue'
import WfNextNodeSelection from './new-ui/WfNextNodeSelection.vue'
import WfNodePicker from './new-ui/WfNodePicker.vue'
import WfNodeRow from './new-ui/WfNodeRow.vue'
import { getNodeConfigMeta } from './new-ui/data/node-config-meta'
import {
  getSupportedQualificationDataApi,
  getSupportedActionsDataApi,
} from '@modules/advanced-workflow/advanced-workflow-api'
import {
  NODE_TYPES,
  NODE_TYPES_DEFAULT_CONFIGURATION,
  nodeTypeFromAction,
} from '@constants/workflowTypes'
import { hydrateTriggerDescriptions } from './helpers/trigger-descriptions'
import { getActionDisplayName } from '@data/advanced-workflow'
import Pick from 'lodash/pick'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import CloneDeep from 'lodash/cloneDeep'
import Merge from 'lodash/merge'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import constants from '@/constants'
import { getNodeDocLink } from './helpers/doc-links'
import { isAssetChildModule, resolveParentModule } from './helpers/asset-modules'
import { isRequestFamily } from './helpers/module-rules'
import {
  referenceNodeOptions,
  isModuleAgnosticActionCategory,
} from './helpers/reference-eligibility'

defineOptions({ name: 'NodeEditDrawer' })

// Actions that emit a COLLECTION of records. Only a loop may consume one as its
// source; every other node operates on a single resource.

const props = defineProps({
  open: { type: Boolean, default: false },
  node: { type: Object, required: true },
  viewMode: { type: Boolean, default: false },
})

const emit = defineEmits([
  'cancel',
  'submit',
  'asset-type-module-change',
  'add-node-after',
  'go-to-node',
  'delete-node',
])

const { t, tc, __t } = useI18n()
const { errorNotification } = useNotifications()

// Inject from parent
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

// Template refs
const loopSelector = ref(null)

// ─── Local state ──────────────────────────────────────────────────────────────

const supportedQualificationData = ref([])
const triggerOptions = computed(() => canvasContext?.supportData?.triggers || [])
const loading = ref(false)
const selectedNode = ref(null)
const isDescriptionDirty = ref(props.node.isDescriptionDirty !== false)

// Build the editable form state from the node. Extracted so Reset can rebuild it.
function buildInitialFormData() {
  return {
    ...CloneDeep(
      Pick(props.node, ['title', 'description', 'executionNodeIdentifier', 'configuration'])
    ),
    // Deep-clone so formData.configuration never shares nested references
    // (attributes/actions, groups, branches, triggers) with props.node — otherwise
    // child inputs mutate the store node in place before Save, and Reset (which
    // re-reads props.node) restores the edited state instead of clearing it.
    configuration: CloneDeep({
      ...hydrateTriggerDescriptions(props.node),
      ...(props.node.type === NODE_TYPES.loop && {
        loopItemsReferenceType:
          props.node.configuration?.loopItemsReferenceType ||
          props.node.loopItemsReferenceType ||
          'nodeIdentifier',
        loopReferenceIdentifier:
          props.node.configuration?.loopReferenceIdentifier ||
          props.node.loopReferenceIdentifier ||
          '',
        loopAttributeReference: props.node.configuration?.loopAttributeReference ||
          props.node.loopAttributeReference || {
            type: 'records',
            records: '',
            model: null,
            valueType: null,
          },
      }),
    }),
  }
}

const formData = ref(buildInitialFormData())

const savedBranchConditionById = ref({})
function captureSavedBranchConditions() {
  const map = {}
  ;(props.node.configuration?.branches || []).forEach((b) => {
    if (b.branchId) map[b.branchId] = CloneDeep(b.condition)
  })
  savedBranchConditionById.value = map
}
captureSavedBranchConditions()

// Ref to the FlotoDrawerForm so "add next node" can run the SAME validated submit
// as the Save button. `pendingAdd` carries the queued add until handleSubmit (which
// only fires on a valid form) processes it; the timestamp guards against a stale
// add from an earlier failed validation being picked up by a later plain Save.
const drawerForm = ref(null)
const drawerTop = ref(null)

// The drawer's scroll container (FlotoDrawerForm's .ant-drawer-body) persists across
// the node-switch content swap, so scroll must be reset explicitly. The anchor is the
// first element in that container, so scrolling it into view brings the drawer to top.
function resetDrawerScroll() {
  drawerTop.value?.scrollIntoView({ block: 'start' })
}

// Scroll-driven header collapse: once the body scrolls past ~24px the config header
// condenses to a single bar (the "Go to <node>" pill shrinks to its icon with the
// label on hover, the node icon + title rise inline beside it, and the description
// fades out); it expands again near the top. The 24 / 8 hysteresis band avoids flicker
// around the trigger point.
const headerCollapsed = ref(false)

// The body scrolls inside PerfectScrollbar (`.ps-container`), NOT `.ant-drawer-body`
// (overflow:hidden), and pinning down that element proved fragile. Scroll events don't
// bubble, but they DO fire during the capture phase — so listen at document level and
// keep only the drawer's own scroller (the ancestor that contains our top anchor). This
// works regardless of WHICH element scrolls, with no container detection.
function onDrawerScroll(e) {
  const el = e.target
  if (!el || typeof el.contains !== 'function' || !drawerTop.value || !el.contains(drawerTop.value))
    return
  const st = el.scrollTop || 0
  if (!headerCollapsed.value && st > 24) {
    const shed = el
      .closest?.('.ant-drawer-content')
      ?.querySelector?.('.wf-config-header__expanded-in')
    const rangeAfterCollapse = el.scrollHeight - el.clientHeight - (shed ? shed.offsetHeight : 0)
    if (rangeAfterCollapse <= 8) return
    headerCollapsed.value = true
  } else if (headerCollapsed.value && st < 8) {
    headerCollapsed.value = false
  }
}
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      headerCollapsed.value = false
      document.addEventListener('scroll', onDrawerScroll, true)
    } else {
      document.removeEventListener('scroll', onDrawerScroll, true)
    }
  },
  { immediate: true }
)
onBeforeUnmount(() => document.removeEventListener('scroll', onDrawerScroll, true))
const pendingAdd = ref(null)

// The Next Node Selection slots derive from the node's config (esp. branch nodes,
// whose slots are one-per-branch + Default). Feed it the LIVE form config so slots
// reflect branches/default being edited now — props.node only holds the saved
// state, so a freshly-added or just-edited branch would otherwise render blank.
const liveNode = computed(() => ({
  ...props.node,
  configuration: formData.value.configuration,
}))

const EMPTY_BRANCH_CONDITION = () => ({ groups: [], operators: [], qualType: 'batchQual' })
watch(
  () => ({
    structure: (formData.value.configuration?.branches || [])
      .map((b) => `${b.branchId}:${b.description ?? ''}`)
      .join('|'),
    defaultId: formData.value.configuration?.defaultBranch?.branchId ?? '',
    defaultDesc: formData.value.configuration?.defaultBranch?.description ?? '',
  }),
  () => {
    if (props.node.type !== NODE_TYPES.branch || !canvasContext?.applyNodeConfig) return
    canvasContext.applyNodeConfig(props.node.id, {
      branches: (formData.value.configuration?.branches || []).map((b) => ({
        ...b,
        condition: savedBranchConditionById.value[b.branchId] ?? EMPTY_BRANCH_CONDITION(),
      })),
      defaultBranch: formData.value.configuration?.defaultBranch,
    })
  }
)

// Bumped on Reset to remount the form body so fields re-read the rebuilt formData
// (VeeValidate-bound fields don't update when their model object is replaced).
const formKey = ref(0)

// Rebuild all per-node editable state. Used by Reset, and when the drawer stays
// open but the selected node changes (e.g. picking the next node from the Node
// Selection drawer) — the drawer reloads in place instead of closing.
function reloadForNode() {
  formData.value = buildInitialFormData()
  captureSavedBranchConditions()
  formKey.value++
  isDescriptionDirty.value = props.node.isDescriptionDirty !== false
  supportedQualificationData.value = []
  selectedNode.value = null
  handleExecutionIdentifierChange(formData.value.executionNodeIdentifier)
}

function handleReset() {
  formData.value = {
    ...buildInitialFormData(),
    output: CloneDeep(props.node.output),
  }

  captureSavedBranchConditions()
  formKey.value++

  isDescriptionDirty.value = false
  formData.value.isDescriptionDirty = false
  supportedQualificationData.value = []
  selectedNode.value = null
  handleExecutionIdentifierChange(formData.value.executionNodeIdentifier)
}

// ─── Computed ─────────────────────────────────────────────────────────────────

const width = computed(() => (document.documentElement.scrollWidth >= 1440 ? undefined : '30%'))

const executionNodeIdentifier = computed({
  get() {
    return (
      formData.value.executionNodeIdentifier ||
      formData.value?.configuration?.loopAttributeReference?.records ||
      ''
    )
  },
  set(value) {
    formData.value.executionNodeIdentifier = value
  },
})

const requiredReference = computed(() => {
  const moduleName = workflowContext?.workflow?.moduleName
  const actionKey = props.node?.attributes?.nodeActionPropKey

  if (['send_an_email'].includes(actionKey)) {
    return false
  }

  const restrictedKeys = ['execute_app_integration', 'execute_plugin', 'run_webhook']

  if (moduleName !== constants.ADMIN) {
    return true
  }

  return !restrictedKeys.includes(actionKey)
})

const availableAssetType = computed(() => {
  if (
    [NODE_TYPES.if_else, NODE_TYPES.branch].indexOf(props.node.type) >= 0 &&
    selectedNode.value &&
    selectedNode.value.output &&
    [
      constants.ASSET_HARDWARE,
      constants.ASSET_SOFTWARE,
      constants.ASSET_NON_IT,
      constants.CMDB,
    ].indexOf(selectedNode.value.output.model) >= 0
  ) {
    return getAssetTypeSystemName[selectedNode.value.output.model]
  }
  return getAssetTypeSystemName[(canvasContext.selectedNode || {}).moduleName || '']
})

const hasOtherSupportedModules = computed(() =>
  isModuleAgnosticActionCategory(props.node?.attributes?.nodeActionCategory?.key)
)

const executionNodeIdentifierFilterOptions = computed(() =>
  referenceNodeOptions({
    node: props.node,
    nodes: canvasContext.nodes || [],
    connections: canvasContext.connections,
    selectedNode: canvasContext.selectedNode,
    baseOptions: canvasContext.executionNodeIdentifierOptions || [],
    workflowType: workflowContext?.workflow?.type,
  })
)

// ─── Methods ──────────────────────────────────────────────────────────────────

function handleCancel() {
  emit('cancel')
}

// Bubble the "Next Node Selection" add up to WorkflowBuilder's add-node flow.
// Forward the optional 3rd `mode` arg so loop-inner inserts keep their flag.
function handleAddNodeAfter(nodeData, afterNodeId, mode) {
  // Run the SAME validate + commit the Save button does BEFORE attaching the next
  // node — so the current node's in-progress config (e.g. a just-added branch) is
  // validated and committed first. The add is processed in handleSubmit, which only
  // runs once the form is valid; if validation fails, errors show and nothing adds.
  pendingAdd.value = { nodeData, afterNodeId, mode, at: Date.now() }
  drawerForm.value?.submit?.()
}

// Gate for the "Add the next step" button (WfNextNodeSelection): validate the
// current node's fields BEFORE the node-selection picker opens, so config errors
// surface up front (same validation as Save) instead of after picking a node.
async function validateForm() {
  const result = await drawerForm.value?.validate?.()
  if (result == null) return true
  return result === true || result.valid === true
}

// LOOP: the loop's FIRST inner node (if any), read from the live config so the
// section flips from the add-box to the node card as soon as one is added.
const loopFirstInnerNode = computed(() => {
  if (props.node.type !== NODE_TYPES.loop) return null
  const innerNodes = liveNode.value.configuration?.nodes || []
  return innerNodes[0] || null
})

// LOOP: add the picked node as the loop's FIRST INNER node. Mirrors exactly
// LoopNode.handleNodeSelected — same node shape + the 'loop_inner_first_node'
// 3rd emit arg, which WorkflowBuilder routes into canvasContext.handleAddInnerLoopNode.
const loopInnerNodeTypeFromData = (nodeData) => nodeTypeFromAction(nodeData.action)

function loopInnerNodeTitleFromData(nodeData, nodeType) {
  if (nodeType === NODE_TYPES.action && nodeData.action) {
    return getActionDisplayName(nodeData.action, nodeData.moduleName)
  }
  if (nodeData.category && nodeData.action) {
    return tc((NODE_TYPES_DEFAULT_CONFIGURATION[nodeType] || {}).title || nodeData.action)
  } else if (nodeData.action) {
    return tc(nodeData.action)
  }
  return __t('new_node', { type: nodeType })
}

function handleAddLoopFirstNode(nodeData) {
  const nodeType = loopInnerNodeTypeFromData(nodeData)
  const currentDate = Date.now()
  const newNode = {
    id: `loop-internal-${currentDate}`,
    nodeIdentifier: `loop-internal-${currentDate}`,
    type: nodeType,
    moduleName: nodeData.moduleName || '',
    title: loopInnerNodeTitleFromData(nodeData, nodeType),
    description: '',
    isDescriptionDirty: false,
    position: { x: 50, y: 50 },
    configuration: (NODE_TYPES_DEFAULT_CONFIGURATION[nodeType] || {}).configuration || {},
    attributes: {
      nodeActionCategory: nodeData.category || {},
      nodeActionPropKey: nodeData.action || '',
    },
    output: nodeData.output || {},
    isConfigured: false,
    parentNodeId: props.node.id,
  }

  if (nodeType === NODE_TYPES.loop) {
    newNode.configuration = {
      ...newNode.configuration,
      nodes: [],
      connections: [],
      isLoopExpanded: true,
    }
  }

  emit('add-node-after', newNode, props.node.id, 'loop_inner_first_node')
}

// The node feeding into this one — powers the "Go to <source> Node" breadcrumb.
// Merge has MANY incoming nodes, so a single back-link is ambiguous — hide it.
const sourceNode = computed(() => {
  if (props.node?.type === NODE_TYPES.merge) return null
  // allConnections (not connections) so nested loop nodes resolve their incoming
  // edge — inner-loop connections live in the parent loop, not the top-level list.
  const conns = canvasContext?.allConnections || canvasContext?.connections || []
  const conn = conns.find((c) => c.to === props.node.id)
  if (!conn) return null
  const all = canvasContext?.allNodes || canvasContext?.nodes || []
  return all.find((n) => n.id === conn.from) || null
})

const sourceLabel = computed(() =>
  sourceNode.value ? t(getNodeConfigMeta(sourceNode.value.type).labelKey) : ''
)

// A loop's FIRST inner node has no incoming edge; its back-link goes to the parent
// loop node ("Back to loop") instead of a previous node.
const backLabel = computed(() =>
  !sourceNode.value && props.node.parentNodeId ? __t('back_to_loop') : ''
)

const canDeleteNode = computed(() => props.node?.type !== NODE_TYPES.trigger)

const docLink = computed(() => getNodeDocLink(props.node, workflowContext?.workflow?.type))

function handleGoToSource() {
  if (sourceNode.value) emit('go-to-node', sourceNode.value.id)
  else if (props.node.parentNodeId) emit('go-to-node', props.node.parentNodeId)
}

function handleDeleteFromDrawer() {
  emit('delete-node', props.node.id)
}

function hasArrayConfigurations(config) {
  if (!config || typeof config !== 'object') return false

  const arrayPatterns = [
    (config.condition || {}).groups,
    (config.condition || {}).operators,
    config.branches,
    config.actions,
    config.nodes,
    config.connections,
    ...Object.values(config).filter((value) => Array.isArray(value)),
  ]

  return arrayPatterns.some((pattern) => Array.isArray(pattern))
}

function handleSubmit() {
  let mergedConfig

  if (hasArrayConfigurations(formData.value.configuration)) {
    mergedConfig = {
      ...props.node.configuration,
      ...formData.value.configuration,
    }
  } else {
    mergedConfig = Merge({}, props.node.configuration, formData.value.configuration)
  }

  const getLoopNodeOutput = () => {
    // ?. so a missing reference yields undefined (dropped from the payload), not null
    return canvasContext.findNodeByIdentifier(formData.value.executionNodeIdentifier)?.output
  }

  let updatedData = {
    ...props.node,
    ...formData.value,
    ...(props.node.attributes && props.node.attributes.nodeActionPropKey === 'add_task'
      ? {
          childModuleName: constants.TASK,
        }
      : {}),
    configuration: mergedConfig,
    id: props.node.id,
    nodeIdentifier: props.node.nodeIdentifier,
    isNestedNode: props.node.isNestedNode,
    parentNodeId: props.node.parentNodeId,
    ...(props.node.type === 'loop' && {
      executionReferenceOutput: getLoopNodeOutput(),
    }),
  }

  emit('submit', updatedData)

  // If this validated submit was triggered by "add next node", attach the next node
  // now that the current node is committed. The freshness check stops a stale add
  // (left by an earlier failed validation) from firing on a later plain Save.
  if (pendingAdd.value) {
    const { nodeData, afterNodeId, mode, at } = pendingAdd.value
    pendingAdd.value = null
    if (Date.now() - at < 3000) {
      emit('add-node-after', nodeData, afterNodeId, mode)
    }
  }
}

function handleChange(value) {
  // Editing any config clears a queued add from a prior failed validation.
  pendingAdd.value = null
  const { description, ...rest } = value
  const hasMeaningfulDescription =
    typeof description === 'string'
      ? description.trim().length > 0
      : description !== undefined && description !== null

  if (
    props.node.type === NODE_TYPES.trigger &&
    (value.assetModel !== undefined || value.assetTypeId !== undefined)
  ) {
    formData.value = {
      ...formData.value,
      configuration: rest,
      ...(hasMeaningfulDescription && { description }),
      output: {
        ...formData.value.output,
        assetModel: value.assetModel,
        assetTypeId: value.assetTypeId,
        model: constants.ASSET,
        type: 'record',
      },
    }
  } else if (props.node.type === NODE_TYPES.trigger && value.ciTypeId !== undefined) {
    formData.value = {
      ...formData.value,
      configuration: rest,
      ...(hasMeaningfulDescription && { description }),
      output: {
        ...formData.value.output,
        ciTypeId: value.ciTypeId,
        model: constants.CMDB,
        type: 'record',
      },
    }
  } else {
    formData.value = {
      ...formData.value,
      configuration: rest,
      ...(hasMeaningfulDescription && { description }),
    }
  }
}

function handleAssetTypeChange(assetTypeModuleName) {
  formData.value.configuration = {
    ...formData.value.configuration,
    assetModel: assetTypeModuleName,
  }
  emit('asset-type-module-change', assetTypeModuleName)
}

function withQualificationModule(qualifications, rawModuleName) {
  if (!rawModuleName) return qualifications || []
  const isAssetChild = isAssetChildModule(rawModuleName)
  return (qualifications || []).map((q) => ({
    ...q,
    nodeModuleName: resolveParentModule(rawModuleName),
    ...(isAssetChild ? { nodeSubModuleName: rawModuleName } : {}),
  }))
}

function handleExecutionIdentifierChange(newVal) {
  supportedQualificationData.value = []
  const found = canvasContext.findNodeByIdentifier(newVal)
  selectedNode.value = found

  const selectedModule =
    found &&
    found.output &&
    ['serviceCatalogId', 'assetTypeId', 'ciTypeId'].find(
      (key) => key in found.output && found.output[key] !== undefined && found.output[key] > 0
    )

  if ([NODE_TYPES.if_else, NODE_TYPES.branch].indexOf(props.node.type) >= 0) {
    const sourceModel = selectedNode.value?.output?.model
    if (sourceModel === 'api') {
      return
    }
    if (selectedModule) {
      let apiFn
      if (isRequestFamily(found.output.model)) {
        apiFn = getSupportedQualificationDataApi(
          constants.SERVICE_CATALOG,
          found.output[selectedModule]
        )
      } else {
        apiFn = getSupportedQualificationDataApi(
          found.output.assetModel || found.output.model,
          null,
          {
            [['ciTypeId', 'assetTypeId'].indexOf(selectedModule) >= 0
              ? 'assetCiTypeId'
              : selectedModule]: found.output[selectedModule],
          }
        )
      }
      loading.value = true
      const qualModule = found.output.assetModel || found.output.model
      apiFn
        .then((res) => {
          supportedQualificationData.value = withQualificationModule(res, qualModule)
          loading.value = false
        })
        .catch(() => {
          loading.value = false
        })
    } else if (found) {
      // Only fetch once a SOURCE node is actually selected. A freshly added if/else has no
      // executionNodeIdentifier yet → `found` is undefined → we must NOT call the
      // qualification API (previously it fell back to the workflow module and fired anyway).
      let moduleForApi =
        found.output?.model || found.moduleName || workflowContext?.workflow?.moduleName

      // Asset workflows must query the CHILD model (asset_hardware/asset_software), not the
      // generic 'asset' parent — the qualification supportedData API is child-specific.
      if (moduleForApi === constants.ASSET) {
        moduleForApi = workflowContext?.workflow?.assetTypeModuleName || moduleForApi
      }

      let secondArg = null
      if (moduleForApi === constants.SERVICE_CATALOG) {
        secondArg = workflowContext.parentId
      }
      if (moduleForApi) {
        loading.value = true
        getSupportedQualificationDataApi(moduleForApi, secondArg)
          .then((res) => {
            supportedQualificationData.value = withQualificationModule(res, moduleForApi)
            loading.value = false
          })
          .catch(() => {
            loading.value = false
          })
      }
    }
  }

  if (
    props.node.type === NODE_TYPES.action &&
    props.node.attributes?.nodeActionPropKey === 'update_incident' &&
    found?.output
  ) {
    const hasServiceCatalogId = found.output.serviceCatalogId

    if (hasServiceCatalogId) {
      const serviceCatalogId = found.output.serviceCatalogId
      if (serviceCatalogId) {
        getSupportedActionsDataApi(constants.SERVICE_CATALOG, serviceCatalogId)
          .then((data) => {
            canvasContext.actionNodeSupportedActions[constants.SERVICE_CATALOG] = data
          })
          .catch(() => {
            errorNotification({ message: t('error'), description: t('error_loading_message') })
          })
      }
    }
  }
}

function handleLoopChange(value) {
  formData.value = {
    ...formData.value,
    ...value,
  }
}

function handleDescriptionChange(description) {
  if (
    description === undefined ||
    description === null ||
    (typeof description === 'string' && description.trim().length === 0)
  ) {
    return
  }

  if (isDescriptionDirty.value) {
    return
  }

  let updatedData = {
    ...formData.value,
    description: description,
  }

  if (
    props.node.type === NODE_TYPES.action &&
    ['get_record', 'get_records', 'create_entry', 'update_entry', 'archive_entry'].indexOf(
      props.node.attributes?.nodeActionPropKey
    ) >= 0
  ) {
    const dynamicTitle = getActionDisplayName(
      props.node.attributes.nodeActionPropKey,
      props.node.moduleName
    )

    if (dynamicTitle) {
      updatedData.title = dynamicTitle
    }
  }

  formData.value = updatedData
}

function handleDescriptionManualEdit() {
  isDescriptionDirty.value = true
  formData.value.isDescriptionDirty = true
}

function handleLoopOutputChange(outputData) {
  formData.value.output = outputData
}

function handleLoopReferenceIdentifierChange(identifier) {
  formData.value.configuration.loopReferenceIdentifier = identifier

  if (identifier) {
    formData.value.configuration.loopAttributeReference = {
      type: 'records',
      records: '',
      model: null,
      valueType: null,
      key: '',
    }

    generateLoopOutputFromExecutionIdentifier(identifier)
  } else {
    formData.value.output = null
  }
}

function handleLoopAttributeReferenceChange(attributeReference) {
  formData.value.configuration.loopAttributeReference = {
    ...attributeReference,
    model: attributeReference.referenceTo || null,
  }

  if (attributeReference && attributeReference.records) {
    formData.value.configuration.loopReferenceIdentifier = ''
  }

  handleLoopAttributeChange(attributeReference)
}

function handleLoopAttributeChange(attributeReference) {
  if (attributeReference && attributeReference.type === 'records' && attributeReference.model) {
    const fieldName = extractFieldNameFromRecords(attributeReference.records)
    if (fieldName) {
      const originalField = getOriginalFieldFromLoop(attributeReference)

      const updatedAttributeReference = {
        ...attributeReference,
        model: attributeReference.referenceTo || null,
        key: originalField.dbKey,
      }
      formData.value.configuration.loopAttributeReference = updatedAttributeReference

      const outputData = {
        model: 'loop_output',
        type: 'json',
        fields: [
          {
            columnName: originalField.columnName,
            dbKey: originalField.dbKey,
            inputType: originalField.inputType || '',
            primitiveType: originalField.primitiveType || attributeReference.valueType || 'string',
            referenceTo: attributeReference.referenceTo,
            collectionType: '',
          },
        ],
      }
      formData.value.output = outputData
    }
  } else {
    formData.value.output = null
  }
}

function getOriginalFieldFromLoop(attributeReference) {
  if (
    loopSelector.value &&
    loopSelector.value.loopMetadata &&
    loopSelector.value.loopMetadata.originalField
  ) {
    return loopSelector.value.loopMetadata.originalField
  }

  const fieldName = extractFieldNameFromRecords(attributeReference.records)
  return {
    columnName: fieldName,
    dbKey: fieldName,
    inputType: 'requester',
    primitiveType: 'string',
  }
}

function generateLoopOutputFromExecutionIdentifier(identifier) {
  const referencedNode = canvasContext.findNodeByIdentifier(identifier)

  if (referencedNode && referencedNode.output) {
    const outputData = {
      ...referencedNode.output,
      isArray: false,
      type: referencedNode.output.type || 'record',
    }

    formData.value.output = outputData
  } else {
    formData.value.output = null
  }
}

function extractFieldNameFromRecords(recordsPath) {
  try {
    const match = recordsPath.match(/\$\.ReferenceValueRest\.\{\{([^}]+)\}\}/)
    if (!match) return null

    const path = match[1]
    const parts = path.split('.')

    return parts[parts.length - 1]
  } catch (error) {
    return null
  }
}

// ─── Watchers ─────────────────────────────────────────────────────────────────

watch(
  () => formData.value.executionNodeIdentifier,
  (newVal) => {
    handleExecutionIdentifierChange(newVal)
  },
  { immediate: true }
)

watch(
  executionNodeIdentifierFilterOptions,
  (newVal) => {
    const options = newVal || []

    if (!options.length) {
      formData.value.executionNodeIdentifier = ''
      selectedNode.value = null
      return
    }

    // Clear a stale reference that is no longer a valid option. Without this, the
    // dropdown renders blank (the value has no matching option) while the underlying
    // model-value stays non-empty, so `required` validation passes and the node can be
    // saved without a real selection. Resetting it keeps the UI and validation in sync.
    const currentRef = formData.value.executionNodeIdentifier
    if (currentRef && !options.some((opt) => opt.key === currentRef)) {
      formData.value.executionNodeIdentifier = ''
      selectedNode.value = null
    }
  },
  { immediate: true }
)

// Reload the drawer in place when it stays open but a different node becomes
// selected (e.g. adding/picking the next node) — instead of closing & reopening.
watch(
  () => props.node?.id,
  (newId, oldId) => {
    if (newId && newId !== oldId) {
      reloadForNode()
      headerCollapsed.value = false
      nextTick(resetDrawerScroll)
    }
  }
)
</script>

<style lang="less" scoped>
.wf-reference-label {
  color: var(--neutral-regular);
}
</style>

<!-- Non-scoped: FlotoDrawer teleports its body to <body>, so scoped styles
     (even :deep) can't reach it. Narrowed to the workflow node drawer via
     :has(.wf-config-header) so other drawers stay unaffected. -->
<style lang="less" src="./NodeEditDrawer.less"></style>
