<template>
  <FlotoFixedView :gutter="0" :no-height="false">
    <div class="flex flex-col h-100 overflow-x-hidden response-page">
      <MRow align="center" :gutter="0" justify="center">
        <MCol :size="8" class="my-4">
          <div v-if="linkExpired || surveySend" class="text-center my-2">
            <FlotoLink :to="homeRoute">
              <img loading="lazy" :src="companyLogo" height="50" class="ml-4" />
            </FlotoLink>
          </div>
          <MCard v-if="linkExpired">
            <h4 class="text-secondary-red text-center">
              {{ errorMessage }}
            </h4>
          </MCard>
          <MCard v-else-if="!surveySend" shadow>
            <template #header>
              <MRow>
                <MCol :size="12">
                  <MRow>
                    <MCol :size="4">
                      <FlotoLink :to="homeRoute">
                        <img
                          loading="lazy"
                          align="left"
                          :src="companyLogo"
                          height="70"
                          class="ml-4"
                        />
                      </FlotoLink>
                    </MCol>
                    <MCol class="flex flex-col items-center justify-center" :size="4">
                      <div class="w-full flex-1 flex flex-col text-primary items-center">
                        <FlotoRichEditor :model-value="userSurvey.surveyTitle" disabled />
                      </div>
                      <small>
                        {{ tc('total_question', 2) }}:
                        <b>{{ totalQuestions }}</b>
                      </small>
                      <small>
                        {{ tc('answered') }}: <b>{{ totalAnswered }}</b>
                      </small>
                    </MCol>
                    <MCol :size="4" align="right">
                      <MRow>
                        <MCol :size="12">
                          <small>
                            {{ tc('requester') }}: <b>{{ requesterName }}</b>
                          </small>
                        </MCol>
                        <MCol :size="12">
                          <small>
                            {{ tc('current_time') }}:
                            <b>{{ currentTime }}</b>
                          </small>
                          <br />
                          <small>
                            {{ tc('expiring_on') }}:
                            <b>{{ formatDateTime(userSurvey.surveyEndDate) }}</b>
                          </small>
                        </MCol>
                      </MRow>
                    </MCol>
                  </MRow>
                </MCol>
              </MRow>
            </template>
            <div class="content-scroll">
              <template v-if="userSurvey.surveySummary">
                <div>
                  <small class="text-neutral-light">
                    {{ t('survey_summary_description') }}
                  </small>
                </div>
                <div class="description">
                  <FlotoReadMore :height="20 * 3">
                    <FlotoRichEditor :model-value="userSurvey.surveySummary" disabled />
                  </FlotoReadMore>
                  <MDivider />
                </div>
              </template>
              <FlotoContentLoader :loading="loading">
                <FlotoForm @submit="handleSubmit">
                  <div class="-mx-2">
                    <FormHelperProvider>
                      <FormConsumer
                        v-if="customFields.length"
                        v-model="formData.fieldValueDetails"
                        :form-fields="customFields"
                        :with-submit="false"
                        :module-name="constants.USER_SURVEY"
                      />
                    </FormHelperProvider>
                  </div>
                  <FlotoFormItem
                    v-if="userSurvey.allowComments"
                    v-model="formData.additionalComments"
                    type="textarea"
                    :label="tc('additional_comment', 2)"
                    :placeholder="tc('additional_comment', 2)"
                    :rows="5"
                    rules="max:255"
                  />
                  <template #submit>
                    <MRow>
                      <MCol :size="12" align="center">
                        <MButton type="submit" :loading="processing">
                          {{ t('submit') }}
                        </MButton>
                      </MCol>
                    </MRow>
                  </template>
                </FlotoForm>
              </FlotoContentLoader>
            </div>
          </MCard>
          <MCard v-else class="text-center">
            <template #header>
              <h2 class="text-primary m-0">{{ tc('survey') }}</h2>
            </template>
            <h4 class="text-secondary-green">{{ message }}</h4>
          </MCard>
          <ConfirmSubmitModal
            v-if="showConfirmModal"
            :module-name="constants.USER_SURVEY"
            @confirm="update"
            @hide="showConfirmModal = false"
          >
            <template #message>
              {{
                t('confirm_submit', {
                  resource: tc(constants.USER_SURVEY),
                  resources: tc(constants.USER_SURVEY, 2),
                })
              }}
            </template>
          </ConfirmSubmitModal>
        </MCol>
      </MRow>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import moment from 'moment'
import api from '@/api'
import { transformForm } from '@/data/form'
import { transformUserSurvey, transformSurveyResponseForServer } from '@/data/user-survey'
import FormConsumer from '@/components/form-consumer.vue'
import FormHelperProvider from '@/components/form-helper/form-helper-provider.vue'
import ConfirmSubmitModal from './confirm-submit-modal.vue'
import { useBrandingComposable } from '@/composables/useBranding'
import { useBrandingComputed } from '@/state/branding/helpers'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import constants from '@/constants'
import { getPendingSurveyFormApi, savePendingSurveyResponseApi } from '../user-survey-response-api'

defineOptions({
  name: 'SurveyResponsePage',
})

const route = useRoute()
const { t, tc } = useI18n()
const { companyLogo, homeRoute } = useBrandingComposable()
const { companyFavicon } = useBrandingComputed()

// Only the submit path reports an already-recorded response as an error
// (US_RESPONSE_ALREADY_RECORDED); a form load returns alreadySubmitted instead.
const ALREADY_SUBMITTED_CODE = '1864'

const showConfirmModal = ref(false)
const surveySend = ref(false)
const loading = ref(true)
const processing = ref(false)
const formData = ref({
  fieldValueDetails: {},
  additionalComments: '',
})
const linkExpired = ref(false)
const errorMessage = ref(null)
const userSurvey = ref({})
const customFields = ref([])
const requesterName = ref('')
const currentTime = ref(moment().format('ddd, MMM DD, YYYY hh:mm A'))
const message = ref('')

const uarToken = computed(() => route.query.uarToken)
const surveyId = computed(() => route.query.surveyId)
// surveyId is interpolated into a request path, so a crafted link must not be
// able to point the user's authenticated session at an arbitrary endpoint.
const isValidSurveyId = computed(() => /^\d+$/.test(String(surveyId.value || '')))

const isAlreadySubmitted = (e) => String(e?.response?.data?.code) === ALREADY_SUBMITTED_CODE

function showAlreadySubmitted() {
  message.value = t('survey_already_submitted')
  surveySend.value = true
}

const totalQuestions = computed(() => customFields.value.length)

const totalAnswered = computed(() => {
  let count = 0
  const details = formData.value?.fieldValueDetails
  if (details && typeof details === 'object') {
    Object.values(details).forEach((value) => {
      if (value != null && String(value).length > 0 && value !== 0) {
        count += 1
      }
    })
  }
  return count
})

const formatDateTime = (value) => datetime(value)

watch(
  companyFavicon,
  (newValue) => {
    if (newValue) {
      const link = document.querySelector("link[rel*='icon']")
      if (link) {
        link.type = 'image/x-icon'
        link.rel = 'shortcut icon'
        link.href = newValue
      }
    }
  },
  { immediate: true }
)

function handleSubmit() {
  showConfirmModal.value = true
}

function update() {
  // The digit guard is a security control, so it gates every use of surveyId,
  // not just the load path.
  if (!uarToken.value && !isValidSurveyId.value) {
    linkExpired.value = true
    errorMessage.value = t('link_expired')
    return
  }
  processing.value = true
  const payload = transformSurveyResponseForServer(formData.value)
  const request = uarToken.value
    ? api.post('/public/user_survey/saveresponse', payload, {
        params: {
          uarToken: uarToken.value,
        },
        notification: {
          error: {
            message: t('error'),
          },
        },
      })
    : savePendingSurveyResponseApi(surveyId.value, payload)
  request
    .then(() => {
      message.value = t('thank_you_survey')
      surveySend.value = true
    })
    .catch((e) => {
      // A second, stale tab submitting the same survey: show the outcome
      // instead of letting it look like a failed submit.
      if (isAlreadySubmitted(e)) {
        showAlreadySubmitted()
      }
    })
    .finally(() => {
      processing.value = false
    })
}

onMounted(() => {
  let request
  if (uarToken.value) {
    request = api.get('/public/user_survey/form', {
      params: {
        uarToken: uarToken.value,
      },
      notify: false,
    })
  } else if (isValidSurveyId.value) {
    request = getPendingSurveyFormApi(surveyId.value)
  } else {
    linkExpired.value = true
    errorMessage.value = t('link_expired')
    loading.value = false
    return
  }
  request
    .then((response) => {
      if (response.alreadySubmitted) {
        showAlreadySubmitted()
        return
      }
      const form = transformForm(response.form)
      customFields.value = form.fields || []
      userSurvey.value = transformUserSurvey(response.userSurvey)
      requesterName.value = response.requesterName
    })
    .catch((e) => {
      linkExpired.value = true
      errorMessage.value = e.response?.data?.userMessage || t('link_expired')
    })
    .finally(() => {
      loading.value = false
    })
})
</script>

<style scoped>
.response-page .content-scroll {
  max-height: calc(100vh - 250px);
  padding: 0 32px 10px;
  overflow-x: hidden;
  overflow-y: auto;
}
</style>

<style>
.response-page .ant-card-body {
  padding-right: 0 !important;
  padding-left: 0 !important;
}
</style>
