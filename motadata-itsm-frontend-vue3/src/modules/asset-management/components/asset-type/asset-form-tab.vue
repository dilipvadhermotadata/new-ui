<template>
  <PropertyComponentProvider>
    <MRow class="px-4" :gutter="0">
      <MCol :size="12">
        <MCollapse
          v-if="Object.keys(groups).length"
          :accordion="true"
          class="my-4"
          destroy-inactive-panel
          :default-active-key="Object.keys(groups)[0]"
          @change="handleCollapseChange"
        >
          <MCollapsePanel v-for="(tabs, key) in groups" :key="key">
            <template v-slot:header>
              <h6 class="mb-0 text-primary">
                {{ `${moduleName === Constants.CMDB ? tc('ci') : tc('asset')} ${tc(key)}` }}
              </h6>
            </template>
            <MTab :key="key" position="left" :value="currentTab" @change="handleTabChange">
              <MTabPane v-for="tab in tabs" :key="tab.key" :tab="tab.text">
                <AssetCustomForm
                  v-if="currentTab === tab.key"
                  :key="currentTab"
                  :module-name="moduleName"
                  :filed-attributes="filedAttributes"
                  :type="currentTab"
                  :accordian-view="currentTab !== 'custom'"
                />
              </MTabPane>
            </MTab>
          </MCollapsePanel>
        </MCollapse>
      </MCol>
    </MRow>
  </PropertyComponentProvider>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import PropertyComponentProvider from '@/modules/asset/components/propery-component-list/property-component-provider.vue'
import { assetPropertyMap, assetComponentMap } from '@/modules/asset/helpers/asset'
import { customFieldAttributesTypePrefix } from '@/modules/asset/helpers/asset-custom-fields'
import AssetCustomForm from './asset-custom-form.vue'

defineOptions({ name: 'AssetFormTab' })

const { t, tc } = useI18n()
const route = useRoute()

const props = defineProps({
  resourceId: { type: Number, required: true },
  assetConfigInfo: {
    type: Object,
    default() {
      return {}
    },
  },
})

const moduleName = route.query.moduleName
const assetPropertyOptions = ref([])
const assetConponenetOptions = ref([])
const currentTab = ref('')
const filedAttributes = ref({})

const groups = computed(() => {
  let g = {}
  g.properties = assetPropertyOptions.value
  if (assetConponenetOptions.value.length) {
    g.components = assetConponenetOptions.value
  }
  return g
})

function currentTabChanged(tab) {
  const typePrefix = customFieldAttributesTypePrefix(moduleName)
  if (tab === 'custom') {
    filedAttributes.value = {
      model: moduleName,
      [`${typePrefix}TypeId`]: props.resourceId,
      [`${typePrefix}PropertyType`]: '',
      [`${typePrefix}ComponentType`]: '',
    }
  } else if (assetPropertyMap()[tab]) {
    filedAttributes.value = {
      model: moduleName,
      [`${typePrefix}TypeId`]: props.resourceId,
      [`${typePrefix}PropertyType`]: tab,
      [`${typePrefix}ComponentType`]: '',
    }
  } else if (assetComponentMap()[tab]) {
    filedAttributes.value = {
      model: moduleName,
      [`${typePrefix}TypeId`]: props.resourceId,
      [`${typePrefix}PropertyType`]: '',
      [`${typePrefix}ComponentType`]: tab,
    }
  }
}

function init(data) {
  const propertyOptions = data.property
    .filter((p) => p !== 'eosl_property_group')
    .map((p) => ({
      key: p,
      value: p,
      text: assetPropertyMap()[p],
    }))
    .concat([{ key: 'custom', value: 'custom', text: tc('custom') }])
  assetPropertyOptions.value = propertyOptions
  if (propertyOptions.length) {
    currentTab.value = propertyOptions[0].key
  }
  assetConponenetOptions.value = data.component.map((c) => ({
    key: c,
    value: c,
    text: assetComponentMap()[c],
  }))
  if (!currentTab.value && data.component.length) {
    currentTab.value = data.component[0].key
  }
}

function handleTabChange($event) {
  currentTab.value = $event
}

function handleCollapseChange($event) {
  nextTick(() => {
    const key = ((groups.value[$event] || [])[0] || {}).key
    currentTab.value = key
  })
}

watch(
  currentTab,
  (newVal) => {
    currentTabChanged(newVal)
  },
  { immediate: true }
)

watch(
  () => props.assetConfigInfo,
  (newVal) => {
    init(newVal)
  },
  { immediate: true }
)
</script>
