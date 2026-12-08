<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getSupportPortals"
    :create-fn="addSupportPortal"
    :update-fn="updateSupportPortal"
    :columns="tableColumns"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="justify-end !flex">
          <MButton id="create-support-portal-btn" class="mx-2" variant="primary" @click="create">
            {{
              t('create_module', {
                module: tc('support_portal'),
              })
            }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        item.id
          ? t('edit_module', {
              module: tc('support_portal'),
            })
          : t('create_module', {
              module: tc('support_portal'),
            })
      }}
    </template>
    <template v-slot:form-items="{ item: supportPortal, resetForm }">
      <SupportPortalForm :form-data="supportPortal" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-save-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:name="{ item }">
      <td class="text-ellipsis">
        {{ item.name || '---' }}
      </td>
    </template>
    <template v-slot:companyId="{ item, update }">
      <td class="text-ellipsis">
        <CompanyPicker placeholder="---" disabled :as-input="false" :model-value="item.companyId" />
      </td>
    </template>
    <template v-slot:supportPortalUrl="{ item }">
      <td class="text-ellipsis">
        {{ item.supportPortalUrl || '---' }}
      </td>
    </template>
    <template v-slot:enabled="{ item, update }">
      <td class="text-ellipsis">
        <MSwitch
          size="small"
          :checked="item.enabled"
          @change="update({ ...item, enabled: $event })"
        />
      </td>
    </template>
    <template v-slot:actions="{ item, edit }">
      <td class="text-ellipsis items-center">
        <div class="flex">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" class="small-icon-button" @click="edit">
                <MIcon name="pencil" size="lg" class="cursor-pointer" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <BrandingDrawer :branding-id="item.brandingId">
            <template v-slot:trigger>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon id="branding-icon" name="medal" size="lg" />
                  </MButton>
                </template>
                {{ tc('branding') }}
              </MTooltip>
            </template>
          </BrandingDrawer>
          <SupportPortalSettingsDrawer :support-portal-settings-id="item.supportPortalConfigId">
            <template v-slot:trigger>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon id="support-portal-settings-icon" name="cog" size="lg" />
                  </MButton>
                </template>
                {{ tc('support_portal_setting') }}
              </MTooltip>
            </template>
          </SupportPortalSettingsDrawer>
        </div>
        <!-- <FlotoDeleteBtn
          class="mx-1"
          :message="t('confirm_delete_item', { item: tc('company') })"
          @confirm="remove"
        /> -->
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import {
  getSupportPortalsApi,
  createSupportPortalApi,
  updateSupportPortalApi,
} from '@/modules/it-infrastructure/api/support-portal-crud-api'
import SupportPortalForm from './support-portal-form.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import BrandingDrawer from './branding-drawer.vue'
import SupportPortalSettingsDrawer from './support-portal-settings-drawer.vue'

defineOptions({ name: 'SupportPortalList' })

const { t, tc } = useI18n()

const tableColumns = [
  {
    name: tc('support_portal_name'),
    key: 'name',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('company'),
    key: 'companyId',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('support_portal_url'),
    key: 'supportPortalUrl',
    width: '250px',
    minWidth: '250px',
  },
  {
    name: t('enabled'),
    key: 'enabled',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '100px',
    minWidth: '100px',
  },
]

function getSupportPortals(limit, offset) {
  return getSupportPortalsApi(limit, offset)
}

function addSupportPortal(data) {
  return createSupportPortalApi(data)
}

function updateSupportPortal(data) {
  return updateSupportPortalApi(data)
}
</script>
