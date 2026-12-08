<template>
  <div class="flex flex-col" style="height: calc(100vh - 220px)">
    <table class="item-list-table w-full user-profile-table horizontal-list">
      <tbody>
        <tr>
          <td style="width: 250px" class="text-ellipsis">{{ t('name') }}</td>
          <td>{{ user.nameWithArchive || '---' }}</td>
        </tr>
        <tr>
          <td>{{ tc('email') }}</td>
          <td>{{ user.email || '---' }}</td>
        </tr>
        <tr>
          <td>{{ t('logon_name') }}</td>
          <td>{{ user.userLogOnName || '---' }}</td>
        </tr>
        <tr>
          <td>{{ tc('department') }}</td>
          <td>
            <FlotoDepartmentPicker
              text-only
              disabled
              placeholder="---"
              :model-value="user.departmentId"
            />
          </td>
        </tr>
        <tr v-if="enableMsp">
          <td>{{ tc('company') }}</td>
          <td>
            <CompanyPicker text-only disabled placeholder="---" :model-value="user.companyId" />
          </td>
        </tr>
        <tr>
          <td>{{ tc('manager') }}</td>
          <td>
            <FlotoRequesterPicker
              text-only
              disabled
              placeholder="---"
              :model-value="user.managerId"
            />
          </td>
        </tr>
        <tr>
          <td>{{ tc('location') }}</td>
          <td>
            <FlotoLocationPicker
              text-only
              disabled
              placeholder="---"
              :model-value="user.locationId"
            />
          </td>
        </tr>
        <tr>
          <td>{{ tc('timezone') }}</td>
          <td class="text-ellipsis">
            <FlotoTimeZonePicker :model-value="user.timezone" disabled />
          </td>
        </tr>
        <tr>
          <td>{{ tc('contact_no') }}</td>
          <td class="text-ellipsis">
            <span class="ltr-value">{{ user.contactNo || '---' }}</span>
          </td>
        </tr>
        <tr>
          <td>{{ tc('authentication_source') }}</td>
          <td class="text-ellipsis">
            {{ tc(user.authenticationSource) }}
          </td>
        </tr>
        <tr>
          <td>{{ tc('status') }}</td>
          <td class="text-ellipsis">
            {{ user.blocked ? tc('blocked') : tc('unblocked') }}
          </td>
        </tr>
        <tr v-for="row in customFormFields" :key="row.id">
          <td :title="row.text" class="text-ellipsis">{{ row.text }}</td>
          <td>
            <CustomAsSystemPicker
              v-if="(row.field || {}).fieldResolutionType === 'system_field'"
              disabled
              text-only
              :as-input="false"
              :model-value="(user.fieldValueDetails || {})[row.id]"
              :module-name="constants.USER"
              placeholder="---"
              :field-reference-type="(row.field || {}).fieldReferenceType"
            />
            <span v-else-if="(row.field || {}).type === 'dependent'">
              {{ getDependentFieldValue(row.field, row.id) }}
            </span>
            <span v-else>
              <!-- nosemgrep: no-value-in-template -->
              {{ row.value }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { convertValueForDescription } from '@/utils/value'
import { flattenRecursive } from '@/data/recursive'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import CustomAsSystemPicker from '@/modules/form/components/fields/custom-as-system.vue'
import { useMspConfigComputed } from '@/state/msp-config'
import { useFormStore } from '@/state/form'
import { useLocationComputed } from '@/state/location'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

const props = defineProps({
  user: { type: Object, required: true },
})

const { t, tc } = useI18n()

const { enableMsp } = useMspConfigComputed()
const formStore = useFormStore()
const { locationOptions } = useLocationComputed()

const locationName = computed(() => {
  if (props.user.location) {
    const location = flattenRecursive(locationOptions).find((i) => i.id === props.user.location)
    return location ? location.name : '---'
  }
  return '---'
})

const customFormFields = computed(() => {
  const fields = formStore.userFields({
    exclude: ['system', 'section', 'label', 'upload', 'richtextarea'],
  })
  return fields?.map((field) => ({
    text: field.title,
    id: field.id,
    value: (props.user.fieldValueDetails || {})[field.id]
      ? convertValueForDescription(
          field.inputType,
          (props.user.fieldValueDetails || {})[field.id],
          field
        )
      : '---',
    field,
  }))
})

const getDependentFieldValue = (column, id) => {
  const flattenedTree = flattenRecursive(column.tree)
  return (flattenedTree.find((o) => o.id === (props.user.fieldValueDetails || {})[id]) || {}).name
}
</script>
