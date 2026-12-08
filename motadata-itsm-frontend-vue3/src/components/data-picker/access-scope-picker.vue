<template>
  <!-- `v-bind="attrs"` goes first: a later binding wins, and the form passes its whole attr
       bag down (system.vue), which was overriding `multiple` back to false. -->
  <FlotoDropdownPicker
    v-bind="attrs"
    v-model="selected"
    :multiple="multiple"
    searchable
    :disabled="disabled"
    :options="pickerOptions"
    :search-fn="options ? undefined : searchScopes"
    :transform-options-fn="transformScopes"
    :immediate-search="!options"
    @show="refreshAccessScopes"
    :placeholder="placeholder || tc('access_scope')"
    :locked-keys="lockedKeys"
    is-large-data-set
  />
</template>

<script setup>
import { ref, shallowRef, computed, watch, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useUserGroupComputed } from '@/state/user-group/helpers'
import { useAccessScopeMethods } from '@/state/access-scope/helpers'
import {
  getAccessScopesApi,
  getGroupsAccessScopesApi,
} from '@/modules/access-scope/access-scope-api'

defineOptions({ name: 'AccessScopePicker' })

// modelValue holds only directly assigned scope ids. Scopes that come from the technician's
// groups are shown selected and locked, and are never written back as direct assignments.
const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  technicianGroupIds: { type: Array, default: () => [] },
  // A new technician starts with the default scope, the one the server gives a technician saved
  // without any.
  selectDefaultScope: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  // Declared so the form's attr pass-through cannot smuggle a different value in.
  multiple: { type: Boolean, default: true },
  // A caller that already holds the scope list (the technicians list, one picker per row) passes
  // it in, so each row does not fetch every scope.
  options: { type: Array, default: undefined },
  // The technicians list passes each row's group scopes as the server sent them
  // ({ groupId, scopes: [{ id, name }] }), so no row asks /accessscope/groups itself.
  groupAccessScopes: { type: Array, default: undefined },
  // A super admin's or CXO's disabled field also shows the OOB Global Access Scope; display only.
  showGlobalAccessScope: { type: Boolean, default: false },
})

// The OOB scope's name, which the server never changes.
const GLOBAL_ACCESS_SCOPE_NAME = 'Global Access Scope'
// What one search loads, as in the other pickers; anything past it is found by typing.
const PAGE_SIZE = 100

const emit = defineEmits(['change', 'update:modelValue', 'blur', 'group-scopes'])

const { t, tc } = useI18n()
const attrs = useAttrs()

// The caller's list, when it passes one. Shallow, like the technician store's frozen directory:
// the list is only ever replaced whole, and deep proxies over 10k scopes cost ~5x on every
// recompute (108ms vs 22ms, measured).
const scopes = shallowRef([])
// scope id -> the names of the selected groups that give it
const groupScopeSources = ref(new Map())
// The Global Access Scope's id, looked up by name when the field shows it.
const globalScopeIds = shallowRef([])

const groupScopeIds = computed(() => new Set(groupScopeSources.value.keys()))

const shownGlobalIds = computed(() => {
  if (!props.showGlobalAccessScope) return []
  return props.options
    ? scopes.value.filter((s) => s.name === GLOBAL_ACCESS_SCOPE_NAME).map((s) => s.id)
    : globalScopeIds.value
})

// Group scopes, and a shown Global Access Scope, cannot be removed here. `lockedKeys` rides the
// picker's attribute fallthrough down to its selected-item pills.
const lockedIds = computed(() => new Set([...groupScopeIds.value, ...shownGlobalIds.value]))
const lockedKeys = computed(() => [...lockedIds.value])

const toOption = (scope) => {
  const groupNames = groupScopeSources.value.get(scope.id)
  return {
    key: scope.id,
    value: scope.id,
    text: groupNames?.length
      ? t('assigned_via_group', { name: scope.name, group: groupNames.join(', ') })
      : scope.name,
    // The virtual list skips disabled rows, so a locked scope shows only as a locked pill.
    ...(lockedIds.value.has(scope.id) ? { disabled: true } : {}),
  }
}

const pickerOptions = computed(() => scopes.value.map(toOption))
const transformScopes = ({ items }) => items.map(toOption)

// What the picker shows as chosen: the direct ids plus everything the technician already
// holds through a group (or shown for their role). The setter splits them apart again.
const selected = computed({
  get: () => [...new Set([...(props.modelValue || []), ...lockedIds.value])],
  set: (value) => applySelection(value || []),
})

const selectedValueOptions = ref([])
const isDirty = ref(false)

// A changed value (picked, defaulted, or added by a group) is resolved again on the next search.
watch(selected, () => {
  isDirty.value = false
  selectedValueOptions.value = []
})

const { loadAccessScopePage, resolveAccessScopes, searchAccessScopes, refreshAccessScopes } =
  useAccessScopeMethods()
const findScopes = (name) =>
  searchAccessScopes({ filterType: 'enabled', name }, PAGE_SIZE).then(({ items }) => items)

// Shaped like the computer group picker's searchFn. Its trailing-call shortcut, which answers
// with the selected items alone, is left out: in this multi-select it would empty the list.
const searchScopes = async (name) => {
  try {
    if (name && name.trim()) {
      const found = await findScopes(name.trim())
      const selectedIds = selectedValueOptions.value.map((i) => i.id)
      // The pills read their names from these options, so the selected stay in while searching.
      return {
        items: [...selectedValueOptions.value, ...found.filter((i) => !selectedIds.includes(i.id))],
      }
    }

    const ids = selected.value
    if (ids.length && !isDirty.value) {
      // Set before awaiting: the throttled mount search fires a trailing
      // call that must not re-enter this branch mid-flight.
      isDirty.value = true
      const page = await loadAccessScopePage()
      // Page first, then resolve — ids the page carried cost no second call. The store resolves
      // disabled scopes too; this picker offers enabled ones only.
      selectedValueOptions.value = (await resolveAccessScopes(ids)).filter(
        (s) => s.enabled !== false
      )
      return {
        items: [...selectedValueOptions.value, ...page.filter((i) => ids.indexOf(i.id) < 0)],
      }
    }

    const page = await loadAccessScopePage()

    if (selectedValueOptions.value.length > 0) {
      const selectedIds = selectedValueOptions.value.map((i) => i.id)
      return {
        items: [...selectedValueOptions.value, ...page.filter((i) => !selectedIds.includes(i.id))],
      }
    }

    return { items: page }
  } catch (error) {
    return { items: [] }
  }
}

if (props.options) {
  watch(
    () => props.options,
    (list) => {
      scopes.value = list
    },
    { immediate: true }
  )
} else {
  // The default scope can sit past the first page, so it is asked for by itself.
  if (props.selectDefaultScope && !props.modelValue?.length) {
    getAccessScopesApi({ filterType: 'enabled', defaultScope: true }).then(({ items }) => {
      if (items.length && !props.modelValue?.length) applySelection(items.map((s) => s.id))
    })
  }

  // The form turns this on when the role changes to super admin or CXO, so look it up then, once.
  watch(
    () => props.showGlobalAccessScope,
    (show) => {
      if (!show || globalScopeIds.value.length) return
      findScopes(GLOBAL_ACCESS_SCOPE_NAME).then((items) => {
        globalScopeIds.value = items
          .filter((s) => s.name === GLOBAL_ACCESS_SCOPE_NAME)
          .map((s) => s.id)
      })
    },
    { immediate: true }
  )
}

function showGroupScopes(sources) {
  groupScopeSources.value = sources
  // The form's required rule only sees the direct ids, so tell it the groups cover this.
  emit('group-scopes', [...sources.keys()])
}

if (props.groupAccessScopes) {
  // Group names come from the technician-group directory the list's Group column also reads.
  const { technicianGroupsOptions } = useUserGroupComputed()
  watch(
    [() => props.groupAccessScopes, technicianGroupsOptions],
    ([rows, groups]) => {
      const groupName = new Map((groups || []).map((group) => [group.key, group.text]))
      const sources = new Map()
      ;(rows || []).forEach((row) => {
        ;(row.scopes || []).forEach((scope) => {
          const names = sources.get(scope.id) || []
          if (groupName.get(row.groupId)) names.push(groupName.get(row.groupId))
          sources.set(scope.id, names)
        })
      })
      showGroupScopes(sources)
    },
    { immediate: true }
  )
} else {
  let requestId = 0
  watch(
    () => props.technicianGroupIds,
    (groupIds) => {
      const current = ++requestId
      getGroupsAccessScopesApi(groupIds || []).then((rows) => {
        // Group changes can fire faster than the API answers; keep only the latest answer.
        if (current !== requestId) return
        showGroupScopes(new Map(rows.map((row) => [row.scopeId, row.groupNames])))
      })
    },
    { immediate: true, deep: true }
  )
}

// A locked scope (from a group, or the shown Global Access Scope) is not written back as a
// direct one unless it already was.
function applySelection(value) {
  const direct = value.filter(
    (id) => !lockedIds.value.has(id) || (props.modelValue || []).includes(id)
  )
  emit('change', direct)
  emit('update:modelValue', direct)
  emit('blur')
}
</script>
