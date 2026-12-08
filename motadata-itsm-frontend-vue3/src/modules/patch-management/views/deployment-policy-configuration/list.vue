<template>
  <FlotoContentLoader :loading="false" class="flex flex-col h-full">
    <div class="flex-1 min-h-0 flex flex-col">
      <FlotoCrudContainer
        as-table
        prepend-new-item
        :default-item="defaultItem"
        :fetch-fn="getDeploymentPolicies"
        :create-fn="createDeploymentPolicies"
        :update-fn="updateDeploymentPolicies"
        :delete-fn="deleteDeploymentPolicies"
        :columns="tableColumns"
      >
        <template v-slot:add-controls="{ create }">
          <MRow class="mb-4" :gutter="0">
            <MCol :size="12" class="m-align-button">
              <MButton id="create-deployment-policy-btn" variant="primary" @click="create">{{
                t('create_deployment_policy')
              }}</MButton>
            </MCol>
          </MRow>
        </template>
        <template v-slot:form-header="{ item }">{{
          t('value_deployment_policy', { value: t(item.id ? 'edit' : 'create') })
        }}</template>
        <template v-slot:form-items="{ item: deploymentpolicies, resetForm }"
          ><DeploymentPolicyForm :form-data="deploymentpolicies" :reset-form="resetForm"
        /></template>
        <template v-slot:form-actions="{ submit, cancel, item, processing }">
          <MButton id="create-update-btn" :loading="processing" @click="submit">{{
            t(item.id ? 'update' : 'create')
          }}</MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
        </template>
        <template v-slot:name="{ item, edit }"
          ><td class="resource-link">
            <FlotoAnchorLink @click="edit">{{ item.name }}</FlotoAnchorLink>
          </td></template
        >
        <template v-slot:actions="{ item, remove, edit }">
          <td class="text-ellipsis">
            <div class="flex flex-1">
              <MTooltip>
                <template v-slot:trigger
                  ><MButton
                    variant="transparent"
                    :shadow="false"
                    class="small-icon-button"
                    @click="edit"
                    ><MIcon name="pencil" size="lg" /></MButton
                ></template>
                {{ t('edit') }}
              </MTooltip>
              <FlotoDeleteBtn
                only-icon
                size="lg"
                :message="t('confirm_delete_item', { item: tc('deployment_policy') })"
                @confirm="remove"
              />
            </div>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
  </FlotoContentLoader>
</template>
<script setup>
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'
import DeploymentPolicyForm from './deployment-policy-form.vue'
import {
  getDeploymentPoliciesApi,
  createDeploymentPoliciesApi,
  updateDeploymentPoliciesApi,
  deleteDeploymentPoliciesApi,
} from '../../api/deployment-policy-api'

defineOptions({ name: 'DeploymentPolicyList' })

const { t, tc } = useI18n()

const defaultItem = {
  initiatePolicy: 'on_next_cycle',
  rebootPolicy: 'do_nothing',
  forceDeploymentDays: 2,
  maxPostponeCount: 3,
  deploymentDays: ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
  fromTime: Moment(`${0}:${0}`, 'k:m').format('hh:mm A'),
  toTime: Moment(`${23}:${59}`, 'k:m').format('hh:mm A'),
}

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('description'), key: 'description' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]

function getDeploymentPolicies(limit, offset) {
  return getDeploymentPoliciesApi({}, limit, offset)
}
function createDeploymentPolicies(data) {
  return createDeploymentPoliciesApi({ ...data, enabled: true })
}
function updateDeploymentPolicies(data) {
  return updateDeploymentPoliciesApi(data)
}
function deleteDeploymentPolicies({ id }) {
  return deleteDeploymentPoliciesApi(id)
}
</script>
