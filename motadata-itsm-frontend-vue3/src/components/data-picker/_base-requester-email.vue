<template>
  <div>
    <div class="flex items-center">
      <RequesterEmailSelector
        ref="requesterEmailSelectorRef"
        class="requester-picker-selector"
        :class="{
          '!rounded-r-none !border-r-0 mr-[-1px]':
            advancedSearchable && !disabled && !isPortalLogin,
        }"
        :search-text="searchText"
        :options="requesters"
        :options-search-term="requestersSearchTerm"
        :disabled="disabled"
        :auto-focus="autoFocus"
        :search-field="searchField"
        :get-popup-container="popupContainer"
        v-bind="$attrs"
        @show="handleShow"
        @change="handleChange"
        @select="handleSelect"
        @blur="
          ($event) => {
            $emit('blur', $event)
            handleBlur(true)
          }
        "
      >
        <template #menu-item="{ item, selectItem }">
          <div
            class="flex items-center cursor-pointer hover:bg-(--neutral-lightest)"
            @click.stop="selectItem(item)"
          >
            <FlotoAvatarName
              :avatar="item.avatar"
              :name="showFullDetails ? dropdownItemText(item) : autoCompleteItemText(item)"
              show-tooltip
            />
          </div>
        </template>
      </RequesterEmailSelector>

      <template v-if="advancedSearchable && !disabled && !isPortalLogin">
        <div
          class="h-[30px] px-2 border border-[var(--border-color)] rounded-r-md flex items-center"
        >
          <UserSelectionDrawer
            ref="userSelectionDrawerRef"
            type="requester"
            :filter-data="filterData"
            @trigger="handleUserSelectorTrigger"
            @submit="($event, items) => handleAddSelectedItem($event, items)"
          />
        </div>
      </template>
    </div>

    <div v-if="showHint" class="text-left" style="line-height: initial">
      <template v-if="selectedRequester">
        <div class="flex justify-start">
          <FlotoUserDrawer :key="selectedRequester.id" :user="selectedRequester">
            <template #default="{ open }">
              <span class="text-neutral md-text-xs"> {{ t('requester_name') }}: </span>
              <FlotoAnchorLink @click="open">
                {{ autoCompleteItemText(selectedRequester) }}
                <template v-if="selectedRequester.removed"> ({{ t('archived') }}) </template>
              </FlotoAnchorLink>
            </template>
          </FlotoUserDrawer>
        </div>
      </template>

      <template v-else-if="modelValue && showHint && !selectedRequester && isBlured">
        <small class="text-neutral">
          {{ t('requester_will_be_created') }}
          <span v-if="(myAllowedModules || []).indexOf('request.can_create_requester') >= 0">
            <UserCreateDrawer :name="modelValue" />
          </span>
        </small>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, getCurrentInstance } from 'vue'
import Bus from '@utils/emitter'
import Throttle from 'lodash/throttle'
import api from '@/api'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config'
import { searchUserByEmailApi, getUserApi } from '@/modules/users/users-api'
import { transformUserForVuex } from '@data/user'
import RequesterEmailSelector from './option-picker/requester-email-selector.vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import UserSelectionDrawer from '../item-selection-list/user-selection-drawer.vue'
import UserCreateDrawer from '../item-creation-forms/user-create-drawer.vue'
import { usePreferenceComputed } from '@/state/preference'
defineOptions({
  name: 'FlotoRequesterEmail',
})
// Props
const props = defineProps({
  modelValue: { type: [String, Number], default: undefined }, // Vue 3 v-model prop
  // Canonical requester id available on edit (ticket.requesterId). When present
  // we resolve the requester by id on initial load instead of resolving the
  // name through /requester/byemail, which returns the first match and selects
  // the wrong user when multiple requesters share a name.
  requesterId: { type: [String, Number], default: undefined },
  size: { type: String, default: undefined },
  showHint: { type: Boolean, default: false },
  autoFocus: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  isEmail: { type: Boolean, default: false },
  filterData: { type: [Object, Array], default: () => ({}) },
  advancedSearchable: { type: Boolean, default: true },
  getPopupContainer: { type: Function, default: undefined },
  showFullDetails: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits([
  'update:modelValue',
  'update',
  'blur',
  'requesterSelected',
  'set-default-value',
])

// State
const requesterEmailSelectorRef = ref(null)
const userSelectionDrawerRef = ref(null)
const requesters = ref([])
const requestersSearchTerm = ref(undefined)
const loading = ref(false)
const selectedRequester = ref(undefined)
const isBlured = ref(false)
const searchText = ref('')
const isDirty = ref(false)
// True only on the genuine initial load. The saved requesterId is the canonical
// id for the loaded requester, so resolving by id is exact. Once the value is
// changed (typed, selected, set by a form rule, or via user-create) the id is
// stale and we must resolve by name instead. NOTE: only flipped by those change
// handlers — never inside handleBlur — so the two init calls both resolve by id
// (no race), while a Set Value form rule correctly falls back to name search.
const isInitialLoad = ref(true)
const initialFocusedElement = ref(null)

const { t } = useI18n()

// Computed
// const currentValue = computed({
//   get() {
//     const value = props.modelValue !== undefined ? props.modelValue : props.value
//     return value
//   },
//   set(newValue) {
//     emit('update:modelValue', newValue)
//     emit('update', newValue) // Backward compatibility
//   }
// })

const valueField = computed(() => (props.isEmail ? 'email' : 'id'))
const searchField = computed(() => (props.isEmail ? 'email' : 'name'))
const { loggedIn, isPortalLogin } = useAuthComputed()
const { myAllowedModules } = usePreferenceComputed()
const { allowRequesterToCreateIncidentBehalfOfOtherRequester } = useSupportPortalConfigComputed()

// Methods
const handleAddSelectedItem = (_, items) => {
  handleSelect((items || [])[0])
  emit('blur', searchText.value)
  handleBlur(true)
}

const autoCompleteItemText = (requester) => {
  if (props.isEmail) return requester.email
  const suffix =
    requester.email || requester.userLogOnName
      ? `(${requester.email || requester.userLogOnName})`
      : ''
  return `${requester.name} ${suffix}`
}

const dropdownItemText = (requester) => {
  const displayName = requester.name || requester.nameWithArchive
  const identifier = requester.email || requester.userLogOnName
  if (displayName && identifier && displayName !== identifier) {
    return `${displayName} (${identifier})`
  }
  return displayName || identifier || ''
}

const handleChange = (item) => {
  isDirty.value = true
  isInitialLoad.value = false
  const value =
    typeof item === 'object' ? item : { [valueField.value]: item, [searchField.value]: item }
  if (
    !value ||
    (selectedRequester.value &&
      `${value[searchField.value]}` !== `${selectedRequester.value[searchField.value]}`)
  ) {
    selectedRequester.value = undefined
    isBlured.value = false
  }
  // Clear parent's requesterId as soon as user types a value that isn't a confirmed
  // selected requester, so a stale ID (e.g. logged-in user's ID set on mount) doesn't
  // leak to the submit payload if the field's blur races with the submit click.
  if (!props.isEmail && !selectedRequester.value) {
    emit('requesterSelected')
  }
  // Emit valueField (id) to match Vue 2 behavior - form rules set ID values
  emit('update:modelValue', value[valueField.value])
  emit('update', value[valueField.value]) // Backward compatibility
  searchText.value = value[searchField.value]
}

const instance = getCurrentInstance()

const popupContainer = (triggerNode) => {
  // MPopover wrapper drops the triggerNode arg, so fall back to the
  // selector component's root element ($el).
  const node = triggerNode || requesterEmailSelectorRef.value?.$el
  if (props.getPopupContainer) {
    return props.getPopupContainer(node)
  }
  // Anchor popover to the trigger's parent so it scrolls with the field
  // instead of floating detached when the container scrolls.
  return node?.parentElement || document.body
}

const handleShow = () => {
  initialFocusedElement.value = document.activeElement
}

const handleSelect = (item) => {
  if (item) {
    isInitialLoad.value = false
    selectedRequester.value = item
    isBlured.value = false
    // Emit valueField (id) to match Vue 2 behavior - form rules set ID values
    emit('update:modelValue', item[valueField.value])
    emit('update', item[valueField.value])
    // Only emit requesterSelected for actual requester fields, not email fields
    if (!props.isEmail) {
      emit('requesterSelected', {
        ...item,
        [valueField.value]: item[valueField.value],
        [searchField.value]: item[searchField.value],
      })
    }
    searchText.value = item[searchField.value]
    nextTick(() => {
      handleBlur()
    })
  }
}

let latestSearchId = 0

let handleSearch = (value) => {
  if (!loggedIn.value) return
  if (!value) return
  if ((value || '').trim().length < 2) return
  const searchId = ++latestSearchId
  loading.value = true
  requesters.value = []
  requestersSearchTerm.value = undefined
  searchUserByEmailApi(!loggedIn.value, {}, value, props.isEmail)
    .then((response) => {
      // responseSearchTerm echoes this request's own term, so only the live input can
      // tell a superseded response; applying one would re-filter and hide matches (Bug 51295).
      if (value !== searchText.value) return Promise.resolve()
      let data = (response.items || []).filter((user) => {
        if (valueField.value === 'email') {
          return Boolean(user.email)
        }
        return true
      })
      if (
        Object.keys(props.filterData || {}).length &&
        props.filterData.key &&
        props.filterData.value
      ) {
        data = data.filter((o) => o[props.filterData.key] === props.filterData.value)
      }
      const r = data.filter((r) => `${r[searchField.value]}` === `${value}`)
      if (r.length === 1) {
        selectedRequester.value = r[0]
        // Only emit requesterSelected for actual requester fields, not email fields
        if (!props.isEmail) {
          emit('requesterSelected', {
            ...r[0],
            [valueField.value]: r[0][valueField.value],
            [searchField.value]: r[0][searchField.value],
          })
        }
        requesterEmailSelectorRef.value && requesterEmailSelectorRef.value.hide()
        return Promise.resolve()
      }
      requestersSearchTerm.value = value
      requesters.value = data.map((i) => ({
        ...i,
        [valueField.value]: i[valueField.value],
        [searchField.value]: i[searchField.value],
      }))
    })
    .finally(() => {
      // An older response must not end a newer search's loading state.
      if (searchId === latestSearchId) loading.value = false
    })
}

const handleUserSelectorTrigger = () => {
  // Close the requester autocomplete dropdown first
  requesterEmailSelectorRef.value?.hide?.()
  // Open the drawer after dropdown closes to avoid z-index/focus conflicts
  setTimeout(() => {
    userSelectionDrawerRef.value?.open?.()
  }, 200)
}

const handleBlur = (checkIsBlured) => {
  if (isPortalLogin.value) {
    // Skip when requesterId is already resolved (Bug 45450) — emitting empty
    // here would wipe the correct id set by form-consumer's self-match.
    if (
      allowRequesterToCreateIncidentBehalfOfOtherRequester?.value &&
      !selectedRequester.value &&
      !props.requesterId
    ) {
      isBlured.value = true
      if (!props.isEmail) {
        emit('requesterSelected')
      }
    }
    return
  }

  // If we have a currentValue but no selectedRequester, emit it
  // if (currentValue.value && !selectedRequester.value) {
  //   emit('update:modelValue', currentValue.value)
  //   emit('update', currentValue.value)
  // }

  const hasValue = `${props.modelValue ?? ''}`.trim().length > 0
  if (hasValue && !selectedRequester.value && props.showHint) {
    if (checkIsBlured) {
      isBlured.value = true
      if (!props.isEmail) {
        emit('requesterSelected')
      }
    }
    // On the genuine initial load the form already carries the canonical
    // requesterId for this requester, so resolve by id — an exact match —
    // instead of the name-based byemail endpoint, which returns the FIRST match
    // and picks the wrong user when requesters share a name. Skipped once the
    // value has changed (typing, or a Set Value form rule) — isInitialLoad guards
    // that so the changed name resolves through byemail, not the stale id.
    if (
      !props.isEmail &&
      isInitialLoad.value &&
      props.requesterId &&
      !isNaN(props.requesterId) &&
      !isDirty.value
    ) {
      getUserApi('requester', props.requesterId, { notify: false }).then((data) => {
        // Discard if the value changed (e.g. a Set Value rule fired) while this
        // id lookup was in flight — its result is now stale.
        if (!data || !isInitialLoad.value) return
        const user = transformUserForVuex(data)
        selectedRequester.value = {
          ...user,
          removed: data.removed || false,
          [valueField.value]: user[valueField.value],
          [searchField.value]: user[searchField.value],
        }
        emit('set-default-value')
        // Normalize the form value from the name to the resolved id.
        emit('update:modelValue', user[valueField.value])
        emit('update', user[valueField.value])
        searchText.value = user[searchField.value]
        emit('requesterSelected', user)
      })
      return
    }
    // For string values (names), search by email endpoint
    if (isNaN(props.modelValue) || (!isNaN(props.modelValue) && isDirty.value)) {
      api
        .get(`/requester/byemail/${props.modelValue}`, { notify: false })
        .then((data) => {
          const user = transformUserForVuex(data)
          selectedRequester.value = {
            ...user,
            removed: data.removed || false,
            [valueField.value]: user[valueField.value],
            [searchField.value]: user[searchField.value],
          }
          emit('set-default-value')
          // Emit the user ID to update the form's v-model
          // This ensures form validation works correctly
          emit('update:modelValue', user[valueField.value])
          emit('update', user[valueField.value])
          // Normalize the searchText to match the actual user name
          searchText.value = user[searchField.value]
          if (!props.isEmail) {
            emit('requesterSelected', user)
          }
        })
        .catch(() => {
          searchText.value =
            props.modelValue &&
            (isNaN(props.modelValue) || (!isNaN(props.modelValue) && isDirty.value))
              ? props.modelValue
              : (selectedRequester.value || {})[searchField.value]
        })
    } else {
      // For numeric values (IDs), use the user API
      getUserApi('requester', props.modelValue, { notify: false }).then((data) => {
        if (data) {
          const user = transformUserForVuex(data)
          selectedRequester.value = {
            ...user,
            removed: data.removed || false,
            [valueField.value]: user[valueField.value],
            [searchField.value]: user[searchField.value],
          }
          // Vue 2 does not reset searchText here - only set selectedRequester
          // Only set searchText on initial load (when searchText is empty)
          if (!searchText.value) {
            searchText.value = user[searchField.value]
          }
          if (!props.isEmail) {
            emit('requesterSelected', user)
          }
          emit('blur', searchText.value)
        }
      })
    }
  }
}

// Watch
watch(
  searchText,
  (newVal, oldVal) => {
    if (newVal && newVal !== oldVal) {
      handleSearch(newVal)
    }
  },
  { immediate: false }
)

// Watch modelValue - same as Vue 2's this.value reactivity
// When value changes, call handleBlur to fetch user details (like Vue 2 does)
watch(
  () => props.modelValue,
  (newVal, oldVal) => {
    if (newVal && newVal !== oldVal) {
      // For string values, set searchText
      if (isNaN(newVal) && searchText.value !== newVal) {
        searchText.value = newVal
      }
      // Only call handleBlur when not actively typing (isDirty is false)
      // This matches Vue 2 behavior - handleBlur should be called on initial load
      // or programmatic changes, not when user is actively editing
      if (!isDirty.value) {
        handleBlur()
      }
    } else if (!newVal && oldVal && !isDirty.value) {
      // Value was cleared externally (e.g. a form-rule "Clear Value" action sets
      // requester to null). The truthy-only branch above would leave the old
      // name in the input, so reset the visible text and cached selection too.
      searchText.value = ''
      selectedRequester.value = undefined
      // The saved requesterId no longer corresponds to the (now empty) value, so
      // a later value must resolve by name, not by the stale id.
      isInitialLoad.value = false
    }
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  handleSearch = Throttle(handleSearch, 650)
  handleBlur()
  if (props.modelValue && isNaN(props.modelValue)) {
    searchText.value = props.modelValue
  }
  const handleBlurFromFormRules = () => {
    isDirty.value = false
    // A form-rule "Set Value" action changed the requester (by name). The saved
    // requesterId no longer matches it, so drop the initial-load flag — the new
    // name must resolve through byemail, not the stale id.
    isInitialLoad.value = false
    // A form-rule "Set Value" action changed the requester. On edit a requester
    // is already cached in selectedRequester, which makes handleBlur's
    // `!selectedRequester.value` guard skip resolution and silently drop the new
    // value (works on create only because the cache is empty there). Clear the
    // cached selection so the new modelValue is re-resolved into requesterId.
    selectedRequester.value = undefined
    nextTick(() => handleBlur())
  }
  // Only listen to global blur events if this is a proper requester field
  // Skip for email-only fields which have isEmail=true
  if (!props.isEmail) {
    Bus.on('app:form:reqeusteremail:blur', handleBlurFromFormRules)
  }
  const handleNewUserCreate = (value) => {
    isDirty.value = false
    isInitialLoad.value = false
    searchText.value = value.name
    handleSearch(value.name)
  }
  Bus.on('app:form:reqeusteremail:user:create', handleNewUserCreate)
})
</script>
