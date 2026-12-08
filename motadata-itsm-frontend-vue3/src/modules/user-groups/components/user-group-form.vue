<template>
  <FlotoFixedView>
    <div
      v-if="!loading && (type === 'requester' ? qualificationOptions.length : true)"
      class="flex flex-col h-full"
    >
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="
                getModuleRoute('user-groups', '', {
                  params: { groupType: route.params.groupType },
                })
              "
              :title="
                t(group.id ? 'edit_value_group' : 'create_value_group', {
                  value: tc(route.params.groupType),
                })
              "
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end items-center">
                  <FlotoDrawer
                    v-if="route.params.groupType === 'requester'"
                    :open="showDrawer"
                    class="flex"
                    @hide="hideDrawer"
                  >
                    <template v-slot:title>
                      {{ t('preview') }}
                    </template>
                    <template v-slot:trigger>
                      <MButton id="preview-btn" @click="showPreviewDrawer">
                        {{ t('preview') }}
                      </MButton>
                    </template>
                    <UserList :type="route.params.groupType" :fetch-fn="fetchPreviewResults" />
                    <template v-slot:actions="{ hide }">
                      <MButton id="done-btn" variant="default" @click="hide">
                        {{ t('done') }}
                      </MButton>
                    </template>
                  </FlotoDrawer>
                  <MButton id="create-update-btn" :loading="processing" @click="submitForm">
                    {{ t(group.id ? 'update' : 'create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="
                      getModuleRoute('user-groups', '', {
                        params: { groupType: route.params.groupType },
                      })
                    "
                    as-button
                    variant="default"
                    class="mx-1"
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
        <FlotoScrollView v-floto-popup-scroll class="h-full">
          <FlotoForm ref="groupFormRef" @submit="handleSubmit">
            <MRow :gutter="0" class="mb-4 px-4">
              <MCol :lg="8" :sm="10" auto-size>
                <FlotoFormItem
                  id="name-input"
                  v-model="group.name"
                  :placeholder="t('name')"
                  rules="required|short_text"
                  :label="t('name')"
                />
                <FlotoFormItem
                  id="description-input"
                  v-model="group.description"
                  :label="t('description')"
                  :rows="4"
                  rules="description"
                  :placeholder="t('description_instruction')"
                  type="textarea"
                />
                <FlotoFormItem
                  v-if="type === 'technician'"
                  id="business-hour-picker"
                  :label="t('business_hours')"
                >
                  <FlotoBusinessHourPicker v-model="group.businessHour" class="w-1/2" />
                </FlotoFormItem>
                <FlotoFormItem v-if="type === 'technician'" id="access-scope-picker">
                  <template #label>
                    <div class="!flex items-center">
                      <label class="mb-1">{{ tc('access_scope') }}</label>
                      <MTooltip>
                        <template #trigger>
                          <MIcon class="!text-primary mx-2 !mb-1" name="info-circle" size="lg" />
                        </template>
                        {{ t('group_scope_hint') }}
                      </MTooltip>
                    </div>
                  </template>
                  <AccessScopePicker v-model="group.accessScopes" as-input />
                </FlotoFormItem>
                <FlotoFormItem id="user-picker" :label="tc(type, 2)">
                  <FlotoTechnicianPicker
                    v-if="type === 'technician'"
                    v-model="group.users"
                    :additional-options="cxoUsers"
                    multiple
                  />
                  <FlotoRequesterPicker v-else v-model="group.users" multiple />
                </FlotoFormItem>
                <FlotoFormItem
                  v-if="type === 'requester'"
                  id="qualification"
                  :label="tc('condition', 2)"
                >
                  <QualificationList
                    ref="qualificationList"
                    :model-value="group.qualifications.groups"
                    :module-name="Constants.USER"
                    :operators="group.qualifications.operators"
                    :qualification-options="qualificationOptions"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <template v-slot:submit>
              <span />
            </template>
          </FlotoForm>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRoute } from 'vue-router'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useNotifications } from '@/composables/useNotifications'
import { getUsersApi } from '@/modules/users/users-api'
import { transformTechnicianPickerOptions } from '@/data/user'
import { getSupportDataApi, groupsPreviewApi } from '../user-groups-api'
import QualificationList from '@/components/qualification/qualification-list.vue'
import AccessScopePicker from '@/components/data-picker/access-scope-picker.vue'
import UserList from '@/components/item-selection-list/user-list.vue'

defineOptions({ name: 'UserGroupForm' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
  type: { type: String, required: true },
  processing: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()
const { errorNotification } = useNotifications()

const groupFormRef = ref(null)
const qualificationList = ref(null)
const showDrawer = ref(false)
const loading = ref(true)
const group = reactive({
  ...props.defaultValue,
})
const qualificationOptions = ref([])
const cxoUsers = ref([])

// created() equivalent
if (props.type === 'requester') {
  getSupportDataApi(props.type).then((data) => {
    qualificationOptions.value = data.qualifications
    loading.value = false
  })
}
if (props.type === 'technician') {
  getUsers()
}
loading.value = false

function getUsers() {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    cxoUsers.value = (data.items || []).map(transformTechnicianPickerOptions)
  })
}

// Submit button lives in the fixed header, outside FlotoForm — trigger via ref
function submitForm() {
  groupFormRef.value?.submit()
}

function handleSubmit() {
  const data = {
    ...group,
  }
  if (qualificationList.value) {
    data.qualifications = qualificationList.value.collectQualifications()
  }
  emit('submit', data)
}

function hideDrawer() {
  showDrawer.value = false
}

function fetchPreviewResults(type, searchCriterias, limit, offset) {
  const data = {
    userIds: group.users,
  }
  if (qualificationList.value) {
    data.qual = qualificationList.value.collectQualifications()
  }
  return groupsPreviewApi(type, data, limit, offset)
}

function showPreviewDrawer() {
  groupFormRef.value
    .validate()
    .then(() => {
      if (qualificationList.value) {
        const qual = qualificationList.value.collectQualifications()
        if ((qual.groups || []).length || (group.users || []).length) {
          showDrawer.value = true
        } else {
          errorNotification({
            duration: 5,
            message: `${tc('user', 2)} or ${tc('condition', 2)} are required`,
            description: `Please add at least one ${tc(
              'condition'
            )} or ${tc('user')} to see preview`,
          })
        }
      }
    })
    .catch((e) => e)
}
</script>
