<template>
  <FlotoContentLoader :loading="loading">
    <MRow :gutter="0">
      <MCol :size="6" auto-size>
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="__t('enabled')">
            <MSwitch
              id="slack-app-enabled"
              :checked="formData.enabled"
              :size="switchSize"
              @change="
                (v) => {
                  formData.enabled = v
                }
              "
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="formData.enabled"
            id="domain-name-input"
            v-model="formData.domainName"
            :placeholder="tc('domain_name')"
            rules="required|short_text"
            :label="tc('domain_name')"
          />
          <FlotoFormItem
            v-if="formData.enabled"
            id="client-id-input"
            v-model="formData.clientId"
            :placeholder="__t('client_id')"
            rules="required"
            :label="__t('client_id')"
          />
          <FlotoFormItem
            v-if="formData.enabled"
            id="client-secret-input"
            v-model="formData.clientSecret"
            :placeholder="__t('client_secret')"
            rules="required"
            :label="__t('client_secret')"
          />
          <FlotoFormItem
            v-if="formData.enabled"
            id="sharable-url-input"
            v-model="formData.sharableUrl"
            :placeholder="__t('sharable_url')"
            :label="__t('sharable_url')"
          />

          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
              <a
                v-if="sharableUrl && formData.enabled"
                class="mx-2"
                :href="sharableUrl"
                target="_blank"
              >
                <MButton class="mt-2 flex!" variant="default">
                  <img loading="lazy" src="/images/slack-icon.png" width="20px" height="20px" />
                  <span class="mx-2">{{ tc('slack') }}</span>
                </MButton>
              </a>
              <MButton id="update-btn" class="my-2" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink
                id="cancel-btn"
                class="my-2"
                :to="getModuleRoute('admin')"
                as-button
                variant="default"
              >
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import {
  getSlackAppConfigApi,
  updateSlackAppConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

defineOptions({ name: 'SlackAppConfig' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})
const sharableUrl = ref('')

// created logic
getSlackAppConfigApi().then((data) => {
  sharableUrl.value = data.sharableUrl
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateSlackAppConfigApi(formData.value)
    .then((data) => {
      sharableUrl.value = data.sharableUrl
      formData.value = data
    })
    .finally(() => (processing.value = false))
}
</script>
