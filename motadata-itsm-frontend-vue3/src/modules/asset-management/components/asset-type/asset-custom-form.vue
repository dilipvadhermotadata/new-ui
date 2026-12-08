<template>
  <div class="flex flex-col h-100">
    <MCollapse v-if="accordianView" default-active-key="custom_field">
      <MCollapsePanel key="system_field" :accordion="true" destroy-inactive-panel>
        <template v-slot:header>
          <h6 class="mb-0 text-primary">
            {{ `${tc('system_fields')}` }}
          </h6>
        </template>
        <FlotoForm>
          <PropertyComponentForm
            disabled
            :field-details="fieldDetails"
            :type="type"
            :form-data="{}"
            :custom-fields="[]"
            :filed-size="3"
            :module-name="moduleName"
          />
          <template v-slot:submit>
            <span></span>
          </template>
        </FlotoForm>
      </MCollapsePanel>
      <MCollapsePanel key="custom_field">
        <template v-slot:header>
          <h6 class="mb-0 text-primary">
            {{ `${tc('custom_fields')}` }}
          </h6>
        </template>
        <div style="height: calc(100vh - 300px)">
          <MRow class="h-100" :gutter="0">
            <MCol :xxl="3" :xl="4" class="h-100" :gutter="0">
              <FlotoScrollView class="h-100">
                <Controls
                  :excluded="excludedControlsForProperties"
                  :default-field-attributes="filedAttributes"
                  :controls-title="tc('field', 2)"
                />
              </FlotoScrollView>
            </MCol>
            <MCol :xxl="9" :xl="8" class="flex flex-col border-left h-100" style="overflow-y: auto">
              <Preview :module-name="moduleName" use-padding :allow-request-field-mapping="false" />
            </MCol>
          </MRow>
        </div>
      </MCollapsePanel>
    </MCollapse>
    <MRow
      v-else
      :class="{ 'h-100': type !== 'custom' }"
      :style="type === 'custom' ? { height: 'calc(100vh - 300px)' } : {}"
      :gutter="0"
    >
      <MCol :xxl="3" :xl="4" class="h-100" :gutter="0">
        <FlotoScrollView class="flex-1 h-100">
          <Controls :excluded="excludedControls" :default-field-attributes="filedAttributes" />
        </FlotoScrollView>
      </MCol>
      <MCol :xxl="9" :xl="8" class="flex flex-col border-left h-100" style="overflow-y: auto">
        <Preview :module-name="moduleName" use-padding :allow-request-field-mapping="false" />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import Controls from '@/modules/form/components/controls.vue'
import Preview from '@/modules/form/components/preview.vue'
import { methods } from '@/modules/form/state'
import { getFormApi } from '@/modules/form/form-api'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
  customFieldAttributesTypePrefix,
  customFieldAttributesModuleName,
} from '@/modules/asset/helpers/asset-custom-fields'
import { propertyComponentFieldMap } from '@/modules/asset/helpers/asset'
import PropertyComponentForm from '@/modules/asset/components/propery-component-list/property-component-form.vue'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { findValuePath } from '@/data/recursive'

defineOptions({ name: 'AssetCustomForm' })

const { tc } = useI18n()

const props = defineProps({
  filedAttributes: { type: Object, required: true },
  moduleName: { type: String, required: true },
  type: { type: String, required: true },
  accordianView: { type: Boolean, default: false },
})

const formModuleName = Constants.ASSET
const propertyComponentFieldMapData = propertyComponentFieldMap()
const excludedControls = ['api', 'dynamic', 'rating', 'boolean', 'slider']
const excludedControlsForProperties = ['section', ...excludedControls]

const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()

const fieldDetails = computed(() => {
  if (props.type === 'custom') {
    return {}
  }
  return propertyComponentFieldMapData[props.type]
})

const selectedAssetTypes = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(props.moduleName)
  if (props.filedAttributes[`${typePrefix}TypeId`] !== 'all') {
    const collection = typePrefix === 'ci' ? ciTypes.value : assetTypes.value
    const typeId = +props.filedAttributes[`${typePrefix}TypeId`]
    const path = findValuePath(collection, typeId)
    return path
  }
  return []
})

onMounted(() => {
  methods.setCurrentModule(formModuleName)
  methods
    .init(() => Promise.resolve([]))
    .then(() => getFormApi(formModuleName))
    .then((response) => {
      const typePrefix = customFieldAttributesTypePrefix(props.moduleName)
      methods.setParentResourceId(response.id)
      let fields = response.fields.filter(
        (f) =>
          f.attributes && f.attributes.model === customFieldAttributesModuleName(props.moduleName)
      )
      if (props.filedAttributes[`${typePrefix}TypeId`] !== 'all') {
        if (
          !props.filedAttributes[`${typePrefix}PropertyType`] &&
          !props.filedAttributes[`${typePrefix}ComponentType`]
        ) {
          fields = customFieldForAssetType(props.moduleName, fields, selectedAssetTypes.value)
        }
        if (props.filedAttributes[`${typePrefix}PropertyType`]) {
          fields = customFieldForAssetType(
            props.moduleName,
            fields,
            selectedAssetTypes.value,
            props.filedAttributes[`${typePrefix}PropertyType`]
          )
        }
        if (props.filedAttributes[`${typePrefix}ComponentType`]) {
          fields = customFieldForAssetType(
            props.moduleName,
            fields,
            selectedAssetTypes.value,
            undefined,
            props.filedAttributes[`${typePrefix}ComponentType`]
          )
        }
      } else {
        fields = customFieldsForAllAssetType(fields, props.moduleName)
      }
      methods.setFormElements(fields)
      methods.setLoading(false)
      methods.setInitialized(true)
      methods.setUsedSystemControls(response.systemFields)
    })
})
</script>
