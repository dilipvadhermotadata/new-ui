<template>
  <FlotoDropdownPicker
    ref="dropdownRef"
    :model-value="modelValue"
    as-input
    :options="options"
    :placeholder="t('select')"
    class="w-full"
    :get-popup-container="getPopupContainer"
    @update:model-value="handleClear"
    overlay-class-name="picker-overlay overflow-y-auto"
  >
    <template v-slot:menu-item="{ item }">
      <span
        class="truncate text-sm block"
        :style="{ fontFamily: item.stack }"
        @click.stop="handleSelected(item)"
      >
        {{ item.text }}
      </span>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getFontFamilyOptions } from '@utils/font-family-map'
import { popupAtBody as getPopupContainer } from '@/utils/popup'

defineOptions({
  name: 'FlotoFontFamilySelector',
})

// Props
const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
})

const { t } = useI18n()

// Emits
const emit = defineEmits(['update:modelValue'])

// Options are static (no API): the font catalog ships with the build
// until client font upload lands.
const options = getFontFamilyOptions().map(({ key, text, stack }) => ({
  name: text,
  text,
  value: key,
  key,
  stack,
}))
const dropdownRef = ref(null)

// Methods
// Menu clicks are stopped in the slot, so in single mode the picker only emits
// update:modelValue from its clear icon (or to drop a key missing from the
// registry). Both mean "no personal font": send null so the PATCH clears it and
// /me resolves the org default — an undefined key would be dropped by JSON.
const handleClear = (value) => {
  if (!value) {
    emit('update:modelValue', null)
  }
}

const handleSelected = (item) => {
  if (item) {
    emit('update:modelValue', item.value || item.key)

    if (dropdownRef.value && dropdownRef.value.hide) {
      dropdownRef.value.hide()
    }
  }
}
</script>
