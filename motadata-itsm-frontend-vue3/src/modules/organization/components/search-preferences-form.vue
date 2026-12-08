<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow :gutter="0" class="my-2">
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <h6>{{ tc('keyword_search_preference') }}</h6>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="custom-field-search"
                class="mb-0"
                :validation-label="t('custom_field_search')"
              >
                <MCheckbox v-model:checked="formData.customFieldSearch">
                  {{ tc('custom_field_search') }}
                </MCheckbox>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="service-catalog-custom-field-search"
                class="mb-0"
                :validation-label="t('service_catalog_custom_field_search')"
              >
                <MCheckbox v-model:checked="formData.serviceCatalogCustomFieldSearch">
                  {{ tc('service_catalog_custom_field_search') }}
                </MCheckbox>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="conversation-search"
                class="mb-0"
                :validation-label="t('conversation_search')"
              >
                <MCheckbox v-model:checked="formData.conversationSearch">
                  {{ tc('conversation_search') }}
                </MCheckbox>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="attachment-search"
                class="mb-0"
                :validation-label="t('conversation_search')"
              >
                <MCheckbox v-model:checked="formData.fileAttachmentSearch">
                  {{ tc('attachment', 2) }}
                </MCheckbox>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <h6>{{ tc('requester_search_preference') }}</h6>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="request-picker-supported-search-field"
                :validation-labellabel="t('requester_search_preference')"
              >
                <FlotoDropdownPicker
                  :model-value="formData.requesterPickerSupportedSearchField"
                  :options="requesterPickerSupportedSearchFieldOptions"
                  searchable
                  multiple
                  @update:model-value="
                    handleRequesterPickerSupportedSearchFieldChange(['name', ...$event])
                  "
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end mb-2">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import Uniq from 'lodash/uniq'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { getTenantPrefrencesApi, updateTenantPrefrencesApi } from '../tenant-prefrences-api'

defineOptions({ name: 'SearchPrefrencesForm' })

const props = defineProps({
  availableFields: {
    type: Array,
    default() {
      return []
    },
  },
  type: { type: String, required: true },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { fetchTenantPreferences } = usePreferenceMethods()
const { enableMsp } = useMspConfigComputed()

const requesterPickerSupportedSearchFieldOptions = computed(() => [
  { text: tc('name'), key: 'name', disabled: true },
  { text: tc('email'), key: 'email' },
  { text: tc('logon_name'), key: 'userLogOnName' },
  { text: tc('contact_no'), key: 'contactNo' },
  { text: tc('alt_contact_no1'), key: 'altContactNo1' },
  { text: tc('alt_contact_no2'), key: 'altContactNo2' },
  // 'companyIds' is the FlotoUser property name the server matches on — not 'company',
  // which would be stored happily and then never match.
  ...(enableMsp.value ? [{ text: tc('company'), key: 'companyIds' }] : []),
])

const loading = ref(true)
const processing = ref(false)
const formData = reactive({})

function assignFormData(data) {
  Object.assign(formData, data)
  if (!enableMsp.value && formData.requesterPickerSupportedSearchField) {
    formData.requesterPickerSupportedSearchField =
      formData.requesterPickerSupportedSearchField.filter((key) => key !== 'companyIds')
  }
}

getTenantPrefrencesApi().then((data) => {
  assignFormData(data)
  loading.value = false
})

function handleRequesterPickerSupportedSearchFieldChange(change) {
  const v = Uniq(change)
  Object.assign(formData, {
    requesterPickerSupportedSearchField: v,
  })
}

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, props.type)
    .then((data) => {
      assignFormData(data)
      fetchTenantPreferences()
    })
    .finally(() => (processing.value = false))
}
</script>
