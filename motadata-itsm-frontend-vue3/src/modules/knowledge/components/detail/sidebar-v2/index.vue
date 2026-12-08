<template>
  <div
    class="sidebar-v2-shell"
    :class="{ 'sidebar-v2-shell--resizing': isResizing }"
    :style="{ width: sidebarWidth + 'px' }"
  >
    <!-- Panel content area -->
    <div class="sidebar-v2-shell-panel">
      <!-- No titled panel header: the reference opens straight onto the card
           stack, and the rail tooltip already names each panel. -->
      <div class="sidebar-v2-shell-panel-body">
        <!-- resolvedPanel, never the raw activePanel prop: a persisted technician
             panel id would otherwise render on the portal (P3). -->
        <PanelProperties
          v-if="resolvedPanel === 'properties'"
          :resource="resource"
          :disabled="disabled"
          :is-portal="isPortal"
          :review-count="reviewCount"
          :latest-review="latestReview"
          @update:model-value="emit('update:modelValue', $event)"
          @open-reviews="emit('open-reviews')"
        />
      </div>
    </div>

    <!-- Icon strip -->
    <div class="sidebar-v2-shell-icons bg-(--detail-surface) border-l-(--detail-border)">
      <MTooltip v-for="panel in panels" :key="panel.id" placement="left">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="sidebar-v2-shell-icon-btn"
            :class="{ active: resolvedPanel === panel.id }"
            :aria-label="panel.label"
            :data-panel="panel.id"
            @click="emit('panel-change', panel.id)"
          >
            <MIcon :name="panel.icon" size="md" />
          </MButton>
        </template>
        {{ panel.label }}
      </MTooltip>
      <div class="sidebar-v2-shortcut-trigger mt-auto flex flex-col gap-2">
        <DetailTourTrigger />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PanelProperties from './panel-properties.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'

defineOptions({ name: 'KnowledgeSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 440 },
  isResizing: { type: Boolean, default: false },
  isPortal: { type: Boolean, default: false },
  reviewCount: { type: Number, default: undefined },
  latestReview: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'panel-change', 'refresh', 'open-reviews'])

const { tc } = useI18n()

// One rail panel: Reviews open in a drawer from this panel's summary card.
// The label names the panel, not its first card, as patch does.
const panels = computed(() => [
  { id: 'properties', icon: 'lucide-file-text', label: tc('knowledge') },
])

// An activePanel restored from storage may name a panel this surface doesn't
// offer (see P3 note above), so validate it against the list before use.
const resolvedPanel = computed(() =>
  panels.value.some((p) => p.id === props.activePanel) ? props.activePanel : panels.value[0].id
)
</script>

<!-- Reference rail is 49/32/4 vs the shared 56/36/6;
     detail-v2-sidebar-shell.less allows a per-module override. -->
