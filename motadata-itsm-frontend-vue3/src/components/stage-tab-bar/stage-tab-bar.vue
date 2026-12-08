<template>
  <div class="stage-tab-bar flex items-end">
    <small v-if="label" class="stage-tab-bar__label">{{ label }}</small>
    <MTab
      :active-key="modelValue"
      type="card"
      :tab-bar-gutter="4"
      class="stage-tab-bar__tabs min-w-0 flex-1"
      @change="emit('update:modelValue', $event)"
    >
      <MTabPane v-for="stage in resolvedStages" :key="stage.key" :disabled="stage.disabled">
        <template #tab>
          <span class="stage-tab-bar__badge" :class="`is-${stage.badgeState}`">
            <MIcon v-if="stage.badgeState === 'done'" name="check" size="xs" />
            <MIcon v-else-if="stage.badgeState === 'locked'" name="lock" size="xs" />
            <template v-else>{{ stage.badge }}</template>
          </span>
          <span>{{ stage.label }}</span>
        </template>
      </MTabPane>
    </MTab>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'StageTabBar',
})

const props = defineProps({
  modelValue: { type: [String, Number], default: undefined },
  /**
   * `{ key, label, badge, state?, disabled? }` — `state` is the workflow state
   * (`done` / `active` / `future` / `locked`), not the selection state. Omit it
   * and the badge follows selection instead, which is what a flat set of
   * navigable stages (task stages) wants.
   */
  stages: { type: Array, default: () => [] },
  label: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

// Resolved once per stage rather than per template reference — the badge state
// was being derived three times for every tab on every render.
const resolvedStages = computed(() =>
  props.stages.map((stage) => {
    const state = stage.state || 'future'
    // The solid badge marks the tab you are looking at, not the workflow's
    // current stage: the selected tab always fills, any other one falls back to
    // the outlined badge. `done` keeps its green check, which already reads as
    // filled either way.
    const selected = stage.key === props.modelValue
    return {
      ...stage,
      badgeState:
        state === 'done' ? 'done' : selected ? 'active' : state === 'active' ? 'future' : state,
    }
  })
)
</script>

<style scoped>
/* !important on the type scale: this is a <small>, and a global
   `small { font-size: 0.75rem !important }` outranks any selector here. */
.stage-tab-bar__label {
  align-self: center;
  flex-shrink: 0;
  margin-right: 12px;
  padding-bottom: 12px;
  color: var(--detail-text-secondary);
  font-size: var(--text-body) !important;
  font-weight: 600;
  line-height: 19.5px !important;
}

/* Ant's `type="card"` already provides everything structural the prototype's
   folder tabs need — the white active fill, the 1px border, the transparent
   bottom edge that welds the active tab to the panel below, and a hidden ink
   bar. Only the scale differs, so this block is a handful of overrides rather
   than a reimplementation:
     radius   10px      (Ant: borderRadiusLG, 8px)
     padding  6/12/6    (Ant: 8px 16px)
     inactive transparent (Ant: colorFillAlter) */
/* Ant draws the horizontal rule the tabs sit on as `.ant-tabs-nav::before`,
   spanning the nav's own width — so the tab strip has to fill the row for the
   rule to run edge to edge, as the prototype's does. This replaces the separate
   <MDivider> the hand-rolled version needed. */
.stage-tab-bar :deep(.ant-tabs-nav) {
  margin-bottom: 0;
}

.stage-tab-bar :deep(.ant-tabs-top > .ant-tabs-nav::before) {
  border-bottom-color: var(--detail-border);
}

/* The class is doubled to reach (0,6,0): tabs.less pins ONE app-wide tab scale
   through `.ant-tabs.ant-tabs:not(.ant-tabs-left) > .ant-tabs-nav .ant-tabs-tab`
   (0,5,0) — 12/8 padding, 21px line, a 2px bottom border — which tied with the
   single-class version here and won on source order, so these folder tabs kept
   rendering at the 45px page-tab height instead of the compact stage height.
   border-width is restated for the same reason: that 2px bottom border is what
   the card tabs draw their own 1px frame with. */
.stage-tab-bar.stage-tab-bar :deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab) {
  padding: 8px 12px;
  border-width: 1px;
  border-color: transparent;
  border-radius: 10px 10px 0 0;
  background: transparent;
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 18px;
}

.stage-tab-bar.stage-tab-bar :deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab:hover) {
  background: var(--neutral-lightest);
}

.stage-tab-bar.stage-tab-bar :deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab-active) {
  border-color: var(--detail-border);
  border-bottom-color: transparent;
  background: var(--page-background-color);
}

.stage-tab-bar :deep(.ant-tabs-tab-btn) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--detail-text);
}

.stage-tab-bar__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border: 1px solid var(--detail-border);
  border-radius: 8px;
  background: var(--page-background-color);
  color: var(--detail-text);
  font-size: var(--text-micro);
  font-weight: 700;
  line-height: 15px;
}

.stage-tab-bar__badge :deep(.anticon) {
  margin: 0px !important;
}

.stage-tab-bar__badge :deep(.anticon svg) {
  display: block;
}

.stage-tab-bar__badge.is-active {
  border-color: transparent;
  background: var(--primary);
  color: var(--primary-contrast-text, var(--page-background-color));
}

.stage-tab-bar__badge.is-done {
  border-color: transparent;
  background: var(--secondary-green);
  color: var(--page-background-color);
}

.stage-tab-bar__badge.is-locked {
  color: var(--neutral-regular);
}
</style>
