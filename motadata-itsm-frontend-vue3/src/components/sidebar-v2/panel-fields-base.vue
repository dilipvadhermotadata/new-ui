<template>
  <FlotoScrollView class="sidebar-v2-panel-scroll" suppress-x>
    <MRow :gutter="8" align="middle" class="sidebar-v2-panel-search-row">
      <MCol :size="12">
        <MInput v-model="searchQuery" :placeholder="t('search_fields')" allow-clear>
          <template #prefix>
            <MIcon name="lucide-search" size="md" class="sidebar-v2-panel-search-icon" />
          </template>
        </MInput>
      </MCol>
    </MRow>

    <MCollapse
      :active-key="openSections"
      :accordion="false"
      :bordered="false"
      expand-icon-position="end"
      class="sidebar-v2-panel-collapse"
      @change="openSections = $event"
    >
      <MCollapsePanel v-if="pinnedFieldKeys.length" key="pinned" stable-key="pinned">
        <template #header>
          <span class="sidebar-v2-panel-card-title flex min-w-0 flex-1 items-center gap-2">
            <MIcon name="lucide-pin" size="md" class="sidebar-v2-panel-card-icon" />
            {{ t('pinned_fields') }}
            <span class="detail-v2-tab-count !ml-0">{{ pinnedFieldKeys.length }}</span>
          </span>
        </template>

        <PinnableFieldRow
          v-for="key in pinnedFieldKeys"
          :key="key"
          variant="compact"
          :label="fieldLabel(key)"
          :label-tooltip="labelTooltip(key)"
          :component="fieldComponent(key)"
          :component-props="fieldProps(key)"
          pinned
          @toggle-pin="togglePin(key)"
        />
      </MCollapsePanel>

      <!-- Pinning moves a field to the Pinned card; a section with nothing left
           to show (all pinned, or filtered out by search) drops. -->
      <MCollapsePanel
        v-for="section in visibleSections"
        :key="section.key"
        :stable-key="section.key"
      >
        <template #header>
          <span class="sidebar-v2-panel-card-title">
            <MIcon :name="section.icon" size="md" class="sidebar-v2-panel-card-icon" />
            {{ section.label }}
          </span>
        </template>

        <PinnableFieldRow
          v-for="key in unpinnedFieldKeysBySection[section.key]"
          :key="key"
          variant="compact"
          :label="fieldLabel(key)"
          :label-tooltip="labelTooltip(key)"
          :component="fieldComponent(key)"
          :component-props="fieldProps(key)"
          :pinned="isPinned(key)"
          @toggle-pin="togglePin(key)"
        />
      </MCollapsePanel>
    </MCollapse>

    <PanelLayoutFooter
      :order="sectionOrder"
      :sections="sections"
      :hints="PANEL_HINTS"
      :visible-count="visibleSections.length"
      @save="setSectionOrder"
    />
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePinnedFields } from '@/composables/usePinnedFields'
import { useCustomizableLayout } from '@/composables/useCustomizableLayout'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import PanelLayoutFooter from '@/components/sidebar-v2/panel-layout-footer.vue'

defineOptions({ name: 'PanelFieldsBase' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  /** The module's field composable; must return unpinnedFieldKeysBySection keyed like `sections`. */
  useFields: { type: Function, required: true },
  /** `{ key, view, icon, label }` per card; `view` must match the server's section set. */
  sections: { type: Array, required: true },
  /** Module the pins and card order are stored under (vulnerability uses CVE, not its moduleName). */
  prefModuleName: { type: String, required: true },
})

const emit = defineEmits(['update:model-value'])

const { t } = useI18n()
const searchQuery = ref('')
const openSections = ref(['pinned', ...props.sections.map((s) => s.key)])

const { isPinned, togglePin } = usePinnedFields(props.prefModuleName)

const {
  pinnedFieldKeys,
  unpinnedFieldKeysBySection,
  fieldLabel,
  fieldLabelTooltip,
  fieldComponent,
  fieldProps,
} = props.useFields(props, { emit, searchQuery, isPinned })

const labelTooltip = (key) => fieldLabelTooltip?.(key)

const {
  order: sectionOrder,
  setOrder: setSectionOrder,
  orderIndex,
} = useCustomizableLayout(props.prefModuleName, props.sections)

const visibleSections = computed(() =>
  props.sections
    .filter((s) => unpinnedFieldKeysBySection.value[s.key]?.length)
    .sort((a, b) => orderIndex(a.key) - orderIndex(b.key))
)

const PANEL_HINTS = computed(() => [
  { icon: 'lucide-pin', term: t('pin'), text: t('pin_hint') },
  { icon: 'lucide-search', term: t('search'), text: t('search_field_hint') },
])
</script>
