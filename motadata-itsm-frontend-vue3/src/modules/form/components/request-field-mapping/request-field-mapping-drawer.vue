<template>
  <FlotoAnchorLink :aria-label="t('user_fields_mapping')" @click="trigger">
    <slot>
      <MTooltip placement="topRight">
        <template v-slot:trigger>
          <MButton variant="neutral-lighter" class="p-0 !flex items-center">
            <MIcon name="cog" />
          </MButton>
        </template>
        {{ t('user_fields_mapping') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ t('user_fields_mapping') }}
      </template>
      <FlotoFormItem :validation-label="t('user_fields_mapping')">
        <FieldMapping
          v-model="formData.mapping"
          :can-add="canAddMapping"
          :user-field-options="userFieldOptions"
          :request-field-options="requestFieldOptions"
        />
      </FlotoFormItem>
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRoute } from 'vue-router'
import { useFormComputed } from '@state/form/helpers'
import { useMspConfigComputed } from '@state/msp-config/helpers'
import { useFieldMappingStore } from '@state/field-mapping/fieldMappingStore'
import { flattenFields } from '@data/form'
import { generateId } from '@utils/id'
import { getFormApi } from '@modules/form/form-api'
import { getFieldMappingApi, updateFieldMappingApi } from '@modules/form/request-field-mapping-api'
import Constants from '@constants'
import FieldMapping from './field-mapping.vue'

defineOptions({
  name: 'RequestFieldMappingDrawer',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  formId: { type: Number, default: undefined },
})

const { t } = useI18n()
const route = useRoute()
const fieldMappingStore = useFieldMappingStore()
const { userFields, requestFields, userForm, requestForm } = useFormComputed()
const { enableMsp } = useMspConfigComputed()

const isDrawerOpen = ref(false)
const formData = ref({
  mapping: [{ guid: generateId(), userField: '', requestField: '' }],
})
const serviceCatalogFields = ref([])

const userCustomFields = computed(() => {
  return userFields({ exclude: ['system', 'dependent'] }) || []
})

const requestCustomFields = computed(() => {
  const fields =
    props.moduleName === Constants.SERVICE_CATALOG
      ? serviceCatalogFields.value.filter((f) => f.type !== 'SystemFieldRest')
      : requestFields()
  return flattenFields(fields || []).filter(
    (f) =>
      ['system', 'section', 'label', 'upload', 'dependent'].indexOf(f.inputType) === -1 ||
      f.fieldReferenceType === 'requester'
  )
})

const userCustomFieldsOptions = computed(() =>
  userCustomFields.value.map((f) => ({
    text: f.title,
    key: `${f.id}`,
    inputType: f.inputType,
  }))
)

const requestCustomFieldsOptions = computed(() =>
  requestCustomFields.value.map((f) => ({
    text: f.title,
    key: `${f.id}`,
    inputType:
      f.fieldReferenceType === 'requester' && f.inputType === 'dropdown' ? 'manager' : f.inputType,
  }))
)

const getServiceCatalogInputTypes = () =>
  serviceCatalogFields.value.map((f) =>
    f.fieldReferenceType === 'requester' && f.inputType === 'dropdown' ? 'manager' : f.inputType
  )

const userFieldOptions = computed(() => {
  const usedKeys = (formData.value.mapping || []).map((i) => i?.userField || '').filter(Boolean)

  const baseOptions = [
    { text: t('location'), key: 'locationId', inputType: 'location' },
    { text: t('department'), key: 'departmentId', inputType: 'department' },
    ...(enableMsp.value ? [{ text: t('company'), key: 'companyId', inputType: 'company' }] : []),
    { text: t('manager'), key: 'managerId', inputType: 'manager' },
    { text: t('contact_no'), key: 'contactNo', inputType: 'text' },
    ...userCustomFieldsOptions.value,
  ].map((o) => ({ ...o, disabled: usedKeys.includes(o.key) }))

  if (props.moduleName !== Constants.SERVICE_CATALOG) {
    return baseOptions
  }
  const serviceInputTypes = getServiceCatalogInputTypes()
  return baseOptions.filter((i) => serviceInputTypes.includes(i.inputType))
})

const requestFieldOptions = computed(() => {
  const usedKeys = (formData.value.mapping || []).map((i) => i?.requestField || '').filter(Boolean)

  const baseOptions = [
    { text: t('location'), key: 'locationId', inputType: 'location' },
    { text: t('department'), key: 'departmentId', inputType: 'department' },
    ...(enableMsp.value ? [{ text: t('company'), key: 'companyId', inputType: 'company' }] : []),
    ...requestCustomFieldsOptions.value,
  ].map((o) => ({ ...o, disabled: usedKeys.includes(o.key) }))

  if (props.moduleName !== Constants.SERVICE_CATALOG) {
    return baseOptions
  }
  const serviceInputTypes = getServiceCatalogInputTypes()
  return baseOptions.filter((i) => serviceInputTypes.includes(i.inputType))
})

const canAddMapping = computed(() => userFieldOptions.value.filter((f) => !f.disabled).length > 0)

const getRequestMapping = () => {
  const promiseList = [Promise.resolve({})]
  if (props.moduleName === Constants.SERVICE_CATALOG) {
    promiseList.push(
      getFormApi(Constants.SERVICE_CATALOG, route.params.id).then((form) => {
        serviceCatalogFields.value = form?.fields || []
        return form?.id
      })
    )
  }
  Promise.all(promiseList).then(([, serviceCatalogFormId]) => {
    const params =
      props.moduleName === Constants.SERVICE_CATALOG
        ? { destinationFormId: serviceCatalogFormId }
        : {}
    getFieldMappingApi(Constants.USER, props.moduleName, params)
      .then((data) => {
        formData.value = {
          ...data,
          mapping: data?.mapping?.length
            ? data.mapping.map((m) => ({
                guid: generateId(),
                id: generateId(),
                userField: m?.key || '',
                requestField: m?.value || '',
              }))
            : [{ guid: generateId(), userField: '', requestField: '' }],
        }
      })
      .catch(() => {
        formData.value = {
          mapping: [{ guid: generateId(), userField: '', requestField: '' }],
        }
      })
  })
}

const trigger = () => {
  getRequestMapping()
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const handleSubmit = () => {
  const payload = {
    sourceFormId: userForm.value?.id,
    destinationFormId: requestForm.value?.id,
    sourceModel: Constants.USER,
    destinationModel: props.moduleName,
    ...formData.value,
    mapping: (formData.value.mapping || [])
      .map((m) => ({ key: m?.userField || '', value: m?.requestField || '' }))
      .filter((m) => m.key && m.value),
  }
  updateFieldMappingApi(payload).then(() => {
    if (props.moduleName === Constants.REQUEST) {
      fieldMappingStore.requestFieldMappingFetch()
    }
    cancelAction()
  })
}
</script>
