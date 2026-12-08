<template>
  <MTooltip>
    <template #trigger>
      <MButton shape="circle" variant="neutral-lighter" :shadow="false" @click="openDrawer">
        <MIcon name="settings-2" size="md" />
      </MButton>
    </template>
    {{ t('advanced_configuration') }}
  </MTooltip>

  <MDrawer
    v-model:open="open"
    placement="right"
    :width="560"
    :get-container="getPopupContainer"
    :style="getPopupContainer ? { position: 'absolute' } : {}"
    @after-open-change="onDrawerToggled"
  >
    <template #title>
      <span
        class="text-[length:var(--text-lg)] font-semibold text-[color:var(--page-text-color)]"
        >{{ t('advanced_configuration') }}</span
      >
      <span
        class="ml-1.5 text-[length:var(--text-body)] font-normal text-[color:var(--detail-text-muted)]"
        >({{ t('full_view') }})</span
      >
    </template>
    <!-- MDrawer renders its own trigger button when this slot is absent. -->
    <template #trigger><span /></template>

    <!-- ant-drawer-body ships with padding: 0. -->
    <FlotoScrollView class="h-full">
      <FlotoForm ref="formRef" class="px-4 py-3 block" @submit="apply">
        <!-- Nodes read their label width from this variable, as on the graph itself. -->
        <div
          class="h-[230px] mb-3 overflow-hidden rounded-[10px] border border-[color:var(--border-color)] bg-[var(--detail-surface)]"
          :style="{ '--relationship-label-width': `${draft.labelWidth}px` }"
        >
          <!-- v-if: a second mounted VueFlow duplicates every node in the DOM. -->
          <VueFlow
            v-if="open"
            id="relationship-config-preview"
            ref="previewRef"
            :nodes="previewGraph.nodes"
            :edges="previewGraph.edges"
            :node-types="nodeTypes"
            :edge-types="edgeTypes"
            :nodes-draggable="false"
            :nodes-connectable="false"
            :elements-selectable="false"
            :pan-on-drag="false"
            :zoom-on-scroll="false"
            :zoom-on-double-click="false"
            :prevent-scrolling="false"
            :min-zoom="0.05"
            :max-zoom="2"
            fit-view-on-init
            @nodes-initialized="fitPreview"
          />
        </div>

        <FlotoFormItem
          v-model="draft.locked"
          :validation-label="t('lock_node_visualization')"
          :label-col="{ span: 24 }"
          :wrapper-col="{ span: 24 }"
          class="!mb-0"
        >
          <div
            class="flex items-start gap-3 px-3 py-2.5 rounded-[10px] border border-[color:var(--border-color)] bg-[var(--detail-surface)]"
          >
            <MIcon name="lock-alt" size="sm" class="mt-0.5 text-[color:var(--neutral-regular)]" />
            <div class="min-w-0 flex-1">
              <div
                class="text-[length:var(--text-body)] font-semibold text-[color:var(--page-text-color)]"
              >
                {{ t('lock_node_visualization') }}
              </div>
              <div class="text-[length:var(--text-caption)] text-[color:var(--detail-text-muted)]">
                {{ t('lock_node_visualization_hint') }}
              </div>
            </div>
            <MSwitch :checked="draft.locked" @change="draft.locked = $event" />
          </div>
        </FlotoFormItem>

        <template v-for="section in FIELDS" :key="section.title">
          <div
            class="mt-4 mb-2 text-[length:var(--text-lg)] font-semibold text-[color:var(--page-text-color)]"
          >
            {{ t(section.title) }}
          </div>
          <div class="grid grid-cols-2 gap-y-3 gap-x-5">
            <div v-for="f in section.items" :key="f.key">
              <FlotoFormItem
                v-model="draft[f.key]"
                :validation-label="t(f.label)"
                :label-col="{ span: 24 }"
                :wrapper-col="{ span: 24 }"
                class="!mb-0"
              >
                <template #label>
                  <!-- Gap on the row, not the label: a margin on the label alone
                       pushes it off the centre line the info icon aligns to. -->
                  <div class="mb-1 flex items-center">
                    <label
                      class="text-[length:var(--text-body)] text-[color:var(--page-text-color)]"
                      :for="`relationship-settings-${f.key}`"
                      >{{ t(f.label) }}</label
                    >
                    <span class="required-form-item mt-1" />
                    <MTooltip>
                      <template #trigger>
                        <MIcon
                          name="info-circle"
                          size="xs"
                          class="text-[color:var(--neutral-regular)] mx-1 cursor-help"
                        />
                      </template>
                      {{ t(f.hint) }}
                    </MTooltip>
                  </div>
                </template>
                <div class="flex items-start gap-2.5">
                  <div class="flex-1 min-w-0">
                    <MSlider
                      v-model="draft[f.key]"
                      :min="f.min"
                      :max="f.max"
                      :step="f.step"
                      :tooltip-open="false"
                    />
                    <div
                      class="flex justify-between mt-0.5 text-[length:var(--text-caption)] text-[color:var(--detail-text-muted)]"
                    >
                      <span>{{ f.min }}</span>
                      <span>{{ f.max }}</span>
                    </div>
                  </div>
                  <!-- A global override pins .ant-input-number to width:100%,
                     so the box is sized by its parent. -->
                  <div class="w-[76px] shrink-0">
                    <MInputNumber
                      :id="`relationship-settings-${f.key}`"
                      v-model="draft[f.key]"
                      :min="f.min"
                      :max="f.max"
                      :step="f.step"
                    />
                  </div>
                </div>
              </FlotoFormItem>
            </div>
          </div>
        </template>
        <template #submit>
          <span />
        </template>
      </FlotoForm>
    </FlotoScrollView>

    <template #footer>
      <div class="flex justify-end gap-2 px-2 py-1">
        <MButton variant="default" :shadow="false" @click="reset">
          {{ t('reset_to_defaults') }}
        </MButton>
        <MButton variant="primary" :shadow="false" @click="formRef?.submit()">
          {{ t('apply') }}
        </MButton>
      </div>
    </template>
  </MDrawer>
</template>

<script setup>
import { computed, markRaw, reactive, ref, watch } from 'vue'
import { VueFlow } from '@vue-flow/core'
import { buildGraph } from './radial-layout.js'
import { useI18n } from '@/composables/useI18n'
import RelationshipNode from './relationship-node.vue'
import RelationshipEdge from './relationship-edge.vue'
import { GRAPH_CONFIG_DEFAULTS } from './graph-config.js'

defineOptions({ name: 'RelationshipSettings' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  // In fullscreen the drawer must render inside the teleported panel or it paints behind.
  getPopupContainer: { type: Function, default: undefined },
  // Raw data: the preview lays out its own copy from the draft config.
  source: { type: Object, default: () => ({}) },
  tree: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()
const open = ref(false)
const previewRef = ref(null)
const formRef = ref(null)

// fit-view-on-init fires while the drawer is still 0x0 — fit when the nodes
// are actually measured instead.
const fitPreview = () => {
  requestAnimationFrame(() => previewRef.value?.fitView?.({ padding: 0.15 }))
}
const onDrawerToggled = (isOpen) => {
  if (isOpen) fitPreview()
}
const draft = reactive({ ...GRAPH_CONFIG_DEFAULTS })

// Preview shows the source and its direct children only.
const previewGraph = computed(() =>
  buildGraph({
    source: props.source,
    tree: props.tree,
    expandedIds: new Set(),
    layout: 'radial',
    force: {
      nodeDistance: draft.nodeDistance,
      repulsion: draft.repulsion,
      gravity: draft.gravity,
    },
  })
)

// Relayout keeps the node count, so nodes-initialized won't refire.
watch(previewGraph, fitPreview)

const nodeTypes = { rgNode: markRaw(RelationshipNode) }
const edgeTypes = { swirl: markRaw(RelationshipEdge) }

const FIELDS = [
  {
    title: 'force_simulation',
    items: [
      {
        key: 'nodeDistance',
        label: 'node_distance',
        hint: 'node_distance_hint',
        min: 0,
        max: 200,
        step: 1,
      },
      {
        key: 'repulsion',
        label: 'repulsion_strength',
        hint: 'repulsion_strength_hint',
        min: 0,
        max: 5,
        step: 0.1,
      },
      { key: 'gravity', label: 'gravity', hint: 'gravity_hint', min: 0.02, max: 0.9, step: 0.01 },
    ],
  },
  {
    title: 'zoom',
    items: [
      { key: 'minZoom', label: 'min_zoom', hint: 'min_zoom_hint', min: 0.05, max: 0.5, step: 0.05 },
      { key: 'maxZoom', label: 'max_zoom', hint: 'max_zoom_hint', min: 2, max: 5, step: 0.1 },
    ],
  },
  {
    title: 'labels',
    items: [
      {
        key: 'labelWidth',
        label: 'label_width',
        hint: 'label_width_hint',
        min: 20,
        max: 300,
        step: 10,
      },
    ],
  },
]

const openDrawer = () => {
  Object.assign(draft, GRAPH_CONFIG_DEFAULTS, props.modelValue)
  open.value = true
}

const reset = () => Object.assign(draft, GRAPH_CONFIG_DEFAULTS)

const clamp = (v, min, max, fallback) =>
  typeof v === 'number' && !Number.isNaN(v) ? Math.min(max, Math.max(min, v)) : fallback

const apply = () => {
  const next = { locked: !!draft.locked }
  for (const section of FIELDS) {
    for (const f of section.items) {
      next[f.key] = clamp(draft[f.key], f.min, f.max, GRAPH_CONFIG_DEFAULTS[f.key])
    }
  }
  emit('update:modelValue', next)
  open.value = false
}
</script>
