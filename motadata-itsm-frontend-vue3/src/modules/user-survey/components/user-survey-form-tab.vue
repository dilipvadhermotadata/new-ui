<template>
  <div class="flex flex-col h-100">
    <FlotoForm :key="renderCount" @submit="handleUpdate">
      <h5 class="text-primary inline-block mr-1 flex-1">
        {{ t('basic_details') }}
      </h5>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.surveyTitle"
            :disabled="disabled"
            :placeholder="t('survey_title')"
            :label="t('survey_title')"
            rules="required|subject"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.minResponse"
            :disabled="disabled"
            :placeholder="`${tc('minimum_response')} (%)`"
            :label="`${tc('minimum_response')} (%)`"
            rules="required|numeric|min_value:20|max_value:100"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.surveySummary"
            :disabled="disabled"
            :placeholder="t('survey_summary')"
            :label="t('survey_summary')"
            rules="description"
            type="textarea"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem :validation-label="tc('additional_comment', 2)">
            <MCheckbox v-model:checked="formData.allowComments" :disabled="disabled" class="mt-6">
              {{ tc('additional_comment', 2) }}
            </MCheckbox>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-slot:submit="{ submit }">
        <div class="flex justify-end">
          <MButton :disabled="disabled" @click="submit">
            {{ tc('submit') }}
          </MButton>
        </div>
      </template>
    </FlotoForm>
    <MDivider />
    <MRow style="height: calc(100vh - 450px); min-height: 300px">
      <MCol :size="4" class="h-full overflow-y-auto">
        <Controls
          :controls-title="t('question_type')"
          :excluded="excludedControls"
          :disabled="disabled"
        />
      </MCol>
      <!-- Preview pins its canvas to h-full, so inside this fixed-height row the
           questions overflow the panel instead of scrolling — hence overflow-y-auto. -->
      <MCol :size="8" class="flex flex-col left-shadow-only h-full overflow-y-auto">
        <Preview
          :disabled="disabled"
          :allow-split-field="false"
          :module-name="Constants.USER_SURVEY"
          :preview-title="tc('question', 2)"
          :hide-action="disabled"
          class="h-full"
        />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import Controls from '@/modules/form/components/controls.vue'
import Preview from '@/modules/form/components/preview.vue'
import { methods } from '@/modules/form/state'
import { getFormApi } from '@/modules/form/form-api'
import { getScheduleSurveyApi } from '../user-survey-api'

defineOptions({ name: 'UserSurveyFormTab' })

const props = defineProps({
  moduleName: {
    type: String,
    default: Constants.USER_SURVEY,
  },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  isDataLoaded: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

const excludedControls = [
  'text',
  'number',
  'url',
  'currency',
  'textarea',
  'datetime',
  'checkbox',
  'upload',
  'section',
  'dependent',
  'api',
  'dynamic',
  'richtextarea',
]

const formData = ref(props.moduleName === Constants.USER_SURVEY ? { ...props.resource } : {})
const renderCount = ref(1)

function handleUpdate() {
  formData.value = Pick(
    formData.value,
    'id',
    'surveyTitle',
    'surveySummary',
    'minResponse',
    'allowComments'
  )
  props.updateApi(
    { ...formData.value, minResponse: +formData.value.minResponse },
    props.resource.id
  )
}

// created logic
methods.reset()
methods.setCurrentModule(props.moduleName)
methods
  .init(() => Promise.resolve([]))
  .then(() => getFormApi(props.moduleName, props.resource.id))
  .then((response) => {
    methods.setParentResourceId(response.id)
    methods.setFormElements(response.fields.map((f) => ({ ...f, canDelete: true })))
    methods.setLoading(false)
    methods.setInitialized(true)
  })

if (props.moduleName === Constants.USER_SURVEY_SCHEDULE) {
  if (props.isDataLoaded) {
    formData.value = { ...props.resource }
    renderCount.value = renderCount.value + 1
  } else {
    getScheduleSurveyApi(props.resource.id).then((data) => {
      formData.value = Pick(
        data,
        'id',
        'surveyTitle',
        'surveySummary',
        'minResponse',
        'allowComments'
      )
      renderCount.value = renderCount.value + 1
    })
  }
}
</script>

<style lang="less" scoped>
// left-shadow-only paints a 15px page-background strip at its bottom edge to mask
// the box-shadow's bleed. This column scrolls, so that strip rides with the content
// and paints over whichever question sits under it — Bug 43103. No bleed to mask here.
.left-shadow-only::after {
  content: none;
}
</style>
