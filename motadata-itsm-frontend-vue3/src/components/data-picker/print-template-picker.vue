<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :mandatory="mandatory"
    :unassigned-value="unassignedValue"
    :overlay-class-name="overlayClassName"
    :model-value="resolvedValue"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  >
    <template v-if="grouped" #menu-item="{ item, selectItem }">
      <h6 v-if="item.isGroupHeader" class="print-template-group-header py-0 my-0">
        {{ item.headerLabel }}
      </h6>
      <div
        v-else
        class="dropdown-item flex items-center justify-between"
        @click.stop="selectItem(item)"
      >
        <span class="mx-1 text-ellipsis block">
          <MTooltip placement="topLeft">
            <template #trigger>
              {{ item.text }}
            </template>
            {{ item.text }}
          </MTooltip>
        </span>
        <MIcon v-if="resolvedValue === item.key" name="check" class="text-primary" />
      </div>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import IsEqual from 'lodash/isEqual'
import { getPrintTemplatesApi } from '@/modules/print-template/print-template-api'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

defineOptions({ name: 'PrintTemplatePicker', inheritAttrs: false })

const props = defineProps({
  modelValue: [String, Number],
  searchable: { type: Boolean, default: true },
  mandatory: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  onlyEnabledTemplatesAllowed: { type: Boolean, default: false },
  overlayClassName: {
    type: String,
    default: 'picker-overlay wide-picker-overlay',
  },
  serviceCatalogId: { type: Number, default: undefined },
  assetTypeId: { type: Number, default: undefined },
  ciTypeId: { type: Number, default: undefined },
  additionalFilters: { type: Object, default: undefined },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change', 'templates-loaded'])

const { tc } = useI18n()

const unassignedValue = null
const templates = ref([])

const isServiceRequestTemplate = (template) => template.refModel === constants.SERVICE_CATALOG

// Request templates come from two sources — the module itself (refModel "request")
// and the linked service catalog (refModel "service_catalog") — and both are
// commonly named "Standard", so they need headers. Keyed off the loaded data
// rather than a prop so it holds wherever the picker is mounted.
const grouped = computed(
  () =>
    props.moduleName === constants.REQUEST &&
    templates.value.some(isServiceRequestTemplate) &&
    templates.value.some((template) => !isServiceRequestTemplate(template))
)

const options = computed(() => {
  if (!grouped.value) {
    return templates.value
  }
  const sections = [
    { key: '__group_incident', label: tc('incident'), items: [] },
    { key: '__group_service_request', label: tc('service_request'), items: [] },
  ]
  templates.value.forEach((template) => {
    sections[isServiceRequestTemplate(template) ? 1 : 0].items.push(template)
  })
  return sections
    .filter((section) => section.items.length)
    .flatMap((section) => [
      {
        key: section.key,
        isGroupHeader: true,
        headerLabel: section.label,
        // The base picker filters options on `text` with a substring match.
        // Holding the section's own template names here — and not the section
        // title — makes a header survive search exactly when one of its
        // templates does, while the title itself is never matchable. Joined on
        // a newline so a query can never straddle two names and match a header
        // whose templates were all filtered out.
        text: section.items.map((template) => template.text).join('\n') || ' ',
      },
      ...section.items,
    ])
})

const primaryTemplate = computed(() => templates.value.find((t) => t.primary))

// A template deleted after selection leaves a dangling id: the backend still prints with
// the default template, so show that instead of a blank field. `setDefaultValue` emits it
// too, so the value the form saves matches the one it shows.
const resolvedValue = computed(() =>
  props.modelValue == null || templates.value.some((t) => t.key === props.modelValue)
    ? props.modelValue
    : primaryTemplate.value?.key
)

const loadTemplates = async () => {
  let failed = false
  const baseFilter = {
    enabled: true,
    ...props.additionalFilters,
  }

  // CMDB scopes templates by CI type exactly as asset modules scope by asset type.
  const contextFilter = props.serviceCatalogId
    ? { serviceCatalogId: props.serviceCatalogId }
    : props.assetTypeId || props.ciTypeId
      ? { assetCiTypeId: props.assetTypeId || props.ciTypeId }
      : {}

  try {
    const { items } = await getPrintTemplatesApi(
      props.moduleName,
      baseFilter,
      {},
      undefined,
      undefined,
      undefined,
      contextFilter
    )

    let options = items.map((t) => ({
      ...t,
      text: t.text || t.name,
      key: t.id,
    }))

    templates.value = props.onlyEnabledTemplatesAllowed ? options.filter((f) => f.enabled) : options
  } catch (err) {
    // The api client already toasts the failure; flag it so consumers don't
    // mistake it for "this module has no templates configured".
    console.error('Failed to load print templates:', err)
    templates.value = []
    failed = true
  }
  emit('templates-loaded', templates.value, { failed })
}

const setDefaultValue = () => {
  const nextValue =
    props.mandatory && !props.modelValue ? primaryTemplate.value?.key : resolvedValue.value
  if (nextValue !== undefined && nextValue !== props.modelValue) {
    emit('update:modelValue', nextValue)
    emit('change', nextValue)
  }
}

// Sole entry point for the default/repair pass — `loadTemplates` doesn't call it, since
// filling `templates` recomputes `options` and lands here anyway (calling both emitted twice).
watch(
  options,
  (newVal, oldVal) => {
    if (!IsEqual(newVal, oldVal)) {
      setDefaultValue()
    }
  },
  { immediate: true }
)

onMounted(() => {
  loadTemplates()
})
</script>

<!-- Not scoped: the menu renders inside the teleported dropdown overlay. The
     :has() selector styles the whole row so the header fills it edge to edge. -->
<style lang="less">
.ant-dropdown-menu-item:has(.print-template-group-header) {
  // Beats the !important on .ant-dropdown-menu-item-selected in dropdown.less,
  // which the base picker applies to whichever row is keyboard-focused.
  background-color: var(--dropdown-background) !important;
  cursor: default !important;
  // Headers are labels, not options — no hover, no click.
  pointer-events: none;

  .print-template-group-header {
    // Undo the muted colour the disabled-item class applies.
    color: var(--page-text-color) !important;
  }
}
</style>
