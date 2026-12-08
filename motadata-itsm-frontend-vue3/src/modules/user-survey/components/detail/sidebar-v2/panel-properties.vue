<template>
  <!-- .pages-inner-right-slide-panel strips the borders off the field pickers
       so they read as inline values (side-bar.less), as on the legacy sidebar. -->
  <FlotoScrollView class="sidebar-v2-panel-scroll pages-inner-right-slide-panel" suppress-x>
    <div class="sidebar-v2-panel-search-row flex items-center gap-2">
      <MInput
        v-model="searchQuery"
        :placeholder="`${t('search_fields')}...`"
        class="min-w-0 flex-1"
        allow-clear
      >
        <template #prefix>
          <MIcon name="lucide-search" size="md" class="sidebar-v2-panel-search-icon" />
        </template>
      </MInput>
      <FieldFilterDropdown
        :options="fieldFilterOptions"
        :model-value="fieldFilter"
        @change="handleFieldFilterChange"
      />
    </div>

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
          <span class="sidebar-v2-panel-card-title min-w-0 flex-1">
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
          :component="fieldComponent(key)"
          :component-props="fieldProps(key)"
          pinned
          @toggle-pin="togglePin(key)"
        />
      </MCollapsePanel>

      <MCollapsePanel
        v-for="section in visibleSections"
        :key="section.key"
        :stable-key="section.key"
      >
        <template #header>
          <span class="sidebar-v2-panel-card-title min-w-0 flex-1">
            <MIcon :name="section.icon" size="md" class="sidebar-v2-panel-card-icon" />
            {{ section.label }}
          </span>
        </template>

        <template v-if="section.key === 'key'">
          <PinnableFieldRow
            v-for="key in keyFieldKeys"
            :key="key"
            variant="compact"
            :label="fieldLabel(key)"
            :component="fieldComponent(key)"
            :component-props="fieldProps(key)"
            @toggle-pin="togglePin(key)"
          />
          <template v-if="fieldsExpanded">
            <PinnableFieldRow
              v-for="key in moreFieldKeys"
              :key="key"
              variant="compact"
              :label="fieldLabel(key)"
              :component="fieldComponent(key)"
              :component-props="fieldProps(key)"
              @toggle-pin="togglePin(key)"
            />
          </template>
          <ViewMoreToggle
            v-if="moreFieldKeys.length"
            :expanded="fieldsExpanded"
            @toggle="showMore = !showMore"
          />
        </template>

        <template v-else>
          <PinnableFieldRow
            v-for="key in systemFieldKeys"
            :key="key"
            variant="compact"
            :label="fieldLabel(key)"
            :component="fieldComponent(key)"
            :component-props="fieldProps(key)"
            @toggle-pin="togglePin(key)"
          />
        </template>
      </MCollapsePanel>
    </MCollapse>

    <PanelLayoutFooter
      :order="sectionOrder"
      :sections="SECTIONS"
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
import { useUserSurveyFields } from '@/modules/user-survey/composables/useUserSurveyFields'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import PanelLayoutFooter from '@/components/sidebar-v2/panel-layout-footer.vue'
import ViewMoreToggle from '@/components/sidebar-v2/view-more-toggle.vue'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'
import { fieldFilterOptions as buildFieldFilterOptions } from '@/composables/useFieldFilter'

defineOptions({ name: 'UserSurveyPanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value'])

const { t, tc } = useI18n()

const searchQuery = ref('')
const fieldFilter = ref('all')
const showMore = ref(false)
const openSections = ref(['pinned', 'key', 'system'])

const fieldFilterOptions = computed(() => buildFieldFilterOptions(t))

// MDropdown emits the whole option, not its key.
function handleFieldFilterChange(option) {
  fieldFilter.value = option?.key || 'all'
}

// A live search/filter has to reach fields behind "View more" too.
const fieldsExpanded = computed(
  () => showMore.value || !!searchQuery.value || fieldFilter.value !== 'all'
)

const { isPinned, togglePin } = usePinnedFields(props.moduleName)

// Surveys have no form-builder fields, so nothing is ever marked required.
const { pinnedFieldKeys, unpinnedFieldKeysBySection, fieldLabel, fieldComponent, fieldProps } =
  useUserSurveyFields(props, { emit, searchQuery, fieldFilter, isPinned })

const keyFieldKeys = computed(() => unpinnedFieldKeysBySection.value.key)
const moreFieldKeys = computed(() => unpinnedFieldKeysBySection.value.more)
const systemFieldKeys = computed(() => unpinnedFieldKeysBySection.value.system)

// `view` must match the backend DetailViewSectionType set for user_survey.
const SECTIONS = computed(() => [
  { key: 'key', view: 'key_information', icon: 'lucide-file-text', label: t('key_information') },
  {
    key: 'system',
    view: 'system_information',
    icon: 'info-circle',
    label: t('system_information'),
  },
])

const {
  order: sectionOrder,
  setOrder: setSectionOrder,
  orderIndex,
} = useCustomizableLayout(props.moduleName, SECTIONS.value)

const sectionHasContent = {
  key: () => keyFieldKeys.value.length || moreFieldKeys.value.length,
  system: () => systemFieldKeys.value.length,
}
const visibleSections = computed(() =>
  SECTIONS.value
    .filter((s) => sectionHasContent[s.key]())
    .sort((a, b) => orderIndex(a.key) - orderIndex(b.key))
)

const PANEL_HINTS = computed(() => [
  { icon: 'lucide-pin', term: t('pin'), text: t('pin_hint') },
  { icon: 'lucide-search', term: t('search'), text: t('search_field_hint') },
  { icon: 'lucide-filter', term: tc('filter'), text: t('filter_field_hint') },
])
</script>
