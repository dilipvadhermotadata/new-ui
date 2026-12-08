<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="login-provider-input"
            rules="required"
            :label="tc('login_provider')"
            v-model="formData.customSsoProvider"
          >
            <FlotoDropdownPicker
              :model-value="formData.customSsoProvider"
              :disabled="Boolean(formData.id)"
              as-input
              :options="customSsoProviderOptions"
              @update:model-value="formData.customSsoProvider = $event"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
            <ProxyServerPicker
              v-model="formData.proxyConfigId"
              as-input
              searchable
              :placeholder="t('proxy_server')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem read-only :label="__t('sp_entity_id')">
            <MInput id="sp-entity-id-input" v-model="formData.spEntityId" disabled>
              <template v-slot:addonAfter>
                <MTooltip placement="topLeft">
                  <template v-slot:trigger>
                    <div
                      class="cursor-pointer"
                      @mouseleave="copySpEntityId = false"
                      @click="handleSpEntityId"
                    >
                      <MIcon name="copy" class="action-menu-icon current-color" />
                    </div>
                  </template>
                  {{ copySpEntityId ? __t('copied') : __t('click_to_copy') }}
                </MTooltip>
              </template>
            </MInput>
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem :label="t('login_url')">
            <MInput id="login-url-input" :value="spLoginUrl">
              <template v-slot:addonAfter>
                <MTooltip placement="topLeft">
                  <template v-slot:trigger>
                    <div
                      class="cursor-pointer"
                      @mouseleave="copySpLoginUrl = false"
                      @click="handleSpLoginUrl"
                    >
                      <MIcon name="copy" class="action-menu-icon current-color" />
                    </div>
                  </template>
                  {{ copySpLoginUrl ? __t('copied') : __t('click_to_copy') }}
                </MTooltip>
              </template>
            </MInput>
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
    <LoginProviderFields
      v-for="field in supportedAttributes"
      :key="field.name"
      :model-value="(formData.attributes || {})[field.key]"
      :field="field"
      @update:model-value="(formData.attributes || {})[field.key] = $event"
    />
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'
import LoginProviderFields from './login-provider-fields.vue'
import { getCustomSsoConfigMappingSupportedDataApi } from '../../api/custom-sso-config-api'

defineOptions({ name: 'CustomSsoConfigForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  customSsoProviderOptions: { type: Array, required: true },
})

const { t, tc, __t } = useI18n()
const switchSize = 'small'

const copySpEntityId = ref(false)
const copySpLoginUrl = ref(false)
const supportedAttributes = ref([])

const spLoginUrl = computed(() => {
  return `${window.location.origin}/api/public/customsso/${props.formData.spEntityId}/ssologin`
})

// created logic
getCustomSsoConfigMappingSupportedData()

function handleSpEntityId() {
  copyToClipboard(props.formData.spEntityId)
  copySpEntityId.value = true
}

function handleSpLoginUrl() {
  copyToClipboard(spLoginUrl.value)
  copySpLoginUrl.value = true
}

function getCustomSsoConfigMappingSupportedData() {
  return getCustomSsoConfigMappingSupportedDataApi(props.formData.customSsoProvider).then(
    (data) => {
      supportedAttributes.value = data
    }
  )
}
</script>
