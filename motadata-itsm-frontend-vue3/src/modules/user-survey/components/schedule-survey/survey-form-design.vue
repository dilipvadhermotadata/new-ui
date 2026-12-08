<template>
  <FlotoFixedView>
    <FlotoContentLoader :loading="loading">
      <FlotoPageHeader
        :title="
          t('name_displayName_survey_form', {
            name: resource.name,
            displayName: resource.displayName,
          })
        "
        class="px-4"
        use-divider
      >
        <template v-slot:back-button>
          <slot name="before-title">
            <FlotoBackButton
              :to="getModuleRoute('user-survey', 'schedule-survey')"
              class="text-neutral-light mr-2"
            />
          </slot>
        </template>
      </FlotoPageHeader>
      <MCol :size="12" class="px-4">
        <MRow class="flex-no-wrap">
          <MCol class="transition-width main-detail-container">
            <UserSurveyFormTab
              v-if="resource.id"
              :module-name="Constants.USER_SURVEY_SCHEDULE"
              :resource="resource"
              :update-api="updateScheduleSurveyApi"
              is-data-loaded
            />
          </MCol>
        </MRow>
      </MCol>
    </FlotoContentLoader>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import Constants from '@constants'
import UserSurveyFormTab from '../user-survey-form-tab.vue'
import { updateScheduleSurveyApi, getScheduleSurveyApi } from '../../user-survey-api'

defineOptions({ name: 'SurveyFormDesign' })

const route = useRoute()
const { t } = useI18n()
const { getModuleRoute } = useModules()

const loading = ref(true)
const resource = ref({})

// created
function init() {
  getScheduleSurveyApi(route.params.id).then((data) => {
    resource.value = { ...data }
    loading.value = false
  })
}

init()
</script>
