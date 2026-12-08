<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <FlotoFormItem
        id="identifier-picker"
        rules="required"
        :label="tc('plugin')"
        :model-value="formData.identifier"
      >
        <PluginPicker
          v-model="formData.identifier"
          as-input
          :registered-plugins-only="false"
          @selected="handleSelectedItem"
        />
      </FlotoFormItem>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description_instruction')"
            :label="t('description')"
            :rows="3"
            type="textarea"
          />
        </MCol>
      </MRow>
      <PluginConfiguration
        v-if="formData.identifier"
        :model-value="formData.configuration"
        @update:model-value="formData.configuration = $event"
        :plugin-config="pluginConfig"
      />
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'PluginRegisterForm' })

import { ref, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getPluginConfigurationApi } from '../plugin-server-api'
import PluginPicker from './plugin-picker.vue'
import PluginConfiguration from './plugin-configuration.vue'

const { t, tc, __tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const pluginConfig = ref({})

watch(
  () => props.formData.identifier,
  (newValue) => {
    if (newValue) {
      getPluginConfigurationApi(newValue).then((data) => {
        pluginConfig.value = data
      })
    }
  },
  { immediate: true }
)

function handleSelectedItem(item) {
  nextTick(() => {
    props.resetForm({
      ...props.formData,
      name: item.name,
    })
  })
}
</script>
