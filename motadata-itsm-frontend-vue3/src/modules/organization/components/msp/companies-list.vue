<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getCompanies"
    :create-fn="addCompany"
    :update-fn="updateCompany"
    :delete-fn="deleteCompany"
    :columns="tableColumns"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="!justify-end !flex">
          <MButton id="create-company-btn" class="mx-2" variant="primary" @click="create">
            {{ t('create_company') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t('value_company', { value: t(item.id ? 'edit' : 'create') }) }}
    </template>
    <template v-slot:form-items="{ item: company, resetForm }">
      <CompanyForm :form-data="company" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-save-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:displayName="{ item, edit }">
      <td class="text-ellipsis cursor-pointer" @click="edit">
        {{ item.displayName || '---' }}
      </td>
    </template>
    <template v-slot:domains="{ item }">
      <td v-if="(item.domains || []).length" class="text-ellipsis">
        <span v-for="(domain, index) in item.domains" :key="domain">
          {{ index === item.domains.length - 1 ? domain : `${domain},` }}
        </span>
      </td>
      <td v-else class="text-ellipsis">{{ '---' }}</td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <div class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" class="small-icon-button" @click="edit">
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="t('confirm_delete_item', { item: tc('company') })"
            @confirm="remove"
          />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useCompanyMethods } from '@/state/company/helpers'
import { useFormMethods } from '@/state/form/helpers'
import {
  getCompaniesApi,
  createCompanyApi,
  updateCompanyApi,
  deleteCompanyApi,
} from '@modules/organization/company-api'
import CompanyForm from './company-form.vue'

defineOptions({ name: 'CompaniesList' })

const { t, tc } = useI18n()
const { fetchCompany } = useCompanyMethods()
const { fetchCompanyForm } = useFormMethods()

// The store serves a cached form unless forced, so custom fields added on the sibling
// tab are missed. On mount, not that tab's unmount: this list mounts first — Bug 43193.
onMounted(async () => {
  await fetchCompanyForm()
})

const tableColumns = [
  {
    name: t('company_name'),
    key: 'displayName',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: t('company_domain'),
    key: 'domains',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '150px',
    minWidth: '150px',
  },
]

function getCompanies(limit, offset) {
  return getCompaniesApi({}, limit, offset)
}

function addCompany(data) {
  return createCompanyApi(data).then((response) => {
    fetchCompany({ force: true })
    return response
  })
}

function updateCompany(data) {
  return updateCompanyApi(data).then((response) => {
    fetchCompany({ force: true })
    return response
  })
}

function deleteCompany({ id }) {
  return deleteCompanyApi(id).then((response) => {
    fetchCompany({ force: true })
    return response
  })
}
</script>
