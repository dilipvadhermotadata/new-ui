<template>
  <MRow>
    <MCol :size="12">
      <h6>{{ tc('configuration', 2) }}</h6>
      <MDivider class="mt-1" />
      <MRow class="flex-1">
        <MCol v-for="field in fields" :key="field.name" :size="6">
          <ConfigurationControl
            :model-value="configuration"
            @update:model-value="configuration = $event"
            :field="field"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'PluginConfiguration' })

import { computed, watch } from 'vue'
import UniqBy from 'lodash/uniqBy'
import { useI18n } from '@/composables/useI18n'
import ConfigurationControl from './configuration-control.vue'

const { tc } = useI18n()

const props = defineProps({
  pluginConfig: {
    type: Object,
    default() {
      return {}
    },
  },
  modelValue: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])

const fields = computed(() => {
  return (props.pluginConfig.properties || []).filter((p) => p.fieldType)
})

const configuration = computed({
  get() {
    return props.modelValue || []
  },
  set(configuration) {
    emit(
      'update:modelValue',
      UniqBy(
        [...(props.modelValue || []).filter((k) => k.key !== configuration.key), configuration],
        'key'
      )
    )
  },
})

watch(
  fields,
  () => {
    if (!(props.modelValue || []).length) {
      emit(
        'update:modelValue',
        fields.value.map((f) => ({ key: f.name, value: f.defaultValue }))
      )
    }
  },
  { immediate: true }
)
</script>
