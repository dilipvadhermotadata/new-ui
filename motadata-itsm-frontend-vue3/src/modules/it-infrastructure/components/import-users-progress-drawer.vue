<template>
  <FlotoAnchorLink :aria-label="users || ''" @click="triggerDrawer">
    <slot name="trigger">
      {{ users || '---' }}
    </slot>
    <FlotoDrawer width="55%" :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template v-slot:title>
        {{ tc(userType, 2) }}
      </template>
      <template v-slot:trigger>
        <span />
      </template>
      <FlotoCrudContainer
        ref="list"
        as-table
        prepend-new-item
        :fetch-fn="fetchFn"
        :columns="tableColumns"
      >
        <template v-slot:add-controls="{ items }">
          <div class="flex justify-end mb-2">
            <ExportDrawer
              v-if="(items || []).length"
              :module-name="Constants.USER_IMPORT_HISTORY_DETAILS"
              :default-selected-columns="defaultSelectedColumns"
              :additional-params="
                userType === 'failed_user'
                  ? { childModel: Constants.USER_IMPORT_HISTORY_DETAILS }
                  : {}
              "
              :title="userType"
              :create-fn="handleExportSubmit"
            >
              <template v-slot:trigger="{ open }">
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="mr-2"
                      @click="open"
                    >
                      <MIcon name="file-export" />
                    </MButton>
                  </template>
                  {{ t('export') }}
                </MTooltip>
              </template>
            </ExportDrawer>
          </div>
        </template>
        <template v-slot:userName="{ item }">
          <td class="text-ellipsis">
            {{ item.userName || '---' }}
          </td>
        </template>
        <template v-slot:logonName="{ item }">
          <td class="text-ellipsis">
            {{ item.logonName || '---' }}
          </td>
        </template>
        <template v-slot:email="{ item }">
          <td class="text-ellipsis">
            {{ item.email || '---' }}
          </td>
        </template>
        <template v-slot:errorMessage="{ item }">
          <td class="text-ellipsis">
            <MTooltip>
              <template v-slot:trigger>
                {{ item.errorMessage || '---' }}
              </template>
              {{ item.errorMessage || '---' }}
            </MTooltip>
          </td>
        </template>
      </FlotoCrudContainer>
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { transformSearchCriteriaForServer } from '@/data/search'
import ExportDrawer from '@/components/export/export-drawer.vue'
import { getEncryptedPassword } from '@/utils/password'
import { getImportUserProgressApi, exportDataApi } from '../api/ldap-configurations-api'
import { buildFlatQualificationStructure } from '@/data/qualification'

defineOptions({ name: 'ImportUserProgressDrawer' })

const props = defineProps({
  resource: { type: Object, required: true },
  userType: { type: String, default: '' },
  users: { type: Number, default: undefined },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { attachmentPassword } = usePreferenceComputed()

const isDrawerOpen = ref(false)
const tableColumns = [
  {
    name: `${tc('user_name')}`,
    key: 'userName',
    minWidth: '150px',
  },
  {
    name: `${tc('login_name')}`,
    key: 'logonName',
    minWidth: '150px',
  },
  {
    name: `${tc('email')}`,
    key: 'email',
    minWidth: '150px',
  },
  ...(props.userType === 'failed_user'
    ? [
        {
          name: `${tc('error_message')}`,
          key: 'errorMessage',
          minWidth: '300px',
        },
      ]
    : []),
]
const defaultSelectedColumns = ['userName', 'logonName', 'email', 'errorMessage']

function triggerDrawer() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 100)
}

function fetchFn(limit, offset) {
  return getImportUserProgressApi(
    props.moduleName,
    props.resource.id,
    props.userType,
    limit,
    offset
  )
}

function handleHide() {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}

function handleExportSubmit(data) {
  const quals = [
    transformSearchCriteriaForServer(Constants.USER_IMPORT_HISTORY_DETAILS, {
      operator: { value: 'in' },
      paramName: 'refId',
      value: [props.resource.id],
      valueType: 'long',
    }),
    transformSearchCriteriaForServer(Constants.USER_IMPORT_HISTORY_DETAILS, {
      operator: { value: 'in' },
      paramName: 'refModel',
      value: [props.moduleName],
      valueType: 'enum',
    }),
    transformSearchCriteriaForServer(Constants.USER_IMPORT_HISTORY_DETAILS, {
      operator: { value: 'in' },
      paramName: 'userImportHistoryType',
      value: [props.userType],
      valueType: 'listEnum',
    }),
  ]
  const qualification = buildFlatQualificationStructure(quals)
  const requestData = {}

  requestData.model = Constants.USER_IMPORT_HISTORY_DETAILS
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = qualification
  requestData.exportDisplayName = props.userType
  return exportDataApi(requestData)
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}
</script>
