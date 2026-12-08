<template>
  <FlotoDropdownPicker
    ref="dropdownRef"
    :model-value="modelValue"
    :options="options"
    :disabled="disabled"
    :size="size"
    :multiple="multiple"
    :as-input="asInput"
    :searchable="searchable"
    is-large-data-set
    overlay-class-name="picker-overlay wide-picker-overlay"
    v-bind="$attrs"
    @update:model-value="handleChange"
    @selected="$emit('selected', $event)"
  >
    <template #trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <MTooltip v-if="suggestedItem && !modelValue && !asInput">
          <template #trigger>
            <MTag
              v-if="suggestedItem && !modelValue && !asInput"
              class="flex items-center"
              :variant="undefined"
              :style="{
                ...currentStyle,
              }"
              :closable="false"
            >
              <MIcon name="lightbulb-exclamation" />
              <span class="blink_me mx-2">
                {{ suggestedItem.text }}
              </span>
            </MTag>
          </template>
          {{ t('suggested_value', { value: suggestedItem.text }) }}
        </MTooltip>
      </slot>
    </template>
    <template v-if="suggestedItem && !modelValue" #suggested-item>
      <div
        class="rounded mx-2 p-2 flex flex-col cursor-pointer text-[var(--secondary-green)] bg-[var(--success-outline-button-hover-bg)] mb-2"
        @click="handleSuggestedItemSelect"
      >
        <MTooltip placement="topLeft">
          <template #trigger>
            <div class="text-ellipsis">
              <div class="font-bold">
                {{ t('suggested_value_label') }}
              </div>
              {{ (suggestedItem || {}).text }}
            </div>
          </template>
          {{ (suggestedItem || {}).text }}
        </MTooltip>
      </div>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, onMounted, useAttrs } from 'vue'
import { usePreferenceComputed } from '@/state/preference'
import { getTagStyleFromColor } from '@/utils/color'
import { useUserGroupComputed } from '@/state/user-group'
import { getGroupListApi } from '@/modules/user-groups/user-groups-api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  searchable: { type: Boolean, default: true },
  suggestedValue: { type: [Number, Array, String], default: undefined },
  modelValue: { type: [Number, String, Array], default: undefined },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: undefined },
  multiple: { type: Boolean, default: false },
  asInput: { type: Boolean, default: true },
  mandatorySelection: { type: Boolean, default: false },
})

defineOptions({
  name: 'FlotoUserGroupPicker',
})

const emit = defineEmits(['update:model-value', 'blur', 'selected'])

const { t } = useI18n()
const attrs = useAttrs()

const dropdownRef = ref(null)
const archivedOptions = ref([])
const unassignedValue = 0

const { theme } = usePreferenceComputed()
const { userGroupsOptions } = useUserGroupComputed()

// const { userGroupsOptions, theme } = { ...UserGroupsComputed, ...PreferenceComputed }

const options = computed(() => {
  const combinedOptions = userGroupsOptions.value.concat(archivedOptions.value)
  if (props.mandatorySelection) {
    return combinedOptions.map((o) => ({
      ...o,
      ...(o.key === 0 ? { disabled: true } : {}),
    }))
  }
  return combinedOptions
})

const suggestedItem = computed(() => {
  if (props.suggestedValue && !props.modelValue) {
    return options.value.find((o) => o.key === props.suggestedValue)
  }
  return null
})

const currentStyle = computed(() => {
  if (suggestedItem.value) {
    return getTagStyleFromColor('#89c53b', theme.value)
  }
  return {}
})

const fetchGroups = (missingItems) => {
  getGroupListApi(
    buildFlatQualificationStructure([
      buildRelationalQualificationStructure('id', 'in', missingItems, 'long', 'db'),
    ]),
    { archived: true }
  ).then((data) => {
    archivedOptions.value = Object.freeze(
      (data.items || []).map((c) => ({
        key: c.id,
        text: `${c.name} ${c.archived ? `(${t('deleted')})` : ''}`,
        disabled: c.archived || c.disabled,
        archived: c.archived,
      }))
    )
  })
}

const handleSuggestedItemSelect = () => {
  emit('update:model-value', props.suggestedValue)
  emit('blur')
  if (dropdownRef.value) {
    dropdownRef.value.hide()
  }
}

const handleChange = ($event) => {
  emit('update:model-value', $event || 0)
  emit('blur')
}

onMounted(() => {
  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const allAvailableUserIds = (attrs['additional-options'] || [])
      .concat(options.value)
      .map((u) => u.key || u.id || u.value)
    const missingItems = v.filter((userId) => allAvailableUserIds.indexOf(userId) === -1)
    if (missingItems.length) {
      fetchGroups(missingItems)
    }
  }
})
</script>
