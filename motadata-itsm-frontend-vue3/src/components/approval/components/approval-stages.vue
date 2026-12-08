<template>
  <div class="approval-container">
    <StageTabBar
      v-if="stage.totalStage > 1"
      v-model="currentActiveApprovalStage"
      class="approval-stage-tabs"
      :label="t('approval_level')"
      :stages="levelTabs"
    />
    <ApprovalStage
      :key="currentActiveApprovalStage"
      :approval-id="stage.id"
      :disabled="currentActiveApprovalStage > stage.activeStage"
      :disabled-conversation="disabled"
      :hide-action="disabled"
      :show-subject="stage.totalStage > 1"
      :stage="currentActiveApprovalStage"
      :module-name="moduleName"
      :approval-settings="approvalSettings"
      @refresh="$emit('refresh')"
      @refresh-page="$emit('refresh-page')"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { range } from 'lodash-es'
import ApprovalStage from './approval-stage.vue'
import StageTabBar from '@/components/stage-tab-bar/stage-tab-bar.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ApprovalStages' })

const { t } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  stage: { type: Object, required: true },
  moduleName: { type: String, required: true },
  approvalSettings: { type: Object, default: () => ({}) },
})

defineEmits(['refresh', 'refresh-page'])

const currentActiveApprovalStage = ref(props.stage.activeStage)

const allStages = computed(() => range(1, props.stage.totalStage + 1))

// Levels past the active one are only reachable while the active one is still
// open — a rejection there ends the chain, so the rest read as locked. Same
// rule the disabled binding already used; it now also drives the badge glyph.
const levelTabs = computed(() => {
  const chainStopped = (props.stage.stageStatus || {})[props.stage.activeStage] === 'rejected'
  return allStages.value.map((stageNumber) => ({
    key: stageNumber,
    badge: stageNumber,
    label: t('level_number', { number: stageNumber }),
    state:
      stageNumber < props.stage.activeStage
        ? 'done'
        : stageNumber === props.stage.activeStage
          ? 'active'
          : chainStopped
            ? 'locked'
            : 'future',
    disabled: stageNumber > props.stage.activeStage && chainStopped,
  }))
})

watch(
  () => props.stage.activeStage,
  (newValue) => {
    currentActiveApprovalStage.value = newValue
  }
)
</script>

<style lang="less" scoped>
.approval-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.approval-stage-tabs {
  width: 100%;
  padding: 12px 16px 0;
  margin: 0;
  background: var(--detail-band-bg);
  // border-bottom: 1px solid var(--detail-border);
}

.approval-stage-tabs :deep(.ant-tabs-top > .ant-tabs-nav::before) {
  border-bottom: 0;
}

.approval-stage-tabs.approval-stage-tabs
  :deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab-active) {
  margin-bottom: -1px;
  border-bottom-color: var(--page-background-color);
}
</style>
