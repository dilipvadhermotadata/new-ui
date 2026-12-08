<template>
  <FlotoDropdownPicker
    v-if="inputType === 'dropdown' || inputType === 'multiSelectDropdown'"
    v-model="selectedValue"
    :multiple="attrs['multiple'] || inputType === 'multiSelectDropdown'"
    :options="options"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoRichEditor
    v-else-if="inputType === 'description' && Boolean(attrs['is-workflow-module'])"
    v-model="selectedValue"
    :affix-toolbar="false"
    v-bind="attrs"
    v-on="listeners"
  />
  <FeedbackPicker
    v-else-if="inputType === 'feedback'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoAttachment
    v-else-if="inputType === 'attachment' || inputType === 'attachmentField'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoPriorityPicker
    v-else-if="inputType === 'priority'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoStatusPicker
    v-else-if="inputType === 'taskStatus'"
    v-model="selectedValue"
    v-bind="{ ...attrs, moduleName: Constants.TASK, searchable: true }"
    v-on="listeners"
  />
  <FlotoStatusPicker
    v-else-if="inputType === 'status'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'slaStatus' || (inputType === 'boolean' && useBooleanDropdown)"
    v-model="selectedValue"
    :options="slaStatusOptions"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'mobileDeviceType'"
    v-model="selectedValue"
    :options="mobileDeviceTypeOptions"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoTimeZonePicker
    v-else-if="inputType === 'timezone'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoImpactPicker
    v-else-if="inputType === 'impact'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoUrgencyPicker
    v-else-if="inputType === 'urgency'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoLocationPicker
    v-else-if="inputType === 'location'"
    v-model="selectedValue"
    v-bind="attrs"
    :only-leaf-node-selectable="onlyLeafNodeSelectable"
    v-on="listeners"
  />
  <FlotoRolePicker
    v-else-if="inputType === 'role'"
    v-model="selectedValue"
    multiple
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoAssetTypePicker
    v-else-if="inputType === 'assetType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoCITypePicker
    v-else-if="inputType === 'ciType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDepartmentPicker
    v-else-if="inputType === 'department'"
    v-model="selectedValue"
    v-bind="attrs"
    :only-leaf-node-selectable="onlyLeafNodeSelectable"
    v-on="listeners"
  />
  <FlotoSupportLevelPicker
    v-else-if="inputType === 'supportLevel'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoUCEscalationLevelPicker
    v-else-if="inputType === 'resolutionDueLevel'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoUCResponseEscalationLevelPicker
    v-else-if="inputType === 'responseDueLevel'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoSourcePicker
    v-else-if="inputType === 'source'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoTechnicianPicker
    v-else-if="
      ['technician', 'change_implementor', 'change_manager', 'change_reviewer'].indexOf(
        inputType
      ) >= 0
    "
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoBusinessServicePicker
    v-else-if="inputType === 'businessService'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoTaskTypePicker
    v-else-if="['task_type', 'taskType'].indexOf(inputType) >= 0"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <component
    :is="tagsComponent"
    v-else-if="inputType === 'tags'"
    v-model="selectedValue"
    :title="attrs.placeholder"
    v-bind="attrs"
    :placeholder="undefined"
    v-on="listeners"
  />
  <component
    :is="tagsComponent"
    v-else-if="inputType === 'multiStringValue'"
    v-model="selectedValue"
    :title="attrs.placeholder || attrs.label"
    :type="'tag'"
    v-bind="attrs"
    :placeholder="undefined"
    v-on="listeners"
  />
  <component
    :is="tagsComponent"
    v-else-if="['emails', 'ccemail'].indexOf(inputType) >= 0"
    v-model="selectedValue"
    :title="tc('email')"
    :type="TagsPickerType"
    v-bind="attrs"
    :placeholder="undefined"
    v-on="listeners"
  />
  <FlotoTechnicianGroupPicker
    v-else-if="inputType === 'technicianGroup' || inputType === 'technician_group'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoRequesterPicker
    v-else-if="
      inputType === 'requester' || inputType === 'requesterid' || inputType === 'requesterEmail'
    "
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoRequesterGroupPicker
    v-else-if="['requester_group', 'requesterGroup'].indexOf(inputType) >= 0"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoCategoryPicker
    v-else-if="inputType === 'swCategory'"
    v-model="selectedValue"
    v-bind="{
      ...attrs,
      moduleName: Constants.ASSET_SOFTWARE,
    }"
    :only-leaf-node-selectable="onlyLeafNodeSelectable"
    v-on="listeners"
  />
  <FlotoCategoryPicker
    v-else-if="inputType === 'category'"
    v-model="selectedValue"
    v-bind="{
      ...attrs,
      moduleName:
        [
          Constants.ASSET_HARDWARE,
          Constants.ASSET_SOFTWARE,
          Constants.ASSET_NON_IT,
          Constants.ASSET_CONSUMABLE,
        ].indexOf(attrs['module-name']) >= 0
          ? Constants.ASSET
          : attrs['module-name'],
    }"
    :only-leaf-node-selectable="onlyLeafNodeSelectable"
    v-on="listeners"
  />
  <FlotoServiceCategoryPicker
    v-else-if="inputType === 'service_category'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <DatetimeValueInput
    v-else-if="
      (inputType === 'dateTime' || inputType === 'date') &&
      (!operator || currentDateSupportedOperators.indexOf(operator) >= 0) &&
      !Boolean(attrs['hide-current-date'])
    "
    v-model="selectedValue"
    :show-time="inputType === 'dateTime'"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDatePicker
    v-else-if="inputType === 'dateTime' || inputType === 'date'"
    v-model="selectedValue"
    :show-time="inputType === 'dateTime'"
    v-bind="attrs"
    v-on="listeners"
  />
  <MSwitch
    v-else-if="inputType === 'boolean' || inputType === 'known_error'"
    v-model="selectedValue"
  >
    <template v-slot:checked>
      {{ t('yes') }}
    </template>
    <template v-slot:unchecked>
      {{ t('no') }}
    </template>
  </MSwitch>
  <FlotoEstimatedTimePicker
    v-else-if="inputType === 'estimatedTime' && !attrs['show-estimated-time-with-unit']"
    v-model="selectedValue"
    v-bind="attrs"
    as-input
    v-on="listeners"
  />
  <FlotoDaytimePicker
    v-else-if="inputType === 'duration'"
    :key="operator"
    v-model="selectedValue"
    v-bind="attrs"
    as-input
    v-on="listeners"
  />
  <FlotoEstimatedTimePicker
    v-else-if="
      inputType === 'notifyBeforeHours' ||
      (inputType === 'estimatedTime' && attrs['show-estimated-time-with-unit'])
    "
    v-model="selectedValue.value"
    :allowed-units="['hours', 'minutes', 'days']"
    v-model:time-unit="selectedValue.timeUnit"
    v-bind="attrs"
    as-input
    v-on="listeners"
  />
  <MInput
    v-else-if="inputType === 'number'"
    v-model="selectedValue"
    type="number"
    :precision="
      attrs.precision !== undefined
        ? attrs.precision
        : ['integer', 'long'].indexOf(valueType) >= 0
          ? 0
          : 2
    "
    :step="['integer', 'long'].indexOf(valueType) >= 0 ? 1 : 0.01"
    :min="0"
    v-bind="attrs"
  />
  <FlotoApprovalStatusPicker
    v-else-if="inputType === 'approvalStatus'"
    v-model="selectedValue"
    :excluded-status="
      attrs['module-name'] === Constants.APPROVER ? ['not_requested', 'pre_approved'] : []
    "
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <FlotoRiskTypePicker
    v-else-if="
      ['riskType', 'risk_type'].indexOf(inputType) >= 0 && attrs['module-name'] === Constants.CHANGE
    "
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ProjectRiskTypePicker
    v-else-if="inputType === 'riskType' && attrs['module-name'] === Constants.PROJECT"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoChangeTypePicker
    v-else-if="['changeType', 'change_type'].indexOf(inputType) >= 0"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoProjectTypePicker
    v-else-if="inputType === 'projectType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoReasonTypePicker
    v-else-if="
      ['reasonType', 'reason_type'].indexOf(inputType) >= 0 &&
      attrs['module-name'] === Constants.CHANGE
    "
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ReleaseRiskTypePicker
    v-else-if="inputType === 'riskType' && attrs['module-name'] === Constants.RELEASE"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ReleaseTypePicker
    v-else-if="inputType === 'releaseType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ReleaseReasonTypePicker
    v-else-if="inputType === 'reasonType' && attrs['module-name'] === Constants.RELEASE"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <TechnicianFromPicker
    v-else-if="inputType === 'technician_from'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoBusinessServicePicker
    v-else-if="inputType === 'affectedServices'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoTargetEnvironmentPicker
    v-else-if="['targetEnvironment', 'target_environment'].indexOf(inputType) >= 0"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <AssetMovementTypePicker
    v-else-if="inputType === 'movementType'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    v-on="listeners"
  />
  <AssetConditionPicker
    v-else-if="inputType === 'assetCondition'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <AssetMovementStatusPicker
    v-else-if="inputType === 'assetMovementStatus'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'returnableType'"
    v-model="selectedValue"
    v-bind="{ ...attrs, searchable: true }"
    :options="assetReturnableTypeOptions"
    v-on="listeners"
  />
  <ProductPicker
    v-else-if="inputType === 'product'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <VendorPicker
    v-else-if="inputType === 'vendor'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <RemoteOfficePicker
    v-else-if="inputType === 'remoteOffice'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoTemplatePicker
    v-else-if="inputType === 'template'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <OriginPicker
    v-else-if="inputType === 'objectOrigin'"
    v-model="selectedValue"
    v-bind="{
      ...attrs,
      'module-name': attrs['sub-module-name'] ? attrs['sub-module-name'] : attrs['module-name'],
    }"
    v-on="listeners"
  />
  <FolderPicker
    v-else-if="inputType === 'objectGroup'"
    v-model="selectedValue"
    :multiple="true"
    v-on="listeners"
  />
  <GlCodePicker
    v-else-if="inputType === 'glCode'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <CompanyPicker
    v-else-if="inputType === 'company'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <CostCenterPicker
    v-else-if="inputType === 'costCenter'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <AssetGroupPicker
    v-else-if="inputType === 'assetGroup'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <AssetGroupPicker
    v-else-if="inputType === 'ciGroup'"
    v-model="selectedValue"
    :module-name="Constants.CMDB"
    v-bind="attrs"
    v-on="listeners"
  />
  <SoftwareTypePicker
    v-else-if="inputType === 'softwareType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ManufacturerPicker
    v-else-if="inputType === 'manufacturer'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <SoftwareLicenseTypePicker
    v-else-if="inputType === 'softwareLicenceType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <BytesPicker
    v-else-if="inputType === 'bytes'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <HertzPicker
    v-else-if="inputType === 'hz'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <AssetPickerDrawer
    v-else-if="inputType === 'softwareSuite'"
    v-model="selectedValue"
    v-bind="{
      ...attrs,
      moduleName: Constants.ASSET_SOFTWARE,
    }"
    as-input
    v-on="listeners"
  />
  <AssetPickerDrawer
    v-else-if="inputType === 'hardwareAssetPicker'"
    v-model="selectedValue"
    v-bind="{
      ...attrs,
      moduleName: Constants.ASSET_HARDWARE,
    }"
    as-input
    v-on="listeners"
  />
  <AssetPickerDrawer
    v-else-if="inputType === 'assetHardware'"
    v-model="selectedValue"
    v-bind="{
      ...attrs,
      'module-name':
        attrs['module-name'] === Constants.CMDB ? Constants.CMDB : Constants.ASSET_HARDWARE,
    }"
    as-input
    v-on="listeners"
  />
  <ContractStatusPicker
    v-else-if="inputType === 'contractStatus'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ProjectStatusPicker
    v-else-if="inputType === 'projectStatus'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ContractPicker
    v-else-if="inputType === 'contract'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ContractTypePicker
    v-else-if="inputType === 'contractType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ComputerGroupPicker
    v-else-if="inputType === 'computer_group'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ManageBaselinePicker
    v-else-if="inputType === 'associatedBaseline'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <DeploymentPolicyPicker
    v-else-if="inputType === 'deploymentPolicy'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <ArchitecturePicker
    v-else-if="inputType === 'architecture'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <IncommingEmailConfigPicker
    v-else-if="inputType === 'emailReadConfig'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <OsApplicationPicker
    v-else-if="inputType === 'osapplication'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <RegistryTemplatePicker
    v-else-if="inputType === 'registry_template'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <PackagesPicker
    v-else-if="inputType === 'packages'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <TimePickerCalender
    v-else-if="inputType === 'durationCalender'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <TreePicker
    v-else-if="inputType === 'dependent'"
    v-model="selectedValue"
    searchable
    as-input
    validate-archived-value
    :options="treePickerOptions"
    v-bind="attrs"
    v-on="listeners"
  />
  <DateVariablePicker
    v-else-if="inputType === 'dateVariable' || inputType === 'dateTimeVariable'"
    v-model="selectedValue"
    :options="options"
    :show-time="inputType === 'dateTimeVariable'"
    v-bind="attrs"
    v-on="listeners"
  />
  <CurrencyPicker
    v-else-if="inputType === 'currency'"
    v-model="selectedValue"
    value-input
    v-bind="attrs"
    v-on="listeners"
  />
  <SupportPortalPicker
    v-else-if="inputType === 'supportPortal'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <SsoConfigPicker
    v-else-if="inputType === 'ssoConfig'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoRichEditor
    v-else-if="inputType === 'richtextarea'"
    v-model="selectedValue"
    :affix-toolbar="false"
    v-bind="attrs"
    v-on="listeners"
  />
  <ServiceCatalogPicker
    v-else-if="inputType === 'service_catalog'"
    v-model="selectedValue"
    v-bind="attrsComputed"
    v-on="listeners"
  />
  <LeaveTypePicker
    v-else-if="inputType === 'leaveType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoTransitionModelPicker
    v-else-if="inputType === 'transitionModel' || inputType === 'transition_model'"
    v-model="selectedValue"
    v-bind="attrs"
    :service-catalog-id="attrs['parent-id']"
    v-on="listeners"
  />
  <TaskDependencyStagePicker
    v-else-if="inputType === 'taskDependencyStage'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <PatchTypePicker
    v-else-if="inputType === 'patchType'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <MessengerAppConfigPicker
    v-else-if="inputType === 'facebookMessengerAppConfig'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <PollerConfigPicker
    v-else-if="inputType === 'poller'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <credentialProfilePicker
    v-else-if="inputType === 'credentialProfile'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FileServerPicker
    v-else-if="inputType === 'fileServer'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoModuleSelector
    v-else-if="inputType === 'approvalModuleSelector'"
    v-model="selectedValue"
    as-dropdown
    :available-modules="options.map((o) => o.key)"
    v-bind="attrs"
    v-on="listeners"
  />
  <AccessScopePicker
    v-else-if="['access_scopes', 'accessScopes'].indexOf(inputType) >= 0"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoUserGroupPicker
    v-else-if="inputType === 'userGroup' || inputType === 'user_group'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <WarrantySyncPicker
    v-else-if="inputType === 'warrantySync'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'aiSentiment'"
    v-model="selectedValue"
    :options="[
      { text: `${t('neutral')}`, key: 'neutral' },
      { text: `${t('positive')}`, key: 'positive' },
      { text: `${t('negative')}`, key: 'negative' },
    ]"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'nature_of_problem'"
    v-model="selectedValue"
    :options="[
      { text: `${t('proactive')}`, key: 'proactive' },
      { text: `${t('reactive')}`, key: 'reactive' },
    ]"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'eoslStatus'"
    v-model="selectedValue"
    :options="[
      { text: `${t('active')}`, key: 'active' },
      { text: `${t('end_of_active_support')}`, key: 'end_of_active_support' },
      {
        text: `${t('end_of_extended_support')}`,
        key: 'end_of_extended_support',
      },
      { text: `${t('end_of_life')}`, key: 'end_of_life' },
    ]"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'salvageValueType'"
    v-model="selectedValue"
    :options="[
      { text: `${t('fixed_amount')}`, key: 'fixed_amount' },
      { text: `${t('percent_amount')}`, key: 'percent_amount' },
    ]"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'digitalSignatureApprovalStatus'"
    v-model="selectedValue"
    :options="[
      { text: `${t('in_progress')}`, key: 'in_progress' },
      { text: `${t('completed')}`, key: 'completed' },
      { text: `${t('not_requested')}`, key: 'not_requested' },
    ]"
    v-bind="attrs"
    v-on="listeners"
  />
  <OsImagePicker
    v-else-if="inputType === 'osImage'"
    v-model="selectedValue"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoDropdownPicker
    v-else-if="inputType === 'installationStatus'"
    v-model="selectedValue"
    :options="[
      { text: `${t('in_progress')}`, key: 'in_progress' },
      { text: `${t('failed')}`, key: 'failed' },
    ]"
    v-bind="attrs"
    v-on="listeners"
  />
  <FlotoModuleSelector
    v-else-if="inputType === 'flotoManagedModels'"
    v-model="selectedValue"
    as-dropdown
    :available-modules="[
      Constants.REQUEST,
      Constants.RELEASE,
      Constants.PROBLEM,
      Constants.CHANGE,
      Constants.ASSET_HARDWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.CMDB,
    ]"
    v-bind="attrs"
    v-on="listeners"
  />
  <MInput v-else v-model="selectedValue" v-bind="attrs" />
</template>

<script setup>
import { computed, useAttrs, useSlots } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { currentDateSupportedOperators } from '@data/operator'
import Constants from '@constants'
import AssetMovementTypePicker from '@components/data-picker/asset-movement-type-picker.vue'
import AssetConditionPicker from '@components/data-picker/asset-condition-picker.vue'
import AssetMovementStatusPicker from '@components/data-picker/asset-movement-status-picker.vue'
import ProductPicker from '@components/data-picker/product-picker.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import OriginPicker from '@components/data-picker/origin-picker.vue'

import AssetGroupPicker from '@components/data-picker/asset-group-picker.vue'
import SoftwareTypePicker from '@components/data-picker/software-type-picker.vue'
import ManufacturerPicker from '@components/data-picker/manufacturer-picker.vue'
import SoftwareLicenseTypePicker from '@components/data-picker/software-license-type-picker.vue'
import BytesPicker from '@components/data-picker/bytes-picker.vue'
import HertzPicker from '@components/data-picker/hertz-picker.vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'

import ContractStatusPicker from '@components/data-picker/contract-status-picker.vue'
import ContractPicker from '@components/data-picker/contract-picker.vue'
import ContractTypePicker from '@components/data-picker/contract-type-picker.vue'
import IncommingEmailConfigPicker from '@components/data-picker/incomming-email-config-picker.vue'
import ReleaseRiskTypePicker from '@components/data-picker/release-risk-type-picker.vue'
import ReleaseTypePicker from '@components/data-picker/release-type-picker.vue'
import ReleaseReasonTypePicker from '@components/data-picker/release-reason-type-picker.vue'
import TechnicianFromPicker from '@components/data-picker/technician-from-picker.vue'

import GlCodePicker from '@components/data-picker/gl-code-picker.vue'
import CostCenterPicker from '@components/data-picker/cost-center-picker.vue'
import TreePicker from '@components/tree-picker/_base-tree-picker.vue'
import ProjectRiskTypePicker from '@components/data-picker/project-risk-type-picker.vue'
import ProjectStatusPicker from '@components/data-picker/project-status-picker.vue'

import FeedbackPicker from '@components/data-picker/feedback-picker.vue'
import RemoteOfficePicker from '@components/data-picker/remote-office-picker.vue'
import ComputerGroupPicker from '@components/data-picker/computer-group-picker.vue'
import DeploymentPolicyPicker from '@components/data-picker/deployment-policy-picker.vue'
import ManageBaselinePicker from '@components/data-picker/manage-baseline-picker.vue'
import OsApplicationPicker from '@components/data-picker/os-application-picker.vue'
import OsImagePicker from '@/modules/os-deployment/components/os-image-picker.vue'
import ArchitecturePicker from '@components/data-picker/architecture-picker.vue'
import RegistryTemplatePicker from '@components/data-picker/registry-template-picker.vue'

import PackagesPicker from '@components/data-picker/packages-picker.vue'
import TimePickerCalender from '@components/data-picker/time-picker-calender.vue'

import CompanyPicker from '@components/data-picker/company-picker.vue'
import FolderPicker from '@/modules/knowledge/components/folder-picker.vue'
import DatetimeValueInput from '@components/data-picker/datetime-value-input.vue'
import CurrencyPicker from '@components/data-picker/currency-picker.vue'
import DateVariablePicker from '@components/date-variable-picker.vue'
import SupportPortalPicker from '@components/data-picker/support-portal-picker.vue'
import SsoConfigPicker from '@components/data-picker/sso-config-picker.vue'
import ServiceCatalogPicker from '@components/data-picker/service-catalog-picker.vue'
import LeaveTypePicker from '@components/data-picker/leave-type-picker.vue'
import TaskDependencyStagePicker from '@components/data-picker/task-dependency-stage-picker.vue'
import PatchTypePicker from '@components/data-picker/patch-type-picker.vue'
import MessengerAppConfigPicker from '@components/data-picker/messenger-app-config-picker.vue'
import PollerConfigPicker from '@components/data-picker/poller-config-picker.vue'
import credentialProfilePicker from './data-picker/credential-profile-picker.vue'
import AccessScopePicker from './data-picker/access-scope-picker.vue'

import WarrantySyncPicker from '@components/data-picker/warranty-sync-picker.vue'
import FileServerPicker from '@components/data-picker/file-server-picker.vue'

defineOptions({
  name: 'FlotoValueInput',
})

// Props
const props = defineProps({
  asInput: { type: Boolean, default: true },
  useBooleanDropdown: { type: Boolean, default: false },
  modelValue: {
    type: [Array, Number, String, Object, Boolean],
    default: undefined,
  },
  value: {
    type: [Array, Number, String, Object, Boolean],
    default: undefined,
  },
  operator: {
    type: [String],
    default: undefined,
  },
  inputType: { type: String, default: undefined },
  valueType: { type: String, default: 'string' },
  directInput: { type: Boolean, default: false },
  options: {
    type: Array,
    default: () => [],
  },
  onlyLeafNodeSelectable: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change', 'input', 'selected'])

// Composables
const { t, tc } = useI18n()
const slots = useSlots()

// Computed properties

const attrs = computed(() => {
  return {
    ...useAttrs(),
    'as-input': props.asInput,
  }
})

const currentValue = computed(() =>
  props.modelValue !== undefined ? props.modelValue : props.value
)

const selectedValue = computed({
  get() {
    if (
      props.inputType === 'slaStatus' &&
      (currentValue.value === false || currentValue.value === 'false')
    ) {
      return 'false'
    }
    return currentValue.value
  },
  set(v) {
    emit('update:modelValue', v)
    emit('change', v)
  },
})

const listeners = computed(() => {
  const { change, input, selected, ...listeners } = attrs
  listeners.selected = handleSelected
  return listeners
})

const attrsComputed = computed(() => {
  return {
    'as-input': props.asInput,
    options: props.options,
    ...attrs,
  }
})

const treePickerOptions = computed(() => {
  if (props.inputType === 'dependent') {
    let options = props.options
    if (attrsComputed.value['additional-options']) {
      options = (attrsComputed.value['additional-options'] || []).concat(options)
    }
    return options
  }
  return []
})

const assetReturnableTypeOptions = computed(() => {
  return [
    { text: t('returnable'), key: 'returnable' },
    { text: t('non_returnable'), key: 'non_returnable' },
    { text: t('temporary_transfer'), key: 'temporary_transfer' },
    { text: t('permanent_transfer'), key: 'permanent_transfer' },
  ]
})

const TagsPickerType = computed(() => {
  if (['start_with', 'end_with', 'contains'].indexOf(props.operator) >= 0) {
    return undefined
  }
  return 'email'
})

const tagsComponent = computed(() =>
  attrs.value['use-new-tags-input'] ? 'FlotoTagsInput' : 'FlotoTagsPicker'
)

const slaStatusOptions = computed(() => [
  { text: `${t('sla_violated')}`, key: true },
  { text: `${t('sla_not_violated')}`, key: 'false' },
])

const mobileDeviceTypeOptions = computed(() => [
  { text: tc('smartphone'), key: 'smartphone' },
  { text: tc('tablet'), key: 'tablet' },
])

// Methods
const handleSelected = (valueOption) => {
  if (valueOption) {
    emit('selected', valueOption)
  }
}
</script>
