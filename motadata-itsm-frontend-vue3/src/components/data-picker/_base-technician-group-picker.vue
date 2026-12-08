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
    :auto-adjust-overflow="{ adjustX: true, adjustY: false }"
    v-bind="$attrs"
    @update:model-value="handleChange"
    @selected="$emit('selected', $event)"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <MTooltip v-if="suggestedItem && !modelValue && !asInput && suggestedTag">
          <template v-slot:trigger>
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
          {{ t('suggested_value', { value: (suggestedItem || {}).text }) }}
        </MTooltip>
      </slot>
    </template>
    <template v-if="suggestedItem && !modelValue" v-slot:suggested-item>
      <div
        class="rounded mx-2 p-2 flex flex-col cursor-pointer mb-2 mt-2"
        :style="{
          color: 'var(--secondary-green)',
          background: 'var(--success-outline-button-hover-bg)',
        }"
        @click="handleSuggestedItemSelect"
      >
        <MTooltip placement="topLeft">
          <template v-slot:trigger>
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
import UniqBy from 'lodash/uniqBy'
import { getTagStyleFromColor } from '@utils/color'
import { getGroupsApi } from '@modules/user-groups/user-groups-api'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceStore } from '@/state/preference'
import { useUserGroupComputed } from '@/state/user-group/helpers'

defineOptions({
  name: 'FlotoTechnicianGroupPicker',
  inheritAttrs: false,
})

const props = defineProps({
  searchable: { type: Boolean, default: true },
  suggestedValue: { type: [Number, Array, String], default: undefined },
  modelValue: { type: [Number, String, Array], default: undefined },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: undefined },
  multiple: { type: Boolean, default: false },
  asInput: { type: Boolean, default: true },
  mandatorySelection: { type: Boolean, default: false },
  suggestedTag: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'blur', 'selected'])

const { t, tc } = useI18n()
const attrs = useAttrs()
const { preferenceStore } = usePreferenceStore()
const { technicianGroupsOptions } = useUserGroupComputed()
// const {initUserGroups} = useUserGroupMethods()

const dropdownRef = ref(null)
const archivedOptions = ref([])
const unassignedValue = 0

const theme = computed(() => preferenceStore.theme)

const options = computed(() => {
  const opts = UniqBy(technicianGroupsOptions.value.concat(archivedOptions.value), 'key')
  if (props.mandatorySelection) {
    return opts.map((o) => ({
      ...o,
      ...(o.key === 0 ? { disabled: true } : {}),
    }))
  }
  return opts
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

const fetchTechnicianGroups = (missingItems) => {
  getGroupsApi(
    'technician',
    {
      quals: [buildRelationalQualificationStructure('id', 'in', missingItems, 'long', 'db')],
    },
    undefined,
    undefined,
    { archived: true }
  ).then((data) => {
    archivedOptions.value = Object.freeze(
      (data.items || []).map((c) => ({
        key: c.id,
        text: `${c.name} ${c.archived ? `(${tc('deleted')})` : ''}`,
        disabled: c.archived || c.disabled,
        archived: c.archived,
      }))
    )
  })
}

const handleSuggestedItemSelect = () => {
  emit('update:modelValue', props.suggestedValue)
  emit('blur')
  if (dropdownRef.value) {
    dropdownRef.value.hide()
  }
}

const handleChange = (event) => {
  emit('update:modelValue', event || 0)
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
      fetchTechnicianGroups(missingItems)
    }
  }
})
</script>
<style lang="less" scoped>
.suggested-item-container {
  display: flex;
  flex-direction: column;
  cursor: pointer;
  margin: 0 8px;
  padding: 8px;
  border-radius: 4px;

  color: var(--secondary-green);
  background: var(--success-outline-button-hover-bg);
}
</style>
