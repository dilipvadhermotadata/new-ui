<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="getModuleRoute('user-survey', 'schedule-survey')"
              :title="t('value_schedule_survey', { value: t('edit') })"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="create-update-btn"
                    class="mx-1"
                    :loading="processing"
                    type="submit"
                    @click="submitForm"
                  >
                    {{ t('update') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="getModuleRoute('user-survey', 'schedule-survey')"
                    variant="default"
                    as-button
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <MRow :gutter="0" class="px-4">
            <MCol :lg="8" :sm="10" auto-size>
              <FlotoContentLoader :loading="loading">
                <ScheduleSurveyCreateForm
                  v-if="defaultValue.id"
                  ref="formRef"
                  :module-name="Constants.USER_SURVEY"
                  :processing="processing"
                  :avoid-default-value="false"
                  :default-value="defaultValue"
                  @submit="updateScheduleSurvey"
                />
              </FlotoContentLoader>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import Constants from '@constants'
import ScheduleSurveyCreateForm from './schedule-survey-create-form.vue'
import { updateScheduleSurveyApi, getScheduleSurveyApi } from '../../user-survey-api'

defineOptions({ name: 'UpdateScheduleSurvey' })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const formRef = ref(null)
const processing = ref(false)
const defaultValue = ref({})
const loading = ref(true)

// fetch schedule survey data
getScheduleSurveyApi(route.params.id).then(
  (data) => {
    loading.value = false
    defaultValue.value = data
  },
  () => router.replace({ name: '404' })
)

function submitForm() {
  formRef.value.submit()
}

function updateScheduleSurvey(data) {
  processing.value = true
  updateScheduleSurveyApi(data, data.id)
    .then(() => {
      router.push(getModuleRoute('user-survey', 'schedule-survey'))
    })
    .finally(() => (processing.value = false))
}
</script>
