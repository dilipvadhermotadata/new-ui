<template>
  <div
    class="relationship-node group relative flex w-[150px] cursor-pointer flex-col items-center transition-opacity duration-200"
    :class="{
      'relationship-node--centre': data.isCentre,
      'relationship-node--dim opacity-[0.18]': data.dimmed,
    }"
  >
    <!-- Anchors ride the disc's centre, not the node box, which is a 150px
         column. Tree needs real top/bottom exits or smoothstep routes up and
         over the parent. -->
    <GraphHandles
      :source-position="data.isTree ? Position.Bottom : Position.Top"
      :target-style="{ left: '50%', top: data.isTree ? '0px' : `${discRadius}px` }"
      :source-style="
        data.isTree
          ? { left: '50%', top: `${discRadius * 2}px`, bottom: 'auto' }
          : { left: '50%', top: `${discRadius}px` }
      "
    />

    <div
      class="relationship-node__disc relative flex items-center justify-center transition-colors duration-150"
      :class="
        data.isCentre
          ? 'w-16 h-16 rounded-2xl bg-[var(--primary)] text-[color:var(--primary-button-text)]'
          : 'w-14 h-14 rounded-full border-2 border-[color:var(--neutral-regular)] bg-[var(--page-background-color)] text-[color:var(--neutral-regular)]'
      "
      :style="discStyle"
    >
      <MIcon v-if="modelIconName" :name="modelIconName" size="xl" />
      <CustomIcon v-else :name="data.icon" size="md" />

      <!-- Badges hang off the disc's corners. The count/− badge is for child
           nodes; the centre carries the add-relationship action instead. -->
      <!-- Spans, not MButton: 18px pills are far below the smallest button size. -->
      <span
        v-if="(data.count || data.expandable) && !data.isCentre"
        class="relationship-node__badge nodrag absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 font-semibold leading-none transition-colors"
        :title="data.expanded ? t('collapse') : t('expand')"
      >
        <!-- `+` when the level has not been fetched yet, so `count` is still 0. -->
        {{ data.pending ? '…' : data.expanded ? '−' : data.count || '+' }}
      </span>
      <MTooltip v-if="data.canAddRelation">
        <template #trigger>
          <!-- Both reveal utilities carry `!`: the UI lib's unlayered .opacity-0
               outranks layered utilities, so without it the badge never shows. -->
          <span
            role="button"
            tabindex="0"
            class="relationship-node__badge--add nodrag absolute -bottom-1 -right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full opacity-0 transition-opacity group-hover:opacity-100! focus-visible:opacity-100!"
            :aria-label="t('add_relationship')"
            @click.stop="addRelation?.()"
            @keydown.enter.stop="addRelation?.()"
          >
            <MIcon name="plus" size="xs" :stroke-width="2.75" />
          </span>
        </template>
        {{ t('add_relationship') }}
      </MTooltip>
    </div>

    <div
      class="relationship-node__label mt-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-center text-[color:var(--detail-text)]"
      :class="[
        data.isCentre
          ? 'w-[190px] text-[length:var(--text-body)] font-semibold'
          : 'text-[length:var(--text-sm)] font-medium',
        // Tree columns are 190px apart; a wider label would run into its neighbour.
        !data.isCentre &&
          (data.isTree
            ? 'max-w-[min(var(--relationship-label-width),170px)]'
            : 'max-w-[var(--relationship-label-width)]'),
      ]"
    >
      {{ data.label }}
    </div>
    <div
      v-if="data.isCentre && data.subLabel"
      class="relationship-node__sub w-[190px] overflow-hidden text-ellipsis whitespace-nowrap text-center text-[length:var(--text-caption)] text-[color:var(--detail-text-muted)]"
    >
      {{ data.subLabel }}
    </div>

    <GraphNodeHoverCard
      :open="showCard"
      :id="showIdPill ? data.displayId : ''"
      :title="data.label"
      :color="cardColour"
      :rows="cardRows"
      :loading="detailsLoading"
      :can-open="canOpen"
      @open="openNode?.(data)"
    >
      <template #icon>
        <MIcon v-if="modelIconName" :name="modelIconName" size="sm" />
        <CustomIcon v-else :name="data.icon" size="sm" />
      </template>
    </GraphNodeHoverCard>
  </div>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { Position, useVueFlow } from '@vue-flow/core'
import CustomIcon from '@components/custom-icon/custom-icon.vue'
import GraphHandles from '@/components/graph/graph-handles.vue'
import GraphNodeHoverCard from '@/components/graph/graph-node-hover-card.vue'
import { useI18n } from '@/composables/useI18n'
import { NODE_DEFAULT_COLOUR } from './radial-layout.js'
import {
  RELATIONSHIP_ADD_RELATION,
  RELATIONSHIP_MODEL_COLOURS,
  RELATIONSHIP_NODE_DETAILS,
  RELATIONSHIP_NODE_TYPES,
  RELATIONSHIP_OPEN_NODE,
} from './graph-config.js'

defineOptions({ name: 'RelationshipNode' })

const props = defineProps({
  id: { type: String, default: '' },
  data: { type: Object, required: true },
})

const { t, tc } = useI18n()

// Provided by the graph host; absent in isolated renders (tests, previews).
const addRelation = inject(RELATIONSHIP_ADD_RELATION, null)
const openNode = inject(RELATIONSHIP_OPEN_NODE, null)
const nodeTypes = inject(RELATIONSHIP_NODE_TYPES, null)
const nodeDetails = inject(RELATIONSHIP_NODE_DETAILS, null)

const MODEL_ICONS = { user: 'user', user_group: 'users', department: 'building' }
const modelIconName = computed(() => MODEL_ICONS[props.data.model] || null)

// Centre disc is 64px, child discs 56px — the handles sit on their centres.
const discRadius = computed(() => (props.data.isCentre ? 32 : 28))

const FALLBACK_COLOUR = NODE_DEFAULT_COLOUR
// Absent in isolated renders (tests, the settings preview).
const modelColours = inject(RELATIONSHIP_MODEL_COLOURS, null)
// Below this the discs are too small to read an outline, so they go solid.
const SOLID_BELOW_ZOOM = 0.45

const { viewport } = useVueFlow()

const discStyle = computed(() => {
  if (props.data.isCentre) return {}
  // An alerting node keeps its solid fill at every zoom, with a soft halo.
  const alert = props.data.colour
  if (alert) {
    return {
      backgroundColor: alert,
      borderColor: alert,
      color: 'var(--white-regular)',
      boxShadow: `0 0 0 4px color-mix(in srgb, ${alert} 15%, transparent)`,
    }
  }

  const palette = modelColours?.value || {}
  const c = palette[props.data.model] || FALLBACK_COLOUR
  return viewport.value.zoom < SOLID_BELOW_ZOOM
    ? { backgroundColor: c, borderColor: c, color: 'var(--white-regular)' }
    : { borderColor: c, color: c }
})

// The centre is the page itself, so it has nothing to preview.
const showCard = computed(() => Boolean(props.data.hovered) && !props.data.isCentre)
const showIdPill = computed(
  () => Boolean(props.data.displayId) && props.data.displayId !== props.data.label
)

// Only records with a detail page of their own get the open action.
const OPENABLE_MODELS = [
  'asset_hardware',
  'asset_software',
  'asset_non_it',
  'asset_consumable',
  'cmdb',
]
const canOpen = computed(() => Boolean(openNode) && OPENABLE_MODELS.includes(props.data.model))

// Resolved type name when the host supplied one; otherwise the model's label.
const typeLabel = computed(() => {
  if (props.data.typeName) return props.data.typeName
  const entry = (nodeTypes?.value || []).find((o) => o.id === props.data.model)
  return entry ? t(entry.labelKey) : ''
})
const typeRowLabel = computed(() => {
  if (props.data.model === 'cmdb') return t('ci_type')
  return OPENABLE_MODELS.includes(props.data.model) ? tc('asset_type', 1) : t('type')
})

// Record rows arrive from the host once the card opens; the host caches them.
const detailRows = ref([])
const detailsLoading = ref(false)
watch(
  showCard,
  (open) => {
    if (!open) return
    const resolve = nodeDetails?.value
    if (!resolve) return
    detailsLoading.value = true
    const snapshot = props.data
    Promise.resolve(resolve(snapshot))
      .then((rows) => {
        detailRows.value = Array.isArray(rows) ? rows : []
      })
      .catch(() => {
        detailRows.value = []
      })
      .finally(() => {
        detailsLoading.value = false
      })
  },
  { immediate: true }
)

const cardColour = computed(
  () => props.data.colour || (modelColours?.value || {})[props.data.model] || FALLBACK_COLOUR
)

const cardRows = computed(() => [
  { key: 'type', label: typeRowLabel.value, value: typeLabel.value },
  ...detailRows.value,
])
</script>

<style scoped>
/* CustomIcon only sizes its box's width, and asset-type SVGs are portrait, so
   let the glyph fit the h-5 box instead of overflowing it. */
.relationship-node__disc :deep(.custom-icon-container svg) {
  height: 100%;
}

.relationship-node__disc {
  box-shadow: var(--shadow-feature-card);
}

.relationship-node--centre .relationship-node__disc {
  box-shadow:
    0 0 0 5px color-mix(in srgb, var(--primary) 15%, transparent),
    0 10px 15px -3px rgb(0 0 0 / 10%);
}

/* Count / expand badge — a primary pill ringed in the page colour. */
.relationship-node__badge {
  background: var(--primary);
  color: var(--primary-button-text);
  font-size: var(--text-xs);
  box-shadow:
    0 0 0 2px var(--page-background-color),
    var(--shadow-feature-card);
}

.relationship-node__badge:hover {
  background: color-mix(in srgb, var(--primary) 88%, var(--page-text-color));
}

/* Add-relationship key: theme primary like the count badge, so it follows
   the tenant colour instead of the graph's fixed edge-highlight blue. */
.relationship-node__badge--add {
  background: var(--primary);
  color: var(--primary-contrast-text, var(--primary-button-text));
  box-shadow:
    0 0 0 2px var(--page-background-color),
    var(--shadow-feature-card);
}

.relationship-node__badge--add:hover {
  background: color-mix(in srgb, var(--primary) 88%, var(--page-text-color));
}
</style>
