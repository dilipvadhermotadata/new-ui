<template>
  <div class="ticket-form-container">
    <FlotoContentLoader v-if="showUnifiedLoader" :loading="true" skeleton="form" />
    <div v-show="!showUnifiedLoader">
      <component :is="useFormHelpterProvider ? FormHelperProvider : 'div'">
        <FormConsumer
          v-if="!initialDataLoading"
          ref="formRef"
          :form-fields="allCustomFormFields"
          :additional-custom-form-fields="additionalCustomFormFields"
          :module-name="moduleName"
          :model-value="value"
          :with-submit="withSubmit"
          validate-archived-value
          allow-field-mapping
          :focus-event-brodcast="false"
          :avoid-default-value="avoidDefaultValue"
          :search-query="searchQuery"
          :apply-form-rules="formRulesSupportedModules.indexOf(moduleName) >= 0"
          @templateSelected="$emit('templateSelected', $event)"
          @subject-blur="$emit('subject-blur', $event)"
          @description-blur="$emit('description-blur', $event)"
          @startDate-update="$emit('startDate-update', $event)"
          @endDate-update="$emit('endDate-update', $event)"
          @change="$emit('change', $event)"
          @reset-form="$emit('reset-form', $event)"
          @requester-details="$emit('requester-details', $event)"
          @field-blur-with-data="$emit('field-blur-with-data', $event)"
          @submit="handleFormSubmitted"
          @form-consumer-mounted="handleFormConsumerMounted"
        >
          <template #submit>
            <span />
          </template>
          <template #reset>
            <span />
          </template>
          <template
            v-if="(hasAssetModule && useLinkAsset) || (hasCmdbModule && useLinkCi)"
            v-slot:additional-fields="{ fieldRulesState }"
          >
            <MCol
              v-if="hasAssetModule && useLinkAsset && !(fieldRulesState.linkAssetIds || {}).hide"
              :size="12"
              class="mb-3 ml-2"
              :class="{ 'mt-2': !withSubmit }"
            >
              <LinkAssetDrawer
                :module-name="constants.ASSET"
                :default-selected-assets="selectedAssets"
                :is-disabled="(fieldRulesState.linkAssetIds || {}).disable"
                @change="handleLinkAssetSelectionChange"
              />
            </MCol>
            <MCol
              v-if="hasCmdbModule && useLinkCi && !(fieldRulesState.linkCiIds || {}).hide"
              :size="12"
              class="mb-3 ml-2"
              :class="{ 'mt-2': !withSubmit }"
            >
              <LinkAssetDrawer
                :module-name="constants.CMDB"
                :default-selected-assets="selectedCi"
                :is-disabled="(fieldRulesState.linkCiIds || {}).disable"
                @change="handleLinkCiSelectionChange"
              />
            </MCol>
          </template>
        </FormConsumer>
      </component>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useFormComputed } from '@state/form/helpers'
import { useLicenseComputed } from '@/state/license'
import { usePreferenceComputed } from '@/state/preference/helpers'
import SortBy from 'lodash/sortBy'
import { filterFieldsByTitle, countLeafFields } from '@data/form'
import IsEqual from 'lodash/isEqual'
import FindIndex from 'lodash/findIndex'
import FormConsumer from '@/components/form-consumer.vue'
import FormHelperProvider from '@components/form-helper/form-helper-provider.vue'
import { formRulesSupportedModules } from '@data/form-rules'
import LinkAssetDrawer from '@/modules/ticket/components/link-asset-drawer.vue'
import constants from '@/constants'
import { errorNotification } from '@ui'
import { useInitFormStores } from '@/composables/useInitFormStores'

defineOptions({
  name: 'TicketForm',
  inheritAttrs: false,
})
// Props
const props = defineProps({
  useTemplate: { type: Boolean, default: true },
  useRequester: { type: Boolean, default: true },
  useApiField: { type: Boolean, default: true },
  useCcEmail: { type: Boolean, default: true },
  useLinkAsset: { type: Boolean, default: true },
  useLinkCi: { type: Boolean, default: true },
  considerPriorityMatrix: { type: Boolean, default: true },
  useTransitionModel: { type: Boolean, default: true },
  useFormHelpterProvider: { type: Boolean, default: true },
  moduleName: { type: String, required: true },
  withSubmit: { type: Boolean, required: true },
  avoidDefaultValue: { type: Boolean, default: false },
  value: {
    type: Object,
    default: () => ({}),
  },
  exclude: {
    type: Array,
    default: () => [],
  },
  defaultSelectedAssets: {
    type: Array,
    default: () => [],
  },
  defaultSelectedCi: {
    type: Array,
    default: () => [],
  },
  additionalCustomFormFields: {
    type: Array,
    default: () => [],
  },
  focusEventBrodcast: { type: Boolean, default: false },
  stages: { type: Array, default: undefined },
  searchQuery: { type: String, default: '' },
})

// Emits
const emit = defineEmits([
  'templateSelected',
  'subject-blur',
  'description-blur',
  'startDate-update',
  'endDate-update',
  'change',
  'reset-form',
  'requester-details',
  'field-blur-with-data',
  'submit',
  'form-consumer-mounted',
  'data-fetching',
])

// Composables
const { t, tc } = useI18n()
const formComputed = useFormComputed()
const { availableModules } = useLicenseComputed()
const { tenantPrefrences } = usePreferenceComputed()
const initFormStores = useInitFormStores()
// Template refs
const formRef = ref(null)

// Reactive data
const selectedAssets = ref([])
const selectedCi = ref([])
const localRequestLoading = ref(false)
const formConsumerReady = ref(false)

const initialDataLoading = computed(
  () => Boolean(formComputed.requestLoading?.loading?.value) || localRequestLoading.value
)

// Combined loading state for the UI
const showUnifiedLoader = computed(() => {
  return initialDataLoading.value || !formConsumerReady.value
})

// Computed properties
const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModules.value.indexOf(constants.CMDB) >= 0
})

const formFields = computed(
  () => (formComputed[`${props.moduleName}Form`].value || {}).fields || []
)

const customFormFields = computed(() => {
  // Basic fallback fields if store methods are not available
  const fallbackFields = [
    {
      id: 'subject',
      paramName: 'subject',
      type: 'text',
      label: 'Subject',
      required: true,
      order: 1,
    },
    {
      id: 'description',
      paramName: 'description',
      type: 'textarea',
      label: 'Description',
      required: false,
      order: 2,
    },
  ]

  if (props.moduleName === constants.REQUEST) {
    const enablePriorityMatrix =
      tenantPrefrences.value.EnablePriorityMatrix &&
      tenantPrefrences.value.EnablePriorityMatrix.value

    let allFields = []

    // Check if requestFields method exists
    if (typeof formComputed.requestFields === 'function') {
      allFields = formComputed.requestFields({
        exclude:
          enablePriorityMatrix && props.considerPriorityMatrix
            ? [
                'priority',
                ...(props.useTemplate ? [] : ['template']),
                ...(props.useCcEmail ? [] : ['ccemail']),
                ...(props.useRequester ? [] : ['requester']),
                ...(props.useApiField ? [] : ['api']),
                ...(props.useTransitionModel ? [] : ['transition_model']),
              ]
            : [
                ...(props.useTemplate ? [] : ['template']),
                ...(props.useCcEmail ? [] : ['ccemail']),
                ...(props.useRequester ? [] : ['requester']),
                ...(props.useApiField ? [] : ['api']),
                ...(props.useTransitionModel ? [] : ['transition_model']),
              ],
      })
    } else {
      allFields = fallbackFields
    }

    if (!props.useCcEmail) {
      const i = FindIndex(allFields || [], { paramName: 'requester' })
      if (i !== -1) {
        allFields = [
          ...allFields.slice(0, i),
          {
            ...allFields[i],
            attributes: {
              ...(allFields[i].attributes || {}),
              disabled: true,
            },
          },
          ...allFields.slice(i + 1),
        ]
      }
    }
    return allFields
  } else if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    return formComputed[`${props.moduleName}Fields`]({
      exclude: [
        ...(props.useTemplate ? [] : ['template']),
        ...(props.useRequester ? [] : ['requesterid']),
        ...(props.useTransitionModel ? [] : ['transition_model']),
      ],
      stages: ['all'],
    })
  } else if (props.moduleName === constants.PROBLEM) {
    return formComputed[`${props.moduleName}Fields`]({
      exclude: [
        ...(props.useRequester ? [] : ['requesterid']),
        ...(props.useTemplate ? [] : ['template']),
        ...(props.useTransitionModel ? [] : ['transition_model']),
      ],
    })
  } else {
    return formComputed[`${props.moduleName}Fields`]({
      exclude: [
        ...(props.useTemplate ? [] : ['template']),
        ...(props.useTransitionModel ? [] : ['transition_model']),
      ],
    })
  }
})

const allCustomFormFields = computed(() => {
  if (props.additionalCustomFormFields.length) {
    return SortBy([...customFormFields.value, ...props.additionalCustomFormFields], 'order')
  }
  return customFormFields.value
})

watch(
  initialDataLoading,
  (newValue, prevValue) => {
    emit('data-fetching', newValue)
  },
  { immediate: true }
)

// Watchers
watch(
  () => props.defaultSelectedAssets,
  (newValue, prevValue) => {
    if (!IsEqual(newValue, prevValue)) {
      selectedAssets.value = [...(newValue || [])]
    }
  },
  { immediate: true }
)

watch(
  () => props.defaultSelectedCi,
  (newValue, prevValue) => {
    if (!IsEqual(newValue, prevValue)) {
      selectedCi.value = [...(newValue || [])]
    }
  },
  { immediate: true }
)

// Methods
const handleFormConsumerMounted = () => {
  formConsumerReady.value = true
  emit('form-consumer-mounted')
}

const handleFormSubmitted = (data, fieldRulesState) => {
  const linkAssetRule = fieldRulesState.linkAssetIds || {}
  const linkCiRule = fieldRulesState.linkCiIds || {}
  // A rule-hidden picker isn't rendered, so its mandatory flag can't be satisfied — skip it.
  if (
    hasAssetModule.value &&
    props.useLinkAsset &&
    linkAssetRule.mandatory &&
    !linkAssetRule.hide &&
    selectedAssets.value.length === 0
  ) {
    errorNotification({
      duration: 5,
      message: 'Error',
      description: t('veevalidaion_messages.required', {
        field: t('link_assets'),
      }),
    })
    return
  }

  if (
    hasCmdbModule.value &&
    props.useLinkCi &&
    linkCiRule.mandatory &&
    !linkCiRule.hide &&
    selectedCi.value.length === 0
  ) {
    errorNotification({
      duration: 5,
      message: 'Error',
      description: t('veevalidaion_messages.required', {
        field: t('link_cis'),
      }),
    })
    return
  }

  emit('submit', {
    ...data,
    linkAssetIds: selectedAssets.value.map((a) => `${a.id}:${a.model}`),
    linkCiIds: selectedCi.value.map((a) => `${a.id}:${a.model}`),
  })
}

const submit = () => {
  formRef.value?.submit()
}

const handleLinkAssetSelectionChange = (items) => {
  selectedAssets.value = items
  if (!props.withSubmit) {
    emit('change', {
      ...props.value,
      linkAssetIds: items.map((a) => `${a.id}:${a.model}`),
    })
  }
}

const handleLinkCiSelectionChange = (items) => {
  selectedCi.value = items
  if (!props.withSubmit) {
    emit('change', {
      ...props.value,
      linkCiIds: items.map((a) => `${a.id}:${a.model}`),
    })
  }
}

// Expose methods for parent component
const visibleFieldCount = computed(() =>
  countLeafFields(filterFieldsByTitle(allCustomFormFields.value, props.searchQuery))
)
const totalFieldCount = computed(() => countLeafFields(allCustomFormFields.value))

defineExpose({
  submit,
  visibleFieldCount,
  totalFieldCount,
})

// Ensure form data is loaded when component mounts
onMounted(async () => {
  try {
    localRequestLoading.value = true
    // Fetch form data for the current module if not already loaded
    await initFormStores(props.moduleName)
  } catch (e) {
    return
  } finally {
    localRequestLoading.value = false
  }
})
</script>
