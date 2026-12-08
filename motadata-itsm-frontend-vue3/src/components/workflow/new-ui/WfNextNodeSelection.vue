<template>
  <!-- "Next Node Selection" section for a node's config drawer. One slot per
       outgoing label; empty slots open the Node Selection picker and add the
       chosen node on the matching path — reusing the canvas add-node flow
       (`add-node-after`), so the config drawer reloads to the new node. -->
  <div class="wf-next-node mt-4 pb-4">
    <p class="m-0 text-(length:--wf-text-14) font-medium wf-text-primary">{{ headingText }}</p>
    <p class="mt-1 mb-4 text-sm !font-normal page-secondary-text-color">
      {{ __t('pick_the_next_step_in_your_workflow') }}
    </p>

    <div class="wf-nns-body flex">
      <!-- Node-type icon ONCE; a fork connector links it to each slot. -->
      <div class="wf-nns-icon-col shrink-0 border p-1 rounded border-neutral-lighter">
        <span
          class="flex shrink-0 items-center justify-center w-7 h-7 rounded p-1"
          :style="nodeIconStyle"
        >
          <MIcon :name="nodeIcon" size="md" />
        </span>
      </div>

      <!-- Output slots: each = a gray label band + a dashed/white add-step box. -->
      <div class="wf-nns-slots flex-1 min-w-0 flex flex-col gap-3">
        <div v-for="(slot, i) in slots" :key="i" class="wf-nns-slot relative">
          <!-- One soft-grey card wraps BOTH the label and the add/filled row
               (per the target): no border, uniform grey fill, inner padding. -->
          <div class="rounded-lg bg-(--neutral-lightest-fade) p-2">
            <!-- Path label (IF / Else / success…): plain text at the top, no fill. -->
            <div class="mb-2 text-(length:--wf-text-13) font-medium wf-text-primary">
              {{
                slot.labelText ||
                (slot.labelKey && __t(slot.labelKey)) ||
                (slot.labelFallbackKey &&
                  __t(slot.labelFallbackKey, slot.labelFallbackParams || {})) ||
                ''
              }}
            </div>

            <!-- Filled: the connected node — click opens its config. -->
            <WfNodeRow
              v-if="slot.target"
              :target="slot.target"
              @activate="emit('go-to-node', slot.target.id)"
            />

            <!-- Empty: dashed box that opens the Node Selection picker for this path.
                 Read-only (version history) keeps navigation to existing nodes but
                 offers no way to add a new one. -->
            <WfNodePicker
              v-else-if="!canvasContext?.viewMode"
              @node-selected="onSelect($event, slot)"
            >
              <template #trigger="{ open }">
                <WfNodeRow :hint="__t(slot.hintKey)" @activate="onAddClick(open)" />
              </template>
            </WfNodePicker>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { NODE_TYPES } from '@constants/workflowTypes'
import { NODE_TYPE_ICON_MAP } from '../helpers/option-map'
import { getTagStyleFromColor } from '@utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getNodeColor, getNodeIconStyle } from './tokens'
import { getNodeOutputSlots } from './data/node-slots'
import WfNodePicker from './WfNodePicker.vue'
import WfNodeRow from './WfNodeRow.vue'

defineOptions({ name: 'WfNextNodeSelection' })

const { t, __t } = useI18n()
const { theme } = usePreferenceComputed()

const canvasContext = inject('canvasContext')

const props = defineProps({
  node: { type: Object, required: true },
  // Optional gate run when "Add the next step" is clicked: validate the current
  // node's fields BEFORE opening the node-selection picker. Returns/resolves to a
  // boolean — the picker only opens when it's truthy.
  beforeAddValidate: { type: Function, default: null },
})

const emit = defineEmits(['add-node-after', 'go-to-node'])

// Nested (inside a loop) nodes get a loop-scoped heading; everything else uses
// the standard "Next Node Selection" title.
const headingText = computed(() =>
  props.node.parentNodeId ? __t('next_node_selection_inside_the_loop') : __t('next_node_selection')
)

const nodeIcon = computed(() => NODE_TYPE_ICON_MAP[props.node.type] || 'question')

const nodeIconStyle = computed(() => {
  // Main node icon (Figma): tinted fill. A per-type design override (e.g. merge)
  // wins over the generic accent tint.
  return getNodeIconStyle(props.node.type) || tintStyle(getNodeColor(props.node.type))
})

function tintStyle(color) {
  // Tinted fill only — no border (matches the canvas body icon + Figma); the solid
  // outline previously here made the faint fill read as a hollow icon.
  return getTagStyleFromColor(color, theme.value) || {}
}

// Build the display slots. Use the FLATTENED connection/node lists (allConnections/
// allNodes) so inner-loop nodes — whose edges live in their loop's configuration —
// resolve their next nodes too. An UNLABELED output ('') can carry SEVERAL edges: a
// trigger may fan out to multiple next nodes (mirrors validateConnection's
// multiOutputNodeTypes), so render one filled row PER outgoing edge instead of only the
// first, plus a trailing "add" slot. Every other node caps its '' output at one.
const slots = computed(() => {
  const conns = canvasContext?.allConnections || canvasContext?.connections || []
  const all = canvasContext?.allNodes || canvasContext?.nodes || []
  const nodeById = (id) => all.find((n) => n.id === id) || null
  const triggerFanOut = props.node.type === NODE_TYPES.trigger
  const out = []
  for (const s of getNodeOutputSlots(props.node)) {
    const isUnlabeled = (s.label || '') === ''
    const matched = conns.filter(
      (c) => c.from === props.node.id && (c.label || '') === (s.label || '')
    )
    matched.forEach((c) => out.push({ ...s, target: nodeById(c.to) }))
    // Trailing empty "add" slot: always for the trigger's fan-out, otherwise only when
    // this path has no node yet.
    if ((isUnlabeled && triggerFanOut) || matched.length === 0) {
      out.push({ ...s, target: null })
    }
  }
  return out
})

// Validate the current node BEFORE opening the picker. If validation fails, the
// picker doesn't open (errors are shown by the form) — so config is validated up
// front, not after a node is picked.
async function onAddClick(open) {
  if (props.beforeAddValidate) {
    // FlotoForm.validate() rejects (not resolves false) when invalid.
    const ok = await Promise.resolve()
      .then(() => props.beforeAddValidate())
      .catch(() => false)
    if (!ok) return
  }
  open()
}

function onSelect(payload, slot) {
  // Same payload shape as the canvas add-node flow, plus the path label.
  emit('add-node-after', { ...payload, connectionLabel: slot.label }, props.node.id)
}
</script>

<style lang="less" scoped src="./WfNextNodeSelection.less"></style>
