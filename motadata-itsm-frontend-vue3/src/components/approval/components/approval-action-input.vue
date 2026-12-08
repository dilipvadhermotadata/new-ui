<template>
  <div
    :class="useBg ? 'bg-gradient bordered rounded border-neutral-light p-3' : ''"
    style="position: relative"
  >
    <MRow
      v-if="actionInputIndex !== 0 && useAction"
      :gutter="16"
      class="flex justify-end absolute z-10 mx-2 my-1"
      style="top: 0; right: 7px"
    >
      <MCol class="flex-no-grow" auto-size>
        <slot name="actions" />
        <MTooltip placement="bottomRight">
          <template v-slot:trigger>
            <a class="text-secondary-red remove-action" @click="$emit('remove')">
              <MIcon name="times-circle" size="lg" />
            </a>
          </template>
          {{ t('remove_action') }}
        </MTooltip>
      </MCol>
    </MRow>
    <div style="column-gap: 16px">
      <div class="">
        <FlotoFormItem
          id="approval-type"
          :label="t('set_decision')"
          class="approval-type-radio-group"
          :vid="`${guid}-approvalType`"
        >
          <MRadioGroup v-model="approvalType" as-button :options="approvalTypeOptions" />
        </FlotoFormItem>
        <MRow :gutter="0">
          <MCol :size="useFromValue ? 6 : 12" class="pr-2">
            <FlotoFormItem
              id="requester-group"
              :label="t('requester_group')"
              :vid="`${guid}-requesterGroups`"
            >
              <FlotoRequesterGroupPicker
                v-model="requesterGroups"
                multiple
                as-input
                mandatory-selection
              />
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="useFromValue && (fieldDetailsMap.fromRequesterGroup || []).length"
            :size="6"
            class="pl-2"
          >
            <FlotoFormItem
              id="form-requester-group"
              :label="`${t('from_requester_group')}`"
              :vid="`${guid}-form-requesterGroups`"
            >
              <FlotoDropdownPicker
                v-model="fromRequesterGroup"
                as-input
                searchable
                multiple
                :options="fieldDetailsMap.fromRequesterGroup"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="useFromValue ? 6 : 12" class="pr-2">
            <FlotoFormItem
              id="technician-group"
              :label="t('technician_group')"
              :vid="`${guid}-technicianGroups`"
            >
              <FlotoTechnicianGroupPicker
                v-model="technicianGroups"
                multiple
                as-input
                mandatory-selection
              />
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="useFromValue && (fieldDetailsMap.fromTechnicianGroup || []).length"
            :size="6"
            class="pl-2"
          >
            <FlotoFormItem
              id="form-requester-group"
              :label="`${t('from_technician_group')}`"
              :vid="`${guid}-form-requesterGroups`"
            >
              <FlotoDropdownPicker
                v-model="fromTechnicianGroup"
                as-input
                searchable
                multiple
                :options="fieldDetailsMap.fromTechnicianGroup"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="useFromValue ? 6 : 12" class="pr-2">
            <FlotoFormItem id="requester-picker" :label="t('set_users')" :vid="`${guid}-users`">
              <FlotoRequesterPicker v-model="users" multiple as-input />
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="useFromValue && (fieldDetailsMap.fromUsers || []).length"
            :size="6"
            class="pl-2"
          >
            <FlotoFormItem
              id="form-requester-group"
              :label="`${tc('from_user', 2)}`"
              :vid="`${guid}-form-requesterGroups`"
            >
              <FlotoDropdownPicker
                v-model="fromUsers"
                as-input
                searchable
                multiple
                :options="fieldDetailsMap.fromUsers"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow :gutter="16">
          <MCol
            v-if="
              [
                constants.ASSET,
                constants.ASSET_HARDWARE,
                constants.ASSET_NON_IT,
                constants.ASSET_CONSUMABLE,
              ].indexOf(moduleName) >= 0
            "
            :size="6"
            class="!pb-0"
          >
            <FlotoFormItem
              id="include-asset-user"
              :validation-label="t('user')"
              :vid="`${guid}-includeAssetUser`"
            >
              <MCheckbox :checked="includeAssetUser" @change="(val) => (includeAssetUser = val)">
                {{ t('asset_user') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol v-if="[constants.CMDB].indexOf(moduleName) >= 0" :size="6" class="!pb-0">
            <FlotoFormItem
              id="include-ci-user"
              :validation-label="t('user')"
              :vid="`${guid}-includeAssetUser`"
            >
              <MCheckbox :checked="includeAssetUser" @change="(val) => (includeAssetUser = val)">
                {{ t('ci_user') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="
              [
                constants.REQUEST,
                constants.SERVICE_CATALOG,
                constants.PROBLEM,
                constants.CHANGE,
                constants.RELEASE,
              ].indexOf(moduleName) >= 0
            "
            :size="6"
            class="!pb-0"
          >
            <FlotoFormItem
              id="include-manager-user"
              class="!mb-0"
              :validation-label="t('manager_head')"
              :vid="`${guid}-includeManagerUser`"
            >
              <MCheckbox
                :checked="includeManagerUser"
                @change="(val) => (includeManagerUser = val)"
              >
                {{ tc('manager_head') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="
              [
                constants.REQUEST,
                constants.SERVICE_CATALOG,
                constants.PROBLEM,
                constants.CHANGE,
                constants.RELEASE,
              ].indexOf(moduleName) >= 0
            "
            :size="6"
            class="!pb-0"
          >
            <FlotoFormItem
              id="include-assignee-manager-user"
              class="!mb-0"
              :validation-label="t('assignee_manager')"
              :vid="`${guid}-includeAssigneeManagerUser`"
            >
              <MCheckbox
                :checked="includeAssigneeManagerUser"
                @change="(val) => (includeAssigneeManagerUser = val)"
              >
                {{ tc('assignee_manager') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="
              [
                constants.REQUEST,
                constants.SERVICE_CATALOG,
                constants.PROBLEM,
                constants.CHANGE,
                constants.RELEASE,
              ].indexOf(moduleName) >= 0
            "
            :size="6"
            class="!pb-0"
          >
            <FlotoFormItem
              id="include-department-head"
              :validation-label="t('department_head')"
              :vid="`${guid}-includeDepartmetHead`"
            >
              <MCheckbox
                :checked="includeDepartmetHead"
                @change="(val) => (includeDepartmetHead = val)"
              >
                {{ tc('department_head') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template
          v-if="
            [
              constants.REQUEST,
              constants.PROBLEM,
              constants.CHANGE,
              constants.RELEASE,
              constants.SERVICE_CATALOG,
            ].indexOf(moduleName) >= 0
          "
        >
          <div class="mt-3">
            <h6 class="text-primary">{{ tc('action_on_stage_activation') }}</h6>
            <FlotoFormItem
              id="technician-group"
              :label="t('set_technician_group')"
              :vid="`${guid}-groupId`"
            >
              <FlotoTechnicianGroupPicker
                v-model="groupId"
                as-input
                mandatory-selection
                validate-archived-value
              />
            </FlotoFormItem>
            <FlotoFormItem
              id="technician"
              :label="tc('set_technician')"
              :vid="`${guid}-technicianId`"
            >
              <FlotoTechnicianPicker
                v-model="technicianId"
                as-input
                mandatory-selection
                :group-id="groupId"
              />
            </FlotoFormItem>
          </div>
        </template>
      </div>
      <div class="editor-container-parent">
        <FlotoFormItem
          id="subject"
          v-model="subject"
          :label="t('subject')"
          rules="required|subject"
          :vid="`${guid}-subject`"
          :placeholder="t('subject')"
        />
        <FlotoFormItem
          id="description"
          :label="`${tc('description')}`"
          :vid="`${guid}-description`"
          style="position: relative"
        >
          <KeywordSelector
            ref="contentKeywordPopup"
            :available-keywords="availableKeywords"
            :module-name="moduleName"
            placement="topRight"
            @selected="insertKeywordForContent"
            @hide="contentKeywordSelectorHide"
          />
          <div class="inline-block w-full">
            <FlotoRichEditor
              ref="templateFormat"
              v-model="description"
              :affix-toolbar="false"
              :placeholder="`${tc('description')}`"
              :disallowed-extensions="['font-family']"
            />
          </div>
        </FlotoFormItem>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getKeywordsApi, getServiceCatalogKeywordsApi } from '@/state/keyword/api'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import { ApprovalTypeOptions } from '@/data/approval'
import { generateId } from '@/utils/id'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useUserGroupStore } from '@/state/user-group'

// Props
const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
  actionInputIndex: { type: Number, default: -1 },
  subModuleName: { type: String, default: undefined },
  serviceCatalogId: { type: Number, default: undefined },
  useFromValue: { type: Boolean, default: false },
  actionOption: {
    type: Object,
    default: () => ({}),
  },
  useAction: { type: Boolean, default: false },
  useBg: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'remove'])

const { t, tc } = useI18n()

// Data
const guid = generateId()
const approvalTypeOptions = ApprovalTypeOptions()
const availableKeywords = ref(null)
const contentKeywordPopup = ref(null)
const templateFormat = ref(null)
const userGroupStore = useUserGroupStore()

// Computed properties for two-way binding
const fieldDetailsMap = computed(() => (props.actionOption || {}).fieldDetailsMap || {})

const approvalType = computed({
  get: () => (props.modelValue || {}).approvalType,
  set: (value) => emit('update:modelValue', { ...(props.modelValue || {}), approvalType: value }),
})

const requesterGroups = computed({
  get: () => (props.modelValue || {}).requesterGroups,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), requesterGroups: value }),
})

const fromRequesterGroup = computed({
  get: () => (props.modelValue || {}).fromRequesterGroup,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), fromRequesterGroup: value }),
})

const technicianGroups = computed({
  get: () => (props.modelValue || {}).technicianGroups,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), technicianGroups: value }),
})

const fromTechnicianGroup = computed({
  get: () => (props.modelValue || {}).fromTechnicianGroup,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), fromTechnicianGroup: value }),
})

const groupId = computed({
  get: () => (props.modelValue || {}).groupId,
  set: (value) => emit('update:modelValue', { ...(props.modelValue || {}), groupId: value }),
})

const technicianId = computed({
  get: () => (props.modelValue || {}).technicianId,
  set: (value) => emit('update:modelValue', { ...(props.modelValue || {}), technicianId: value }),
})

const users = computed({
  get: () => (props.modelValue || {}).users,
  set: (value) => emit('update:modelValue', { ...(props.modelValue || {}), users: value }),
})

const fromUsers = computed({
  get: () => (props.modelValue || {}).fromUsers,
  set: (value) => emit('update:modelValue', { ...(props.modelValue || {}), fromUsers: value }),
})

const includeAssetUser = computed({
  get: () => (props.modelValue || {}).includeAssetUser,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), includeAssetUser: value }),
})

const includeManagerUser = computed({
  get: () => (props.modelValue || {}).includeManagerUser,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), includeManagerUser: value }),
})

const includeDepartmetHead = computed({
  get: () => (props.modelValue || {}).includeDepartmetHead,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), includeDepartmetHead: value }),
})

const includeAssigneeManagerUser = computed({
  get: () => (props.modelValue || {}).includeAssigneeManagerUser,
  set: (value) =>
    emit('update:modelValue', { ...(props.modelValue || {}), includeAssigneeManagerUser: value }),
})

const subject = computed({
  get: () => (props.modelValue || {}).subject,
  set: (value) => emit('update:modelValue', { ...(props.modelValue || {}), subject: value }),
})

const description = computed({
  get: () => (props.modelValue || {}).description,
  set: (value) => emit('update:modelValue', { ...(props.modelValue || {}), description: value }),
})

// Methods
const getKeywords = async () => {
  if (props.serviceCatalogId) {
    const data = await getServiceCatalogKeywordsApi(props.serviceCatalogId, {
      isApprovalTemplate: true,
    })
    availableKeywords.value = data.keywords
  } else {
    const data = await getKeywordsApi(
      props.subModuleName &&
        [constants.ASSET, constants.ASSET_UPDATE].indexOf(props.moduleName) >= 0
        ? props.subModuleName
        : props.moduleName,
      undefined,
      {
        definedPropertyType: 'email_template_type',
        isApprovalTemplate: true,
      }
    )
    availableKeywords.value = data
  }
}

const insertKeywordForContent = (keyword) => {
  templateFormat.value.addContentAtCurrentPosition(` ${keyword.keyword} `)
}

const contentKeywordSelectorHide = () => {
  templateFormat.value.focus()
}

// Lifecycle
onMounted(async () => {
  await Promise.all([userGroupStore.init(), getKeywords()])
})
</script>

<style lang="less">
.editor-container-parent {
  .editor-container {
    > div:first-child {
      width: 100% !important;
    }
  }
}
</style>
