<template>
  <MTag
    rounded
    variant="neutral-lighter"
    :closable="
      value.paramName !== 'removed' &&
      value.paramName !== 'spam' &&
      value.paramName !== 'all_orphan_software'
    "
    :style="
      value.description && value.description === 'hidden_search_value_selector'
        ? { display: 'none' }
        : {}
    "
    @close="handleRemove"
    @click="handleTagClick"
  >
    <template v-slot:confirm-title>
      {{ t('confirm_remove_item', { item: currentSource.name || value.value }) }}
    </template>
    <div class="tag-content mx-1">
      <template v-if="currentSource.valueType === 'keyword'">
        <!-- nosemgrep: no-value-in-template -->
        <span :title="value.value" class="tag-text">{{ value.value }}</span>
      </template>
      <template v-else-if="!currentSource.name">
        <span :title="anonymousParamName" class="tag-text">{{ anonymousParamName }}</span>
      </template>
      <MPopover
        v-else
        :ref="`popover-${guid}`"
        :open="isOpen"
        :placement="popoverPlacment"
        transition-name="slide-up"
        overlay-class-name="picker-overlay"
        :default-open="!hasValue"
        destroy-tooltip-on-hide
        @hide="cancelSelection"
        :overlay-style="{
          zIndex: 1000,
        }"
      >
        <template v-slot:trigger>
          <span :title="tagTitle" @click.stop="handleToggle">
            {{ currentSource.name }} {{ value.operator.name }}
            {{ selectedValue }}
            <template v-if="betweenOperators.indexOf((value.operator || {}).value) >= 0">
              &nbsp; {{ t('to') }} &nbsp;
              {{ selectedToValue }}
            </template>
          </span>
        </template>
        <template v-slot:content>
          <ValueInput
            ref="valueInput"
            :type="currentSource.inputType"
            :value-type="currentSource.valueType"
            :placeholder="currentSource.name"
            :param-name="currentSource.paramName"
            :options="
              (Array.isArray(sourceOptions) ? sourceOptions : []).filter(
                (o) => o.archived !== true && !o.disabled
              )
            "
            :custom-field-type="currentSource.customFieldType"
            :additional-options="additionalOption"
            :operator="value.operator"
            :allow-decimal="currentSource.allowDecimal"
            :allow-time="currentSource.allowTime"
            :value="value.value"
            :to-value="value.toValue"
            :source-model="value.sourceModel"
            :operators="currentSource.operators"
            :module-name="moduleName"
            :available-asset-type="availableAssetType"
            :available-ci-type="availableCiType"
            :source="currentSource"
            :credential-profile-type="credentialProfileType"
            :is-requester="isRequester"
            @selected="handleValueSelected"
          />
        </template>
      </MPopover>
    </div>
  </MTag>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { unaryOperators, betweenOperators, durationOperators } from '@data/operator'
import { useAuthStore } from '@state/auth/authStore'
import { flattenRecursive } from '@data/recursive'
import ValueInput from './value-input.vue'
import Bytes from '@src/filters/bytes'
import Hertz from '@src/filters/hertz'
import { generateId } from '@utils/id'
import Constants from '@constants'
import { formatCurrency } from '@utils/currency'
import datetime from '@src/filters/datetime'
import daytime from '@src/filters/daytime'

defineOptions({
  name: 'ValueSelector',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  value: {
    type: Object,
    default: () => ({
      operator: {},
    }),
  },
  moduleName: { type: String, required: true },
  source: { type: Object, required: true },
  availableAssetType: { type: [String, Array], default: undefined },
  availableCiType: { type: [String, Array, Number], default: undefined },
  credentialProfileType: { type: String, default: 'agent' },
  isRequester: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['change', 'remove', 'cancel'])

// Composables
const { t, tc } = useI18n()
const authStore = useAuthStore()

// Inject
const searchBarContext = inject('searchBarContext', {
  pickerdata: () => [],
  archivedOptionsMap: {},
})

const popupContext = inject('popupContext', {
  popupManagerData: [],
  additionalMethods: [],
})

// Template refs
const valueInput = ref(null)

// Reactive data
const isOpen = ref(false)
const guid = ref(generateId())

// Computed properties from stores
const isRtl = computed(() => authStore.isRtl)

// Computed properties
const currentSource = computed(() => {
  if (
    !Object.keys(props.source).length &&
    props.value &&
    props.value.qualContext &&
    props.value.description
  ) {
    return JSON.parse(props.value.description)
  }
  return props.source
})

const popoverPlacment = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

const tagTitle = computed(() => {
  const operator = props.value.operator || {}
  if (betweenOperators.indexOf(operator.value) >= 0) {
    return `${currentSource.value.name} ${operator.name || ''} ${
      selectedValue.value
    } ${t('to')} ${selectedToValue.value}`
  }
  return `${currentSource.value.name} ${operator.name || ''} ${selectedValue.value}`
})

const hasValue = computed(() => {
  const operatorValue = (props.value.operator || {}).value
  if (operatorValue && unaryOperators.indexOf(operatorValue) >= 0) {
    return true
  }
  return props.value.value !== undefined
})

const isUnaryOperator = computed(() => {
  return unaryOperators.indexOf((props.value.operator || {}).value) >= 0
})

const anonymousParamName = computed(() => {
  if (props.value.paramName === 'removed') {
    return `${t('archived_module', { module: tc(props.moduleName, 2) })}`
  }
  return t(props.value.paramName)
})

const selectedValue = computed(() => {
  if (typeof props.value.value === 'boolean') {
    return transformValue(props.value.value)
  }
  if (!props.value.value && props.value.value !== 0) {
    return undefined
  }
  return transformValue(props.value.value)
})

const selectedToValue = computed(() => {
  if (!props.value.toValue && props.value.toValue !== 0) {
    return undefined
  }
  return transformValue(props.value.toValue)
})

const sourceOptions = computed(() => {
  const currentSelectedSource = currentSource.value || {}
  let options = currentSelectedSource.options || []
  if (!options || options.length === 0) {
    const vuexOptionKey = currentSelectedSource.vuexOptionKey
    if (vuexOptionKey && searchBarContext[vuexOptionKey]) {
      options = searchBarContext[vuexOptionKey]
    }
  }
  if (
    currentSelectedSource.customFieldType === 'dropdown' &&
    !currentSelectedSource.fieldReferenceType
  ) {
    options = [{ text: t('none'), key: '', id: '' }, ...options]
  }
  const archivedOptions = searchBarContext.archivedOptionsMap?.[currentSelectedSource.vuexOptionKey]

  if (archivedOptions) {
    options = [...options, ...(archivedOptions || [])]
  }

  if (
    currentSelectedSource.fieldDetailsOptions &&
    currentSelectedSource.fieldDetailsOptions.length
  ) {
    options = [
      ...options,
      ...currentSelectedSource.fieldDetailsOptions.map((o) => ({
        ...o,
        disabled: true,
      })),
    ]
  }
  return options
})

const additionalOption = computed(() => {
  let option = []
  if (
    ['location', 'category', 'dependent', 'department', 'swCategory'].indexOf(
      currentSource.value.inputType
    ) >= 0
  ) {
    option = [
      {
        id: 0,
        value: 0,
        label: t('none'),
        name: t('none'),
      },
    ]
  }

  if (currentSource.value.paramName === 'executedBy') {
    option = [
      {
        text: t('system'),
        key: -93102,
        label: t('system'),
        value: -93102,
        id: -93102,
        avatar: 'user',
        avatarType: 'icon',
      },
    ]
  }

  // company hides "none" when its source uses the members_exist_with_not_any_members_exist operators; shows it otherwise
  const memberExistOperators = [
    'any_member_or_all_members_exist',
    'all_members_exist',
    'not_any_members_exist',
  ]

  const sourceOperators = currentSource.value.operators || []
  const isMemberExistSource = sourceOperators.some(
    (op) => memberExistOperators.indexOf(op.value) >= 0
  )
  const companyHasNone =
    ['company'].indexOf(currentSource.value.inputType) >= 0 && !isMemberExistSource

  if (
    companyHasNone ||
    (['credentialProfile'].indexOf(currentSource.value.inputType) >= 0 &&
      ['agent', 'poller'].indexOf(props.moduleName) >= 0)
  ) {
    option = [
      {
        id: 0,
        value: 0,
        key: 0,
        text: t('none'),
        label: t('none'),
        name: t('none'),
      },
    ]
  }
  return option
})

// Methods
const handleHide = () => {
  isOpen.value = false
  const popovefRef = `popover-${guid.value}`
  if (popupContext && popupContext.popupManagerData && popupContext.popupManagerData.length) {
    const index = popupContext.popupManagerData.findIndex(
      (item) => Object.keys(item)[0] === popovefRef
    )

    if (index !== -1) {
      popupContext.popupManagerData.splice(index, 1)
    }
  }
}

const handleShow = () => {
  isOpen.value = true
  setTimeout(() => {
    const keyExists = () => {
      const popupManagerData = popupContext.popupManagerData || []
      return popupManagerData.some((item) => Object.hasOwn(item, `popover-${guid.value}`))
    }

    if (popupContext && popupContext.popupManagerData && !keyExists()) {
      const dynamicKey = `popover-${guid.value}`

      const callableObject = function () {
        handleHide()
      }.bind(this)

      if (valueInput.value && valueInput.value.$el) {
        callableObject.refData = valueInput.value.$el
      }

      popupContext.popupManagerData.push({
        [dynamicKey]: callableObject,
      })
    }
  }, 200)
}

const handleToggle = () => {
  if (isOpen.value && hasValue.value) {
    handleHide()
  } else {
    handleShow()
  }
}

// Transform value method - exactly matches Vue2 implementation
const transformValue = (value) => {
  if (
    [
      'category',
      'swCategory',
      'location',
      'assetType',
      'ciType',
      'dependent',
      'department',
    ].indexOf(currentSource.value.inputType) >= 0
  ) {
    const flatArray = flattenRecursive(
      Array.isArray(sourceOptions.value) ? sourceOptions.value : []
    )
    const v = Array.isArray(props.value.value) ? props.value.value : [props.value.value]
    return [
      ...new Set(
        (additionalOption.value || [])
          .concat(flatArray)
          .filter((o) => v.indexOf(o.key || o.id) >= 0)
          .map((o) => o.text || o.label || o.name)
      ),
    ].join(', ')
  }
  if (
    [
      'dropdown',
      'product',
      'service_catalog',
      'vendor',
      'osImage',
      'role',
      'requester',
      'remoteOffice',
      'deploymentPolicy',
      'template',
      'company',
      'ssoConfig',
      'approvalModuleSelector',
      'poller',
      'computer_group',
      'credentialProfile',
      'fileServer',
      'access_scopes',
    ].indexOf(currentSource.value.inputType) >= 0
  ) {
    if (currentSource.value.valueType === 'boolean') {
      return [
        ...new Set(
          (Array.isArray(sourceOptions.value) ? sourceOptions.value : [])
            .filter((o) => `${props.value.value}`.indexOf(`${o.key}` || `${o.id}`) >= 0)
            .map((o) => o.text || o.label || o.name)
        ),
      ].join(', ')
    }
    const valueArray = Array.isArray(props.value.value) ? props.value.value : [props.value.value]
    const normalizedKeys = (valueArray || []).map((v) =>
      typeof v === 'object' && v !== null ? (v.key ?? v.id ?? v.value) : v
    )

    return [
      ...new Set(
        (additionalOption.value || [])
          .concat(Array.isArray(sourceOptions.value) ? sourceOptions.value : [])
          .filter((o) => normalizedKeys.indexOf(o.key ?? o.id ?? o.value) >= 0)
          .map((o) => o.text || o.label || o.name)
      ),
    ].join(', ')
  }
  if (
    currentSource.value.inputType === 'number' &&
    ['total_payment_amount', 'total_invoice_amount', 'totalCost'].indexOf(
      currentSource.value.paramName
    ) >= 0
  ) {
    return formatCurrency(value, undefined)
  }
  if (currentSource.value.inputType === 'manufacturer') {
    return [
      ...new Set(
        (additionalOption.value || [])
          .concat(Array.isArray(sourceOptions.value) ? sourceOptions.value : [])
          .filter((o) => (value || []).indexOf(o.key || o.id) >= 0)
          .map((o) => o.displayName)
      ),
    ].join(', ')
  }
  if (Array.isArray(value)) {
    return [...new Set(value.map((v) => v.text || v.label || v.name || v))].join(', ')
  }
  if (['date', 'dateTime'].indexOf(currentSource.value.inputType) >= 0) {
    if (durationOperators.includes(props.value.operator.value)) {
      return daytime(value)
    }
    return datetime(value, undefined, currentSource.value.inputType === 'dateTime')
  }
  if (['createdTime', 'dueBy', 'createdDate'].indexOf(currentSource.value.inputType) >= 0) {
    if (/^[a-z]+/.test(value)) {
      return t(value)
    } else {
      if (durationOperators.includes(props.value.operator.value)) {
        return daytime(value)
      }
      return datetime(value, undefined, Boolean(currentSource.value.allowTime))
    }
  }
  if (currentSource.value.inputType === 'boolean') {
    return props.value.value === true ? t('yes') : t('no')
  }
  if (currentSource.value.inputType === 'number' && currentSource.value.allowDecimal) {
    return (value || 0).toFixed(2)
  }
  if (
    currentSource.value.inputType === 'bytes' &&
    [
      'ComputerPropertyGroup.diskSize',
      'ComputerPropertyGroup.memorySize',
      'RamPropertyGroup.totalSize',
    ].indexOf(currentSource.value.paramName) >= 0
  ) {
    const v = Bytes(value, 'gb', false, true)
    return v
  }
  if (
    currentSource.value.inputType === 'hz' &&
    currentSource.value.paramName === 'ComputerPropertyGroup.cpuSpeed'
  ) {
    const v = Hertz(value, 'ghz')
    return v
  }
  return value
}

const handleRemove = () => {
  if (hasValue.value) {
    emit('remove')
    return
  }
  emit('cancel')
}

const handleTagClick = (event) => {
  // Don't prevent default - let the popover open
}

const cancelSelection = () => {
  isOpen.value = false
  emit('cancel')
}

const handleValueSelected = ({ operator, value, toValue, sourceModel }) => {
  emit('change', {
    displayName: currentSource.value.name,
    paramName: currentSource.value.paramName,
    valueType: currentSource.value.valueType,
    paramType: currentSource.value.paramType,
    operator,
    value,
    toValue,
    // add left operand additional params for dependentField is true
    ...(currentSource.value.inputType === 'dependent' ||
    currentSource.value.customFieldType === 'dependent'
      ? { leftOperandAdditionalParams: { dependentField: true } }
      : {}),
    ...(props.value.qualContext ? { qualContext: props.value.qualContext } : {}),
    ...(props.value.description ? { description: props.value.description } : {}),
    type: currentSource.value.type,
    sourceModel,
  })

  // Check hasValue after emit - this will check if component now has a value
  if (hasValue.value) {
    handleHide()
  }
}

// Watchers
watch(
  () => props.value.value,
  (newValue, prevValue) => {
    if (newValue !== undefined) {
      if (currentSource.value.inputType === 'requester' && searchBarContext.getRequesters) {
        searchBarContext.getRequesters(newValue)
      }
      if (currentSource.value.inputType === 'product' && searchBarContext.getProducts) {
        searchBarContext.getProducts(newValue)
      }
      if (
        currentSource.value.inputType === 'service_catalog' &&
        searchBarContext.getServiceCatalogs
      ) {
        searchBarContext.getServiceCatalogs(newValue)
      }
      if (currentSource.value.inputType === 'vendor' && searchBarContext.getVendors) {
        searchBarContext.getVendors(newValue)
      }
      if (currentSource.value.inputType === 'osImage' && searchBarContext.getOsImages) {
        searchBarContext.getOsImages(newValue)
      }
      if (currentSource.value.inputType === 'role' && searchBarContext.getRoles) {
        searchBarContext.getRoles(newValue)
      }
      if (currentSource.value.inputType === 'remoteOffice' && searchBarContext.getRemoteOffices) {
        searchBarContext.getRemoteOffices(newValue)
      }
      if (currentSource.value.inputType === 'company' && searchBarContext.getCompanies) {
        searchBarContext.getCompanies(newValue)
      }
      if (currentSource.value.inputType === 'ssoConfig' && searchBarContext.getSsoConfigs) {
        searchBarContext.getSsoConfigs(newValue)
      }
      if (currentSource.value.inputType === 'template' && searchBarContext.getTemplates) {
        searchBarContext.getTemplates(Constants.REQUEST, newValue)
      }
      if (
        currentSource.value.inputType === 'deploymentPolicy' &&
        searchBarContext.getDeploymentPolicy
      ) {
        searchBarContext.getDeploymentPolicy(newValue)
      }
      if (currentSource.value.vuexOptionKey && searchBarContext.getArchivedOptions) {
        searchBarContext.getArchivedOptions(props.value.value, currentSource.value.vuexOptionKey)
      }
      if (currentSource.value.inputType === 'manufacturer' && searchBarContext.getManufacturers) {
        searchBarContext.getManufacturers(newValue)
      }
      if (currentSource.value.inputType === 'poller' && searchBarContext.getPollers) {
        searchBarContext.getPollers(newValue)
      }
      if (
        currentSource.value.inputType === 'computer_group' &&
        searchBarContext.getComputerGroups
      ) {
        searchBarContext.getComputerGroups(newValue)
      }
      if (
        currentSource.value.inputType === 'credentialProfile' &&
        searchBarContext.getCredentialProfiles
      ) {
        searchBarContext.getCredentialProfiles(newValue)
      }
      if (currentSource.value.inputType === 'fileServer' && searchBarContext.getFileServers) {
        searchBarContext.getFileServers(newValue)
      }
      if (
        ['access_scopes'].indexOf(currentSource.value.inputType) >= 0 &&
        searchBarContext.getCustomScopes
      ) {
        searchBarContext.getCustomScopes(newValue)
      }
    }
  },
  { immediate: true, deep: true }
)

// Open popover on creation if no value - matches Vue2 created() hook timing
onMounted(() => {
  if (!hasValue.value) {
    handleShow()
  }
})
</script>
<style lang="less" scoped>
.@{ant-prefix}-tag {
  display: flex;
  align-items: center;

  .tag-content {
    max-width: 650px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: flex;
    align-items: center;
    flex: 1;
  }

  .tag-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  // Ensure close button is visible and clickable
  .ant-tag-close-icon {
    display: flex !important;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    margin-left: 4px;
  }
}
</style>
