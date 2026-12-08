<template>
  <a @click="trigger">
    <slot>
      <MButton class="mx-1" variant="default">
        {{ tc('self_service_settings') }}
      </MButton>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @cancel="cancelAction">
      <template v-slot:header>
        {{ tc('self_service_settings') }}
      </template>
      <FlotoCrudContainer
        ref="crudContainer"
        :per-page="1000"
        :scrollable="true"
        :use-padding="false"
        :fetch-fn="getQuestions"
        :update-fn="updateQuestion"
        :delete-fn="deleteQuestion"
        :create-fn="createQuestion"
      >
        <template v-slot:add-controls="{ create }">
          <MRow class="justify-between">
            <MCol auto-size>
              <FlotoFormItem :label="`${tc('ad_self_service_note')}`">
                <MSwitch
                  :checked="selfServiceSetting"
                  size="small"
                  class="mr-2"
                  @change="updateSelfService(!selfServiceSetting)"
                />
              </FlotoFormItem>
            </MCol>
            <MCol v-if="selfServiceSetting" auto-size>
              <MButton outline @click="create">
                {{ t('add_question') }}
              </MButton>
            </MCol>
          </MRow>
          <MDivider />
        </template>
        <template v-slot:form-header>
          {{ t('add_question') }}
        </template>
        <template v-slot:form-items="{ item }">
          <AddQuestionForm :form-data="item" />
        </template>
        <template v-slot:form-actions="{ submit, cancel, item, processing }">
          <MButton id="add-btn" :loading="processing" @click="submit">
            {{ t('add') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">
            {{ t('cancel') }}
          </MButton>
        </template>
        <template v-if="selfServiceSetting" v-slot:item="{ item, edit, update, remove }">
          <SortableListItem disabled use-margin :use-seperator="false" use-bg>
            <Item
              :item="item"
              :rules="validationRules"
              hide-default-action
              type="question"
              @update="update"
              @remove="remove(item)"
            />
          </SortableListItem>
        </template>
      </FlotoCrudContainer>
      <template v-slot:actions="{ hide }">
        <MButton variant="default" class="ml-2" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getQuestionsApi,
  deleteQuestionApi,
  updateQuestionApi,
  createQuestionApi,
} from '../it-infrastructure-api'
import Item from '@modules/organization/components/single-item.vue'
import SortableListItem from '@components/sortable/sortable-list-item.vue'
import AddQuestionForm from './add-question-form.vue'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '../../organization/tenant-prefrences-api'

defineOptions({ name: 'SelfServiceSettingsDrawer' })

const { t, tc } = useI18n()

const validationRules = {
  required: true,
  subject: true,
}

const isDrawerOpen = ref(false)
const selfServiceSetting = ref(false)
const crudContainer = ref(null)

function trigger() {
  setTimeout(() => {
    getTenantPrefrencesApi().then((data) => {
      selfServiceSetting.value = data.selfServiceSetting
    })
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function getQuestions() {
  return getQuestionsApi()
}

function deleteQuestion(item) {
  return deleteQuestionApi(item)
}

function updateQuestion(item) {
  return updateQuestionApi(item)
}

function createQuestion(data) {
  return createQuestionApi(data).then((response) => {
    refresh()
    return response
  })
}

function updateSelfService(selfService) {
  updateTenantPrefrencesApi({ selfServiceSetting: selfService }, 'self_service_settings').then(
    (data) => {
      selfServiceSetting.value = data.selfServiceSetting
    }
  )
}

function refresh() {
  crudContainer.value?.refresh()
}
</script>
