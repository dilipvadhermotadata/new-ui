<template>
  <FlotoContentLoader :loading="loading">
    <MRow v-if="dashboard.length > 0">
      <MCol :size="12" class="!flex justify-end mb-2">
        <DownloadButton
          :button-text="tc('download')"
          :resource-id="resourceId"
          :resource="resource"
          :module-name="moduleName"
        >
          <template v-slot:trigger>
            <MTooltip class="mx-1">
              <template v-slot:trigger>
                <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                  <MIcon name="download" />
                </MButton>
              </template>
              {{ tc('download') }}
            </MTooltip>
          </template>
        </DownloadButton>
        <FlotoDownloadLink
          :file-name="`${resource.name}.pdf`"
          :url="`/analytics/download/print/${moduleName}/${resourceId}`"
          allow-background-download
        >
          <template v-slot:trigger="{ downloading }">
            <MButton :loading="downloading">
              {{ tc('print') }}
            </MButton>
          </template>
        </FlotoDownloadLink>
      </MCol>
    </MRow>
    <MRow v-if="allowComments" class="mb-2">
      <MCol :size="12">
        <AdditionalCommentsList :resource-id="resourceId" />
      </MCol>
    </MRow>
    <MRow v-for="item in dashboard" :key="item.id">
      <MCol :size="12" class="mb-2">
        <QuestionWidgetView class="flex-1" :filters="{}" :dashlet="item" disabled />
      </MCol>
      <MDivider />
    </MRow>
    <FlotoLoadError v-if="!loading && error">
      <MButton @click="getDashboard(1)">
        {{ t('reload') }}
      </MButton>
    </FlotoLoadError>
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import QuestionWidgetView from './question-widget-view.vue'
import DownloadButton from './download-button.vue'
import { getUserSurveyResponseApi } from '../user-survey-api'
import AdditionalCommentsList from './additional-comments-list.vue'

defineOptions({ name: 'UserSurveyResponseTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  allowComments: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { accessToken } = useAuthComputed()

const dashboard = ref({})
const loading = ref(true)
const error = ref(false)

function getResponseData(id) {
  return getUserSurveyResponseApi(id)
    .then((data) => {
      dashboard.value = Object.freeze(data)
      error.value = false
      loading.value = false
    })
    .catch(() => {
      error.value = true
      loading.value = false
    })
}

getResponseData(props.resourceId)
</script>
