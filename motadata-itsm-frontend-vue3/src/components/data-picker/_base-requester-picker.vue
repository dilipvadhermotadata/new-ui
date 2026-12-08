<template>
  <FlotoDropdownPicker
    ref="dropdownRef"
    :model-value="modelValue"
    :search-fn="searchRequesters"
    :disabled="disabled"
    :as-input="asInput"
    :immediate-search="immediateSearch"
    :transform-options-fn="transformRequesters"
    :keep-unassigned="keepUnassigned"
    v-bind="mergedAttrs"
    :size="dropdownSize"
    :multiple="multiple"
    :overlay-style="{ zIndex: 1000 }"
    is-large-data-set
    :search-term-min-length="2"
    :advanced-searchable="advancedSearchable && !isPortalLogin"
    overlay-class-name="picker-overlay wide-picker-overlay"
    @update:model-value="$emit('update:model-value', $event || 0)"
    @selected="handleSelected"
    @search-term="searchTerm = $event"
  >
    <template #trigger="slotData">
      <slot name="trigger" v-bind="slotData"> </slot>
    </template>
    <template #no-data>
      <h5 class="text-center mt-4 font-normal flex justify-center items-center text-neutral-light">
        <MIcon name="search" class="mr-2" />
        {{ tc('type_to_search') }}
      </h5>
    </template>
    <template #menu-item="{ item, selectItem }">
      <div @click.stop="selectItem(item)">
        <FlotoAvatarName
          :avatar="item.avatar"
          :name="item.label"
          :size="size"
          :use-icon="[0, 'any'].indexOf(item.key) >= 0"
          show-tooltip
        />
      </div>
    </template>
    <template #advanced-search="{ selectItem, resetSearchQuery }">
      <UserSelectionDrawer
        ref="userDrawerRef"
        type="requester"
        :multiple="multiple"
        v-bind="mergedAttrs"
        :hidden-options-keys="combinedHiddenOptionsKeys"
        @trigger="(resetSearchQuery(), onAdvancedTrigger())"
        @submit="($event, items) => handleAddSelectedItem($event, items, selectItem)"
      />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue'
import { getRequestersApi, searchUserByEmailApi } from '@modules/users/users-api'
import UserSelectionDrawer from '@/components/item-selection-list/user-selection-drawer.vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import UniqBy from 'lodash/uniqBy'

defineOptions({
  name: 'FlotoRequesterPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: [Number, Array, String], default: undefined },
  disabled: { type: Boolean, default: false },
  asInput: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  immediateSearch: { type: Boolean, default: false }, // Changed to match Vue 2 default
  dropdownSize: { type: String, default: undefined },
  keepUnassigned: { type: Boolean, default: false },
  filters: {
    type: Object,
    default() {
      return {}
    },
  },
  size: {
    type: String,
    default: 'small',
  },
  groupId: { type: Number, default: undefined },
  fullObject: { type: Boolean, default: false },
  advancedSearchable: { type: Boolean, default: true },
})

const emit = defineEmits(['update:model-value', 'selected', 'requesterIdSelected'])

const { t, tc } = useI18n()
const attrs = useAttrs()
const { loggedIn, isPortalLogin, isRtl } = useAuthComputed()

const dropdownRef = ref(null)
const userDrawerRef = ref(null)
const isDirty = ref(false)
const searchTerm = ref('')
const selectedValueOptions = ref([])

const unassignedValue = 0
const selectedEventName = 'requesterIdSelected'

const options = computed(() => {
  return props.keepUnassigned
    ? [
        {
          text: tc('unassigned'),
          key: 0,
          label: tc('unassigned'),
          value: 0,
          id: 0,
          avatar: 'user',
          avatarType: 'icon',
        },
      ]
    : []
})

// Align attribute forwarding with Vue 2 implementation
const mergedAttrs = computed(() => {
  const { class: _, ...rest } = attrs
  return {
    ...rest,
    options: options.value || [],
    ...(props.groupId ? { 'group-id': props.groupId } : {}),
  }
})

// UserSelectionDrawer's own hiddenOptionsKeys prop is also used by callers
// (e.g. asset-form's form-rule-driven getFieldOptions) to hide unrelated
// options. Merge that in with the already-selected ids instead of letting
// whichever binding is bound-mapped last silently win.
const combinedHiddenOptionsKeys = computed(() => {
  const selectedIds =
    props.multiple && props.modelValue
      ? Array.isArray(props.modelValue)
        ? props.modelValue
        : [props.modelValue]
      : []
  const attrHiddenIds = attrs.hiddenOptionsKeys || attrs['hidden-options-keys'] || []
  return UniqBy([...selectedIds, ...attrHiddenIds], (id) => id)
})

const handleAddSelectedItem = (value, items, selectItem) => {
  isDirty.value = false
  if (props.multiple) {
    // Get current selected items - following Vue 2 pattern
    const currentSelectedIds = Array.isArray(props.modelValue)
      ? props.modelValue
      : [props.modelValue]
    const newSelectedIds = items.map((i) => i.id)

    // Merge current and new selections, removing duplicates
    const mergedIds = UniqBy([...currentSelectedIds, ...newSelectedIds], (id) => id).filter(Boolean)

    emit('update:model-value', mergedIds)
    handleSelected(items)
  } else {
    emit('update:model-value', value)
  }
  setTimeout(() => {
    if (!props.multiple && props.modelValue !== value) {
      searchRequesters('', items).then(() => {
        selectItem((items || [])[0])
      })
    }
  }, 200)
}

const handleSelected = (data) => {
  emit('selected', data)
  emit(selectedEventName, data)
}

const onAdvancedTrigger = () => {
  // mark intent and close the dropdown; drawer will open on hide
  if (dropdownRef.value && typeof dropdownRef.value.hide === 'function') {
    dropdownRef.value.hide()
  }
}

const transformRequesters = ({ items }) => {
  return [
    ...(props.keepUnassigned
      ? [
          {
            text: tc('unassigned'),
            key: 0,
            label: tc('unassigned'),
            value: 0,
            id: 0,
            avatar: 'user',
            avatarType: 'icon',
          },
        ]
      : []),
  ].concat(
    items.map((u) => ({
      ...u,
      text: u.text,
      key: u.id,
      label: u.text,
      value: u.id,
      avatar: u.avatar,
      archived: u.archived,
      disabled: u.archived,
      onlyName: u.name,
    }))
  )
}

const searchRequesters = (name, selectedItems = []) => {
  // A whitespace-only term is an empty term the user typed: skip the backend
  // instead of searching for blanks. An actually-empty name still loads normally.
  if (name && !name.trim()) return Promise.resolve()
  let selectedItemNames = selectedItems.map((i) => i.onlyName || i.name || i.text || i.label)
  let excludedName = []
  if (attrs['additional-options']) {
    excludedName = (attrs['additional-options'] || []).map((o) => o.text || o.name || o.label)
  }
  let excludedId = []
  if (attrs['additional-options']) {
    excludedId = (attrs['additional-options'] || []).map((o) => o.key || o.id || o.value)
  }
  selectedItemNames = selectedItemNames.filter((s) => {
    return excludedName.indexOf(s) === -1
  })
  const valueCondition = (
    Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  ).filter((e) => e)
  const idsInSelectedOptions = selectedValueOptions.value.map((i) => i.id)
  const missingIds = valueCondition.filter((id) => idsInSelectedOptions.indexOf(id) === -1)

  if (missingIds.length && !name) {
    let ids = missingIds
    if (excludedId.length) {
      ids = ids.filter((i) => excludedId.indexOf(i) === -1) || []
    }
    if (ids.length) {
      return getRequestersApi(
        !loggedIn.value,
        { ids, archivedAndUnarchived: true, cxoUser: true },
        ids.length || 10,
        0,
        { archived: true, fullObject: props.fullObject },
        // Always batch: one picker per row means one request per row otherwise.
        true
      ).then((data) => {
        selectedValueOptions.value = UniqBy(
          [...selectedValueOptions.value, ...(data.items || [])],
          (i) => i.id
        )
        isDirty.value = true
        return { ...data, items: selectedValueOptions.value }
      })
    }
  }
  return searchUserByEmailApi(
    !loggedIn.value,
    {
      selectedName: selectedItemNames,
      archivedAndUnarchived: true,
      cxoUser: true,
      ...(props.filters || {}),
    },
    name || '',
    undefined,
    {
      ...(props.groupId ? { groupId: props.groupId } : {}),
    }
  ).then((data) => {
    if (data.responseSearchTerm === searchTerm.value) {
      const ids = selectedValueOptions.value.map((i) => i.id)
      return {
        items: [
          ...(data.items || []).filter(({ id }) => ids.indexOf(id) === -1),
          ...selectedValueOptions.value,
        ],
      }
    }
  })
}
</script>
