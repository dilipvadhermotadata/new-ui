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
        <MTooltip v-if="activePanel === 'notes' && !disabled" placement="top">
          <template #trigger>
            <MButton
              variant="default"
              shape="circle"
              :shadow="false"
              class="!border-transparent !bg-[var(--primary)]"
              :aria-label="t('add')"
              @click="notesPanelRef?.openCreateForm()"
            >
              <MIcon name="lucide-plus" class="text-inverse" size="md" />
            </MButton>
          </template>
          {{ t('add') }}
        </MTooltip>
      </div>
      <div class="sidebar-v2-shell-panel-body">
        <PanelProperties
          v-if="activePanel === 'properties'"
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          @update:model-value="emit('update:model-value', $event)"
        />
        <!-- Notes live here rather than in the tab strip, as the reference
             places them; same card list asset's sidebar renders. -->
        <PanelNotes
          v-else-if="activePanel === 'notes'"
          ref="notesPanelRef"
          :resource-id="resourceId"
          :module-name="moduleName"
          :disabled="disabled"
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
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import PanelNotes from '@components/notes/panel-notes.vue'
import PanelProperties from './panel-properties.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'

defineOptions({ name: 'ComputerSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 380 },
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value', 'panel-change'])

const notesPanelRef = ref(null)

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()

// Notes were a patch-licensed tab before moving into the rail; same gate here.
const hasPatchLicense = computed(() => (availableModules.value || []).includes(Constants.PATCH))

const panels = computed(() => [
  {
    id: 'properties',
    icon: 'lucide-file-text',
    label: t('module_properties', { module: tc('endpoint') }),
  },
  ...(hasPatchLicense.value
    ? [{ id: 'notes', icon: 'lucide-sticky-note', label: tc('note', 2) }]
    : []),
])

const activePanelConfig = computed(
  () => panels.value.find((p) => p.id === props.activePanel) || panels.value[0]
)
</script>
