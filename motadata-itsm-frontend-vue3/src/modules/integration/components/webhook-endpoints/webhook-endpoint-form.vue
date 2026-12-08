<template>
  <MRow>
    <MCol :size="12">
      <FlotoFormItem
        id="name-input"
        v-model="formData.name"
        :label="tc('name')"
        :placeholder="tc('name')"
        rules="required"
      />
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="name-input"
        v-model="formData.webhookEndPointName"
        :label="tc('webhook_end_point_name')"
        placeholder="webhook-endpoint"
        :addon-before="webhookEndPointNamePrefix"
        class="webhook-identifier-input"
        :disabled="formData.id"
        rules="required|webhook_endpoint_url|max:255"
      />
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :label="tc('description')"
        :placeholder="tc('description')"
        type="textarea"
        :rows="3"
      />
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="app-type"
        :label="tc('webhook_auth_type')"
        :model-value="formData.webhookAuthType"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="formData.webhookAuthType"
          as-input
          :placeholder="tc('select')"
          :options="webhookAuthTypes"
        />
      </FlotoFormItem>
    </MCol>
    <template v-if="formData.webhookAuthType === 'auth_header'">
      <MCol :size="12">
        <FlotoFormItem :label="tc('endpoint_url')">
          <MInput :model-value="endPointUrl" disabled>
            <template v-slot:addonAfter>
              <MTooltip placement="topLeft">
                <template v-slot:trigger>
                  <div
                    class="cursor-pointer"
                    @mouseleave="copyEndpointUrl = false"
                    @click="handleCopy('endPointUrl')"
                  >
                    <MIcon name="copy" class="action-menu-icon current-color" />
                  </div>
                </template>
                {{ copyEndpointUrl ? tc('copied') : tc('click_to_copy') }}
              </MTooltip>
            </template>
          </MInput>
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem :label="tc('auth_key')">
          <MInput :model-value="authKey" disabled>
            <template v-slot:addonAfter>
              <MTooltip placement="topLeft">
                <template v-slot:trigger>
                  <div
                    class="cursor-pointer"
                    @mouseleave="copyAuthKey = false"
                    @click="handleCopy('authKey')"
                  >
                    <MIcon name="copy" class="action-menu-icon current-color" />
                  </div>
                </template>
                {{ copyAuthKey ? tc('copied') : tc('click_to_copy') }}
              </MTooltip>
            </template>
          </MInput>
        </FlotoFormItem>
      </MCol>
    </template>
    <MCol v-if="formData.webhookAuthType === 'auth_query_param'" :size="12">
      <FlotoFormItem :label="tc('auth_query_parameter')">
        <MInput :model-value="authQuery" disabled>
          <template v-slot:addonAfter>
            <MTooltip placement="topLeft">
              <template v-slot:trigger>
                <div
                  class="cursor-pointer"
                  @mouseleave="copyAuthQuery = false"
                  @click="handleCopy('authQuery')"
                >
                  <MIcon name="copy" class="action-menu-icon current-color" />
                </div>
              </template>
              {{ copyAuthQuery ? tc('copied') : tc('click_to_copy') }}
            </MTooltip>
          </template>
        </MInput>
      </FlotoFormItem>
    </MCol>

    <MDivider />
    <MCol :size="12">
      <FlotoFormItem
        id="action-type"
        :label="tc('webhook_action_type')"
        :model-value="formData.actionType"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="formData.actionType"
          as-input
          :placeholder="tc('select')"
          :options="actionTypes"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="formData.actionType === 'plugin'" :size="12">
      <FlotoFormItem
        id="identifier-picker"
        rules="required|nonzero"
        :label="tc('plugin')"
        :model-value="formData.pluginIdentifier"
      >
        <PluginPicker v-model="formData.pluginIdentifier" as-input />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'WebhookEndpointForm' })

import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import PluginPicker from '@modules/plugin-server/components/plugin-picker.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { getWebhookAuthToken } from '../../webhook-endpointa-api'

const { tc } = useI18n()

const props = defineProps({
  formData: {
    type: Object,
    required: true,
  },
})

const { tenantPrefrences } = usePreferenceComputed()

const copyEndpointUrl = ref(false)
const copyAuthKey = ref(false)
const copyAuthQuery = ref(false)

const webhookAuthTypes = [
  {
    text: tc('auth_header'),
    value: 'auth_header',
    key: 'auth_header',
  },
  {
    text: tc('auth_query_param'),
    value: 'auth_query_param',
    key: 'auth_query_param',
  },
]

const actionTypes = [
  {
    text: tc('execute_plugin'),
    value: 'plugin',
    key: 'plugin',
  },
]

const webhookEndPointNamePrefix = computed(() => {
  return `${tenantPrefrences.value?.baseUrl?.value || ''}/api/webhook/`
})

const endPointUrl = computed(() => {
  return `${webhookEndPointNamePrefix.value}${props.formData.webhookEndPointName || ''}`
})

const authKey = computed(() => {
  return `Apikey ${props.formData.authKey}`
})

const authQuery = computed(() => {
  return `${endPointUrl.value}?auth=${props.formData.authKey}`
})

// Vue 2 created() logic -> top-level in script setup
if (!props.formData.id) {
  getAuthToken()
}

function getAuthToken() {
  getWebhookAuthToken().then((data) => {
    props.formData.authKey = data.authKey
  })
}

function handleCopy(field) {
  if (field === 'endPointUrl') {
    copyToClipboard(endPointUrl.value)
    copyEndpointUrl.value = true
  } else if (field === 'authKey') {
    copyToClipboard(authKey.value)
    copyAuthKey.value = true
  } else if (field === 'authQuery') {
    copyToClipboard(authQuery.value)
    copyAuthQuery.value = true
  }
}
</script>

<style lang="less">
// To remove the red border on addon after
.webhook-identifier-input {
  .@{ant-prefix}-input-group-addon {
    color: var(--page-text-color) !important;
    background-color: var(--page-background-color) !important;
    border: 1px solid var(--border-color) !important;
  }
}
</style>
