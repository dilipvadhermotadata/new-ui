<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getScheduleSurveys"
      :delete-fn="deleteScheduleSurvey"
      :update-fn="updateScheduleSurvey"
      :columns="tableColumns"
    >
      <template v-slot:add-controls>
        <MRow :gutter="0">
          <MCol :size="12" class="m-align-button mb-2 px-4">
            <FlotoLink
              id="create-schedule-survey-btn"
              as-button
              :to="getModuleRoute('user-survey', 'create-schedule-survey')"
            >
              {{ t('create_schedule_survey') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('user-survey', 'edit-schedule-survey', {
                params: { id: item.id },
              })
            "
          >
            {{ item.name }}: {{ item.displayName }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:surveyStatus="{ item }">
        <td>
          <SurveyStatusPicker
            :model-value="item.surveyStatus"
            disabled
            :module-name="Constants.USER_SURVEY_SCHEDULE"
          />
        </td>
      </template>
      <template v-slot:frequency="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.frequency) }}
        </td>
      </template>
      <template v-slot:nextFireTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.nextFireTime">
            {{ datetime(item.nextFireTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:lastFiredTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.lastFiredTime">
            {{ datetime(item.lastFiredTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:enabled="{ item, update }">
        <td class="text-ellipsis" align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template v-slot:actions="{ item, remove, refreshList }">
        <td>
          <div class="flex flex-1 justify-end">
            <FlotoDeleteBtn
              v-if="item.surveyStatus === 'design'"
              only-icon
              :message="tc('confirm_launch_survey')"
              @confirm="
                launchScheduleSurvey({ surveyScheduleStatus: 'launched', id: item.id }, refreshList)
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="rocket" size="lg" />
                  </MButton>
                </template>
                {{ tc('launch_survey') }}
              </MTooltip>
            </FlotoDeleteBtn>
            <FlotoLink
              v-if="item.surveyStatus === 'design'"
              :to="
                getModuleRoute('user-survey', 'schedule-survey-form', {
                  params: {
                    id: item.id,
                  },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="paint-brush" size="lg" />
                  </MButton>
                </template>
                {{ t('design_form') }}
              </MTooltip>
            </FlotoLink>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
                  @click="openEmailTemplateDrawer(item)"
                >
                  <MIcon name="envelope" size="lg" />
                </MButton>
              </template>
              {{ t('update_email_template') }}
            </MTooltip>
            <FlotoLink
              :to="
                getModuleRoute('user-survey', 'edit-schedule-survey', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('schedule_survey') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>

  <UpdateEmailTemplateDrawer
    v-if="selectedEmailItem"
    :user-survey="selectedEmailItem"
    :module-name="Constants.USER_SURVEY_SCHEDULE"
    :open="showEmailTemplateDrawer"
    @close="showEmailTemplateDrawer = false"
  />
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import Constants from '@constants'
import datetime from '@/filters/datetime'
import {
  getScheduleSurveysApi,
  deleteScheduleSurveyApi,
  toggleEnableApi,
} from '../../user-survey-api'
import SurveyStatusPicker from '@/components/data-picker/survey-status-picker.vue'
import UpdateEmailTemplateDrawer from '../action-menu-items/update-email-template-drawer.vue'

defineOptions({ name: 'ScheduleSurvey' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const showEmailTemplateDrawer = ref(false)
const selectedEmailItem = ref(null)

function openEmailTemplateDrawer(item) {
  selectedEmailItem.value = item
  showEmailTemplateDrawer.value = true
}

const tableColumns = [
  { name: tc('name'), key: 'name' },
  { name: tc('status'), key: 'surveyStatus' },
  {
    name: t('schedule_type'),
    key: 'frequency',
  },
  {
    name: tc('next_execution_time'),
    key: 'nextFireTime',
  },
  {
    name: tc('last_execution_time'),
    key: 'lastFiredTime',
  },
  { name: tc('enabled'), key: 'enabled', width: '80px' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '150px',
    align: 'right',
  },
]

function getScheduleSurveys(limit, offset) {
  return getScheduleSurveysApi(limit, offset)
}

function deleteScheduleSurvey({ id }) {
  return deleteScheduleSurveyApi(id)
}

function updateScheduleSurvey(item) {
  return toggleEnableApi(item.id, { disabled: item.disabled })
}

function launchScheduleSurvey(item, refreshFn) {
  return toggleEnableApi(item.id, {
    surveyScheduleStatus: item.surveyScheduleStatus,
  }).then(() => {
    refreshFn()
  })
}
</script>
