<template>
  <FlotoDrawerForm :open="showForm" @submit="handleFormSubmit" @cancel="handleCancel">
    <template #header>
      {{ t('edit') }}
      <template v-if="selectedIds.length > 1">
        {{ t(type, 2) }}
      </template>
      <template v-else>{{ t(type) }}</template>
    </template>
    <!-- Groups get their own rows so a taller column (a format preview) cannot push a
         neighbouring field's input out of line. -->
    <div class="bulk-update-fields">
      <MRow align="bottom">
        <MCol v-if="isFieldAvailable('location')" :size="4">
          <FlotoFormItem id="location-id-picker" :label="t('location')">
            <FlotoLocationPicker
              :model-value="formData.locationId"
              as-input
              @update:model-value="toggleField($event || undefined, 'locationId')"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="isFieldAvailable('department')" :size="4">
          <FlotoFormItem id="department-id-picker" :label="t('department')">
            <FlotoDepartmentPicker
              :model-value="formData.departmentId"
              as-input
              @update:model-value="toggleField($event || undefined, 'departmentId')"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="isFieldAvailable('manager')" :size="4">
          <FlotoFormItem id="manager-id-picker" :label="t('manager')">
            <ManagerPicker
              :model-value="formData.managerId"
              :user-id="0"
              as-input
              @update:model-value="toggleField($event || undefined, 'managerId')"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="isFieldAvailable('contact_no')" :size="4">
          <FlotoFormItem
            id="contact-no-input"
            :label="t('contact_no')"
            class="ltr-field"
            :model-value="formData.contactNo"
            @update:model-value="toggleField($event || undefined, 'contactNo')"
          />
        </MCol>
        <MCol v-if="isFieldAvailable('alt_contact_no_1')" :size="4">
          <FlotoFormItem
            id="alt-contact-no-1-input"
            :label="t('alt_contact_no1')"
            class="ltr-field"
            :model-value="formData.altContactNo1"
            @update:model-value="toggleField($event || undefined, 'altContactNo1')"
          />
        </MCol>
        <MCol v-if="isFieldAvailable('alt_contact_no_2')" :size="4">
          <FlotoFormItem
            id="alt-contact-no-2-input"
            :label="t('alt_contact_no2')"
            class="ltr-field"
            :model-value="formData.altContactNo2"
            @update:model-value="toggleField($event || undefined, 'altContactNo2')"
          />
        </MCol>
        <MCol v-if="isFieldAvailable('timezone')" :size="4">
          <FlotoFormItem id="timezone-picker" :label="t('timezone')">
            <FlotoTimeZonePicker
              :model-value="formData.timezone"
              as-input
              @update:model-value="toggleField($event || undefined, 'timezone')"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="isFieldAvailable('company') && enableMsp" :size="4">
          <FlotoFormItem id="company-id-picker" :label="t('company')">
            <CompanyPicker
              :model-value="formData.companyIds"
              :multiple="type === 'technician'"
              as-input
              @update:model-value="toggleField(normalizeCompany($event), 'companyIds')"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="isFieldAvailable('support_level') && type === 'technician'" :size="4">
          <FlotoFormItem id="support-level-picker" :label="t('support_level')">
            <FlotoSupportLevelPicker
              :model-value="formData.supportLevel"
              multiple
              as-input
              @update:model-value="toggleField($event?.length ? $event : undefined, 'supportLevel')"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="isFieldAvailable('vip') && type === 'requester'" :size="4">
          <FlotoFormItem id="vip-picker" :label="t('vip')">
            <MRadioGroup
              :model-value="formData.vip"
              as-button
              :options="vipOptions"
              @update:model-value="toggleField($event, 'vip')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <!-- Each append checkbox sits under its field, so these columns are taller; kept out of
           the bottom-aligned row above so they cannot drop a neighbour's input. License Type
           joins this row so it is not left alone on a row of its own. -->
      <MRow align="top">
        <MCol v-if="isFieldAvailable('user_group')" :size="4">
          <FlotoFormItem id="group-picker" :label="tc('group', 2)">
            <FlotoRequesterGroupPicker
              v-if="type === 'requester'"
              :model-value="formData[groupsParamName]"
              multiple
              as-input
              @update:model-value="
                toggleField($event?.length ? $event : undefined, groupsParamName)
              "
            />
            <FlotoTechnicianGroupPicker
              v-else
              :model-value="formData[groupsParamName]"
              multiple
              as-input
              @update:model-value="
                toggleField($event?.length ? $event : undefined, groupsParamName)
              "
            />
          </FlotoFormItem>
          <MCheckbox
            id="append-groups-checkbox"
            :checked="appendFlags.appendGroups"
            class="!mb-2"
            @change="handleAppendChange('appendGroups', $event)"
          >
            {{ t('append_to_existing_groups') }}
          </MCheckbox>
        </MCol>
        <MCol v-if="isFieldAvailable('roles') && rolesAvailable" :size="4">
          <FlotoFormItem id="roles-picker" :label="tc('role', 2)">
            <FlotoRolePicker
              :model-value="formData[rolesParamName]"
              :is-requester="type === 'requester'"
              multiple
              as-input
              @update:model-value="toggleField($event?.length ? $event : undefined, rolesParamName)"
            />
          </FlotoFormItem>
          <MCheckbox
            id="append-roles-checkbox"
            :checked="appendFlags.appendRoles"
            class="!mb-2"
            @change="handleAppendChange('appendRoles', $event)"
          >
            {{ t('append_to_existing_roles') }}
          </MCheckbox>
        </MCol>
        <MCol v-if="isFieldAvailable('access_scopes') && type === 'technician'" :size="4">
          <FlotoFormItem
            id="access-scopes-picker"
            :label="fieldLabel('access_scopes', 'access_scope')"
          >
            <AccessScopePicker
              :model-value="formData[accessScopesParamName]"
              :placeholder="t('select')"
              as-input
              @update:model-value="
                toggleField($event?.length ? $event : undefined, accessScopesParamName)
              "
            />
          </FlotoFormItem>
          <MCheckbox
            id="append-access-scopes-checkbox"
            :checked="appendFlags.appendAccessScopes"
            class="!mb-2"
            @change="handleAppendChange('appendAccessScopes', $event)"
          >
            {{ t('append_to_existing_access_scopes') }}
          </MCheckbox>
        </MCol>
        <MCol v-if="isFieldAvailable('user_license_type') && type === 'technician'" :size="4">
          <FlotoFormItem
            id="license-type-picker"
            :label="fieldLabel('user_license_type', 'user_license_type')"
          >
            <LicensePicker
              :model-value="formData.licenseType"
              as-input
              :lock-to-license="false"
              @update:model-value="toggleField($event || undefined, 'licenseType')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <MRow align="top">
        <template v-for="field in dateFormatFields" :key="field.paramName">
          <MCol v-if="isFieldAvailable(field.inputType)" :size="4">
            <FlotoFormItem :id="`${field.inputType}-selector`" :label="field.label">
              <FormatSelector
                :format="field.format"
                :model-value="formData[field.paramName]"
                @update:model-value="toggleField($event || undefined, field.paramName)"
              />
            </FlotoFormItem>
          </MCol>
        </template>
      </MRow>

      <!-- Bottom alignment keeps switches level when one label wraps to two lines.
           An untouched switch is indeterminate: a plain "off" would read as "will be disabled". -->
      <MRow align="bottom">
        <template v-for="field in switchFields" :key="field.paramName">
          <MCol v-if="isFieldAvailable(field.inputType)" :size="4">
            <FlotoFormItem :id="`${field.inputType}-picker`" :label="field.label">
              <div class="flex items-center">
                <MSwitch
                  :checked="formData[field.paramName] === true"
                  :indeterminate="!isFieldChanged(field.paramName)"
                  size="small"
                  @change="toggleField($event, field.paramName)"
                />
                <MButton
                  v-if="isFieldChanged(field.paramName)"
                  :id="`${field.inputType}-reset-btn`"
                  variant="transparent"
                  :shadow="false"
                  class="switch-reset-btn"
                  @click="toggleField(undefined, field.paramName)"
                >
                  <MIcon name="undo" size="sm" />
                  {{ t('reset') }}
                </MButton>
                <span v-else class="ml-3 text-neutral-light">{{ t('no_change') }}</span>
              </div>
            </FlotoFormItem>
          </MCol>
        </template>
      </MRow>

      <MRow>
        <template v-if="customFields.length">
          <MCol :size="12">
            <MDivider />
            <h5>
              {{ t('custom_field') }}
            </h5>
            <FormConsumer
              :key="customFieldsRenderCount"
              :model-value="customFieldValues"
              :form-fields="customFields"
              :module-name="constants.USER"
              :with-submit="false"
              :focus-event-brodcast="false"
              @change="handleCustomFieldChange"
            />
          </MCol>
        </template>
      </MRow>
    </div>
    <template #actions="{ hide, submit }">
      <MButton id="update-btn" :loading="processing" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { computed, ref } from 'vue'
import Moment from 'moment'
import { errorToast } from '@motadata/ui'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { flattenFields, bulkActionsSupportedFields } from '@/data/form'
import constants from '@/constants'
import FormConsumer from '@components/form-consumer.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import ManagerPicker from '@components/data-picker/manager-picker.vue'
import LicensePicker from '@components/data-picker/license-type-picker.vue'
import AccessScopePicker from '@components/data-picker/access-scope-picker.vue'
import FormatSelector from '@components/date-format/format-selector.vue'
import { bulkUpdateUserApi } from '../../users-api'

defineOptions({ name: 'Update' })

const props = defineProps({
  type: { type: String, required: true },
  selectedIds: { type: Array, required: true },
})

const emit = defineEmits(['done', 'bulk-update-error'])

const { t, tc } = useI18n()
const formComputed = useFormComputed()
const { enableMsp } = useMspConfigComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()

const showForm = ref(false)
const processing = ref(false)
const formData = ref({})
const customFieldValues = ref({})
// FormConsumer merges incoming modelValue into its own state and never clears it, so clearing
// customFieldValues alone leaves stale values on screen. Bumping this key remounts it.
const customFieldsRenderCount = ref(1)
const appendFlags = ref({ appendGroups: false, appendRoles: false, appendAccessScopes: false })

// Group membership always travels as `groups`; the server picks the requester vs technician
// group table from the endpoint, not from the key. Roles genuinely do diverge by user type.
const groupsParamName = 'groups'
const rolesParamName = computed(() => (props.type === 'requester' ? 'requesterRoles' : 'roles'))
const accessScopesParamName = 'accessScopes'

const hiddenFields = computed(() => formComputed[`${constants.USER}HiddenFields`]?.value || [])

// Flattened so fields nested inside form sections are still discoverable.
const allUserFields = computed(() =>
  flattenFields(formComputed[`${constants.USER}Fields`]?.({ exclude: [] }) || [])
)

// A field the admin hid on the User form must not be bulk-editable either. When the
// User form has not loaded, fall back to showing every supported field.
const isFieldAvailable = (inputType) => {
  if (!allUserFields.value.length) {
    return true
  }
  const field = allUserFields.value.find((f) => f.inputType === inputType)
  if (!field) {
    return false
  }
  // getHiddenFields returns paramNames (`locationId`), never inputTypes (`location`).
  return hiddenFields.value.indexOf(field.paramName) === -1
}

const rolesAvailable = computed(
  () => props.type === 'technician' || hasProjectRequesterLicense.value
)

const vipOptions = computed(() => [
  { text: t('yes'), value: true },
  { text: t('no'), value: false },
])

const dateFormatFields = computed(() => [
  {
    inputType: 'date_format',
    paramName: 'dateFormat',
    format: 'date',
    label: t('date_format'),
  },
  {
    inputType: 'time_format',
    paramName: 'timeFormat',
    format: 'time',
    label: t('time_format'),
  },
  {
    inputType: 'date_time_format',
    paramName: 'dateTimeFormat',
    format: 'dateTime',
    label: t('date_time_format'),
  },
])

// The User form labels a system field from its definition, which an admin can rename, so the
// drawer reads the same title; the key only covers a User form that has not loaded.
const fieldLabel = (inputType, fallbackKey) =>
  allUserFields.value.find((f) => f.inputType === inputType)?.title || t(fallbackKey)

const switchFields = computed(() => {
  const common = [
    {
      inputType: 'allow_to_login',
      paramName: 'allowToLogin',
      label: fieldLabel('allow_to_login', 'allow_to_login'),
    },
    {
      inputType: 'allow_delegate_approval',
      paramName: 'allowDelegateApproval',
      label: fieldLabel('allow_delegate_approval', 'allow_delegate_approval'),
    },
    {
      inputType: 'allow_delegate_team_approval',
      paramName: 'allowDelegateApprovalTeam',
      label: fieldLabel('allow_delegate_team_approval', 'allow_delegate_approval_team'),
    },
  ]
  if (props.type === 'requester') {
    return common
  }
  return [
    ...common,
    {
      inputType: 'do_not_disturb',
      paramName: 'doNotDisturb',
      label: fieldLabel('do_not_disturb', 'do_not_disturb'),
    },
    {
      inputType: 'allow_delegate_work',
      paramName: 'allowWorkDelegationForSelf',
      label: fieldLabel('allow_delegate_work', 'allow_delegate_work'),
    },
    {
      inputType: 'allow_delegate_team_work',
      paramName: 'allowWorkDelegationForTeam',
      label: fieldLabel('allow_delegate_team_work', 'allow_delegate_team_work'),
    },
    ...(enableMsp.value
      ? [
          {
            inputType: 'restrict_data_access_to_own_company',
            paramName: 'restrictedCompanyAccess',
            label: fieldLabel(
              'restrict_data_access_to_own_company',
              'restrict_data_access_to_own_company'
            ),
          },
        ]
      : []),
  ]
})

const isFieldChanged = (paramName) => paramName in formData.value

// Each append checkbox renders under its field as soon as that field is on the form, so the
// replace-vs-append choice is visible up front. Append is only sent once the field is touched.
const appendOptions = computed(() => {
  const options = []
  if (isFieldAvailable('user_group')) {
    options.push({ flag: 'appendGroups', fields: [groupsParamName] })
  }
  if (isFieldAvailable('roles') && rolesAvailable.value) {
    options.push({ flag: 'appendRoles', fields: [rolesParamName.value] })
  }
  if (isFieldAvailable('access_scopes') && props.type === 'technician') {
    options.push({ flag: 'appendAccessScopes', fields: [accessScopesParamName] })
  }
  return options
})

const customFields = computed(() => {
  const fields = allUserFields.value.filter(
    (f) =>
      !f.isSystemField &&
      bulkActionsSupportedFields.some((type) => type === f.type || type === f.inputType)
  )
  return fields
    .filter((f) => !f.attributes?.systemManagedField)
    .map((f) => ({ ...f, required: false }))
})

// FormConsumer fills each field's default (0 for a number) as soon as the drawer opens, so only
// truthy values count as edits — the same rule Ticket Bulk Update applies. A deliberate 0 is
// dropped too, which is the trade-off Ticket already makes.
const dirtyCustomFieldValues = computed(() => {
  const values = {}
  Object.keys(customFieldValues.value).forEach((key) => {
    const value = customFieldValues.value[key]
    if (value) {
      values[key] = value
    }
  })
  return values
})

// A key absent from formData means "leave this field untouched on every selected user".
// Booleans and 0 are real values, so they must survive the falsy check.
const toggleField = ($event, fieldName) => {
  if ($event !== 0 && typeof $event !== 'boolean' && !$event) {
    const { [fieldName]: removed, ...rest } = formData.value
    formData.value = rest
    return
  }
  formData.value = { ...formData.value, [fieldName]: $event }
}

const normalizeCompany = ($event) => {
  if (!$event) {
    return undefined
  }
  const ids = (Array.isArray($event) ? $event : [$event]).filter(Boolean)
  return ids.length ? ids : undefined
}

const handleAppendChange = (flag, $event) => {
  appendFlags.value = {
    ...appendFlags.value,
    [flag]: $event?.target ? $event.target.checked : Boolean($event),
  }
}

const handleCustomFieldChange = (change) => {
  customFieldValues.value = { ...customFieldValues.value, ...change }
}

const buildUpdateMap = () => {
  const data = { ...formData.value }

  // FormatSelector works in moment tokens; the server stores Java date formats.
  dateFormatFields.value.forEach(({ paramName }) => {
    if (data[paramName]) {
      data[paramName] = Moment().toJDFString(data[paramName])
    }
  })

  const fieldValueDetails = dirtyCustomFieldValues.value
  if (Object.keys(fieldValueDetails).length) {
    data.fieldValueDetails = fieldValueDetails
  }
  return data
}

// Only flags whose field is actually part of this update are sent, so a checkbox ticked and then
// abandoned (field cleared again) cannot turn a replace into an append.
const buildAppendOptions = () => {
  const options = { appendGroups: false, appendRoles: false, appendAccessScopes: false }
  appendOptions.value.forEach((option) => {
    if (option.fields.some((field) => field in formData.value)) {
      options[option.flag] = appendFlags.value[option.flag]
    }
  })
  return options
}

const resetForm = () => {
  formData.value = {}
  customFieldValues.value = {}
  customFieldsRenderCount.value += 1
  appendFlags.value = { appendGroups: false, appendRoles: false, appendAccessScopes: false }
}

const handleCancel = () => {
  showForm.value = false
  resetForm()
}

const handleFormSubmit = () => {
  processing.value = true
  bulkUpdateUserApi(props.type, props.selectedIds, buildUpdateMap(), buildAppendOptions())
    .then((response) => {
      emit('bulk-update-error', response.failed || [])
      showForm.value = false
      resetForm()
      emit('done')
    })
    .catch((error) => {
      // The request is sent with `notify: false` so per-user failures surface in the error
      // drawer instead of a toast; a request-level failure would otherwise be silent.
      errorToast(error?.response?.data?.userMessage || t('unable_to_connect_server'))
    })
    .finally(() => {
      processing.value = false
    })
}

defineExpose({
  open: () => {
    resetForm()
    showForm.value = true
  },
})
</script>

<style lang="less" scoped>
// Long labels wrap instead of being clipped; the trimmed padding keeps a one-line label box
// at its original 25px.
.bulk-update-fields :deep(.ant-form-item-label) {
  height: auto !important;
  padding-bottom: 3px !important;

  > label {
    height: auto !important;
    white-space: normal !important;
  }
}

// The app forces `.button-transparent` colour with !important. The height matches the
// "No change" text so a row does not shift when it flips between the two.
.bulk-update-fields .switch-reset-btn {
  &,
  &:hover,
  &:focus {
    display: inline-flex;
    align-items: center;
    height: 1.5em;
    padding: 0;
    margin-inline-start: 0.75rem;
    color: var(--page-link-color) !important;
    line-height: 1.5;
  }

  // Ant spaces a button's icon from its label by 8px, too wide for this inline link.
  :deep(.anticon + span) {
    margin-inline-start: 4px;
  }
}
</style>
