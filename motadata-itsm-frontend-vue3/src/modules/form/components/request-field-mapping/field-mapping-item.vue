<template>
  <MRow :gutter="0">
    <MCol :size="6">
      <div>
        <FlotoFormItem
          :model-value="userFieldModel"
          :validation-label="t('user_field')"
          rules="required"
          :vid="`${item.guid}-userField`"
        >
          <FlotoDropdownPicker
            v-model="userFieldModel"
            :disabled="disabled"
            as-input
            searchable
            :placeholder="t('select_user_field')"
            :options="userFieldOptions"
          />
        </FlotoFormItem>
      </div>
    </MCol>
    <MCol :size="6">
      <div class="flex items-center ml-2">
        <FlotoFormItem
          :model-value="requestFieldModel"
          :validation-label="t('request_field')"
          class="flex-1 ml-2"
          rules="required|nonzero"
          :vid="`${item.guid}-requestField`"
        >
          <FlotoDropdownPicker
            ref="requestFieldDropdownRef"
            v-model="requestFieldModel"
            :disabled="disabled"
            as-input
            searchable
            :placeholder="t('select_request_field')"
            :options="filteredRequestFieldOptions"
          />
        </FlotoFormItem>
        <MTooltip v-if="!disabled">
          <template v-slot:trigger>
            <FlotoAnchorLink
              :aria-label="t('delete')"
              class="pl-2"
              style="align-self: normal"
              @click="remove"
            >
              <MIcon name="trash-alt" class="text-secondary-red" />
            </FlotoAnchorLink>
          </template>
          {{ t('delete') }}
        </MTooltip>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FieldMappingItem',
})

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  update: { type: Function, default: undefined },
  remove: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  userFieldOptions: {
    type: Array,
    default() {
      return []
    },
  },
  requestFieldOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const { t } = useI18n()

const requestFieldDropdownRef = ref(null)

// Computed models — v-model targets these instead of prop directly,
// preventing prop mutation while routing updates through handleChange
const userFieldModel = computed({
  get: () => props.item.userField,
  set: (val) => handleChange({ userField: val }),
})

const requestFieldModel = computed({
  get: () => props.item.requestField,
  set: (val) => handleChange({ requestField: val }),
})

// URL and Currency are stored as text and number, so they map to their base type and to
// each other's base type in both directions (ACF_001).
const inputTypeAliases = { url: 'text', currency: 'number' }
const normalizeInputType = (inputType) => inputTypeAliases[inputType] || inputType

const filteredRequestFieldOptions = computed(() => {
  if (props.item.userField) {
    const selectedUserFieldItem = props.userFieldOptions.find((u) => u.key === props.item.userField)
    if (selectedUserFieldItem) {
      const selectedType = normalizeInputType(selectedUserFieldItem.inputType)
      return props.requestFieldOptions.filter(
        (o) => normalizeInputType(o.inputType) === selectedType
      )
    }
  }
  return props.requestFieldOptions
})

const handleChange = (change) => {
  let newData = { ...change }
  if ('userField' in change) {
    newData = { ...newData, requestField: '' }
    requestFieldDropdownRef.value?.dummyChange()
  }
  props.update(newData)
}
</script>
