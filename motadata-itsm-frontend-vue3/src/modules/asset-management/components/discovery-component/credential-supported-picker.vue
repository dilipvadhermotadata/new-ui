<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :options="loadedOptions"
    :searchable="searchable"
    :as-input="asInput"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template v-slot:menu-item="{ item, selectItem }">
      <div @click.stop="selectItem(item)">
        {{ item.key }}
        <span class="font-thin text-xs text-neutral-light">
          {{ item.displayKey }}
        </span>
      </div>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref } from 'vue'
import { getSupportedDataCloudCredentialsApi } from '../../api/credentials-api'

defineOptions({ name: 'CredentialSupportedPicker' })

const props = defineProps({
  discoveryType: { type: String, required: true },
  subType: {
    type: String,
    default() {
      return 'region'
    },
  },
  searchable: { type: Boolean, default: true },
  asInput: { type: Boolean, default: true },
  modelValue: { type: [Array, String], default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const loadedOptions = ref([])

getSupportedDataCloudCredentialsApi().then((data) => {
  loadedOptions.value = Object.keys(data[props.discoveryType][props.subType]).map((o) => ({
    displayKey: `${data[props.discoveryType][props.subType][o]}`,
    text: `${o} / ${data[props.discoveryType][props.subType][o]}`,
    key: o,
  }))
})
</script>
