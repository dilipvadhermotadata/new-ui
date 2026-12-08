<template>
  <MRow :gutter="0">
    <MCol :size="12" class="px-2">
      <FlotoFormItem
        id="name-input"
        v-model="formData.name"
        :placeholder="t('name')"
        rules="required|short_text"
        :label="t('name')"
      />
      <FlotoFormItem id="identity-provider-input" :label="tc('identity_provider')">
        <MRadioGroup v-model="formData.ssoProvider" as-button :options="ssoProviderOptions" />
      </FlotoFormItem>
      <template v-if="formData.ssoProvider === 'custom'">
        <FlotoFormItem id="logo-picker" :label="tc('idp_logo')">
          <FlotoAttachment
            v-model="formData.ssoIcon"
            :max-files="1"
            ignore-preference-validation
            :allowed-extensions="['png', 'jpeg', 'jpg']"
            use-public-api
          />
        </FlotoFormItem>
        <FlotoFormItem
          id="button-btn-name-input"
          v-model="formData.loginButtonText"
          :placeholder="t('name')"
          rules="short_text"
          :label="t('login_button_name')"
        />
      </template>
      <FlotoFormItem id="auto-create-user" :label="__t('auto_create_user')">
        <MSwitch
          :checked="formData.autoCreateUser"
          size="small"
          @change="formData.autoCreateUser = $event"
        />
      </FlotoFormItem>
      <FlotoFormItem
        id="entity-id-input"
        v-model="formData.idpEntityId"
        rules="required"
        :label="__t('idp_entity_id')"
        :placeholder="__t('idp_entity_id')"
      />
      <FlotoFormItem
        id="idp-login-url-input"
        v-model="formData.idpLoginUrl"
        rules="required"
        :label="__t('idp_login_url')"
        :placeholder="__t('idp_login_url')"
      />
      <FlotoFormItem
        id="idp-logout-url-input"
        v-model="formData.idpLogoutUrl"
        :label="__t('idp_logout_url')"
        :placeholder="__t('idp_logout_url')"
      />
      <FlotoFormItem
        id="idp-security-certificate-input"
        v-model="formData.idpFingerprint"
        rules="required"
        :label="__t('idp_security_certificate')"
        :rows="4"
        type="textarea"
        :placeholder="__t('idp_security_certificate')"
      />
      <FlotoFormItem read-only :label="__t('sp_entity_id')">
        <MInput id="sp-entity-id-input" :value="formData.spEntityId" disabled>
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
      <FlotoFormItem :label="__t('assertion_consumer_url')">
        <MInput id="assertion-consumer-url-input" v-model="formData.spAssertionUrl">
          <template v-slot:addonAfter>
            <MTooltip placement="topLeft">
              <template v-slot:trigger>
                <div
                  class="cursor-pointer"
                  @mouseleave="copySpAssertionUrl = false"
                  @click="handleSpAssertionUrl"
                >
                  <MIcon name="copy" class="action-menu-icon current-color" />
                </div>
              </template>
              {{ copySpAssertionUrl ? __t('copied') : __t('click_to_copy') }}
            </MTooltip>
          </template>
        </MInput>
      </FlotoFormItem>
      <FlotoFormItem :label="__t('sp_single_logout_url')">
        <MInput id="sp-single-logout-url-input" v-model="formData.spSingleLogoutUrl">
          <template v-slot:addonAfter>
            <MTooltip placement="topLeft">
              <template v-slot:trigger>
                <div
                  class="cursor-pointer"
                  @mouseleave="copySpSingleLogoutUrl = false"
                  @click="handleSpSingleLogoutUrl"
                >
                  <MIcon name="copy" class="action-menu-icon current-color" />
                </div>
              </template>
              {{ copySpSingleLogoutUrl ? __t('copied') : __t('click_to_copy') }}
            </MTooltip>
          </template>
        </MInput>
      </FlotoFormItem>
      <FlotoFormItem id="sp-public-key" :label="__t('sp_public_key')">
        <FlotoAttachment
          v-model="formData.spPublicKeyFiles"
          :max-files="1"
          ignore-preference-validation
        />
      </FlotoFormItem>
      <FlotoFormItem id="sp-private-key" :label="__t('sp_private_key')">
        <FlotoAttachment
          v-model="formData.spPrivateKeyFiles"
          :max-files="1"
          ignore-preference-validation
        />
      </FlotoFormItem>
      <FlotoFormItem v-if="formData.id" :label="__t('sp_metadata_file')">
        <FlotoDownloadLink :file-name="downloadDetails.fileName" :url="downloadDetails.url">
          <template v-slot:trigger="{ downloading }">
            <MButton id="download-btn" :loading="downloading">
              {{ t('download') }}
            </MButton>
          </template>
        </FlotoDownloadLink>
      </FlotoFormItem>
      <SsoConfigMapping v-model="formData.attributes" :mapping-key-options="mappingKeyOptions" />
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import SsoConfigMapping from './sso-config-mapping-input.vue'

defineOptions({ name: 'SsoConfigForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  mappingKeyOptions: {
    type: Array,
    default() {
      return []
    },
  },
  ssoProviderOptions: { type: Array, required: true },
})

const { t, tc, __t } = useI18n()
const switchSize = 'small'

const copySpEntityId = ref(false)
const copySpAssertionUrl = ref(false)
const copySpSingleLogoutUrl = ref(false)

const downloadDetails = computed(() => {
  return {
    url: `sso/saml/metadata/${props.formData.id}`,
    fileName: `serviceops_metadata_${props.formData.spEntityId}.xml`,
  }
})

function handleSpEntityId() {
  copyToClipboard(props.formData.spEntityId)
  copySpEntityId.value = true
}

function handleSpAssertionUrl() {
  copyToClipboard(props.formData.spAssertionUrl)
  copySpAssertionUrl.value = true
}

function handleSpSingleLogoutUrl() {
  copyToClipboard(props.formData.spSingleLogoutUrl)
  copySpSingleLogoutUrl.value = true
}
</script>
