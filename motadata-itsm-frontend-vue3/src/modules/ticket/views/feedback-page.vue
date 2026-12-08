<template>
  <FlotoScrollView>
    <MRow align="center" :gutter="0" justify="center" class="h-100">
      <MCol :size="8" class="my-4">
        <div class="justify-center flex my-2">
          <FlotoLink :to="homeRoute">
            <img loading="lazy" :src="companyLogo" class="ml-4 h-[50px]" />
          </FlotoLink>
        </div>
        <MCard v-if="linkExpired">
          <h4 class="text-secondary-red text-center">
            {{ errorMessage }}
          </h4>
        </MCard>
        <MCard v-else-if="!feedbackSend" shadow>
          <template #header>
            <h5 class="text-primary m-0">
              <div>{{ request.name }}: {{ request.subject }}</div>
              <small class="text-neutral-light font-normal">
                {{ formatDateTime(request.createdAt) }}
              </small>
            </h5>
          </template>
          <FlotoReadMore v-if="request.description">
            <FlotoRichEditor :model-value="request.description" :disabled="true" />
          </FlotoReadMore>
          <MDivider v-if="request.description" />
          <FlotoContentLoader :loading="loading">
            <FormConsumer
              v-if="customFields.length"
              v-model="data"
              :form-fields="customFields"
              :apply-form-rules="false"
              :module-name="constants.FEEDBACK"
              @submit="handleSubmit"
            >
              <template #submit>
                <MButton type="submit" :loading="processing">
                  <slot name="submit-text">{{ t('send') }}</slot>
                </MButton>
              </template>
              <template #reset>
                <span />
              </template>
            </FormConsumer>
          </FlotoContentLoader>
        </MCard>
        <MCard v-else>
          <template #header>
            <h2 class="text-primary !font-medium m-0">{{ t('feedback') }}</h2>
          </template>
          <h4 class="text-secondary-green">{{ message }}</h4>
        </MCard>
      </MCol>
    </MRow>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useBrandingComputed } from '@/state/branding/helpers'
import { usePreferenceMethods } from '@/state/preference/helpers'
import FormConsumer from '@/components/form-consumer.vue'
import api from '@/api'
import { transformForm } from '@/data/form'
import { transformFeedbackForServer, transformTicketForList } from '@/data/ticket'
import datetime from '@/filters/datetime'
import constants from '@/constants'
import { useBrandingComposable } from '@/composables/useBranding'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FeedbackPage',
})

// Composables
const route = useRoute()
const { t } = useI18n()
const { fetchTenantPreferences } = usePreferenceMethods()

// Branding composables - matches Vue 2 BrandingMixin
const { companyFavicon } = useBrandingComputed()
const { companyLogo, homeRoute } = useBrandingComposable()
// Reactive data
const feedbackSend = ref(false)
const loading = ref(true)
const processing = ref(false)
const data = ref({
  rating: 3,
})
const linkExpired = ref(false)
const errorMessage = ref(null)
const request = ref({})
const customFields = ref([])
const message = ref('')

// Helper function
const formatDateTime = (value) => {
  return datetime(value)
}

// Watch for favicon changes - matches Vue 2 watcher
watch(
  companyFavicon,
  (newValue) => {
    if (newValue) {
      let link = document.querySelector("link[rel*='icon']")
      if (link) {
        link.type = 'image/x-icon'
        link.rel = 'shortcut icon'
        link.href = newValue
      }
    }
  },
  { immediate: true }
)

// Methods
const handleSubmit = (formData) => {
  processing.value = true
  const uarToken = route.query.uarToken

  api
    .post('/public/request/feedback', transformFeedbackForServer(formData), {
      params: {
        uarToken,
      },
    })
    .then(() => {
      message.value = t('thank_you_feedback')
      feedbackSend.value = true
    })
    .finally(() => {
      processing.value = false
    })
}

// Lifecycle - matches Vue 2 created() hook
onMounted(() => {
  fetchTenantPreferences()

  const uarToken = route.query.uarToken

  if (uarToken) {
    api
      .get('/public/feedback/form', {
        params: {
          uarToken,
        },
        notify: false,
      })
      .then((response) => {
        const form = transformForm(response.form)
        customFields.value = form.fields || []
        request.value = transformTicketForList(response.request)
      })
      .catch((e) => {
        linkExpired.value = true
        errorMessage.value = e.response?.data?.userMessage
      })
      .finally(() => {
        loading.value = false
      })
  }
})
</script>
