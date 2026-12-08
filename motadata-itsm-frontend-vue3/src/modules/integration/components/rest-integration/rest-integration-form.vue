<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :sm="6" :size="12">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :disabled="disabled"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
        <MCol :sm="6" :size="12">
          <FlotoFormItem id="proxy-server-picker" :label="tc('proxy_server')">
            <ProxyServerPicker
              v-model="formData.proxyConfigId"
              as-input
              searchable
              :placeholder="tc('proxy_server')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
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
      <h5 class="mt-2">{{ __tc('settings_for_rest_client') }}</h5>
      <MDivider class="p-0 mt-0" />
      <MRow>
        <MCol :size="12">
          <TransientInfo v-if="formData.transientInfo" :info="formData.transientInfo" />
        </MCol>
      </MRow>
      <FlotoFormItem id="access-level-radio" :label="__tc('access_level')">
        <MRadioGroup v-model="formData.accessLevel" as-button :options="accessLevelOptions" />
      </FlotoFormItem>
      <MRow>
        <MCol :sm="6" :size="12">
          <FlotoFormItem
            v-if="formData.accessLevel === 'specific_user'"
            id="user-dropdown"
            :model-value="formData.userId"
            rules="required|nonzero"
            :label="tc('user')"
          >
            <FlotoRequesterPicker
              v-model="formData.userId"
              as-input
              mandatory-selection
              :filters="{ allowToLogin: true }"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'RestIntegrationForm' })

import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import TransientInfo from './transient-info.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'

const { t, tc, __tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const accessLevelOptions = [
  { text: __tc('any_user'), value: 'any_user' },
  { text: __tc('specific_user'), value: 'specific_user' },
]

const disabled = computed(() => {
  if (props.formData.id && !props.formData.canEdit) {
    return true
  }
  return false
})

watch(
  () => props.formData.accessLevel,
  () => {
    props.resetForm({
      ...props.formData,
      userId: 0,
    })
  }
)
</script>
