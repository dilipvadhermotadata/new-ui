<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="state.unassignedValue"
    :searchable="searchable"
    :immediate-search="immediateSearch"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { computed, watch, reactive, onMounted, useAttrs } from 'vue'
import UniqBy from 'lodash/uniqBy'
import { useI18n } from '@/composables/useI18n'
import { getCompaniesApi } from '@/modules/organization/company-api'
import { useCompanyComputed, useCompanyMethods } from '@/state/company'

defineOptions({
  name: 'CompanyPicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, Array],
    default: undefined,
  },
  options: {
    type: Array,
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  immediateSearch: {
    type: Boolean,
    default: true,
  },
  validateArchivedValue: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Data / Reactive State
const state = reactive({
  unassignedValue: 0,
  archivedOptions: [],
  selectedEventName: 'companySelected',
})

const { t } = useI18n()
const attrs = useAttrs()
const { companiesOptions, isCompaniesLoaded } = useCompanyComputed()
const { fetchCompany } = useCompanyMethods()

// Computed
const options = computed(() => {
  // Vue 2: CompanyPicker used `extends _base-dropdown-picker`. The base component's innerOptions
  // computed read `this.$attrs.options || this.options`, so any `:options` passed by a parent
  // was picked up from $attrs first — external options automatically won without extra code.
  //
  // Vue 3: CompanyPicker now wraps FlotoDropdownPicker via composition (no extends). The template
  // does `v-bind="$attrs"` followed by `:options="options"`. In Vue 3, the last binding wins, so
  // the explicit `:options` always overrides whatever was in $attrs — external options were silently
  // ignored. Declaring `options` as a prop (removing it from $attrs) and returning it here
  // replicates the Vue 2 priority: caller-supplied options first, store-computed fallback second.
  if (props.options) {
    return props.options
  }
  // Normalize to Vue 2 shape: ensure key/text exist
  const normalized = (companiesOptions.value || []).map((o) => ({
    ...o,
    key: o.key ?? o.id,
    text: o.text ?? o.displayName ?? o.name,
  }))

  const filteredOptions = normalized.filter((c) => !c.archived)

  const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]

  const selectedOptions = v.length
    ? normalized.filter((o) => v.includes(o.key)).map((o) => ({ ...o, disabled: true }))
    : []

  let avialableOptions = [...filteredOptions]

  if (selectedOptions.length) {
    const availableIds = new Set(filteredOptions.map((f) => f.key))
    const missingSelected = selectedOptions.filter((o) => !availableIds.has(o.key))
    avialableOptions = avialableOptions.concat(missingSelected)
  }

  return UniqBy([...avialableOptions, ...state.archivedOptions], 'key')
})

const fetchMissingItems = (missingItems) => {
  getCompaniesApi({ ids: missingItems }, undefined, undefined, { archived: true }).then((data) => {
    const items = data.items || []
    // Reassigning on an empty result re-fires the options watcher for the same
    // unresolvable id → endless /company/search loop.
    if (!items.length) return
    state.archivedOptions = Object.freeze(
      items.map((c) => ({
        key: c.id,
        text: c.archived ? t('name_archived', { name: c.displayName }) : c.displayName,
        disabled: true,
        archived: true,
      }))
    )
  })
}

// Watcher for options
watch(
  options,
  (newValue) => {
    // Gate on the store having loaded, not on newValue.length: when the record's
    // company was the only one and got deleted, the list is legitimately empty.
    if (props.modelValue && isCompaniesLoaded.value) {
      const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      // useAttrs (not getCurrentInstance().vnode.props): this watcher re-fires ASYNC after
      // companies load, when getCurrentInstance() returns null → additional-options was
      // never read → the "any" (-1) sentinel looked like a missing company → endless
      // archived /company/search fetch. useAttrs() stays valid in async callbacks.
      const attrOptions = attrs['additional-options'] || []

      const avialableOptions = attrOptions.length ? attrOptions.concat(newValue) : newValue
      const allAvailableServiceIds = avialableOptions.map((u) => u.key)

      const missingItems = v.filter((id) => !allAvailableServiceIds.includes(id))

      if (missingItems.length) {
        if (props.validateArchivedValue && !attrOptions?.multiple) {
          emit('update:modelValue', state.unassignedValue)
        } else {
          fetchMissingItems(missingItems)
        }
      }
    }
  },
  { immediate: true }
)

// On mounted lifecycle
onMounted(() => {
  if (!isCompaniesLoaded.value) {
    fetchCompany()
  }
})
</script>
