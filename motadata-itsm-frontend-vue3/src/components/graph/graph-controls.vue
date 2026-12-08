<template>
  <div class="graph-controls pointer-events-none absolute inset-0 z-20">
    <!-- Overlay rather than two positioned siblings: one root keeps the
         clusters anchored to the canvas while leaving the canvas clickable. -->
    <div class="pointer-events-auto absolute right-3 top-3 flex flex-col gap-2">
      <div
        v-if="showFit || helpScope || showFullscreen"
        class="graph-controls__group flex flex-col overflow-hidden rounded-lg border"
      >
        <MTooltip v-if="showFullscreen">
          <template #trigger>
            <MButton
              variant="transparent"
              :shadow="false"
              class="icon-button"
              @click="emit('fullscreen')"
            >
              <MIcon :name="isFullscreen ? 'minimize-2' : 'maximize-2'" size="md" />
            </MButton>
          </template>
          {{ t('fullscreen') }}
        </MTooltip>
        <GraphHelpButton v-if="helpScope" :scope="helpScope" />
        <MTooltip v-if="showFit">
          <template #trigger>
            <MButton variant="transparent" :shadow="false" class="icon-button" @click="emit('fit')">
              <MIcon name="maximize" size="md" />
            </MButton>
          </template>
          {{ t('reset') }}
        </MTooltip>
      </div>

      <div
        v-if="showZoom"
        class="graph-controls__group flex flex-col overflow-hidden rounded-lg border"
      >
        <MTooltip>
          <template #trigger>
            <MButton
              variant="transparent"
              :shadow="false"
              class="icon-button"
              @click="emit('zoom-in')"
            >
              <MIcon name="plus" size="md" />
            </MButton>
          </template>
          {{ t('zoom_in') }}
        </MTooltip>
        <MTooltip>
          <template #trigger>
            <MButton
              variant="transparent"
              :shadow="false"
              class="icon-button"
              @click="emit('zoom-out')"
            >
              <MIcon name="minus" size="md" />
            </MButton>
          </template>
          {{ t('zoom_out') }}
        </MTooltip>
      </div>
    </div>

    <div
      v-if="showPan"
      class="pointer-events-auto absolute bottom-3 left-3 flex flex-col items-center gap-1"
    >
      <MButton
        variant="transparent"
        :shadow="false"
        class="icon-button graph-controls__key"
        @click="emit('pan', 0, PAN_STEP)"
      >
        <MIcon name="arrow-up" size="md" />
      </MButton>
      <div class="flex items-center gap-1">
        <MButton
          variant="transparent"
          :shadow="false"
          class="icon-button graph-controls__key"
          @click="emit('pan', PAN_STEP, 0)"
        >
          <MIcon name="arrow-left" size="md" />
        </MButton>
        <MButton
          variant="transparent"
          :shadow="false"
          class="icon-button graph-controls__key"
          @click="emit('pan', 0, -PAN_STEP)"
        >
          <MIcon name="arrow-down" size="md" />
        </MButton>
        <MButton
          variant="transparent"
          :shadow="false"
          class="icon-button graph-controls__key"
          @click="emit('pan', -PAN_STEP, 0)"
        >
          <MIcon name="arrow-right" size="md" />
        </MButton>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { PAN_STEP } from './use-graph-viewport.js'
import GraphHelpButton from './graph-help-button.vue'

defineOptions({ name: 'GraphControls' })

defineProps({
  showFit: { type: Boolean, default: true },
  showZoom: { type: Boolean, default: true },
  showPan: { type: Boolean, default: true },
  // Shortcut scope; set, the keyboard help key joins the fit key's group.
  helpScope: { type: String, default: '' },
  // For canvases with no toolbar of their own to host the fullscreen key.
  showFullscreen: { type: Boolean, default: false },
  isFullscreen: { type: Boolean, default: false },
})

const emit = defineEmits(['fit', 'zoom-in', 'zoom-out', 'pan', 'fullscreen'])

const { t } = useI18n()
</script>

<style lang="less" scoped>
// Tailwind never generates arbitrary border colour utilities in this project,
// so the group's themed surface has to live in CSS.
.graph-controls__group {
  background: var(--page-background-color);
  border-color: var(--border-color);
  box-shadow: var(--shadow-feature-card);
}

// The group draws the border and radius, so each key drops its own and only the
// rule between the pair stays. MTooltip is renderless, so keys are direct children;
// :deep() because the help key is a child component's root and misses the scope attr.
.graph-controls__group :deep(> .icon-button) {
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

.graph-controls__group :deep(> .icon-button + .icon-button) {
  border-top: 1px solid var(--border-color) !important;
}

// A free-standing key (the pan pad) carries its own surface instead.
.graph-controls__key {
  box-shadow: var(--shadow-feature-card);
  background-color: var(--page-background-color) !important;
}
</style>
