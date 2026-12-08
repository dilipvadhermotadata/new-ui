<template>
  <MCard class="db-tile widget-card flex flex-col h-full" :bordered="false" :shadow="false">
    <template #header>
      <div class="db-tile-head">
        <slot name="title">
          <h5 class="text-ellipsis mb-0 font-normal" :title="title">{{ title }}</h5>
        </slot>
        <MTooltip v-if="description">
          <template #trigger>
            <MIcon
              name="info-circle"
              size="sm"
              class="db-tile-info mx-1 flex-none text-[var(--neutral-light)] cursor-pointer"
              :aria-label="tc('description')"
            />
          </template>
          {{ description }}
        </MTooltip>
      </div>
    </template>
    <template #extra>
      <div class="flex items-center">
        <slot name="head-actions" />
        <WidgetActionMenu
          :can-edit="canEdit"
          :show-edit="showEdit"
          :show-refresh="showRefresh"
          :can-remove="canRemove"
          :can-duplicate="canDuplicate"
          :export-formats="exportFormats"
          :chart-types="chartTypes"
          :current-chart-type="currentChartType"
          :move-targets="moveTargets"
          :in-group="inGroup"
          @refresh="$emit('refresh')"
          @edit="$emit('edit')"
          @chart-type="$emit('chart-type', $event)"
          @fullscreen="isFullscreen = true"
          @duplicate="$emit('duplicate')"
          @export="$emit('export', $event)"
          @move-to-group="tileGroups.move(tileId, $event)"
          @remove="confirmRemove = true"
        />
      </div>
    </template>

    <FlotoLoadError
      v-if="error"
      size="small"
      :use-margin-top="false"
      :message="errorMessage"
      :authorization-error="error.response && error.response.status === 403"
    >
      <MButton v-if="!isMissing" @click="$emit('refresh')">{{ t('reload') }}</MButton>
    </FlotoLoadError>
    <slot v-else-if="!isFullscreen" :fullscreen="false" />

    <!-- The same near-fullscreen frame the create modal uses, so a maximised chart, KPI
         and shortcut all present alike. The body renders in one place at a time — moving
         it here rather than duplicating keeps a single chart instance alive. -->
    <MModal
      :open="isFullscreen"
      :width="fullscreenWidth"
      centered
      closable
      overlay-class-name="db-tile-fullscreen backdrop-dim"
      @cancel="isFullscreen = false"
      @hide="isFullscreen = false"
    >
      <template #trigger><span /></template>
      <template #title>{{ fullscreenTitle || title }}</template>
      <div class="flex flex-col min-h-0 h-[calc(100vh-197px)]">
        <slot v-if="isFullscreen" :fullscreen="true" />
      </div>
      <template #footer>
        <MButton variant="default" @click="isFullscreen = false">{{ t('close') }}</MButton>
      </template>
    </MModal>

    <!-- draws the grid's resize corner: the library's own handle sits on top as the hit
         area, and a component can't be slotted into it -->
    <MIcon
      v-if="draggable"
      name="resize-handle"
      size="md"
      class="db-tile-resize absolute right-1 bottom-1 pointer-events-none"
      aria-hidden="true"
    />

    <FlotoConfirmModal
      :open="confirmRemove"
      @hide="confirmRemove = false"
      @confirm="handleRemoveConfirm"
    >
      <template #icon>
        <MIcon name="trash-alt" size="2x" class="text-secondary-red" />
      </template>
      <template #message>{{ removeMessage }}</template>
    </FlotoConfirmModal>
  </MCard>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import WidgetActionMenu from './widget-action-menu.vue'

defineOptions({ name: 'DashboardTile' })

const props = defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: undefined },
  // free text puts the whole note in `title`, which would swamp the modal header
  fullscreenTitle: { type: String, default: undefined },
  draggable: { type: Boolean, default: false },
  // the grid item id, for moving the tile between groups
  tileId: { type: String, default: undefined },
  // axios error — the tile renders the failure state so every tile type fails alike
  error: { type: Object, default: null },
  removeMessage: { type: String, default: undefined },
  canEdit: { type: Boolean, default: false },
  showEdit: { type: Boolean, default: true },
  showRefresh: { type: Boolean, default: true },
  canRemove: { type: Boolean, default: false },
  canDuplicate: { type: Boolean, default: false },
  exportFormats: { type: Array, default: () => [] },
  chartTypes: { type: Array, default: () => [] },
  currentChartType: { type: String, default: undefined },
})

const emit = defineEmits(['refresh', 'edit', 'chart-type', 'duplicate', 'export', 'remove'])

const { t, tc } = useI18n()

// null outside the dashboard grid (previews, the create modal)
const tileGroups = inject('tileGroups', null)

// moving between groups is a layout change, so it follows the same gate as dragging
const canMove = computed(() => Boolean(props.draggable && props.tileId && tileGroups))
const moveTargets = computed(() => (canMove.value ? tileGroups.targetsFor(props.tileId) : []))
const inGroup = computed(() => canMove.value && tileGroups.isGrouped(props.tileId))

const confirmRemove = ref(false)
const isFullscreen = ref(false)

const fullscreenWidth = 'calc(100vw - 30px)'

// a deleted or unlicensed source is gone for good — retrying it only repeats the error
const isMissing = computed(() => props.error?.response?.status === 404)

const errorMessage = computed(() => {
  const response = props.error?.response
  if (!response) return undefined
  if (response.data?.code === 'FAuthx7.template' || response.status === 404) {
    return response.data.userMessage
  }
  return undefined
})

const handleRemoveConfirm = () => {
  confirmRemove.value = false
  emit('remove')
}
</script>

<!-- the overlay is teleported, so ant's own modal elements never carry the scoped attribute -->
<style lang="less">
.db-tile-fullscreen .@{ant-prefix}-modal {
  max-width: none;
  padding-bottom: 0;
}
</style>
