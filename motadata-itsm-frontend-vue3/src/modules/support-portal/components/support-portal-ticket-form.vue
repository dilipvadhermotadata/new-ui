<template>
  <FlotoContentLoader :loading="requestLoading" :height="900">
    <component :is="useFormHelpterProvider ? FormHelperProvider : 'div'">
      <FormConsumer
        v-if="formFields.length"
        ref="formRef"
        :key="renderCount"
        :form-fields="formFields"
        :module-name="Constants.REQUEST"
        :model-value="value"
        :with-submit="withSubmit"
        apply-form-rules
        :allow-field-mapping="Boolean(value.id) ? false : loggedIn"
        :show-load-indicator="true"
        :focus-event-brodcast="false"
        :avoid-default-value="avoidDefaultValue"
        :search-query="searchQuery"
        @change="$emit('change', $event)"
        @subject-blur="$emit('subject-blur', $event)"
        @description-blur="$emit('description-blur', $event)"
        @reset-form="$emit('reset-form', $event)"
        @requester-details="$emit('requester-details', $event)"
        @requesterSelected="requesterSelectedFn"
        @form-consumer-mounted="$emit('form-consumer-mounted')"
        @submit="handleFormSubmitted"
      >
        <template #submit>
          <span />
        </template>
        <template #reset>
          <span />
        </template>
        <template v-slot:additional-fields="{ fieldRulesState }">
          <MCol
            v-if="showAssetLinkButton && !(fieldRulesState.linkAssetIds || {}).hide"
            class="!ml-2 mb-3"
            :size="12"
          >
            <LinkAssetDrawer
              :default-selected-assets="selectedAssets"
              :module-name="Constants.ASSET"
              :requester-id="requesterDetails.id"
              :is-disabled="(fieldRulesState.linkAssetIds || {}).disable"
              @change="handleLinkAssetSelectionChange"
            />
          </MCol>
          <MCol
            v-if="showCiLinkButton && !(fieldRulesState.linkCiIds || {}).hide"
            class="ml-2 mb-3"
            :size="12"
          >
            <LinkAssetDrawer
              :default-selected-assets="selectedCi"
              :module-name="Constants.CMDB"
              :requester-id="requesterDetails.id"
              :is-disabled="(fieldRulesState.linkCiIds || {}).disable"
              @change="handleLinkCiSelectionChange"
            />
          </MCol>
          <MCol v-if="!loggedIn" class="ml-2 mt-2">
            <Captcha
              ref="captchaRef"
              :key="captchaRenderCount"
              v-model="captcha"
              auto-focus
              action="requestFormCaptcha"
              @is-offline-captcha="isOfflineCaptcha = $event"
            />
          </MCol>
        </template>
      </FormConsumer>
    </component>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import FormHelperProvider from '@/components/form-helper/form-helper-provider.vue'
import IsEqual from 'lodash/isEqual'
import FindIndex from 'lodash/findIndex'
import Captcha from '@/components/captcha/captcha.vue'
import FormConsumer from '@/components/form-consumer.vue'
import LinkAssetDrawer from '@/modules/ticket/components/link-asset-drawer.vue'
import { getGlobalUserApi } from '@/modules/users/users-api'
import { getFieldByRequesterAccess } from '../helpers/field-access'
import { getAssetCiByUserIdApi } from '@/modules/asset/asset-api'
import { nestFields, flattenFields, filterFieldsByTitle, countLeafFields } from '@/data/form'

// Composables and stores
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { useLicenseStore } from '@/state/license/licenseStore'
import { useFormStore } from '@/state/form/formStore'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { useSupportPortalConfigStore } from '@/state/support-portal-config/supportPortalConfigStore'
import { useAuthStore } from '@/state/auth/authStore'
import { useFieldMappingStore } from '@/state/field-mapping/fieldMappingStore'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'SupportPortalTicketForm',
})

// Props
const props = defineProps({
  useTemplate: { type: Boolean, default: true },
  useRequester: { type: Boolean, default: true },
  useLinkAsset: { type: Boolean, default: true },
  useLinkCi: { type: Boolean, default: true },
  useTransitionModel: { type: Boolean, default: true },
  useFormHelpterProvider: { type: Boolean, default: true },
  withSubmit: { type: Boolean, required: true },
  avoidDefaultValue: { type: Boolean, default: false },
  value: {
    type: Object,
    default: () => ({}),
  },
  defaultSelectedAssets: {
    type: Array,
    default: () => [],
  },
  defaultSelectedCi: {
    type: Array,
    default: () => [],
  },
  focusEventBrodcast: { type: Boolean, default: false },
  searchQuery: { type: String, default: '' },
})

// Emits
const emit = defineEmits([
  'change',
  'subject-blur',
  'description-blur',
  'reset-form',
  'requester-details',
  'form-consumer-mounted',
  'submit',
  'data-fetching',
])

// Router
const router = useRouter()
const route = useRoute()

// Stores
const licenseStore = useLicenseStore()
const formStore = useFormStore()
const preferenceStore = usePreferenceStore()
const supportPortalConfigStore = useSupportPortalConfigStore()
const authStore = useAuthStore()
const fieldMappingStore = useFieldMappingStore()
const modulesStore = useModulesStore()

// Composables
const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

// Refs
const formRef = ref(null)
const captchaRef = ref(null)
const creatingRequest = ref(false)
const selectedAssets = ref([])
const selectedCi = ref([])
const formFields = ref([])
const captcha = ref({
  captcha: '',
  token: null,
})
const managerName = ref('')
const renderCount = ref(1)
// Signature of the last built field set. renderCount drives the form's :key,
// so it must only change when the fields actually change — otherwise an
// unrelated store reassignment (e.g. a preference refetch triggered when the
// Link Assets drawer mounts) recomputes customFields, re-runs getFormFields and
// remounts the whole form, destroying any open child drawer.
const lastFieldsSignature = ref('')
const captchaRenderCount = ref(1)
const isOfflineCaptcha = ref(false)
const requesterDetails = ref({})

// Computed
const loggedIn = computed(() => authStore.loggedIn)
const user = computed(() => authStore.user)
const availableModulesInLicense = computed(() => licenseStore.availableModules)
const preference = computed(() => preferenceStore.preferences)
const requestLoading = computed(() => formStore.isLoading(Constants.REQUEST))

// Request form fields
const requestPortalEditableFields = computed(() => {
  try {
    return formStore.getPortalEditableFields(Constants.REQUEST)
  } catch (error) {
    return []
  }
})

watch(
  requestLoading,
  (newValue, prevValue) => {
    emit('data-fetching', newValue)
  },
  { immediate: true }
)

// Support portal config computed
const allowGuestToCreateIncident = computed(
  () => supportPortalConfigStore.allowGuestToCreateIncident
)
const allowToLinkAsset = computed(() => supportPortalConfigStore.allowToLinkAsset)
const allowToLinkOthersAsset = computed(() => supportPortalConfigStore.allowToLinkOthersAsset)
const allowToLinkCi = computed(() => supportPortalConfigStore.allowToLinkCi)
const allowToLinkOthersCi = computed(() => supportPortalConfigStore.allowToLinkOthersCi)
const autoLinkRequesterAsset = computed(() => supportPortalConfigStore.autoLinkRequesterAsset)
const autoLinkRequesterCi = computed(() => supportPortalConfigStore.autoLinkRequesterCi)
const allowRequesterToCreateIncidentBehalfOfOtherRequester = computed(
  () => supportPortalConfigStore.allowRequesterToCreateIncidentBehalfOfOtherRequester
)

// Field mapping
const requestFieldMapping = computed(() => fieldMappingStore.requestFieldMapping)

const hasAssetModule = computed(() => availableModulesInLicense.value.indexOf(Constants.ASSET) >= 0)

const hasCmdbModule = computed(() => availableModulesInLicense.value.indexOf(Constants.CMDB) >= 0)

const customFields = computed(() => {
  const enablePriorityMatrix =
    preference.value.tenantPreferences.EnablePriorityMatrix &&
    preference.value.tenantPreferences.EnablePriorityMatrix.value

  let allFields = []
  try {
    allFields = getFieldByRequesterAccess(
      formStore.getPortalEditableFields(Constants.REQUEST, {
        exclude: [],
      }),
      user.value
    )
  } catch (error) {
    return []
  }
  if (props.useRequester === false) {
    allFields = allFields.filter((f) => f.paramName !== 'requester')
    allFields = allFields.filter((f) => f.inputType !== 'api')
  }
  if (props.useTemplate === false) {
    allFields = allFields.filter((f) => f.inputType !== 'template')
  }
  if (props.useTransitionModel === false) {
    allFields = allFields.filter((f) => f.inputType !== 'transition_model')
  }
  if (enablePriorityMatrix) {
    allFields = allFields.filter((f) => f.inputType !== 'priority')
  }
  // refactor requester_email to requester
  const i = FindIndex(allFields || [], { paramName: 'requester' })
  if (i !== -1) {
    allFields = [
      ...allFields.slice(0, i),
      {
        ...allFields[i],
        attributes: {
          ...(allFields[i].attributes || {}),
          disabled: !!loggedIn.value && !allowRequesterToCreateIncidentBehalfOfOtherRequester.value,
          showHint: false,
        },
        defaultValue: (user.value || {}).name,
      },
      ...allFields.slice(i + 1),
    ]
  }
  return allFields
})

const showAssetLinkButton = computed(() => {
  if (requesterDetails.value.id) {
    if (props.useLinkAsset && loggedIn.value && hasAssetModule.value && allowToLinkAsset.value) {
      if (requesterDetails.value.id !== user.value.id) {
        return allowToLinkOthersAsset.value
      }
      return true
    }
  }
  return false
})

const showCiLinkButton = computed(() => {
  if (requesterDetails.value.id) {
    if (props.useLinkCi && loggedIn.value && hasCmdbModule.value && allowToLinkCi.value) {
      if (requesterDetails.value.id !== user.value.id) {
        return allowToLinkOthersCi.value
      }
      return true
    }
  }
  return false
})

// Methods
const fetchRequestForm = () => {
  return formStore.fetch(Constants.REQUEST)
}

const fetchConfigs = () => {
  return supportPortalConfigStore.fetchConfigs()
}

const requestFieldMappingFetch = () => {
  return fieldMappingStore.requestFieldMappingFetch()
}

const submit = () => {
  // Captcha renders outside FlotoForm (additional-fields slot); validate it here so its error shows with the others
  captchaRef.value?.validate()
  formRef.value?.submit()
}

const handleRefreshCaptcha = () => {
  captchaRenderCount.value++
}

const handleFormSubmitted = (data, fieldRulesState) => {
  const captchaData = {
    ...(captcha.value.token
      ? {
          token: captcha.value.token,
        }
      : {}),
    ...(captcha.value.captcha
      ? {
          captcha: captcha.value.captcha,
        }
      : {}),
  }
  if (isOfflineCaptcha.value && captcha.value.token && !captcha.value.captcha) {
    // Same toast FlotoForm shows on failed validation; the form can't see the captcha
    errorNotification({
      message: t('error'),
      description: t('validation_failed_message'),
      key: 'formError',
    })
    return
  }
  const linkAssetRule = fieldRulesState.linkAssetIds || {}
  const linkCiRule = fieldRulesState.linkCiIds || {}
  // A rule-hidden picker isn't rendered, so its mandatory flag can't be satisfied — skip it.
  if (
    showAssetLinkButton.value &&
    linkAssetRule.mandatory &&
    !linkAssetRule.hide &&
    selectedAssets.value.length === 0
  ) {
    errorNotification({
      duration: 5,
      message: 'Error',
      description: t('veevalidaion_messages.required', {
        field: `${tc('link_asset', 2)}`,
      }),
    })
    return
  }
  if (
    showCiLinkButton.value &&
    linkCiRule.mandatory &&
    !linkCiRule.hide &&
    selectedCi.value.length === 0
  ) {
    errorNotification({
      duration: 5,
      message: 'Error',
      description: t('veevalidaion_messages.required', {
        field: `${tc('link_ci', 2)}`,
      }),
    })
    return
  }
  emit(
    'submit',
    {
      ...data,
      linkAssetIds: selectedAssets.value.map((a) => `${a.id}:${a.model}`),
      linkCiIds: selectedCi.value.map((a) => a.id),
      ...(allowRequesterToCreateIncidentBehalfOfOtherRequester.value
        ? {}
        : { requesterId: (user.value || {}).id }),
    },
    captchaData
  )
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

const getManagerNameFromUser = (userData) => {
  if (userData && userData.id && userData.managerId) {
    getGlobalUserApi(userData.managerId, { archived: true }).then((data) => {
      managerName.value = data.name
      setTimeout(() => {
        if (formRef.value) {
          formRef.value.handleRequesterSelected(userData, true)
        }
      }, 100)
    })
  } else if (userData) {
    setTimeout(() => {
      if (formRef.value) {
        formRef.value.handleRequesterSelected(userData, true)
      }
    }, 100)
  }
}

const getFormFields = () => {
  const managerNameValue = managerName.value
  const allFields = customFields.value
  /** * start for user field value mapping in request field ****/
  const avilableFieldIdList = allFields.map((f) => (f.isSystemField ? f.paramName : `${f.id}`))
  const mapping = ((requestFieldMapping.value || {}).mapping || []).filter(
    (m) => avilableFieldIdList.indexOf(m.value) >= 0
  )
  if (mapping.length > 0) {
    const requesterData = { ...user.value, managerId: managerNameValue }
    const systemFieldValue = {}
    const customFieldValue = {}
    const updatedRequestFieldForFormRules = {}
    mapping.forEach((item) => {
      const userValue = /^\d+$/.test(item.key)
        ? ((requesterData || {}).fieldValueDetails || {})[+item.key]
        : (requesterData || {})[item.key]
      if (/^\d+$/.test(item.value)) {
        customFieldValue[item.value] = userValue
      } else {
        systemFieldValue[item.value] = userValue
      }
      if (userValue) {
        updatedRequestFieldForFormRules[+item.value] = userValue
      }
    })
    const mappedFields = allFields.map((field) => {
      if (field.isSystemField && Object.keys(systemFieldValue).indexOf(field.paramName) >= 0) {
        return {
          ...field,
          defaultValue: systemFieldValue[field.paramName],
        }
      } else if (
        !field.isSystemField &&
        Object.keys(customFieldValue).indexOf(`${field.id}`) >= 0
      ) {
        return {
          ...field,
          defaultValue: customFieldValue[`${field.id}`],
        }
      } else {
        return field
      }
    })
    // Apply nestFields to organize fields into sections properly
    formFields.value = nestFields(mappedFields)
    setTimeout(() => {
      if (Object.keys(updatedRequestFieldForFormRules).length && formRef.value) {
        formRef.value.handleFieldBlur(updatedRequestFieldForFormRules)
      }
    })
  } else {
    // Apply nestFields to organize fields into sections properly
    formFields.value = nestFields(allFields)
  }
  if (!loggedIn.value && allowGuestToCreateIncident.value) {
    formFields.value = formFields.value.map((f) => {
      if (f.isSystemField && f.inputType === 'requester') {
        return { ...f, title: tc('requester_email_field') }
      }
      // Preserve nested fields structure for sections
      if (f.type === 'section' && f.fields) {
        return {
          ...f,
          fields: f.fields.map((subField) => {
            if (subField.isSystemField && subField.inputType === 'requester') {
              return { ...subField, title: tc('requester_email_field') }
            }
            return subField
          }),
        }
      }
      return f
    })
  }
  // Only force a remount (renderCount drives the form's :key) when the field set
  // actually changed — this is what re-applies freshly mapped defaultValues.
  // Skipping it on an unchanged set prevents spurious remounts from unrelated
  // store updates (which would otherwise destroy an open child drawer).
  const nextSignature = JSON.stringify(
    flattenFields(formFields.value || []).map((f) => [f.id ?? f.paramName, f.defaultValue, f.title])
  )
  if (nextSignature !== lastFieldsSignature.value) {
    lastFieldsSignature.value = nextSignature
    renderCount.value = renderCount.value + 1
  }
  /** * end for user field value mapping in request field ****/
}

const requesterSelectedFn = (requester = {}) => {
  if (requester.id) {
    requesterDetails.value = { ...(requester || {}) }
    nextTick(() => {
      if (showAssetLinkButton.value && autoLinkRequesterAsset.value) {
        getAssetCiByUserIdApi(Constants.ASSET, requester.id).then(({ items }) => {
          selectedAssets.value = items
        })
      } else {
        selectedAssets.value = [...props.defaultSelectedAssets]
      }
      if (showCiLinkButton.value && autoLinkRequesterCi.value) {
        getAssetCiByUserIdApi(Constants.CMDB, requester.id).then(({ items }) => {
          selectedCi.value = items
        })
      } else {
        selectedCi.value = [...props.defaultSelectedCi]
      }
    })
  } else {
    requesterDetails.value = {}
    selectedAssets.value = [...props.defaultSelectedAssets]
    selectedCi.value = [...props.defaultSelectedCi]
  }
}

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

watch(
  user,
  (newValue) => {
    getManagerNameFromUser(newValue)
  },
  { immediate: true }
)

watch(
  customFields,
  () => {
    getFormFields()
  },
  { immediate: true }
)

watch(
  managerName,
  () => {
    getFormFields()
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  let p = Promise.resolve()
  if (allowGuestToCreateIncident.value === undefined) {
    p = fetchConfigs()
  }
  p.then(() => {
    if (loggedIn.value) {
      requestFieldMappingFetch()
    }
    if (loggedIn.value || allowGuestToCreateIncident.value) {
      fetchRequestForm()
    } else {
      router.push(
        modulesStore.getModuleRoute('auth', 'login', {
          query: { redirectFrom: route.path },
        })
      )
    }
  })
})

// Expose methods for parent components
const visibleFieldCount = computed(() =>
  countLeafFields(filterFieldsByTitle(formFields.value, props.searchQuery))
)
const totalFieldCount = computed(() => countLeafFields(formFields.value))

defineExpose({
  submit,
  handleRefreshCaptcha,
  visibleFieldCount,
  totalFieldCount,
})
</script>
