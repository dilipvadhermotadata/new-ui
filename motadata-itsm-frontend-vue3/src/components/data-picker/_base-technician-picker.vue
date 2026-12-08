<template>
  <FlotoDropdownPicker
    :multiple="multiple"
    :use-mselect="false"
    :options="options"
    :as-input="asInputComputed"
    :model-value="modelValue"
    :keep-unassigned="keepUnassigned"
    :disabled="disabled"
    :input-classes="inputClasses"
    searchable
    is-large-data-set
    :placeholder="placeholder"
    :overlay-style="{ zIndex: 1000 }"
    :focus-event-brodcast="focusEventBrodcast"
    :advanced-searchable="advancedSearchable && !isPortalLogin"
    overlay-class-name="picker-overlay wide-picker-overlay"
    v-bind="$attrs"
    @update:model-value="handleChange"
    @selected="handleSelected"
  >
    <template v-if="!multiple" #trigger="triggerSlotData">
      <slot name="trigger" v-bind="triggerSlotData">
        <template v-if="!asInputComputed">
          <span
            v-if="triggerSlotData.currentItem"
            ref="triggerRef"
            :tabindex="disabled ? -1 : 0"
            :role="disabled ? undefined : 'button'"
            class="flex items-center technician-picker-trigger dropdown-pill-trigger"
            :class="{
              'cursor-pointer': !disabled,
              'cursor-not-allowed': disabled,
              'dropdown-pill-trigger--disabled': disabled,
              'pointer-events-none': disabled,
            }"
            @click="!disabled && triggerSlotData.toggle"
            @keydown.space.prevent.enter.stop="($event) => handleKeyDown($event, 'triggerRef')"
          >
            <slot
              name="selected-technician"
              :technician="triggerSlotData.currentItem"
              :size="avatarSize"
            >
              <FlotoUserAvatar
                v-if="showAvatar"
                :size="avatarSize"
                :avatar="(triggerSlotData.currentItem || {}).avatar"
                :style="{
                  minWidth: `${avatarSize === 'small' ? 20 : size === 'medium' ? 30 : 20}px`,
                }"
              />
              <div class="text-ellipsis">
                <div class="text-neutral-lighter">
                  <slot name="label"> </slot>
                </div>
                {{ triggerSlotData.currentItem.name }}
              </div>
            </slot>
            <MIcon name="chevron-down-custom" class="action-icon" size="sm" />
          </span>
        </template>
        <div
          v-else
          :class="{ 'pointer-events-none': disabled }"
          @mouseenter="handleMouseEnter"
          @mouseleave="handleMouseLeave"
          @click="!disabled && triggerSlotData.toggle"
        >
          <MInput
            ref="inputRef"
            readonly
            :value="triggerSlotData.currentItem ? triggerSlotData.currentItem.text : undefined"
            :placeholder="placeholder || `${t('select_technician')}`"
            class="dropdown-trigger-input"
            :disabled="disabled"
            :class="[{ 'dropdown-open': triggerSlotData.isOpen }, inputClasses]"
            @focus="handleFocus"
            @keydown.space.prevent.enter.stop="($event) => handleKeyDown($event, 'inputRef')"
          >
            <template v-if="triggerSlotData.currentItem" #prefix>
              <FlotoUserAvatar
                :size="avatarSize"
                :avatar="(triggerSlotData.currentItem || {}).avatar"
                :style="isRtl ? { left: '5px' } : { right: '5px' }"
              />
            </template>
            <template #suffix>
              <MIcon
                v-if="isActiveHover && allowClear && !disabled"
                name="times-circle"
                size="sm"
                class="cursor-pointer"
                @click.stop="handleChange(undefined)"
              />
              <MIcon
                v-else
                type="fal"
                name="chevron-down"
                size="sm"
                :class="disabled ? 'text-neutral-light' : 'cursor-pointer text-neutral-light'"
              />
            </template>
          </MInput>
        </div>
      </slot>
    </template>
    <template #menu-item="{ item, selectItem }">
      <FlotoAnchorLink
        :aria-label="item.name"
        class="flex items-center"
        style="min-width: 0"
        @click="selectItem(item)"
      >
        <FlotoAvatarName
          :avatar="item.avatar"
          :name="
            item.email || item.userLogOnName
              ? `${item.name} (${item.email || item.userLogOnName})`
              : item.name
          "
          :size="avatarSize"
          :use-icon="[0, 'any'].indexOf(item.id) >= 0"
          show-tooltip
        >
          <template v-if="!multiple && !isPortalLogin" #availability-status>
            <div class="availability-indicator-wrapper">
              <TechnicianAvailabilityStatus
                :key="item.id"
                :user-id="item.id"
                :logged-in-technicians="loggedInTechnicians"
                class="availability-indicator"
              />
            </div>
          </template>
          <div v-if="!multiple" class="flex technician-indicator-actions">
            <div
              v-if="!multiple && Boolean(item.availabilityStatusId)"
              class="flex items-center"
              :class="{
                'text-secondary-red': item.thresholdViolated,
                'text-secondary-orange': Boolean(item.availabilityStatusId),
              }"
              style="z-index: 2"
            >
              <MTooltip>
                <template #trigger>
                  <MIcon name="exclamation-triangle" />
                </template>
                {{
                  item.thresholdViolated
                    ? t('threshold_violated_message', {
                        value: thresholdLeaveBalance,
                      })
                    : tc('on_leave')
                }}
              </MTooltip>
            </div>
            <div
              v-if="showLoadIndicator"
              class="load-indicator"
              :class="item[`${moduleName}LoadIndicator`]"
            >
              <div></div>
              <div></div>
              <div></div>
            </div>
            <MIcon
              name="check"
              class="text-primary"
              :style="{
                visibility: Array.isArray(modelValue)
                  ? modelValue.indexOf(item.key) >= 0
                  : modelValue === item.key
                    ? 'visible'
                    : 'hidden',
              }"
            />
          </div>
        </FlotoAvatarName>
      </FlotoAnchorLink>
    </template>
    <template #advanced-search="{ selectItem, resetSearchQuery }">
      <UserSelectionDrawer
        type="technician"
        :group-id="groupId"
        :multiple="multiple"
        v-bind="$attrs"
        :hidden-options-keys="combinedHiddenOptionsKeys"
        @trigger="resetSearchQuery"
        @submit="($event, items) => handleAddSelectedItem($event, items, selectItem)"
      />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, useAttrs } from 'vue'
import { useTechnicianStore } from '@/state/technician'
import { usePreferenceStore } from '@/state/preference'
import { getUsersApi, getUsersPublicApi, getActiveTechniciansApi } from '@/modules/users/users-api'
import { buildRelationalQualificationStructure } from '../../data/qualification'
import TechnicianAvailabilityStatus from '@/components/technician-availability-status.vue'
import UserSelectionDrawer from '@/components/item-selection-list/user-selection-drawer.vue'
import { isLoggedIn } from '@/utils/auth'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/state/auth/authStore'
import UniqBy from 'lodash/uniqBy'

defineOptions({
  name: 'FlotoTechnicianPicker',
  inheritAttrs: false,
})

const props = defineProps({
  moduleName: {
    type: String,
    default() {
      return 'request'
    },
  },
  activeTechnicians: { type: Object, default: undefined },
  hideTenant: { type: Boolean, default: false },
  changeTechnicianOnGroupChange: { type: Boolean, default: false },
  groupId: { type: Number, default: undefined },
  placement: { type: String, default: 'bottomLeft' },
  multiple: { type: Boolean, default: false },
  mandatorySelection: { type: Boolean, default: false },
  keepUnassigned: { type: Boolean, default: false },
  modelValue: { type: [Number, Array, String], default: undefined },
  disabled: { type: Boolean, default: false },
  asInput: { type: Boolean, default: false },
  inputClasses: { type: [String, Object, Array], default: undefined },
  size: {
    type: [String, Number],
    default: 'small',
  },
  placeholder: { type: String, default: undefined },
  excludeIds: {
    type: Array,
    default() {
      return []
    },
  },
  includeIds: {
    type: Array,
    default: undefined,
  },
  validateArchivedValue: { type: Boolean, default: false },
  excludeBlockedTechnicians: { type: Boolean, default: false },
  showAvatar: { type: Boolean, default: true },
  allowClear: { type: Boolean, default: true },
  advancedSearchable: { type: Boolean, default: true },
  focusEventBrodcast: { type: Boolean, default: false },
  showLoadIndicator: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'selected', 'blur', 'technicianSelected'])

const { t, tc } = useI18n()
const attrs = useAttrs()
const preferenceStore = usePreferenceStore()
const technicianStore = useTechnicianStore()
const authStore = useAuthStore()

const triggerRef = ref(null)
const inputRef = ref(null)
const isActiveHover = ref(false)
const isHovering = ref(false)
const archivedOptions = ref([])
const loggedInTechnicians = ref({})

const selectedEventName = 'technicianSelected'

const isRtl = computed(() => preferenceStore.isRtl)
const thresholdLeaveBalance = computed(() => preferenceStore.thresholdLeaveBalance)
const technicianOptions = computed(() => technicianStore.technicianOptions)
const isPortalLogin = computed(() => authStore.isPortalLogin)

const avatarSize = computed(() => {
  if (props.size && /^\d+$/.test(props.size)) {
    return props.size
  }
  if (props.size === 'large') {
    return 30
  }
  return 20
})

const asInputComputed = computed(() => {
  if (props.multiple) {
    return true
  }
  return props.asInput
})

// Keys like workflow's 'any' fail a long `id in` / `not_in` qual. Numeric keys stay:
// some callers pass real users (CXO) as additional options.
const additionalOptionKeys = computed(() =>
  []
    .concat(attrs['additional-options'] || attrs.additionalOptions || [])
    .map((o) => o.key ?? o.id ?? o.value)
    .filter((key) => Number.isNaN(Number(key)))
)

// UserSelectionDrawer's own hiddenOptionsKeys prop is also used by callers
// (e.g. asset-form's form-rule-driven getFieldOptions) to hide unrelated
// options. Merge that in with the already-selected ids instead of letting
// whichever binding is bound-mapped last silently win. Already-assigned
// technicians (selection + excludeIds) must not be re-offered by the drawer either.
const combinedHiddenOptionsKeys = computed(() => {
  const selectedIds = (
    Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  ).filter(Boolean)
  const attrHiddenIds = attrs.hiddenOptionsKeys || attrs['hidden-options-keys'] || []
  const ids = [...selectedIds, ...props.excludeIds, ...attrHiddenIds].filter(
    (id) => additionalOptionKeys.value.indexOf(id) === -1
  )
  return UniqBy(ids, (id) => id)
})

const allOptions = computed(() => {
  let currentList = technicianOptions.value
  if (props.excludeBlockedTechnicians) {
    currentList = currentList.filter(
      (c) =>
        (c.blocked !== true && c.isSuperAdmin === false) ||
        (c.isSuperAdmin !== true && c.blocked === false)
    )
    return currentList
  }
  return currentList.concat(archivedOptions.value)
})

const options = computed(() => {
  let currentList = allOptions.value
  if (props.mandatorySelection || (props.multiple && props.keepUnassigned === false)) {
    currentList = currentList.map((i) => ({
      ...i,
      ...(i.id === 0 ? { disabled: true } : {}),
    }))
  }
  if (props.groupId) {
    currentList = currentList.filter(
      (u) => (u.groups || []).indexOf(props.groupId) >= 0 || u.id === 0
    )
  }
  if (props.hideTenant) {
    currentList = currentList.filter((u) => u.isTenant !== true)
  }
  if (props.excludeIds.length) {
    currentList = currentList.filter((u) => props.excludeIds.indexOf(u.id) === -1)
  }
  if (props.includeIds) {
    const includeIds = props.includeIds
    currentList = currentList.filter((u) => includeIds.indexOf(u.id) >= 0)
  }
  return currentList
})

const currentUser = computed(() => {
  if (props.modelValue) {
    return (allOptions.value || []).find(
      (p) => p.key === props.modelValue || p.key === parseInt(props.modelValue)
    )
  }
  return undefined
})

const handleKeyDown = ($event, ref) => {
  if (props.disabled) return
  const refElement = ref === 'triggerRef' ? triggerRef.value : inputRef.value
  if ($event instanceof KeyboardEvent) {
    if (refElement) {
      if (refElement instanceof HTMLElement) {
        refElement.click()
      } else {
        refElement.$el.click()
      }
    }
  }
}

const handleSelected = (data) => {
  emit(selectedEventName, data)
}

const fetchMissingTechnicians = (technicianIds) => {
  const search = {
    quals: [buildRelationalQualificationStructure('id', 'in', technicianIds, 'long', 'db')],
  }
  let getFunction
  if (isLoggedIn()) {
    getFunction = getUsersApi
  } else {
    getFunction = getUsersPublicApi
  }
  return getFunction('requester', {}, search, undefined, undefined, {
    archived: true,
  }).then((data) => {
    archivedOptions.value = Object.freeze(
      (data.items || []).map((u) => ({
        key: u.id,
        id: u.id,
        text: u.text,
        userLogOnName: u.userLogOnName,
        name: u.name,
        email: u.email,
        avatar: u.avatar,
        requestloadIndicator: u.loadIndicator || 'low',
        problemLoadIndicator: u.problemLoadIndicator || 'low',
        changeLoadIndicator: u.changeLoadIndicator || 'low',
        releaseLoadIndicator: u.releaseLoadIndicator || 'low',
        archived: u.archived,
        disabled: u.archived,
      }))
    )
  })
}

const handleAddSelectedItem = (value, items, selectItem) => {
  nextTick(() => {
    if (props.multiple) {
      const currentSelectedIds = Array.isArray(props.modelValue)
        ? props.modelValue
        : [props.modelValue].filter(Boolean)
      const newSelectedIds = (items || []).map((i) => i.id)
      const mergedIds = UniqBy([...currentSelectedIds, ...newSelectedIds], (id) => id).filter(
        Boolean
      )
      handleChange(mergedIds)
    } else {
      handleChange(value)
    }
  })
}

const handleChange = (option) => {
  if (props.multiple) {
    emit(
      'selected',
      option.map((id) => options.value.find((o) => o.key === id || o.id === id || o.value === id))
    )
    emit('update:modelValue', option)
    emit('blur')
  } else {
    emit(
      'selected',
      options.value.find((o) => o.key === option || o.id === option || o.value === option)
    )
    emit('update:modelValue', option || 0)
    emit('blur')
  }
}

const getActiveTechnicians = () => {
  getActiveTechniciansApi().then((data) => {
    loggedInTechnicians.value = data
  })
}

const handleMouseEnter = () => {
  isHovering.value = true
  if (props.modelValue) {
    isActiveHover.value = true
  }
}

const handleMouseLeave = () => {
  isActiveHover.value = false
  isHovering.value = false
}

const handleFocus = (e) => {
  if (props.focusEventBrodcast && !isHovering.value) {
    e.target.click()
  }
}

watch(
  () => props.groupId,
  (newValue) => {
    if (!props.changeTechnicianOnGroupChange) {
      return
    }
    if (props.modelValue === 0) {
      return
    }
    // If groupId is undefined/null (e.g., when field is hidden),
    // don't reset the technician. Only reset when groupId is explicitly 0 or
    // when the technician doesn't belong to the specified group.
    if (newValue === 0 || newValue === undefined || newValue === null) {
      return
    }
    if (currentUser.value && (currentUser.value.groups || []).indexOf(props.groupId) === -1) {
      handleChange(0)
    }
  }
)

watch(
  () => props.activeTechnicians,
  (newValue) => {
    if (newValue && !isPortalLogin.value && !props.multiple) {
      loggedInTechnicians.value = newValue
    }
  },
  { immediate: true }
)

onMounted(() => {
  if (!props.multiple && !isPortalLogin.value && !props.disabled) {
    if (!props.activeTechnicians) {
      getActiveTechnicians()
    } else {
      loggedInTechnicians.value = props.activeTechnicians
    }
  }
  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const allAvailableUserIds = allOptions.value.map((u) => u.key)
    const missingUsers = v.filter(
      (userId) =>
        allAvailableUserIds.indexOf(userId) === -1 &&
        additionalOptionKeys.value.indexOf(userId) === -1
    )
    if (missingUsers.length) {
      fetchMissingTechnicians(missingUsers)
    }

    if (props.validateArchivedValue && !props.multiple) {
      watch(
        () => props.modelValue,
        (newValue) => {
          if (
            newValue &&
            (allOptions.value.filter((o) => o.key === newValue).length === 0 ||
              allOptions.value.find((o) => o.key === newValue).archived)
          ) {
            nextTick(() => {
              handleChange(0)
            })
          }
        },
        { immediate: true }
      )
    }
  }
})
</script>

<style lang="less">
.load-indicator {
  align-self: normal;
  width: 8px;

  display: flex;
  flex-direction: column;

  div {
    margin-bottom: 1px;

    flex: 1;

    &:first-child {
      border-top-left-radius: 4px;
      border-top-right-radius: 4px;
    }

    &:last-child {
      margin-bottom: 0;
      border-bottom-right-radius: 4px;
      border-bottom-left-radius: 4px;
    }
  }

  &.low {
    div {
      border: 1px solid @secondary-green;

      &:last-child {
        background: @secondary-green;
      }
    }
  }

  &.medium {
    // stylelint-disable-next-line
    div {
      background: @secondary-yellow;
      border: 1px solid @secondary-yellow;

      &:first-child {
        background: transparent;
      }
    }
  }

  &.high {
    // stylelint-disable-next-line
    div {
      background: @secondary-red;
      border: 1px solid @secondary-red;
    }
  }
}

.availability-indicator-wrapper {
  position: relative;

  .availability-indicator {
    & .dot {
      position: absolute;
      left: -10px !important;
      top: -10px !important;

      width: 8px !important;
      min-width: 8px !important;
      height: 8px !important;
      min-height: 8px !important;
    }
  }
}

.technician-indicator-actions {
  display: flex;
  align-items: center;

  gap: 0.5rem;
}
</style>
