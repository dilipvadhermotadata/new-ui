<template>
  <FlotoDropdownPicker
    ref="dropdownRef"
    :model-value="modelValue"
    as-input
    :options="options"
    :placeholder="$t('select')"
    class="w-full"
    :allow-clear="false"
  >
    <template v-slot:menu-item="{ item }">
      <span class="truncate text-sm block" @click.stop="handleSelected(item)">
        {{ item.name }}
      </span>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getEnabledLanguagesApi } from '@modules/support-console/api/language-preference-api'
import { LANGUAGE_MAP } from '@utils/language-map'

defineOptions({
  name: 'FlotoLanguageSelector',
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

// Reactive data
const options = ref([])
const dropdownRef = ref(null)

// Methods
const handleSelected = (item) => {
  if (item) {
    const value = item.value || item.key || item.id
    emit('update:modelValue', value)

    // Hide the dropdown after selection
    if (dropdownRef.value && dropdownRef.value.hide) {
      dropdownRef.value.hide()
    }
  }
}

const loadLanguageOptions = async () => {
  try {
    const data = await getEnabledLanguagesApi()
    options.value = data.map((o, index) => {
      const lang = LANGUAGE_MAP[o.key]
      const option = {
        name: o.value,
        text: o.value,
        value: o.key,
        key: o.key,
        flagKey: lang,
      }
      return option
    })
  } catch (error) {
    options.value = []
  }
}

// Lifecycle
onMounted(() => {
  loadLanguageOptions()
})
</script>
