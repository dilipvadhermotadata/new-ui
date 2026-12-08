<template>
  <ComponentListContainer
    ref="list"
    v-bind="$attrs"
    :key="componentType"
    :resource-id="resourceId"
    :resource="resource"
    :can-edit="!disabled"
    :can-delete="!disabled"
    :can-create="!(isCreateDisabled || disabled)"
    :type="componentType"
    :fetch-fn="fetchData"
    :create-fn="createData"
    :update-fn="updateData"
    :delete-fn="deleteData"
    :has-actions="hasActions"
    :searchable="
      [SOFTWARE_COMPONENT, MOBILE_APPLICATION_COMPONENT, PROCESS_COMPONENT].indexOf(
        componentType
      ) >= 0
    "
    :module-name="moduleName"
    as-table
  >
    <template v-if="downloadConfig && isHardwareAsset" #toolbar-actions="{ items }">
      <DetailTabDownloadButton
        v-if="(items || []).length > 0"
        class="mr-2"
        :parent-model="ASSET_HARDWARE"
        :detail-tab="downloadConfig.detailTab"
        :resource="resource"
        :tab-label="downloadTabLabel"
      />
    </template>
  </ComponentListContainer>
</template>

<script>
import { buildRelationalQualificationStructure } from '@data/qualification'
import { useI18n } from '@/composables/useI18n'
import constants from '@constants'
import DetailTabDownloadButton from '@components/export/detail-tab-download-button.vue'
import { DETAIL_TAB_DOWNLOAD } from '@components/export/detail-tab-download-types'
import {
  createAssetComponentApi,
  updateAssetComponentApi,
  searchAssetComponentsApi,
  addSoftwareComponentApi,
  deleteAssetComponentApi,
} from '../../asset-api'
import {
  MOBILE_APPLICATION_COMPONENT,
  SOFTWARE_COMPONENT,
  PROCESS_COMPONENT,
  USER_COMPONENT,
} from '../../helpers/asset'
import ComponentListContainer from '../propery-component-list/propery-component-list-container.vue'

// Resolved lazily rather than as a module-level map: the component-type constants come from a
// module that several unrelated test suites mock with only the keys they need.
function getDownloadConfig(componentType) {
  if (componentType === SOFTWARE_COMPONENT) {
    return { detailTab: DETAIL_TAB_DOWNLOAD.HW_ASSET_SOFTWARE, labelKey: 'software' }
  }
  if (componentType === USER_COMPONENT) {
    return { detailTab: DETAIL_TAB_DOWNLOAD.HW_ASSET_USER, labelKey: 'user' }
  }
  return undefined
}

export default {
  name: 'ComponentTab',
  // $attrs is bound by hand, ahead of the template's own bindings, so those win over a
  // same-named attr passed by the detail page.
  inheritAttrs: false,
  components: { ComponentListContainer, DetailTabDownloadButton },
  props: {
    resourceId: { type: Number, required: true },
    resource: { type: Object, required: true },
    componentType: { type: String, required: true },
    disabled: { type: Boolean, default: false },
    moduleName: { type: String, required: true },
    isCreateDisabled: { type: Boolean, default: false },
    // eslint-disable-next-line
    hasActions: { type: Boolean, default: true },
  },
  setup() {
    const { tc } = useI18n()
    return { tc }
  },
  data() {
    this.SOFTWARE_COMPONENT = SOFTWARE_COMPONENT
    this.MOBILE_APPLICATION_COMPONENT = MOBILE_APPLICATION_COMPONENT
    this.PROCESS_COMPONENT = PROCESS_COMPONENT
    this.ASSET_HARDWARE = constants.ASSET_HARDWARE
    return {}
  },
  computed: {
    downloadConfig() {
      return getDownloadConfig(this.componentType)
    },
    // This component also backs every CMDB CI tab, which gets no download.
    isHardwareAsset() {
      return this.moduleName === constants.ASSET_HARDWARE
    },
    downloadTabLabel() {
      const labelKey = (this.downloadConfig || {}).labelKey
      return labelKey ? this.tc(labelKey, 2) : ''
    },
  },
  methods: {
    fetchData(qual, limit, offset) {
      if (this.componentType) {
        let qualList = []
        if ([SOFTWARE_COMPONENT].indexOf(this.componentType) >= 0) {
          qualList = qual.name
            ? [
                buildRelationalQualificationStructure(
                  'softwareName',
                  'contains',
                  qual.name,
                  'string',
                  'db'
                ),
              ].filter(Boolean)
            : []
        }

        if ([MOBILE_APPLICATION_COMPONENT].indexOf(this.componentType) >= 0) {
          qualList = qual.name
            ? [
                buildRelationalQualificationStructure(
                  'appName',
                  'contains',
                  qual.name,
                  'string',
                  'db'
                ),
              ].filter(Boolean)
            : []
        }

        if ([PROCESS_COMPONENT].indexOf(this.componentType) >= 0) {
          qualList = qual.name
            ? [
                buildRelationalQualificationStructure(
                  'processName',
                  'contains',
                  qual.name,
                  'string',
                  'db'
                ),
              ].filter(Boolean)
            : []
        }

        return searchAssetComponentsApi(
          this.moduleName,
          qualList,
          this.resourceId,
          this.componentType,
          limit,
          offset
        )
      }
    },
    createData(data) {
      if ([SOFTWARE_COMPONENT, MOBILE_APPLICATION_COMPONENT].indexOf(this.componentType) >= 0) {
        return addSoftwareComponentApi(this.resourceId, data)
      }
      return createAssetComponentApi(this.moduleName, this.resourceId, {
        ...data,
        type: this.componentType,
      })
    },
    updateData(data) {
      return updateAssetComponentApi(this.moduleName, data)
    },
    deleteData(id) {
      return deleteAssetComponentApi(this.moduleName, this.componentType, id)
    },
  },
}
</script>
