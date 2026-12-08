<template>
  <div
    class="sidebar-v2-shell"
    :class="{ 'sidebar-v2-shell--resizing': isResizing }"
    :style="{ width: sidebarWidth + 'px' }"
  >
    <!-- Panel content area -->
    <div class="sidebar-v2-shell-panel">
      <div class="sidebar-v2-shell-panel-header">
        <span class="sidebar-v2-shell-panel-title">{{ activePanelConfig.label }}</span>
      </div>
      <div class="sidebar-v2-shell-panel-body">
        <PanelProperties
          v-if="activePanel === 'properties'"
          :resource="resource"
          :disabled="disabled"
          @update:model-value="emit('update:modelValue', $event)"
        />
        <PanelAffectedProducts
          v-else-if="activePanel === 'affectedProducts'"
          :resource="resource"
          class="p-[4px_12px]"
        />
        <PanelFileDetails
          v-else-if="activePanel === 'fileDetails'"
          :resource="resource"
          :resource-id="resourceId"
          :update-api="updateApi"
          @refresh="emit('refresh', $event)"
          class="p-[4px_12px]"
        />
      </div>
    </div>

    <!-- Icon strip -->
    <div class="sidebar-v2-shell-icons">
      <MTooltip v-for="panel in panels" :key="panel.id" placement="left">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="sidebar-v2-shell-icon-btn"
            :class="{ active: activePanel === panel.id }"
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
import PanelAffectedProducts from './panel-affected-products.vue'
import PanelFileDetails from './panel-file-details.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'

defineOptions({ name: 'PatchSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 380 },
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'panel-change', 'refresh'])

const { t, tc } = useI18n()

const panels = computed(() => [
  // `lucide-*` to match the reference's own icon set, as ticket's rail does.
  // Affected Products stays on FA `layer-group`: the reference uses lucide
  // `layers`, which is not in assets/icons/custom.js, and this is the nearest
  // stacked-sheets glyph available.
  {
    id: 'properties',
    icon: 'lucide-file-text',
    label: t('module_properties', { module: tc('patch') }),
  },
  { id: 'affectedProducts', icon: 'layers', label: tc('affected_products') },
  { id: 'fileDetails', icon: 'files', label: t('file_details') },
])

const activePanelConfig = computed(
  () => panels.value.find((p) => p.id === props.activePanel) || panels.value[0]
)
</script>
