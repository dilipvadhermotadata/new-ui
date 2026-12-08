<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow v-if="availableFields.indexOf('minQuestionsInSurvey') >= 0">
            <MCol :size="6">
              <FlotoFormItem
                id="min-questions-in-survey-input"
                v-model="formData.minQuestionsInSurvey"
                :label="tc('minimum_questions_in_survey')"
                rules="nonzero|min_value:1|max_value:30"
                type="number"
                :precision="0"
              />
            </MCol>
          </MRow>
          <MRow v-if="availableFields.indexOf('minAudienceSize') >= 0">
            <MCol :size="6">
              <FlotoFormItem
                id="min-audience-size-input"
                v-model="formData.minAudienceSize"
                :label="tc('minimum_audience_size')"
                rules="nonzero|min_value:3|max_value:100"
                type="number"
                :precision="0"
              />
            </MCol>
          </MRow>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end mb-2">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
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
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { getTenantPrefrencesApi, updateTenantPrefrencesApi } from '../tenant-prefrences-api'

defineOptions({ name: 'SurveyPrefrencesForm' })

const props = defineProps({
  availableFields: {
    type: Array,
    default() {
      return []
    },
  },
  type: { type: String, required: true },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { fetchTenantPreferences } = usePreferenceMethods()

const loading = ref(true)
const processing = ref(false)
const formData = reactive({})

getTenantPrefrencesApi().then((data) => {
  Object.assign(formData, data)
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, props.type)
    .then((data) => {
      Object.assign(formData, data)
      fetchTenantPreferences()
    })
    .finally(() => (processing.value = false))
}
</script>
