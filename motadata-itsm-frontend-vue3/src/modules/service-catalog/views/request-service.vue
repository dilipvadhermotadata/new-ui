<template>
  <FlotoFixedView>
    <FlotoPageHeader
      :back-link="
        backLink !== undefined
          ? backLink
          : modulesStore.getModuleRoute('service-catalog', 'request', {
              query: {
                ...(route.query.searchTerm ? { searchTerm: route.query.searchTerm } : {}),
              },
            })
      "
      class="px-4"
      use-divider
      :use-padding="false"
      :title="service.name || t('request_service')"
    >
      <template #back-button>
        <slot name="back-button"></slot>
      </template>
    </FlotoPageHeader>
    <FlotoContentLoader v-if="!formConsumerLoaded" loading />
    <div class="min-h-0 mt-1">
      <FlotoContentLoader :loading="loading" class="h-full">
        <FormRulesProvider
          :key="service.id"
          :module-name="constants.SERVICE_CATALOG"
          :parent-resource-id="service.id"
          :custom-fields="serviceFormFields"
        >
          <FlotoContentLoader :loading="loading" class="h-100">
            <MRow class="w-full min-h-0">
              <MCol auto-size :size="10" class="h-100 min-h-0 flex flex-col">
                <div class="flex items-center w-full">
                  <div class="p-4 bg-neutral-lightest rounded mx-4">
                    <img
                      loading="lazy"
                      class="rounded"
                      :src="service.image"
                      width="72"
                      height="72"
                    />
                  </div>
                  <div class="flex flex-col">
                    <h4 class="font-semibold">{{ service.name }}</h4>
                    <div class="flex flex-col">
                      <div v-html="sanitizedServiceDescription" />
                    </div>
                    <div
                      v-if="
                        (!auth.isPortalLogin.value && service.amount > 0) ||
                        (auth.isPortalLogin.value && service.showInCustomerPortalAmount)
                      "
                      class="text-primary flex mt-2 font-semibold"
                    >
                      {{ formatCurrency(service.amount, service.currencyId, 'code') }}
                    </div>
                  </div>
                </div>
                <MDivider />
                <div class="flex-1 min-h-0 flex flex-col p-3 h-full pb-32">
                  <FlotoScrollView class="flex-1 min-h-0">
                    <template v-if="serviceFormFields.length">
                      <h5 class="text-primary">
                        {{ t('request_information') }}
                      </h5>
                    </template>
                    <component :is="useFormHelpterProvider ? FormHelperProvider : 'div'">
                      <FormConsumer
                        v-if="serviceFormFields.length"
                        ref="formRef"
                        v-model="request"
                        :with-submit="withSubmit"
                        :form-fields="serviceFormFields"
                        :module-name="constants.SERVICE_CATALOG"
                        :external-data="{
                          requestType: 'service_request',
                          serviceCatalogId: +route.params.id,
                        }"
                        apply-form-rules
                        allow-field-mapping
                        :service-catalog-field-mapping="serviceCatalogFieldMapping"
                        :service-catalog-id="route.params.id"
                        @requesterSelected="requesterSelectedFn"
                        @requesterIdSelected="requesterSelectedFn"
                        @change="$emit('change', $event)"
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
                          v-if="showAssetLinkButton || showCiLinkButton"
                          #additional-fields="{ fieldRulesState }"
                        >
                          <LinkAssetDrawer
                            v-if="showAssetLinkButton && !(fieldRulesState.linkAssetIds || {}).hide"
                            :module-name="constants.ASSET"
                            :default-selected-assets="selectedAssets"
                            :service-catalog-id="+route.params.id"
                            :requester-id="requesterDetails.id"
                            :is-disabled="(fieldRulesState.linkAssetIds || {}).disable"
                            class="ml-3 mb-3 mt-2"
                            @change="handleLinkAssetSelectionChange"
                          />
                          <LinkAssetDrawer
                            v-if="showCiLinkButton && !(fieldRulesState.linkCiIds || {}).hide"
                            :module-name="constants.CMDB"
                            :default-selected-assets="selectedCi"
                            :service-catalog-id="+route.params.id"
                            :requester-id="requesterDetails.id"
                            :is-disabled="(fieldRulesState.linkCiIds || {}).disable"
                            class="ml-3 mb-3"
                            @change="handleLinkCiSelectionChange"
                          />
                        </template>
                      </FormConsumer>
                    </component>
                    <MDivider v-if="withSubmit" />
                    <div v-if="withSubmit" class="flex justify-end mb-4">
                      <MButton
                        id="submit-request"
                        :loading="processing"
                        class="mx-1"
                        @click="submitForm"
                      >
                        {{ t('submit_request') }}
                      </MButton>
                      <FlotoLink
                        class="ml-1"
                        :to="backLink || modulesStore.getModuleRoute('service-catalog', 'request')"
                        variant="default"
                        as-button
                      >
                        {{ t('cancel') }}
                      </FlotoLink>
                    </div>
                  </FlotoScrollView>
                </div>
              </MCol>
            </MRow>
          </FlotoContentLoader>
        </FormRulesProvider>
      </FlotoContentLoader>
    </div>
  </FlotoFixedView>
</template>

<script setup>
defineOptions({ name: 'RequestService' })

import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { successToast, errorNotification } from '@ui'
import { getFormApi } from '@/modules/form/form-api'
import FormConsumer from '@/components/form-consumer.vue'
import FormHelperProvider from '@/components/form-helper/form-helper-provider.vue'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import { getServiceCatalogApi, createServiceRequestApi } from '../service-catalog-api'
import { getFieldMappingApi } from '@/state/field-mapping/api'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import LinkAssetDrawer from '@/modules/ticket/components/link-asset-drawer.vue'
import { nestFields, flattenFields } from '@/data/form'
import { getAssetCiByUserIdApi } from '@/modules/asset/asset-api'
import { requesterField, requesterEmailField } from '../utils/requester-field-data'
import { sanitizeHtml } from '@/composables/useSanitize'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config'
import { useLicenseComputed } from '@/state/license'
import { useModulesStore } from '@/state/modulesStore'
import constants from '@/constants'

// Props
const props = defineProps({
  backLink: { type: Object, default: undefined },
  createdLink: { type: Function, default: undefined },
  serviceId: { type: Number, default: undefined },
  withSubmit: { type: Boolean, default: true },
  useFormHelpterProvider: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const router = useRouter()
const auth = useAuthComputed()
const preference = usePreferenceComputed()
const supportPortalConfig = useSupportPortalConfigComputed()
const { availableModules } = useLicenseComputed()
// const {getModuleRoute} = useModulesStore()
const modulesStore = useModulesStore()
// Data
const service = ref({})
const form = ref({})
const processing = ref(false)
const loading = ref(true)
const request = ref({})
const selectedAssets = ref([])
const selectedCi = ref([])
const serviceCatalogFieldMapping = ref({})
const requesterDetails = ref({})
const formConsumerLoaded = ref(false)
const formRef = ref(null)

// Mixins (manually included since <script setup> doesn't support mixins directly)
const { formatCurrency } = useCurrencyFormatter()
const { t } = useI18n()
const route = useRoute()

// Computed properties
const serviceDescription = computed(() =>
  (service.value.serviceDescription || '').replace(/\n/g, '<br />')
)
const sanitizedServiceDescription = computed(() => sanitizeHtml(serviceDescription.value))

const sercieCatalogCustomFields = computed(() => {
  const formFields = auth.isPortalLogin.value
    ? nestFields(
        flattenFields(form.value.fields || []).filter(
          (f) =>
            f.requesterCanEdit ||
            (f.useOnPortal && f.attributes.systemManagedField) ||
            f.type === 'label' ||
            f.type === 'section' ||
            f.type === 'api' ||
            f.type === 'dynamic'
        )
      )
    : form.value.fields
  return formFields
})

const serviceFormFields = computed(() => {
  const enablePriorityMatrix =
    preference.tenantPrefrences.EnablePriorityMatrix &&
    preference.tenantPrefrences.EnablePriorityMatrix.value
  let requesterFieldData
  if (
    !auth.loggedIn.value ||
    (!auth.isPortalLogin.value && auth.loggedIn.value) ||
    (auth.loggedIn.value &&
      auth.isPortalLogin.value &&
      supportPortalConfig.allowGuestToRequestForService.value)
  ) {
    requesterFieldData = {
      ...requesterEmailField(),
      ...(!auth.loggedIn.value && auth.isPortalLogin.value
        ? { title: t('requester_email_field') }
        : {}),
      attributes: {
        widthClass: 'w-full',
        inputWidth: 40,
        disabled:
          auth.loggedIn.value && auth.isPortalLogin.value
            ? !supportPortalConfig.allowRequesterToCreateRequestBehalfOfOtherRequester.value
            : false,
        showHint: !auth.isPortalLogin.value,
      },
      requesterCanEdit:
        auth.loggedIn.value && auth.isPortalLogin.value
          ? supportPortalConfig.allowRequesterToCreateRequestBehalfOfOtherRequester.value
          : true,
      ...(auth.isPortalLogin.value ? { defaultValue: (auth.user.value || {}).name } : {}),
    }
  } else {
    requesterFieldData = {
      ...requesterField(),
      attributes: {
        widthClass: 'w-full',
        inputWidth: 40,
        disabled:
          auth.isPortalLogin.value &&
          !supportPortalConfig.allowRequesterToCreateRequestBehalfOfOtherRequester.value,
      },
      requesterCanEdit: auth.isPortalLogin.value
        ? supportPortalConfig.allowRequesterToCreateRequestBehalfOfOtherRequester.value
        : true,
      ...(auth.isPortalLogin.value ? { defaultValue: (auth.user.value || {}).id } : {}),
    }
  }
  let serviceCatalogData = [requesterFieldData, ...(sercieCatalogCustomFields.value || [])]
  if (enablePriorityMatrix) {
    serviceCatalogData = serviceCatalogData
      .map((s) => {
        if (s.fields && s.fields.length) {
          return {
            ...s,
            fields: s.fields.filter((f) => f.inputType !== 'priority'),
          }
        }
        if (s.inputType === 'priority') {
          return null
        }
        return s
      })
      .filter(Boolean)
  }
  if (auth.isPortalLogin.value) {
    return getFieldByRequesterAccess(
      serviceCatalogData.filter((f) => f.useOnPortal),
      auth.user.value
    )
  }
  return serviceCatalogData
})

const showAssetLinkButton = computed(() => {
  if (availableModules.value.indexOf(constants.ASSET) === -1) {
    return false
  }
  if (!auth.isPortalLogin.value) {
    return service.value.allowRequesterToLinkMyAsset
  }
  if (requesterDetails.value.id) {
    if (service.value.allowRequesterToLinkMyAsset) {
      if (requesterDetails.value.id !== auth.user.value.id) {
        return service.value.allowToLinkOthersAsset
      }
      return true
    }
  } else {
    return false
  }
  return false
})

const showCiLinkButton = computed(() => {
  if (availableModules.value.indexOf(constants.CMDB) === -1) {
    return false
  }
  if (!auth.isPortalLogin.value) {
    return service.value.allowRequesterToLinkMyCi
  }
  if (requesterDetails.value.id) {
    if (service.value.allowRequesterToLinkMyCi) {
      if (requesterDetails.value.id !== auth.user.value.id) {
        return service.value.allowToLinkOthersCi
      }
      return true
    }
  } else {
    return false
  }
  return false
})

// Methods
const getForm = async () => {
  const data = await getFormApi(
    constants.SERVICE_CATALOG,
    service.value.id,
    undefined,
    auth.isPortalLogin.value
  )
  getFieldMapping(data.id)
  form.value = data
}

const getFieldMapping = async (formId) => {
  if (!auth.loggedIn.value) {
    loading.value = false
    return
  }
  const data = await getFieldMappingApi(constants.SERVICE_CATALOG, {
    destinationFormId: formId,
  })
  serviceCatalogFieldMapping.value = data
  loading.value = false
}

const submitForm = () => {
  if (serviceFormFields.value.length) {
    return formRef.value.submit()
  }
  return handleFormSubmitted({})
}

// submitForm passes no rules state when the service has no form fields.
const handleFormSubmitted = async (requestData, fieldRulesState = {}) => {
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
        field: t('link_assets'),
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
        field: t('link_cis'),
      }),
    })
    return
  }
  processing.value = true
  const descriptionFieldDefaultValue =
    ((sercieCatalogCustomFields.value || []).find((f) => f.inputType === 'description') || {})
      .defaultValue || ''
  try {
    const data = await createServiceRequestApi(
      service.value.id,
      {
        ...requestData,
        // Same guarantee as support-portal-ticket-form.vue: with on-behalf-of
        // off the requester field is locked to the logged-in user, so pin the id.
        ...(auth.loggedIn.value &&
        auth.isPortalLogin.value &&
        !supportPortalConfig.allowRequesterToCreateRequestBehalfOfOtherRequester.value
          ? { requesterId: (auth.user.value || {}).id }
          : {}),
        linkAssetIds: selectedAssets.value.map((a) => `${a.id}:${a.model}`),
        linkCiIds: selectedCi.value.map((a) => `${a.id}:${a.model}`),
        ...(requestData.description
          ? { description: requestData.description }
          : { description: descriptionFieldDefaultValue }),
      },
      auth.isPortalLogin.value
    )
    if (auth.loggedIn.value) {
      if (data.requesterId === (auth.user.value || {}).id) {
        router.push(
          props.createdLink
            ? props.createdLink(data.id)
            : modulesStore.getModuleRoute('ticket', 'view', {
                params: {
                  id: data.id,
                  ticketType: constants.REQUEST,
                },
              })
        )
      } else {
        if (!auth.isPortalLogin.value) {
          router.push(
            modulesStore.getModuleRoute('ticket', 'view', {
              params: {
                id: data.id,
                ticketType: constants.REQUEST,
              },
            })
          )
        } else {
          router.push(modulesStore.getModuleRoute('support-portal', 'my-requests'))
        }
      }
    } else {
      router.push(modulesStore.getModuleRoute())
      successToast(
        t('created_successfully', {
          resource: `${t('service_request_name', { name: data.name })}`,
        })
      )
    }
  } finally {
    processing.value = false
  }
}

const handleLinkAssetSelectionChange = (items) => {
  selectedAssets.value = items
  emit('change', {
    ...request.value,
    linkAssetIds: items.map((a) => `${a.id}:${a.model}`),
  })
}

const handleLinkCiSelectionChange = (items) => {
  selectedCi.value = items
  emit('change', {
    ...request.value,
    linkCiIds: items.map((a) => `${a.id}:${a.model}`),
  })
}

// Bug 47383: mirrors support-portal-ticket-form.vue's requester handling.
// The portal requester field defaults to the logged-in user's NAME, and a name
// is ambiguous when two requesters share one — the server resolves it to the
// first match and applies that user's permissions. Push the canonical id into
// the form the way the Incident form does, via FormConsumer's exposed
// handleRequesterSelected (which sets both requesterId and requester). This
// runs whatever the on-behalf-of setting is, so it covers the case where the
// submit-side pin below is deliberately skipped.
// Unlike the Incident form this view is also used by the technician desktop
// Service Catalog page, so it is gated on portal login.
const setSelfAsRequester = (userData) => {
  if (!auth.loggedIn.value || !auth.isPortalLogin.value) return
  if (!userData || !userData.id) return
  nextTick(() => {
    // Guard on the method, not just the ref: a re-render can leave formRef
    // pointing at something without FormConsumer's exposed API, and a bare
    // truthiness check then throws inside the nextTick (unhandled rejection).
    if (typeof formRef.value?.handleRequesterSelected === 'function') {
      formRef.value.handleRequesterSelected(userData, true)
    }
  })
}

// The Incident form fires this off a setTimeout(100); here FormConsumer only
// renders once the service form has been fetched, so hook its mounted event.
const handleFormConsumerMounted = () => {
  formConsumerLoaded.value = true
  setSelfAsRequester(auth.user.value)
}

const requesterSelectedFn = (requester = {}) => {
  if (requester.id) {
    requesterDetails.value = { ...(requester || {}) }
    nextTick(() => {
      if (
        auth.isPortalLogin.value &&
        showAssetLinkButton.value &&
        service.value.autoLinkRequesterAsset
      ) {
        getAssetCiByUserIdApi(constants.ASSET, requester.id, {
          serviceCatalogId: +route.params.id,
        }).then(({ items }) => {
          selectedAssets.value = items
        })
      } else {
        selectedAssets.value = []
      }
      if (auth.isPortalLogin.value && showCiLinkButton.value && service.value.autoLinkRequesterCi) {
        getAssetCiByUserIdApi(constants.CMDB, requester.id, {
          serviceCatalogId: +route.params.id,
        }).then(({ items }) => {
          selectedCi.value = items
        })
      } else {
        selectedCi.value = []
      }
    })
  } else {
    requesterDetails.value = {}
    selectedAssets.value = []
    selectedCi.value = []
  }
}

// Watchers
// Re-pin the requester if the logged-in user is swapped after the form is up.
// Not `immediate` — handleFormConsumerMounted covers the initial pass, and
// formRef does not exist yet at setup time.
watch(
  () => auth.user.value,
  (newValue) => {
    if (formConsumerLoaded.value) {
      setSelfAsRequester(newValue)
    }
  }
)

// Lifecycle
onMounted(async () => {
  try {
    const serviceId = props.serviceId || route.params.id
    if (!serviceId) {
      console.error('No service ID provided')
      return
    }
    const data = await getServiceCatalogApi(serviceId, undefined, auth.isPortalLogin.value)
    service.value = data
    await getForm()
  } catch (error) {
    console.error('Failed to load service:', error)
    // Only navigate to 404 if we're in a route-based context (not prop-based)
    if (!props.serviceId && route.params.id) {
      router.replace({ name: '404' })
    }
  }
})
</script>
