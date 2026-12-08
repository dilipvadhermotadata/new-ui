<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <FlotoFixedView>
      <FlotoPageHeader
        :title="`${t('edit_planning')} - ${resource.name}: ${resource.displayName}`"
        class="px-4"
        use-divider
      >
        <template #back-button>
          <FlotoBackButton :to="backRoute" class="text-neutral-light mr-2" />
        </template>
        <div class="flex justify-between">
          <div class="text-neutral flex items-center">
            <FlotoUserDrawer :user-id="resource.createdBy" show-avatar :disabled="isPortalLogin" />
            <FlotoDotSeparator class="mx-1" />
            <MIcon name="clock" size="lg" class="text-primary mx-1" />
            {{ datetime(resource.createdAt) }}
            ({{ timeago(resource.createdAt) }})
          </div>
        </div>
        <slot name="additional-header-content" />
        <template #after-title>
          <MCol :size="12" class="flex justify-end">
            <FlotoLink
              v-if="!isPortalLogin"
              class="mx-2"
              variant="default"
              as-button
              :to="importRoute"
            >
              {{ t('import_planning') }}
            </FlotoLink>
            <ExportDrawer
              v-if="showExportDrawer"
              :module-name="constants.TASK"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="handleExportSubmit"
            >
              <template #trigger="{ open }">
                <MTooltip>
                  <template #trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="mr-2"
                      @click="open"
                    >
                      <MIcon name="file-export" size="md" />
                    </MButton>
                  </template>
                  {{ t('export') }}
                </MTooltip>
              </template>
            </ExportDrawer>
          </MCol>
          <slot name="actions" />
        </template>
      </FlotoPageHeader>
      <MRow class="items-center px-4" :gutter="0">
        <MCol :size="6">
          <div class="flex flex-1">
            <FlotoForm ref="formRef" class="flex flex-1" @submit="handleSubmit">
              <MCol v-if="availableFields.indexOf('startDate') >= 0" :size="6" class="pr-2">
                <FlotoFormItem
                  id="start-date-picker"
                  v-model="formData.startDate"
                  :label="`${t('project_start_date')}`"
                  :rules="{
                    required: true,
                    nonzero: true,
                  }"
                >
                  <FlotoDatePicker
                    v-model="formData.startDate"
                    :disabled="customFormFields.indexOf('startDate') === -1"
                    :allow-clear="false"
                  />
                </FlotoFormItem>
              </MCol>
              <MCol v-if="availableFields.indexOf('endDate') >= 0" :size="6" class="px-2">
                <FlotoFormItem
                  id="end-date-picker"
                  v-model="formData.endDate"
                  :rules="{
                    required: true,
                    nonzero: true,
                    min_date: formData.startDate,
                  }"
                  :label="`${t('project_end_date')}`"
                >
                  <FlotoDatePicker
                    v-model="formData.endDate"
                    :disabled="customFormFields.indexOf('endDate') === -1"
                    :allow-clear="false"
                    :min-date="formData.startDate"
                  />
                </FlotoFormItem>
              </MCol>
              <template #submit>
                <span />
              </template>
            </FlotoForm>

            <MButton
              v-if="['startDate', 'endDate'].some((f) => customFormFields.indexOf(f) >= 0)"
              id="update-btn"
              class="mt-6"
              :loading="processing"
              @click="submitForm"
            >
              {{ t('update') }}
            </MButton>
          </div>
        </MCol>
      </MRow>
      <MDivider v-if="['startDate', 'endDate'].some((f) => availableFields.indexOf(f) >= 0)" />
      <FlotoScrollView>
        <MCol :size="12" class="px-4">
          <ProjectTaskContainer
            v-if="resource.id"
            :key="resource.updatedAt"
            :resource-id="resource.id"
            :resource="resource"
            :scrollable="false"
            @task-exist="showExportDrawer = $event"
          />
        </MCol>
      </FlotoScrollView>
    </FlotoFixedView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useFormStore } from '@/state/form'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { getEncryptedPassword } from '@/utils/password'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ProjectTaskContainer from '../components/project-task/project-task-container.vue'
import { getApi, updateApi, exportDataApi, exportPlanningDataApi } from '../project-api'
import Constants from '@/constants'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'

defineOptions({ name: 'EditProjectPlanning' })

const route = useRoute()
const { t, tc } = useI18n()
const { isPortalLogin, user } = useAuthComputed()
const { attachmentPassword } = usePreferenceComputed()
const formStore = useFormStore()
const modulesStore = useModulesStore()
const constants = Constants

const defaultSelectedColumns = [
  'name',
  'subject',
  'groupId',
  'taskTypeId',
  'technicianId',
  'duration',
  'statusId',
  'priorityId',
  'notifyBeforeHours',
  'description',
  'completion',
  'startTime',
]

const loading = ref(true)
const resource = ref({})
const processing = ref(false)
const formData = ref({})
const showExportDrawer = ref(false)
const formRef = ref(null)

const customFormFields = computed(() => {
  // all editable fields with edit access
  let fields = formStore.projectFields({ exclude: [] })

  if (isPortalLogin.value) {
    fields = getFieldByRequesterAccess(
      formStore.getPortalEditableFields(constants.PROJECT, { exclude: [] }),
      user.value
    )
  }
  return fields.map((f) => f.paramName || f.id)
})

const availableFields = computed(() => {
  // all visible fields with view access
  if (isPortalLogin.value) {
    return getFieldByRequesterAccess(formStore.getPortalFields(constants.PROJECT), user.value).map(
      (f) => f.paramName || f.id
    )
  }
  return formStore.projectFields({ exclude: [] }).map((f) => f.paramName || f.id)
})

const backRoute = computed(() => {
  return modulesStore.getModuleRoute(
    isPortalLogin.value ? 'support-portal' : 'project',
    isPortalLogin.value ? 'view-project' : 'view',
    { params: { id: resource.value.id } }
  )
})

const importRoute = computed(() => {
  return modulesStore.getModuleRoute('import-csv-batch', '', {
    params: { moduleName: constants.TASK },
    query: {
      importFileType: 'csv',
      id: resource.value.id,
    },
  })
})

const submitForm = () => {
  if (processing.value) {
    return
  }
  formRef.value.submit()
}

const handleSubmit = () => {
  processing.value = true
  return updateApi({
    id: resource.value.id,
    ...formData.value,
  })
    .then((data) => {
      resource.value = { ...resource.value, ...data }
    })
    .finally(() => {
      processing.value = false
    })
}

const getProject = () => {
  const id = route.params.id
  if (id) {
    getApi(id).then((data) => {
      resource.value = data
      loading.value = false
      formData.value = {
        startDate: data.startDate,
        endDate: data.endDate,
      }
    })
  }
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data) => {
  const requestData = {}
  const qualification = buildFlatQualificationStructure(
    [
      buildRelationalQualificationStructure('refId', 'in', [resource.value.id], 'long', 'db'),
      !isPortalLogin.value
        ? buildRelationalQualificationStructure('refModel', 'in', [constants.PROJECT], 'enum', 'db')
        : buildRelationalQualificationStructure(
            'task.refModel',
            'in',
            [constants.PROJECT],
            'enum',
            'property'
          ),
    ].filter(Boolean)
  )
  requestData.model = constants.TASK
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = qualification
  const apiFn = isPortalLogin.value ? exportPlanningDataApi : exportDataApi
  return apiFn(requestData)
}

onMounted(() => {
  getProject()
})
</script>
