<template>
  <!-- Tinted field card, as the reference draws each property group and each
       hardware component: a 4-up label/value grid with edit/delete revealed on
       hover in the top-right corner. -->
  <div
    v-if="hasVisibleFields"
    class="single-property-component-item w-full"
    :class="{ 'group relative p-5 bg-[var(--detail-surface)] rounded-[10px]': !flat }"
  >
    <div
      v-if="!flat"
      v-show="!disabled"
      class="property-action-btns absolute top-3 right-3 z-10 flex gap-2 items-center"
    >
      <MTooltip :class="{ invisible: !canEdit && !disabled }">
        <template v-slot:trigger>
          <!-- The button's own small size: it sits inside the card's top padding
               beside the last column, where the default height reaches the row. -->
          <MButton
            variant="transparent"
            shape="circle"
            size="small"
            :shadow="false"
            class="group"
            :aria-label="t('edit')"
            @click="emit('edit', item)"
          >
            <MIcon
              :id="`edit-${__tc(item.type)}-property-${item.id}`"
              name="lucide-square-pen"
              size="md"
              class="text-primary-on-hover"
            />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <FlotoDeleteBtn
        v-if="canDelete"
        :id="`delete-${__tc(item.type)}-property-${item.id}`"
        only-icon
        size="md"
        class="property-action-btn"
        :class="{ invisible: !canDelete && !disabled }"
        :message="t('confirm_delete_item', { item: __tc(type) })"
        @confirm="emit('remove', item)"
      />
    </div>
    <div
      class="property-field-grid grid gap-x-6 gap-y-5"
      :class="{ 'pr-8': !flat }"
      :style="{ '--pc-cols': columns }"
    >
      <div v-for="field in visibleFields" :key="field.key" class="property-field min-w-0">
        <div
          class="property-field-label *:truncate mb-1 text-sm text-detail-secondary"
          :title="field.name"
        >
          <MarkedContent :text="highlightQuery" :content="String(field.name ?? '')" />
        </div>
        <div class="property-field-value text-body font-500 text-detail break-words">
          <ProductPicker
            v-if="field.inputType === 'product'"
            :model-value="item[field.paramName]"
            placeholder="---"
            as-input
            text-only
            disabled
          />
          <VendorPicker
            v-if="field.inputType === 'vendor'"
            :model-value="item[field.paramName]"
            placeholder="---"
            as-input
            text-only
            disabled
          />
          <ManufacturerPicker
            v-else-if="field.inputType === 'manufacturer'"
            :key="item[field.paramName]"
            :model-value="item[field.paramName]"
            placeholder="---"
            as-input
            text-only
            disabled
          />
          <SoftwareLicenseTypePicker
            v-else-if="field.inputType === 'softwareLicenseType'"
            :model-value="item[field.paramName]"
            placeholder="---"
            as-input
            text-only
            disabled
          />
          <AssetPickerDrawer
            v-else-if="field.inputType === 'hardwareAssetPicker' || field.inputType === 'ciPicker'"
            :model-value="item[field.paramName]"
            :module-name="moduleName"
            clickable
            disabled
            show-only-name
            placeholder="---"
          />
          <template v-else-if="field.inputType === 'dateTime'">
            <MarkedContent
              :text="highlightQuery"
              :content="item[field.paramName] ? formatDateTime(item[field.paramName]) : '---'"
            />
          </template>
          <template v-else-if="item[field.currency]">
            <div :title="formatCurrency(getValue(field), item[field.currency], 'code')">
              <MarkedContent
                :text="highlightQuery"
                :content="
                  String(formatCurrency(getValue(field), item[field.currency], 'code') ?? '')
                "
              />
            </div>
          </template>
          <template v-else>
            <!-- MarkedContent is a block; flex keeps the free-size note on the same line. -->
            <div
              class="flex flex-wrap items-baseline gap-x-1"
              :title="item[field.paramName] ? getValue(field) : ''"
            >
              <MarkedContent :text="highlightQuery" :content="String(getValue(field) ?? '')" />
              <span v-if="freeSizeOf(field)" class="property-field-free text-success">
                {{ t('free_size', { size: freeSizeOf(field) }) }}
              </span>
            </div>
          </template>
        </div>
      </div>
      <!-- Custom fields follow the system ones in the same grid. -->
      <div v-for="f in visibleCustomFields" :key="f.key" class="property-field min-w-0">
        <div
          class="property-field-label *:truncate mb-1 text-sm text-detail-secondary"
          :title="f.title"
        >
          <MarkedContent :text="highlightQuery" :content="String(f.title ?? '')" />
        </div>
        <div class="property-field-value text-body font-500 text-detail break-words">
          <!-- only for attachment  -->
          <template v-if="f.inputType === 'upload'">
            <FlotoAttachment
              v-if="((item.fieldValueDetails || {})[f.id] || []).length"
              :key="((item.fieldValueDetails || {})[f.id] || []).length"
              disabled
              :model-value="(item.fieldValueDetails || {})[f.id]"
            />
            <span v-else>---</span>
          </template>
          <template
            v-else-if="
              ['dropdown', 'dependent', 'multiSelectDropdown'].indexOf(f.inputType) >= 0 &&
              f.fieldResolutionType === 'system_field'
            "
          >
            <CustomAsSystemPicker
              text-only
              disabled
              :as-tag="f.inputType === 'multiSelectDropdown'"
              :multiple="f.inputType === 'multiSelectDropdown'"
              :as-input="false"
              :model-value="(item.fieldValueDetails || {})[f.id]"
              :module-name="f.moduleName"
              placeholder="---"
              :field-reference-type="f.fieldReferenceType"
            />
          </template>
          <template v-else>
            <MarkedContent :text="highlightQuery" :content="String(getCustomFieldValue(f) ?? '')" />
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { computed, inject, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ProductPicker from '@components/data-picker/product-picker.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import ManufacturerPicker from '@components/data-picker/manufacturer-picker.vue'
import SoftwareLicenseTypePicker from '@components/data-picker/software-license-type-picker.vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'
import { convertValueForDescription } from '@utils/value'
import { flattenRecursive } from '@data/recursive'
import CustomAsSystemPicker from '@/modules/form/components/fields/custom-as-system.vue'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { formatDateTime } from '@/utils/date'
import bytes from '@/filters/bytes'
import { FIELD_SEARCH_KEY, FIELD_HIGHLIGHT_KEY } from './field-search-key'
import MarkedContent from '@/modules/admin/components/marked-content.vue'
import {
  osArchitectureOptions,
  pcSystemTypeOptions,
  deviceStatusOptions,
  driveTypeOptions,
  pointingTypeOptions,
  connectionStatusOptions,
  activationStatusOptions,
  userAccountTypeOptions,
  memoryTypeOptions,
  booleanOptions,
  mobileDeviceTypeOptions,
  usbComponentStatusOptions,
} from '@/modules/asset/helpers/option-map'
// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/modules/asset/components/propery-component-list/property-component-list-item.vue
// Changes: Converted to Composition API, updated i18n usage, preserved all business logic
// Verified: All display functionality and formatting preserved

defineOptions({
  name: 'PropertyComponentListItem',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  type: { type: String, required: true },
  fieldDetails: { type: Object, required: true },
  customFields: {
    type: Array,
    default() {
      return []
    },
  },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  colSize: {
    type: Number,
    default() {
      return 3
    },
  },
  disabled: { type: Boolean, default: false },
  // Bare field grid: the caller's card supplies the chrome and the edit action.
  flat: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['edit', 'remove', 'update'])

// Composables
const { t, tc, __tc } = useI18n()
const propertyComponentContext = inject('propertyComponentContext', {
  osArchitectureOptions: osArchitectureOptions(),
  pcSystemTypeOptions: pcSystemTypeOptions(),
  deviceStatusOptions: deviceStatusOptions(),
  driveTypeOptions: driveTypeOptions(),
  pointingTypeOptions: pointingTypeOptions(),
  connectionStatusOptions: connectionStatusOptions(),
  activationStatusOptions: activationStatusOptions(),
  userAccountTypeOptions: userAccountTypeOptions(),
  memoryTypeOptions: memoryTypeOptions(),
  booleanOptions: booleanOptions(),
  mobileDeviceTypeOptions: mobileDeviceTypeOptions(),
  usbComponentStatusOptions: usbComponentStatusOptions(),
})
const { formatCurrency } = useCurrencyFormatter()

const fieldSearch = inject(FIELD_SEARCH_KEY, ref(''))
// Hardware's find-in-page: highlights rather than narrows, so it is a separate key.
const highlightQuery = inject(FIELD_HIGHLIGHT_KEY, ref(''))
const matches = (label) =>
  !fieldSearch.value ||
  String(label || '')
    .toLowerCase()
    .includes(fieldSearch.value.toLowerCase())
const visibleFields = computed(() =>
  (props.fieldDetails.fields || []).filter((f) => matches(f.name))
)
const visibleCustomFields = computed(() => props.customFields.filter((f) => matches(f.title)))
// A card with nothing matching the search drops out entirely; the parent section
// hides itself once every card in it is gone (see `.pt-section` / `.hw-section`).
const hasVisibleFields = computed(
  () => !fieldSearch.value || visibleFields.value.length > 0 || visibleCustomFields.value.length > 0
)

const columns = computed(() => Math.max(1, Math.round(12 / props.colSize)))

// Methods
const getValue = (field) => {
  if (field.inputType === 'number') {
    return props.item[field.paramName]
      ? `${props.item[field.paramName]} ${field.unit ? tc(field.unit) : ''}`
      : '---'
  }
  if (field.inputType === 'dropdown') {
    return props.item[field.paramName] && field.contextOptionKey
      ? (
          propertyComponentContext[field.contextOptionKey].find(
            (i) => i.key === props.item[field.paramName]
          ) || {}
        ).text
      : '---'
  }
  // if (field.inputType === 'dropdown') {
  //   return props.item[field.paramName]
  //     ? tc(`asset_enum.${props.item[field.paramName]}`)
  //     : '---'
  // }
  const value = convertValueForDescription(field.inputType, props.item[field.paramName], field)
  if (value) {
    return value
  }
  return '---'
}

// Discovery reports free space as the sum across the logical disks.
const freeSizeOf = (field) => {
  if (!field.freeParamName || !(Number(props.item[field.paramName]) > 0)) return ''
  const free = props.item[field.freeParamName]
  return free === null || free === undefined ? '' : bytes(Number(free), 'gb')
}

const getCustomFieldValue = (field) => {
  if (field.inputType === 'dependent') {
    return getDependentFieldValue(field)
  }
  const value = convertValueForDescription(
    field.inputType,
    field.inputType === 'label'
      ? field.defaultValue
      : (props.item.fieldValueDetails || {})[field.id],
    field
  )
  if (value) {
    return value
  }
  return '---'
}

const getDependentFieldValue = (field) => {
  const flattenedTree = flattenRecursive(field.tree)
  return (
    (flattenedTree.find((o) => o.id === (props.item.fieldValueDetails || {})[field.id]) || {})
      .name || '---'
  )
}
</script>

<style lang="less" scoped>
/* Hover reveal stays in CSS: the UI kit's un-layered .opacity-0 beats layered group-hover. */
.property-action-btns {
  opacity: 0;
  transition: opacity 0.15s;
}
.single-property-component-item:hover .property-action-btns {
  opacity: 1;
}

.single-property-component-item + .single-property-component-item {
  margin-top: 16px;
}

/* CSS var drives the column count, so the grid stays in `<style>`. */
.property-field-grid {
  grid-template-columns: repeat(var(--pc-cols, 4), minmax(0, 1fr));
}
</style>
