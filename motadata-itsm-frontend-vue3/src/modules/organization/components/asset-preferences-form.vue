<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow :gutter="0">
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MAffix v-if="!hideTabs">
            <MTab v-model:activeKey="currentTab" class="affixed-tab mb-4">
              <MTabPane
                v-if="hasAssetModule || hasCmdbModule"
                key="common"
                :tab="tc('common')"
                class="flex"
              />
              <MTabPane v-if="hasAssetModule" key="asset" :tab="tc('asset')" class="flex" />
              <MTabPane v-if="hasCmdbModule" key="cmdb" :tab="tc('cmdb')" class="flex" />
            </MTab>
          </MAffix>
          <div class="flex flex-col flex-1">
            <!-- ******************** COMMON START ************************* -->
            <div v-if="currentTab === 'common' || hideTabs">
              <MRow v-if="availableFields.indexOf('considerLastLoginAsUsedBy') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="consider-last-login-as-used-by-switch"
                    class="switch-form-item"
                    :label="__t('consider_last_login_as_used_by')"
                  >
                    <MSwitch
                      :checked="formData.considerLastLoginAsUsedBy"
                      :size="switchSize"
                      @change="formData.considerLastLoginAsUsedBy = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="availableFields.indexOf('shouldFetchSoftwares') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="should-fetch-softwares-switch"
                    class="switch-form-item"
                    :label="__t('discover_software_on_linux_machine')"
                  >
                    <MSwitch
                      :checked="formData.shouldFetchSoftwares"
                      :size="switchSize"
                      @change="formData.shouldFetchSoftwares = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>

              <MRow v-if="availableFields.indexOf('assetConfirmationByUser') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="asset-confirmation-by-user"
                    class="switch-form-item"
                    :label="
                      t('enable_value_confirmation_from_used_by', {
                        value: assetCiTitle,
                      })
                    "
                  >
                    <MSwitch
                      :checked="formData.assetConfirmationByUser"
                      :size="switchSize"
                      @change="formData.assetConfirmationByUser = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <template v-if="formData.assetConfirmationByUser">
                <MRow
                  v-if="hasAssetModule && availableFields.indexOf('assetTypeIds') >= 0"
                  :gutter="0"
                  class="pl-8"
                >
                  <MCol class="!flex items-center" :size="12">
                    <MCol :size="3" class="mb-3">
                      <span class="text-neutral">
                        {{ tc('asset_type') }}
                      </span>
                    </MCol>
                    <MCol :size="6">
                      <FlotoFormItem id="asset-type" :validation-label="`${tc('asset_type')}`">
                        <FlotoAssetTypePicker
                          v-model="formData.assetTypeIds"
                          :system-name="Constants.ASSET"
                          :available-asset-type="availableAssetType"
                          mandatory
                          multiple
                          as-input
                        />
                      </FlotoFormItem>
                    </MCol>
                  </MCol>
                </MRow>
                <MRow
                  v-if="hasCmdbModule && availableFields.indexOf('ciTypeIds') >= 0"
                  :gutter="0"
                  class="pl-8"
                >
                  <MCol class="!flex items-center" :size="12">
                    <MCol :size="3" class="mb-3">
                      <span class="text-neutral">
                        {{ tc('ci_type') }}
                      </span>
                    </MCol>
                    <MCol :size="6">
                      <FlotoFormItem id="ci-type" :validation-label="`${tc('ci_type')}`">
                        <FlotoCITypePicker
                          v-model="formData.ciTypeIds"
                          :system-name="Constants.CMDB"
                          :available-asset-type="availableAssetType"
                          mandatory
                          multiple
                          as-input
                        />
                      </FlotoFormItem>
                    </MCol>
                  </MCol>
                </MRow>
                <MRow
                  v-if="availableFields.indexOf('acceptancePeriod') >= 0"
                  :gutter="0"
                  class="pl-8"
                >
                  <MCol class="!flex items-center" :size="12">
                    <MCol :size="3" class="mb-3">
                      <span class="text-neutral field-lable-required">
                        {{ tc('acceptance_period') }}
                      </span>
                    </MCol>
                    <MCol :size="6">
                      <FlotoFormItem
                        id="acceptance-period"
                        v-model="formData.acceptancePeriod"
                        :rules="acceptancePeriodValidationRules"
                        :validation-label="tc('acceptance_period')"
                      >
                        <FlotoEstimatedTimePicker
                          v-model="formData.acceptancePeriod"
                          :allowed-units="['days']"
                          v-model:time-unit="formData.acceptancePeriodTimeUnit"
                          as-input
                        />
                      </FlotoFormItem>
                    </MCol>
                  </MCol>
                </MRow>
                <MRow
                  v-if="availableFields.indexOf('reminderInterval') >= 0"
                  :gutter="0"
                  class="pl-8"
                >
                  <MCol class="!flex items-center" :size="12">
                    <MCol :size="3" class="mb-3">
                      <span class="text-neutral">
                        {{ tc('reminder_interval') }}
                      </span>
                    </MCol>
                    <MCol :size="6">
                      <FlotoFormItem
                        id="reminder-interval"
                        :rules="reminderIntervalValidationRules"
                        v-model="formData.reminderInterval"
                        :validation-label="tc('reminder_interval')"
                      >
                        <FlotoEstimatedTimePicker
                          v-model="formData.reminderInterval"
                          :allowed-units="['hours', 'days']"
                          v-model:time-unit="formData.reminderIntervalTimeUnit"
                          as-input
                        />
                      </FlotoFormItem>
                    </MCol>
                  </MCol>
                </MRow>
              </template>

              <MRow v-if="availableFields.indexOf('sharedFolderDetails') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="shared-folder-details"
                    class="switch-form-item"
                    :label="__t('fetch_shared_folder_detail_for_window_asset')"
                  >
                    <MSwitch
                      :checked="formData.sharedFolderDetails"
                      :size="switchSize"
                      @change="formData.sharedFolderDetails = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="availableFields.indexOf('fetchUsbPortDetails') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="usb-port-details"
                    class="switch-form-item"
                    :label="__t('usb_port_Details')"
                  >
                    <MSwitch
                      :checked="formData.fetchUsbPortDetails"
                      :size="switchSize"
                      @change="formData.fetchUsbPortDetails = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="availableFields.indexOf('enableVMDiscoveryOnHyperV') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="usb-port-details"
                    class="switch-form-item"
                    :label="__t('enable_vm_discovery_on_hyperv')"
                  >
                    <MSwitch
                      :checked="formData.enableVMDiscoveryOnHyperV"
                      :size="switchSize"
                      @change="formData.enableVMDiscoveryOnHyperV = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="availableFields.indexOf('excludeArchivedAssetCiOnDiscovery') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="usb-port-details"
                    class="switch-form-item"
                    :label="
                      t('exclude_archived_value_on_discovery_and_import', {
                        value: assetCiTitle,
                      })
                    "
                  >
                    <ConfirmSwitch
                      v-model="formData.excludeArchivedAssetCiOnDiscovery"
                      :size="switchSize"
                      confirm
                      :message-on="
                        t('exclude_archived_asset_ci_message', {
                          assetCiTitle: assetCiTitle,
                        })
                      "
                      :message-off="
                        t('include_archived_asset_ci_message', {
                          assetCiTitle: assetCiTitle,
                        })
                      "
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="availableFields.indexOf('defaultSoftwareType') >= 0">
                <MCol :size="6">
                  <FlotoFormItem
                    id="default-software-type-picker"
                    :label="t('default_software_type')"
                  >
                    <SoftwareTypePicker v-model="formData.defaultSoftwareType" as-input />
                  </FlotoFormItem>
                </MCol>
              </MRow>

              <MRow v-if="availableFields.indexOf('assetRelationshipAutoRefreshInterval') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="auto-refresh-interval-dropdown"
                    :label="tc('relationship_auto_refresh_interval')"
                  >
                    <FlotoDropdownPicker
                      v-model="formData.assetRelationshipAutoRefreshInterval"
                      as-input
                      :options="intervalOptions"
                      :allow-clear="false"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </div>
            <!-- ******************** COMMON END ************************* -->
            <!-- ******************** ASSET START ************************* -->
            <div v-if="currentTab === 'asset' || hideTabs">
              <MRow
                v-if="
                  hasAssetModule && availableFields.indexOf('changeStatusInAgentLessDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-status-in-agent-less-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_asset_status_agent_less')"
                  >
                    <MSwitch
                      :checked="formData.changeStatusInAgentLessDiscovery"
                      :size="switchSize"
                      @change="formData.changeStatusInAgentLessDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasAssetModule &&
                  availableFields.indexOf('changeStatusInAgentBasedDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-status-in-agent-based-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_asset_status_agent_base')"
                  >
                    <MSwitch
                      :checked="formData.changeStatusInAgentBasedDiscovery"
                      :size="switchSize"
                      @change="formData.changeStatusInAgentBasedDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasAssetModule &&
                  availableFields.indexOf('changeAssetTypeInAgentLessDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-type-in-agent-less-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_asset_type_agent_less')"
                  >
                    <MSwitch
                      :checked="formData.changeAssetTypeInAgentLessDiscovery"
                      :size="switchSize"
                      @change="formData.changeAssetTypeInAgentLessDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasAssetModule &&
                  availableFields.indexOf('changeAssetTypeInAgentBasedDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-type-in-agent-based-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_asset_type_agent_base')"
                  >
                    <MSwitch
                      :checked="formData.changeAssetTypeInAgentBasedDiscovery"
                      :size="switchSize"
                      @change="formData.changeAssetTypeInAgentBasedDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasAssetModule && availableFields.indexOf('shouldOverrideAssetDisplayName') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="should-override-asset-display-name-switch"
                    class="switch-form-item"
                    :label="__t('overwrite_asset_name_as_per_format_on_discovery')"
                  >
                    <MSwitch
                      :checked="formData.shouldOverrideAssetDisplayName"
                      :size="switchSize"
                      @change="formData.shouldOverrideAssetDisplayName = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="hasAssetModule && availableFields.indexOf('hardwareAssetNameFormat') >= 0"
              >
                <MCol>
                  <FlotoFormItem
                    id="hardwarecontent"
                    v-model="hardwareAssetNameFormatComputed"
                    :label="`${tc('hardware_asse_name_format')}`"
                    :placeholder="`${tc('hardware_asse_name_format')}`"
                    rules="subject|min:0"
                  >
                    <template v-slot:before-input>
                      <KeywordSelector
                        ref="hardwareKeywordPopup"
                        :available-keywords="hardwareSupportedData"
                        :module-name="Constants.ASSET_HARDWARE"
                        placement="bottomRight"
                        @selected="insertKeywordForHardwareSupportedData"
                        @hide="hardwareKeywordSelectorHide"
                      >
                        <a
                          ref="hardwareAnchorLinkRef"
                          tabindex="0"
                          role="button"
                          :aria-label="t('insert_placeholder')"
                          class="keyword-trigger"
                          @keydown="(event) => handleKeyDown(event, 'hardwareAnchorLinkRef')"
                        >
                          <small>
                            {{ t('insert_placeholder') }}
                          </small>
                        </a>
                      </KeywordSelector>
                    </template>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="hasAssetModule && availableFields.indexOf('softwareAssetNameFormat') >= 0"
              >
                <MCol>
                  <FlotoFormItem
                    id="softwarecontent"
                    v-model="softwareAssetNameFormatComputed"
                    :label="`${tc('software_asset_name_format')}`"
                    :placeholder="`${tc('software_asset_name_format')}`"
                    rules="subject|min:0"
                  >
                    <template v-slot:before-input>
                      <KeywordSelector
                        ref="softwareKeywordPopup"
                        :available-keywords="softwareSupportedData"
                        :module-name="Constants.ASSET_SOFTWARE"
                        placement="bottomRight"
                        @selected="insertKeywordForSoftwareSupportedData"
                        @hide="softwareKeywordSelectorHide"
                      >
                        <a
                          ref="anchorLinkRef"
                          tabindex="0"
                          role="button"
                          :aria-label="t('insert_placeholder')"
                          class="keyword-trigger"
                          @keydown="(event) => handleKeyDown(event, 'anchorLinkRef')"
                        >
                          <small>
                            {{ t('insert_placeholder') }}
                          </small>
                        </a>
                      </KeywordSelector>
                    </template>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="hasAssetModule && availableFields.indexOf('assetBarcodePrefix') >= 0">
                <MCol :size="6">
                  <FlotoFormItem
                    id="asset-barcode-prefix"
                    v-model="formData.assetBarcodePrefix"
                    rules="required|min:2|max:4"
                    :label="t('barcode_prefix')"
                    :placeholder="t('barcode_prefix')"
                  />
                </MCol>
              </MRow>
              <MRow
                v-if="hasAssetModule && availableFields.indexOf('barcodeGenerationStrategy') >= 0"
              >
                <MCol :size="6">
                  <FlotoFormItem
                    id="barcode-generation-strategy-picker"
                    :label="`${__t('auto_barcode_generation_strategy')}`"
                  >
                    <FlotoDropdownPicker
                      v-model="formData.barcodeGenerationStrategy"
                      as-input
                      :placeholder="`${tc('select')} ${__t('auto_barcode_generation_strategy')}`"
                      :allow-clear="false"
                      :options="barcodeGenerationStrategyOptions"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="hasAssetModule && availableFields.indexOf('assetQrcodeSupport') >= 0">
                <MCol :size="6">
                  <FlotoFormItem
                    id="qr-code-support-switch"
                    class="switch-form-item"
                    :label="tc('qr_code_support')"
                  >
                    <MSwitch
                      :checked="formData.qrCodeSupport"
                      :size="switchSize"
                      @change="formData.qrCodeSupport = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasAssetModule &&
                  availableFields.indexOf('assetQrcodeSupport') >= 0 &&
                  formData.qrCodeSupport
                "
              >
                <MCol v-for="field in assetQrFields" :key="field.key" class="mb-2" :size="6">
                  <MCheckbox
                    id="field-checkbox"
                    :checked="isCheckboxChecked(field)"
                    :disabled="field.required"
                    @change="handleQrCodeFieldChange(field, $event)"
                  >
                    {{ field.name }}
                  </MCheckbox>
                </MCol>
              </MRow>
              <MRow
                v-if="hasAssetModule && availableFields.indexOf('shouldFetchAssetUsedDetails') >= 0"
              >
                <MCol>
                  <FlotoFormItem
                    id="fetch-asset-utilization-details-for-windows"
                    class="switch-form-item"
                    :label="tc('fetch_asset_utilization_details_for_windows')"
                  >
                    <MSwitch
                      :checked="formData.shouldFetchAssetUsedDetails"
                      :size="switchSize"
                      @change="formData.shouldFetchAssetUsedDetails = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasAssetModule &&
                  formData.shouldFetchAssetUsedDetails &&
                  availableFields.indexOf('fetchAssetUsedDetailsDays') >= 0
                "
              >
                <MCol :size="6">
                  <FlotoFormItem
                    id="utilization-storage-duration"
                    v-model="formData.fetchAssetUsedDetailsDays"
                    :rules="{
                      max_value: 180,
                      min_value: 0,
                    }"
                    :validation-label="tc('utilization_storage_duration')"
                  >
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          id="utilization-storage-duration"
                          v-model="formData.fetchAssetUsedDetailsDays"
                          type="number"
                          :precision="0"
                        />
                      </div>
                      <div
                        class="px-2 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                        style="display: inline-flex"
                      >
                        {{ tc('days', 2) }}
                      </div>
                    </MInputGroup>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="hasAssetModule && availableFields.indexOf('assetMovementPrefix') >= 0">
                <MCol :size="6">
                  <FlotoFormItem
                    id="asset-movement-prefix"
                    v-model="assetMovementPrefixComputed"
                    :rules="assetMovementPrefixValidation"
                    :label="tc('asset_movement_prefix')"
                    :placeholder="tc('asset_movement_prefix')"
                    class="category-prefix-style"
                  >
                    <template v-slot:before-input>
                      <KeywordSelector
                        ref="assetMovementKeywordPopup"
                        :available-keywords="assetMovementKeywords"
                        @selected="insertKeywordForAssetMovementPrefix"
                        @hide="assetMovementKeywordSelectorHide"
                      >
                        <a
                          ref="assetMovementAnchorLinkRef"
                          tabindex="0"
                          role="button"
                          :aria-label="t('insert_placeholder')"
                          class="keyword-trigger"
                          @keydown="(event) => handleKeyDown(event, 'assetMovementAnchorLinkRef')"
                        >
                          <small>
                            {{ t('insert_placeholder') }}
                          </small>
                        </a>
                      </KeywordSelector>
                    </template>

                    <template v-slot:after-input>
                      <span class="my-4">
                        <b>{{ `${tc('preview')}: ` }}</b>
                        <span style="text-transform: uppercase">
                          {{ resolveKeywords(assetMovementPrefixComputed) }}
                        </span>
                      </span>
                    </template>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </div>
            <!-- ******************** ASSET END ************************* -->
            <div v-if="currentTab === 'cmdb' || hideTabs">
              <MRow
                v-if="
                  hasCmdbModule &&
                  availableFields.indexOf('changeCiStatusInAgentLessDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-ci-status-in-agent-less-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_ci_status_agent_less')"
                  >
                    <MSwitch
                      :checked="formData.changeCiStatusInAgentLessDiscovery"
                      :size="switchSize"
                      @change="formData.changeCiStatusInAgentLessDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasCmdbModule &&
                  availableFields.indexOf('changeCiStatusInAgentBasedDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-ci-status-in-agent-based-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_ci_status_agent_base')"
                  >
                    <MSwitch
                      :checked="formData.changeCiStatusInAgentBasedDiscovery"
                      :size="switchSize"
                      @change="formData.changeCiStatusInAgentBasedDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow
                v-if="
                  hasCmdbModule && availableFields.indexOf('changeCiTypeInAgentLessDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-ci-type-in-agent-less-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_ci_type_agent_less')"
                  >
                    <MSwitch
                      :checked="formData.changeCiTypeInAgentLessDiscovery"
                      :size="switchSize"
                      @change="formData.changeCiTypeInAgentLessDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>

              <MRow
                v-if="
                  hasCmdbModule && availableFields.indexOf('changeCiTypeInAgentBasedDiscovery') >= 0
                "
              >
                <MCol>
                  <FlotoFormItem
                    id="change-ci-type-in-agent-based-discovery-switch"
                    class="switch-form-item"
                    :label="__t('auto_change_ci_type_agent_base')"
                  >
                    <MSwitch
                      :checked="formData.changeCiTypeInAgentBasedDiscovery"
                      :size="switchSize"
                      @change="formData.changeCiTypeInAgentBasedDiscovery = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="hasCmdbModule && availableFields.indexOf('overWriteCiDisplayName') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="should-override-ci-display-name-switch"
                    class="switch-form-item"
                    :label="__t('overwrite_ci_name_as_per_format_on_discovery')"
                  >
                    <MSwitch
                      :checked="formData.overWriteCiDisplayName"
                      :size="switchSize"
                      @change="formData.overWriteCiDisplayName = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="hasCmdbModule && availableFields.indexOf('ciNameFormat') >= 0">
                <MCol>
                  <FlotoFormItem
                    id="cicontent"
                    v-model="ciNameFormatComputed"
                    :label="`${tc('ci_name_format')}`"
                    :placeholder="`${tc('ci_name_format')}`"
                    rules="subject|min:0"
                  >
                    <template v-slot:before-input>
                      <KeywordSelector
                        ref="ciKeywordPopup"
                        :available-keywords="cmdbSupportedData"
                        :module-name="Constants.CMDB"
                        placement="bottomRight"
                        @selected="insertKeywordForCiSupportedData"
                        @hide="ciKeywordSelectorHide"
                      >
                        <a
                          ref="CIanchorLinkRef"
                          tabindex="0"
                          role="button"
                          :aria-label="t('insert_placeholder')"
                          class="keyword-trigger"
                          @keydown="(event) => handleKeyDown(event, 'CIanchorLinkRef')"
                        >
                          <small>
                            {{ t('insert_placeholder') }}
                          </small>
                        </a>
                      </KeywordSelector>
                    </template>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </div>
          </div>
          <slot name="before-submit" :preference="formData"></slot>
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
import { ref, reactive, computed, nextTick } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeMethods } from '@/state/ci-type/helpers'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import SoftwareTypePicker from '@components/data-picker/software-type-picker.vue'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import { keyEvents } from '@utils/keyevents'
import { assetCiTitle as getAssetCiTitle } from '@modules/asset-management/helpers/asset-ci-label'
import ConfirmSwitch from '@components/comfirm-switch.vue'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
  assetQRSupportDataApi,
  getAssetKeywordsApi,
} from '../tenant-prefrences-api'
import { getValidationRulesForReminderInterval } from './utils'
import { getCategoryKeywordsApi } from '../../category/category-api'

defineOptions({ name: 'AssetPreferenceForm' })

const props = defineProps({
  availableFields: {
    type: Array,
    default() {
      return []
    },
  },
  type: { type: String, required: true },
  hideTabs: { type: Boolean, default: false },
})

const { t, tc, __t } = useI18n()

const { getModuleRoute } = useModules()
const { availableModules } = useLicenseComputed()
const { fetchTenantPreferences } = usePreferenceMethods()
const { fetchAssetTypes } = useAssetTypeMethods()
const { fetchCiTypes } = useCiTypeMethods()

// Template refs
const hardwareAnchorLinkRef = ref(null)
const anchorLinkRef = ref(null)
const CIanchorLinkRef = ref(null)
const assetMovementAnchorLinkRef = ref(null)

const barcodeGenerationStrategyOptions = [
  { key: 'none_default_value', text: __t('none_default_value') },
  { key: 'asset_type_wise', text: __t('asset_type_wise') },
  { key: 'location_wise', text: __t('location_wise') },
]

const switchSize = 'small'

const formData = reactive({})
const loading = ref(true)
const processing = ref(false)
const assetQrFields = ref([])
const hardwareSupportedData = ref({})
const cmdbSupportedData = ref({})
const softwareSupportedData = ref({})
const currentTab = ref('common')
const prefixCount = ref(0)
const assetMovementKeywords = ref({})

const hasAssetModule = computed(() => availableModules.value.indexOf(Constants.ASSET) >= 0)
const hasCmdbModule = computed(() => availableModules.value.indexOf(Constants.CMDB) >= 0)

if (hasAssetModule.value) fetchAssetTypes()
if (hasCmdbModule.value) fetchCiTypes()

const assetCiTitle = computed(() => getAssetCiTitle(hasAssetModule.value, hasCmdbModule.value))

const intervalOptions = computed(() => [
  { text: tc('none'), key: 0 },
  { text: `5 ${tc('minutes', 2)}`, key: 5 },
  { text: `10 ${tc('minutes', 2)}`, key: 10 },
  { text: `20 ${tc('minutes', 2)}`, key: 20 },
  { text: `25 ${tc('minutes', 2)}`, key: 25 },
  { text: `30 ${tc('minutes', 2)}`, key: 30 },
])

const hardwareAssetNameFormatComputed = computed({
  get() {
    return (formData || {}).hardwareAssetNameFormat
  },
  set(hardwareAssetNameFormat) {
    Object.assign(formData, { hardwareAssetNameFormat })
  },
})

const ciNameFormatComputed = computed({
  get() {
    return (formData || {}).ciNameFormat
  },
  set(ciNameFormat) {
    Object.assign(formData, { ciNameFormat })
  },
})

const softwareAssetNameFormatComputed = computed({
  get() {
    return (formData || {}).softwareAssetNameFormat
  },
  set(softwareAssetNameFormat) {
    Object.assign(formData, { softwareAssetNameFormat })
  },
})

const hardwareAssetPrefixComputed = computed({
  get() {
    return (formData.hardwareAssetPrefix || '').toUpperCase()
  },
  set(newValue) {
    formData.hardwareAssetPrefix = newValue.toUpperCase()
  },
})

const softwareAssetPrefixComputed = computed({
  get() {
    return (formData.softwareAssetPrefix || '').toUpperCase()
  },
  set(newValue) {
    formData.softwareAssetPrefix = newValue.toUpperCase()
  },
})

const nonItAssetPrefixComputed = computed({
  get() {
    return (formData.nonItAssetPrefix || '').toUpperCase()
  },
  set(newValue) {
    formData.nonItAssetPrefix = newValue.toUpperCase()
  },
})

const consumableAssetPrefixComputed = computed({
  get() {
    return (formData.consumableAssetPrefix || '').toUpperCase()
  },
  set(newValue) {
    formData.consumableAssetPrefix = newValue.toUpperCase()
  },
})

const assetMovementPrefixComputed = computed({
  get() {
    return (formData.assetMovementPrefix || '').toUpperCase()
  },
  set(newValue) {
    formData.assetMovementPrefix = newValue
  },
})

const assetMovementPrefixValidation = computed(() => {
  const rules = {
    required: true,
    string_without_space: true,
  }
  if (prefixCount.value < 2) {
    rules.min_value = 2
  }
  if (prefixCount.value > 24) {
    rules.max_value = 24
  }
  return rules
})

const reminderIntervalValidationRules = computed(() => ({
  ...getValidationRulesForReminderInterval(formData.reminderIntervalTimeUnit),
}))

const acceptancePeriodValidationRules = computed(() => ({
  required: true,
  nonzero: true,
  ...getValidationRulesForReminderInterval(formData.acceptancePeriodTimeUnit),
}))

const availableAssetType = computed(() => [
  getAssetTypeSystemName.hardware,
  getAssetTypeSystemName.non_it_asset,
])

// created() logic
if (hasAssetModule.value && props.availableFields.indexOf('assetQrcodeSupport') >= 0) {
  getAssetQrFields()
}
getTenantPrefrencesApi()
  .then((data) => {
    Object.assign(formData, data)
    loading.value = false
  })
  .finally(() => {
    getCmdbKeywords()
    getHardwareAssetKeywords()
    getSoftwareAssetKeywords()
    getAssetMovementKeywords()
  })

function handleKeyDown($event, refName) {
  const refMap = {
    hardwareAnchorLinkRef,
    anchorLinkRef,
    CIanchorLinkRef,
    assetMovementAnchorLinkRef,
  }
  const buttonRef = refMap[refName]
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef && buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

function isCheckboxChecked(field) {
  if (field.customField) {
    return formData.qrCodeCustomfieldKeys.indexOf(field.key) >= 0
  }
  return formData.qrCodeMandatoryPropKeys.indexOf(field.key) >= 0
}

function getHardwareAssetKeywords() {
  if (hasAssetModule.value) {
    return getAssetKeywordsApi(Constants.ASSET_HARDWARE).then((data) => {
      hardwareSupportedData.value = data
    })
  }
}

function getSoftwareAssetKeywords() {
  if (hasAssetModule.value) {
    return getAssetKeywordsApi(Constants.ASSET_SOFTWARE).then((data) => {
      softwareSupportedData.value = data
    })
  }
}

function getCmdbKeywords() {
  if (hasCmdbModule.value) {
    return getAssetKeywordsApi(Constants.CMDB).then((data) => {
      cmdbSupportedData.value = data
    })
  }
}

function getAssetMovementKeywords() {
  if (hasAssetModule.value) {
    return getCategoryKeywordsApi(Constants.ASSET_MOVEMENT, Constants.ASSET_MOVEMENT).then(
      (data) => {
        assetMovementKeywords.value = data
      }
    )
  }
}

function insertKeywordForHardwareSupportedData(keyword) {
  let input = document.querySelector('#hardwarecontent input')
  if (!input) return
  const currentSelection = input.selectionStart
  const requestBody = `${(input.value || '').substr(0, currentSelection)}${
    keyword.keyword
  }${(input.value || '').substr(currentSelection)}`
  hardwareAssetNameFormatComputed.value = requestBody
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function insertKeywordForCiSupportedData(keyword) {
  let input = document.querySelector('#cicontent input')
  if (!input) return
  const currentSelection = input.selectionStart
  const requestBody = `${(input.value || '').substr(0, currentSelection)}${
    keyword.keyword
  }${(input.value || '').substr(currentSelection)}`
  ciNameFormatComputed.value = requestBody
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function insertKeywordForSoftwareSupportedData(keyword) {
  let input = document.querySelector('#softwarecontent input')
  if (!input) return
  const currentSelection = input.selectionStart
  const requestBody = `${(input.value || '').substr(0, currentSelection)}${
    keyword.keyword
  }${(input.value || '').substr(currentSelection)}`
  softwareAssetNameFormatComputed.value = requestBody
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function insertKeywordForAssetMovementPrefix(keyword) {
  const el = document.querySelector('#asset-movement-prefix input')
  if (!el) return
  let input = el
  const currentSelection = el.selectionStart
  const requestBody = `${(input.value || '').substr(
    0,
    currentSelection
  )}#$#${keyword.keyword}#$#${(input.value || '').substr(currentSelection)}`
  formData.assetMovementPrefix = requestBody.split('#$#').join('')
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function assetMovementKeywordSelectorHide() {
  const el = document.querySelector('#asset-movement-prefix input')
  if (el) el.focus()
}

function resolveKeywords(prefix) {
  prefix = (prefix || '').toUpperCase()
  if (prefix || ''.length > 0) {
    const keywordRegex = /({#).*?(#})/g
    const extractFormat = /(?<={#)(.*?)(?=#})/g
    const correction = {
      '#M#': '#MM#',
      '#D#': '#DD#',
    }
    Object.keys(correction).forEach((key) => {
      prefix = prefix.replaceAll(key, correction[key])
    })
    let addedKeywords = prefix.match(keywordRegex) || []
    let resolvedKeywords = []
    addedKeywords.forEach((keyword) => {
      let currentKeyword = keyword.match(extractFormat)
      if (currentKeyword[0]) {
        if (currentKeyword[0] === 'YYYY-YY') {
          resolvedKeywords.push(getFinancialYear())
        } else {
          resolvedKeywords.push(Moment().format(currentKeyword[0]))
        }
      } else {
        resolvedKeywords.push('')
      }
    })
    let previewText = prefix
    var i
    for (i = 0; i < addedKeywords.length; i++) {
      let newRegex = new RegExp(addedKeywords[i], 'g')
      previewText = previewText.replace(newRegex, resolvedKeywords[i])
    }
    prefixCount.value = previewText.length
    return previewText
  }
}

function hardwareKeywordSelectorHide() {
  const el = document.querySelector('#hardwarecontent input')
  if (el) el.focus()
}

function ciKeywordSelectorHide() {
  const el = document.querySelector('#cicontent input')
  if (el) el.focus()
}

function softwareKeywordSelectorHide() {
  const el = document.querySelector('#softwarecontent input')
  if (el) el.focus()
}

function handleQrCodeFieldChange(field, isChecked) {
  if (field.customField) {
    if (isChecked) {
      Object.assign(formData, {
        qrCodeCustomfieldKeys: [...formData.qrCodeCustomfieldKeys, field.key],
      })
    } else {
      Object.assign(formData, {
        qrCodeCustomfieldKeys: formData.qrCodeCustomfieldKeys.filter((key) => key !== field.key),
      })
    }
  } else {
    if (isChecked) {
      Object.assign(formData, {
        qrCodeMandatoryPropKeys: [...formData.qrCodeMandatoryPropKeys, field.key],
      })
    } else {
      Object.assign(formData, {
        qrCodeMandatoryPropKeys: formData.qrCodeMandatoryPropKeys.filter(
          (key) => key !== field.key
        ),
      })
    }
  }
}

function getAssetQrFields() {
  assetQRSupportDataApi().then((data) => {
    assetQrFields.value = Object.freeze(data)
  })
}

function getFinancialYear() {
  // The financial year starts from April and ends in March
  const date = new Date()
  let currentYear, previousYear

  // If the current month is greater than April, the current year is the
  // next financial year
  if (date.getMonth() >= 3) {
    currentYear = Moment().add(1, 'years').format('YY')
    previousYear = Moment().format('YYYY')
  } else {
    currentYear = Moment().format('YY')
    previousYear = Moment(currentYear, 'YYYY').subtract(1, 'years').format('YYYY')
  }

  return previousYear + '-' + currentYear // YYYY-YY
}

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, props.type)
    .then((data) => {
      Object.assign(formData, data)
      fetchTenantPreferences()
    })
    .finally(() => (processing.value = false))
}
</script>
