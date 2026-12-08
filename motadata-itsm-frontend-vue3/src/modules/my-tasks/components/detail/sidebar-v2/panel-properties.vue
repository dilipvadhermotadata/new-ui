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
      <!-- MCollapse's rotate never reaches the lucide glyph; swap it instead. -->
      <template #expandIcon="{ isActive }">
        <MIcon :name="isActive ? 'lucide-chevron-down' : 'lucide-chevron-right'" size="md" />
      </template>
      <MCollapsePanel
        v-if="pinnedFieldKeys.length || activePinnedCustomKeys.length"
        key="pinned"
        stable-key="pinned"
      >
        <template #header>
          <span class="sidebar-v2-panel-card-title">
            <MIcon name="lucide-pin" size="md" class="sidebar-v2-panel-card-icon" />
            {{ t('pinned_fields') }}
            <span class="rounded bg-neutral-lightest px-1.5 text-caption">
              <span class="text-neutral-regular">
                {{ pinnedFieldKeys.length + activePinnedCustomKeys.length }}
              </span>
            </span>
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
        <CustomFieldPinProvider
          v-if="activePinnedCustomKeys.length"
          mode="pinned"
          :is-pinned="isPinned"
          :toggle-pin="togglePin"
        >
          <FieldValuePreviewProvider>
            <div class="sidebar-form-fields sidebar-form-fields--flat">
              <AdditionalInfo
                layout="horizontal"
                module-name="task"
                :resource="resource"
                disabled
                :is-form-rules-available="formRulesContext.hasTicketFormRules"
                :search-query="searchQuery"
              />
            </div>
          </FieldValuePreviewProvider>
        </CustomFieldPinProvider>
      </MCollapsePanel>

      <MCollapsePanel v-if="unpinnedFieldKeys.length" key="key" stable-key="key">
        <template #header>
          <span class="sidebar-v2-panel-card-title">
            <MIcon name="lucide-file-text" size="md" class="sidebar-v2-panel-card-icon" />
            {{ t('key_information') }}
          </span>
        </template>

        <PinnableFieldRow
          v-for="key in unpinnedFieldKeys"
          :key="key"
          variant="compact"
          :label="fieldLabel(key)"
          :component="fieldComponent(key)"
          :component-props="fieldProps(key)"
          @toggle-pin="togglePin(key)"
        />
      </MCollapsePanel>

      <!-- Custom fields, read-only here as on ticket; the maximize icon opens
           the full form to edit them. -->
      <MCollapsePanel v-if="hasCustomFields" key="additional" stable-key="additional">
        <template #header>
          <span
            class="sidebar-v2-panel-card-title flex min-w-0 flex-1 items-center justify-between"
          >
            <span class="flex min-w-0 items-center gap-2">
              <MIcon name="lucide-tag" size="md" class="sidebar-v2-panel-card-icon" />
              {{ customFieldsLabel }}
            </span>
            <MTooltip v-if="!formRulesContext.hasTicketFormRules" placement="top">
              <template #trigger>
                <FlotoAnchorLink
                  class="inline-flex shrink-0 text-neutral-regular text-primary-on-hover"
                  :aria-label="t('open_full_form')"
                  @click.stop="openCustomFieldsModal"
                  @keydown.stop
                >
                  <MIcon name="lucide-maximize2" size="sm" />
                </FlotoAnchorLink>
              </template>
              {{ t('open_full_form') }}
            </MTooltip>
          </span>
        </template>

        <CustomFieldPinProvider mode="unpinned" :is-pinned="isPinned" :toggle-pin="togglePin">
          <FieldValuePreviewProvider>
            <div class="sidebar-form-fields sidebar-form-fields--flat">
              <AdditionalInfo
                layout="horizontal"
                module-name="task"
                :resource="resource"
                disabled
                :is-form-rules-available="formRulesContext.hasTicketFormRules"
                :search-query="searchQuery"
              />
            </div>
          </FieldValuePreviewProvider>
        </CustomFieldPinProvider>
      </MCollapsePanel>
    </MCollapse>

    <FieldsFormModal
      :open="customFieldsModalOpen"
      :title="customFieldsLabel"
      :search="customFieldsSearch"
      :updating="!!additionalInfoRef?.updating"
      :visible-count="additionalInfoRef?.visibleFieldCount ?? 0"
      :total-count="additionalInfoRef?.totalFieldCount ?? 0"
      @update:open="customFieldsModalOpen = $event"
      @update:search="customFieldsSearch = $event"
      @submit="additionalInfoRef?.submit()"
    >
      <AdditionalInfo
        v-if="customFieldsModalOpen"
        ref="additionalInfoRef"
        module-name="task"
        :resource="resource"
        :disabled="disabled"
        :search-query="customFieldsSearch"
        :is-form-rules-available="formRulesContext.hasTicketFormRules"
        :update-fn="submitCustomFields"
      />
    </FieldsFormModal>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import Pick from 'lodash/pick'
import IsEqual from 'lodash/isEqual'
import { useI18n } from '@/composables/useI18n'
import { useMyTaskFields } from '@/modules/my-tasks/composables/useMyTaskFields'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import { usePinnedFields } from '@/composables/usePinnedFields'
import constants from '@/constants'
import AdditionalInfo from '@/components/additional-information/additional-info.vue'
import FieldValuePreviewProvider from '@/components/field-value-preview-provider.vue'
import CustomFieldPinProvider from '@/components/sidebar-v2/custom-field-pin-provider.vue'
import { sidebarCustomFieldSplit } from '@data/form'
import FieldsFormModal from '@/components/sidebar-v2/fields-form-modal.vue'
import { useFormComputed } from '@/state/form/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'

defineOptions({ name: 'MyTaskPanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  allowedSystemFields: { type: Array, default: () => [] },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const searchQuery = ref('')
const openSections = ref(['pinned', 'key'])
const customFieldsLabel = t('module_information', { module: tc('task') })

const { fieldKeys, fieldLabel, fieldComponent, fieldProps } = useMyTaskFields(props, {
  emit,
  searchQuery,
})

const { isPinned, togglePin, pinnedCustomFieldKeys } = usePinnedFields(constants.TASK)
const pinnedFieldKeys = computed(() => fieldKeys.value.filter(isPinned))
const unpinnedFieldKeys = computed(() => fieldKeys.value.filter((key) => !isPinned(key)))

const formRulesContext = inject('formRulesContext', { hasTicketFormRules: false })

const additionalInfoRef = ref(null)
const customFieldsModalOpen = ref(false)
const customFieldsSearch = ref('')

function openCustomFieldsModal() {
  customFieldsSearch.value = ''
  customFieldsModalOpen.value = true
}

async function submitCustomFields(data) {
  await handleUpdateCustomFields(data)
  customFieldsModalOpen.value = false
}
const formComputed = useFormComputed()
const { isPortalLogin, user } = useAuthComputed()

// Not AdditionalInfo's own hasFields: that only exists once it mounts, and
// mounting it sits behind this v-if.
const taskCustomFields = computed(() => {
  const fields = formComputed.taskFields({ exclude: ['system', 'api'] }) || []
  if (!isPortalLogin.value) return fields
  return getFieldByRequesterAccess(
    fields.filter((f) => f.useOnPortal),
    user.value
  )
})
// Search-aware: the card drops when nothing unpinned matches, the Pinned card
// shows only pinned keys this form has that match.
const customFieldSplit = computed(() =>
  sidebarCustomFieldSplit(taskCustomFields.value, {
    searchQuery: searchQuery.value,
    pinnedKeys: pinnedCustomFieldKeys.value,
    isPinned,
  })
)
const hasCustomFields = computed(() => customFieldSplit.value.unpinnedCount > 0)
const activePinnedCustomKeys = computed(() => customFieldSplit.value.pinnedKeys)

// Send only the changed keys, plus the full fieldValueDetails the API expects.
function handleUpdateCustomFields(data) {
  const current = props.resource.fieldValueDetails || {}
  const diff = Object.keys(data).filter((k) => !IsEqual(current[k], data[k]))
  return emit('update:modelValue', {
    ...Pick(data, diff),
    fieldValueDetails: { ...current },
  })
}
</script>
