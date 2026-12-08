<template>
  <FlotoFixedView :gutter="0">
    <MRow :gutter="0" class="px-4">
      <MCol :size="11" auto-size>
        <FlotoPageHeader
          :back-link="backRoute"
          :use-padding="false"
          use-divider
          :title="t('value_approval_workflow', { value: t(approval.id ? 'edit' : 'create') })"
        >
          <template #after-title>
            <MButton
              id="update-create-btn"
              class="mx-1"
              :loading="processing"
              @click="triggerSubmit"
            >
              {{ t(approval.id ? 'update' : 'create') }}
            </MButton>
            <FlotoLink id="cancel-btn" :to="backRoute" as-button variant="default">
              {{ t('cancel') }}
            </FlotoLink>
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <FlotoScrollView v-floto-popup-scroll>
      <MRow :gutter="0" class="mb-4 px-4">
        <MCol :size="11" auto-size>
          <FlotoForm ref="flotoFormRef" @submit="handleSubmit">
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  id="name-input"
                  v-model="approval.name"
                  :placeholder="t('name')"
                  rules="required|short_text"
                  :label="t('approval_workflow_name')"
                />
              </MCol>
            </MRow>
            <FlotoFormItem v-if="showModuleSelection" :label="t('module')">
              <FlotoModuleSelector
                v-model="approval.moduleName"
                confirm
                :disabled="Boolean(approval.id)"
                :available-modules="approvalAvailableModules"
                show-asset-update-module
                @update:model-value="resetFormData"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="
                showModuleSelection &&
                [Constants.ASSET, Constants.ASSET_UPDATE].indexOf(approval.moduleName) >= 0
              "
              :model-value="approval.assetTypeModuleName"
              :label="tc('asset_type')"
              rules="required"
            >
              <FlotoModuleSelector
                v-model="approval.assetTypeModuleName"
                confirm
                :disabled="Boolean(approval.id)"
                :options="[
                  {
                    text: tc('hardware'),
                    value: Constants.ASSET_HARDWARE,
                    key: Constants.ASSET_HARDWARE,
                  },
                  {
                    text: tc('non_it'),
                    value: Constants.ASSET_NON_IT,
                    key: Constants.ASSET_NON_IT,
                  },
                ]"
                @update:model-value="handleAssetTypeModuleNameChange"
              />
            </FlotoFormItem>
            <FlotoFormItem :label="tc('condition')">
              <QualificationList
                ref="qualificationList"
                :module-name="
                  approval.moduleName === Constants.ASSET_UPDATE
                    ? Constants.ASSET
                    : approval.moduleName
                "
                :sub-module-name="approval.assetTypeModuleName"
                :parent-id="approval.parentId"
                :model-value="approval.qualifications.groups"
                :operators="approval.qualifications.operators"
                :qualification-options="qualificationOptions"
                :available-asset-type="availableAssetType"
                :max-days="365"
              />
            </FlotoFormItem>
            <h4 class="text-neutral">
              {{ tc('approval', 2) }}
            </h4>
            <MDivider />
            <FlotoFormItem>
              <ApprovalActionList
                v-model="approval.actions"
                :module-name="approval.moduleName"
                :sub-module-name="approval.assetTypeModuleName"
                :service-catalog-id="approval.parentId"
                :action-options="actionOptions"
                :max="maxApproval"
              />
            </FlotoFormItem>
            <template #submit>
              <span />
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import QualificationList from '@components/qualification/qualification-list.vue'
import ApprovalActionList from '@components/approval/components/approval-action-list.vue'
import Config from '@components/approval/config'
import { approvalAvailableModules } from '../helper/approval-available-modules'

defineOptions({ name: 'ApprovalForm' })

const { t, tc } = useI18n()
const props = defineProps({
  defaultValue: { type: Object, required: true },
  supportData: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
})

const emit = defineEmits(['save', 'module-change', 'asset-type-module-change'])

const flotoFormRef = ref(null)
const qualificationList = ref(null)
const renderCount = ref(1)
const approval = ref({
  ...props.defaultValue,
})

const maxApproval = computed(() => {
  return Config.MAX_LEVEL
})

const showModuleSelection = computed(() => {
  if (approval.value.moduleName === Constants.SERVICE_CATALOG) {
    return false
  }
  return true
})

const qualificationOptions = computed(() => {
  return props.supportData.qualifications || []
})

const actionOptions = computed(() => {
  return props.supportData.actions
})

const availableAssetType = computed(() => {
  if (
    (approval.value.moduleName === Constants.ASSET ||
      approval.value.moduleName === Constants.ASSET_UPDATE) &&
    approval.value.assetTypeModuleName
  ) {
    return getAssetTypeSystemName[approval.value.assetTypeModuleName]
  }
  return undefined
})

function triggerSubmit() {
  flotoFormRef.value?.submit()
}

function handleSubmit() {
  const data = {
    ...approval.value,
    qualifications: qualificationList.value.collectQualifications(),
  }
  emit('save', data)
}

function resetFormData() {
  approval.value = {
    ...approval.value,
    actions: [],
    qualifications: {
      groups: [],
      operators: [],
    },
  }
  renderCount.value += 1
  emit('module-change', approval.value.moduleName)
}

function handleAssetTypeModuleNameChange() {
  approval.value = {
    ...approval.value,
    actions: [],
    qualifications: {
      groups: [],
      operators: [],
    },
  }
  renderCount.value += 1
  emit('asset-type-module-change', approval.value.assetTypeModuleName)
}
</script>
