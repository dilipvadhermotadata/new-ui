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
              :title="t('value_schedule_survey', { value: t('create') })"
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
                    {{ t('create') }}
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
              <ScheduleSurveyCreateForm
                ref="formRef"
                :module-name="Constants.USER_SURVEY"
                :processing="processing"
                :avoid-default-value="false"
                :default-value="defaultValue"
                @submit="createScheduleSurvey"
              />
            </MCol>
          </MRow>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import Constants from '@constants'
import ScheduleSurveyCreateForm from './schedule-survey-create-form.vue'
import { createScheduleSurveyApi } from '../../user-survey-api'

defineOptions({ name: 'CreateScheduleSurvey' })

const { t } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const formRef = ref(null)
const processing = ref(false)
const defaultValue = ref({
  flotoSchedule: {},
  excludeTechnicians: true,
})

function submitForm() {
  formRef.value.submit()
}

function createScheduleSurvey(data) {
  processing.value = true
  createScheduleSurveyApi(data)
    .then((data) => {
      router.push(
        getModuleRoute('user-survey', 'schedule-survey-form', {
          params: {
            id: data.id,
          },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
