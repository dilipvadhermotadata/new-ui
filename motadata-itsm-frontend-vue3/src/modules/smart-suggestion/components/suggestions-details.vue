<template>
  <FlotoScrollView class="h-full">
    <FlotoContentLoader :loading="loading">
      <FlotoForm ref="formRef" @submit="updateSuggestions">
        <MRow class="mb-0 px-4" :gutter="0">
          <MCol :size="12">
            <FlotoFormItem
              id="enabled-switch"
              class="switch-form-item"
              :label="tc('enable_field_suggestion', { moduleName })"
            >
              <MSwitch
                :checked="data.fieldSuggestion"
                class="mr-2"
                :size="switchSize"
                @change="data.fieldSuggestion = $event"
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="data.fieldSuggestion" :size="4">
            <FlotoFormItem id="accuracy-level" :label="tc('accuracy_level')">
              <SliderPicker
                v-model="data.minAccuracyLevel"
                :min="70"
                :max="90"
                :marks="marks"
                :tip-formatter="tipFormatter"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template v-if="data.fieldSuggestion">
          <MRow
            v-for="(group, groupName) in supportData"
            :key="groupName"
            class="mb-2 px-4"
            :gutter="0"
          >
            <MCol :size="6" class="mb-2">
              <h4 class="text-primary font-semibold">{{ groupName }}</h4>
              <MDivider class="mt-1" />
              <MRow>
                <MCol v-for="groupItem in group" :key="groupItem.paramName" class="my-2" :size="12">
                  <MCheckbox
                    :checked="data.fields.indexOf(groupItem.paramName) >= 0"
                    @change="toggle(groupItem.paramName)"
                  >
                    {{ groupItem.name }} {{ displayAccuracy(groupItem) }}
                  </MCheckbox>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
          <MRow v-if="(data.fields || []).indexOf('knowledge_base') >= 0" class="px-4" :gutter="0">
            <MCol :size="6" class="mb-2">
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem
                    v-model="data.notificationText"
                    type="textarea"
                    rules="subject"
                    :rows="3"
                    :placeholder="t('notification_text')"
                    :label="t('notification_text')"
                  />
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </template>
        <MRow class="px-4" :gutter="0">
          <MCol :size="6">
            <MDivider class="mt-0" />
          </MCol>
        </MRow>
        <MRow class="px-4" :gutter="0">
          <MCol v-if="Object.keys(supportData).length" :size="6" class="!flex !justify-end">
            <TrainModelBtn
              :fields="trainModelFields"
              :module-name="moduleName"
              :support-data="supportData"
            />
            <MButton id="update-btn" :loading="processing" @click="submitForm">
              {{ t('update') }}
            </MButton>
            <FlotoLink
              id="cancel-btn"
              as-button
              variant="default"
              :to="getModuleRoute('admin', '')"
            >
              {{ t('cancel') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </FlotoForm>
    </FlotoContentLoader>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import SliderPicker from '@/components/numeric-slider/slider-picker.vue'
import {
  smartSuggestionsApi,
  smartSuggestionsSupportedDataApi,
  updateSmartSuggestionsApi,
  smartSuggestionsAccuracyApi,
} from '../smart-suggestions-api'
import TrainModelBtn from './train-model-btn.vue'
import { availableSmartFields } from '../helpers/utils'

defineOptions({ name: 'SuggestionsDetails' })

const props = defineProps({
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

// Non-reactive instance properties
const allowedFieldsForTrainModel = availableSmartFields
const switchSize = 'small'

// Reactive data
const formRef = ref(null)
const loading = ref(true)
const trainProcessing = ref(false)
const supportData = ref({})
const processing = ref(false)
const data = ref({
  fields: [],
})
const accuracyData = ref({})

const marks = computed(() => {
  return {
    70: {
      style: {
        color: '#f04e3e',
      },
      label: '70%',
    },
    90: {
      style: {
        color: '#89c540',
      },
      label: '90%',
    },
    ...{
      [data.value.minAccuracyLevel]: {
        style: {
          color: '#009ddc',
        },
        label: `${data.value.minAccuracyLevel}%`,
      },
    },
  }
})

const trainModelFields = computed(() => {
  return data.value.fields
  // return data.value.fields.filter(
  //   (f) => allowedFieldsForTrainModel.indexOf(f) >= 0
  // )
})

function tipFormatter() {
  return `${data.value.minAccuracyLevel}%`
}

function displayAccuracy(groupItem) {
  const accuracy = ((accuracyData.value[groupItem.paramName] || [])[0] || {}).accuracy
  return accuracy ? `(${tc('current_accuracy')} ${accuracy}%)` : ''
}

// Update lives inside the form, but submit via ref so FlotoForm validates first.
function submitForm() {
  formRef.value?.submit()
}

function updateSuggestions() {
  processing.value = true
  const apiFn = updateSmartSuggestionsApi
  apiFn(props.moduleName, data.value)
    .then((result) => {
      data.value = result
      getAccuracyData()
    })
    .finally(() => (processing.value = false))
}

function getSupportedData() {
  return smartSuggestionsSupportedDataApi(props.moduleName).then((result) => {
    supportData.value = result
  })
}

function getAccuracyData() {
  return smartSuggestionsAccuracyApi(props.moduleName).then((result) => {
    accuracyData.value = result
  })
}

function getSuggestions() {
  const apiFn = smartSuggestionsApi
  return apiFn(props.moduleName).then((result) => {
    data.value = result
  })
}

function toggle(paramName) {
  if (data.value.fields.indexOf(paramName) >= 0) {
    data.value = {
      ...data.value,
      fields: data.value.fields.filter((d) => d !== paramName),
    }
  } else {
    data.value = {
      ...data.value,
      fields: [...data.value.fields, paramName],
    }
  }
}

// created() logic — runs at top level
getAccuracyData()
getSupportedData()
  .then(() => getSuggestions())
  .then(() => (loading.value = false))
</script>
