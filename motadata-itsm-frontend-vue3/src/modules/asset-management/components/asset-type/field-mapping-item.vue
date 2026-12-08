<template>
  <div class="flex items-start">
    <FlotoFormItem
      :model-value="item.source"
      :validation-label="`${tc('field')}`"
      class="flex-1 min-w-0"
      rules="required"
      :vid="`${item.guid}-source`"
    >
      <FlotoDropdownPicker
        :model-value="item.source"
        :disabled="disabled"
        as-input
        searchable
        :placeholder="t('select_field')"
        :options="sourceFieldOptions"
        @update:model-value="($event) => handleChange({ source: $event })"
      />
    </FlotoFormItem>
    <FlotoFormItem
      :model-value="item.destination"
      :validation-label="`${tc('field')}`"
      class="flex-1 min-w-0 ml-2"
      rules="required|nonzero"
      :vid="`${item.guid}-destination`"
    >
      <FlotoDropdownPicker
        ref="destinationDropdownRef"
        :model-value="item.destination"
        :disabled="disabled"
        as-input
        searchable
        :placeholder="t('select_field')"
        :options="filteredDestinationFieldOptions"
        @update:model-value="($event) => handleChange({ destination: $event })"
      />
    </FlotoFormItem>
    <MTooltip v-if="!disabled" class="self-center">
      <template v-slot:trigger>
        <FlotoAnchorLink :aria-label="t('delete')" class="pl-2 flex items-center" @click="remove">
          <MIcon name="trash-alt" class="text-secondary-red" />
        </FlotoAnchorLink>
      </template>
      {{ t('delete') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FieldMappingItem' })

const { t, tc } = useI18n()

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
  sourceFieldOptions: {
    type: Array,
    default() {
      return []
    },
  },
  destinationFieldOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const destinationDropdownRef = ref(null)

const filteredDestinationFieldOptions = computed(() => {
  if (props.item.source) {
    const selectedSourceItem = props.sourceFieldOptions.find((u) => u.key === props.item.source)
    if (selectedSourceItem) {
      return props.destinationFieldOptions.filter((o) => {
        return selectedSourceItem.inputType === o.inputType
      })
    }
  }
  return props.destinationFieldOptions
})

function handleChange(change) {
  let newData = {
    ...change,
  }
  if ('source' in change) {
    newData = {
      ...newData,
      destination: '',
    }
    destinationDropdownRef.value.dummyChange()
  }
  props.update(newData)
}
</script>
