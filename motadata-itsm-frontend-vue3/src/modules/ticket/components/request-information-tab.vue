<template>
  <FlotoContentLoader :loading="loading">
    <FormRulesProvider
      :key="service.id"
      :module-name="constants.SERVICE_CATALOG"
      :parent-resource-id="service.id"
      :custom-fields="formFields"
    >
      <MRow :gutter="16" class="min-w-0 p-2">
        <MCol
          class="min-w-0"
          :class="{
            'bg-neutral-lightest': giveExternalUpdateOptoin,
            'py-2 px-6': giveExternalUpdateOptoin,
            rounded: giveExternalUpdateOptoin,
          }"
        >
          <MRow class="min-w-0">
            <MCol
              v-if="giveExternalUpdateOptoin"
              :size="12"
              style="justify-content: flex-end"
              class="!flex min-w-0"
            >
              <MButton
                :disabled="disabled || service.archived"
                variant="neutral-light"
                class="mx-1"
                :shadow="false"
                shape="circle"
                @click="handleEditCustomField"
              >
                <MIcon name="lucide-square-pen" />
              </MButton>
            </MCol>
            <MCol class="flex-1 ml-2 w-full">
              <MTooltip>
                <template #trigger>
                  <h5 class="text-primary text-ellipsis overflow-hidden whitespace-no-wrap">
                    {{ service.name }}
                    {{ service.archived ? `(${t('archived')})` : '' }}
                  </h5>
                </template>
                {{ service.name }}
                {{ service.archived ? `(${t('archived')})` : '' }}
              </MTooltip>
              <div
                v-if="
                  (!isPortalLogin && service.amount > 0) ||
                  (isPortalLogin && service.showInCustomerPortalAmount)
                "
                class="flex"
              >
                {{ tc('cost') }} :
                {{ formatCurrency(service.amount, service.currencyId, 'code') }}
              </div>
              <div
                class="whitespace-no-wrap text-ellipsis overflow-hidden"
                :title="serviceDescription"
                v-html="sanitizedServiceDescription"
              />
              <MTooltip>
                <template #trigger>
                  <div class="text-ellipsis overflow-hidden whitespace-no-wrap">
                    {{ serviceCatagoryName }}
                  </div>
                </template>
                {{ serviceCatagoryName }}
              </MTooltip>
            </MCol>
          </MRow>
          <MRow class="mt-4">
            <MCol :size="12">
              <!-- Disabled (e.g. SC form rules active) never binds the script helper, so
                   make it read-only: on-load scripts can still relabel options here. -->
              <component
                :is="useFormHelpterProvider ? FormHelperProvider : 'div'"
                :read-only="runsReadOnlyScripts || undefined"
              >
                <FormConsumer
                  v-if="form.id && formFields.length"
                  :model-value="resource"
                  :form-fields="formFields"
                  :disabled="additionalInfoDisabled"
                  :module-name="constants.SERVICE_CATALOG"
                  apply-form-rules
                  :avoid-default-value="true"
                  @submit="handleFormSubmitted"
                >
                  <template #submit>
                    <MButton :loading="processing" type="submit">
                      {{ t('update') }}
                    </MButton>
                  </template>
                  <template #reset>
                    <span />
                  </template>
                </FormConsumer>
              </component>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </FormRulesProvider>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
    <DialogRulesConfirmModal
      ref="dialogRulesConfirmModalRef"
      :module-name="constants.SERVICE_CATALOG"
      @confirm="handleConfirmDialogRule"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, inject } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import Bus from '@/utils/emitter'
import Intersection from 'lodash/intersection'
import isEqual from 'lodash/isEqual'
import Pick from 'lodash/pick'
import { useCategoryStore } from '@/state/category/categoryStore'
import {
  getServiceCatalogApi,
  getServiceCatalogDetailApi,
} from '@/modules/service-catalog/service-catalog-api'
import { getFormApi } from '@/modules/form/form-api'
import FormConsumer from '@/components/form-consumer.vue'
import { flattenFields } from '@data/form'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import NoteRules from '@/components/note-rules/note-rules.vue'
import DialogRulesConfirmModal from '@/components/dialog-rules/dialog-rules.vue'
import { getServiceCatalogCustomRulesInfoApi } from '@/modules/custom-rules/custom-rules-api'
import FormHelperProvider from '@/components/form-helper/form-helper-provider.vue'
import { updateApi } from '../ticket-api'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useCategoryComputed } from '@/state/category'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { formRulesSupportedModules } from '@data/form-rules'

defineOptions({ name: 'RequestInformationTab' })

// Props
const props = defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  isFormRulesAvailable: { type: Boolean, default: false },
  useFormHelpterProvider: { type: Boolean, default: true },
  serviceCatalogForm: { type: Object, default: undefined },
})

// Emits
const emit = defineEmits(['refresh', 'edit-request-info-tab'])

// i18n
const { t, tc } = useI18n()

// Composables
const { user, isPortalLogin } = useAuthComputed()
const { getCategoriesByModule } = useCategoryComputed()
const categoryStore = useCategoryStore()

// Inject FormRulesContext
const formRulesContext = inject('formRulesContext', {})

// Refs
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)

// Reactive state
const pendingChanges = ref(null)
const loading = ref(true)
const processing = ref(false)
const service = reactive({})
const form = reactive({})
const serviceCatalogNoteRequiredFields = ref([])
const serviceCatalogDialogFields = ref([])
const { formatCurrency } = useCurrencyFormatter()

// Computed properties
const serviceDescription = computed(() => {
  return (service.serviceDescription || '').replace(/\n/g, '<br />')
})
const sanitizedServiceDescription = computed(() => sanitizeHtml(serviceDescription.value))

const serviceCatagoryName = computed(() => {
  // Get service catalog categories from the store
  const serviceCatalogCategories = getCategoriesByModule.value(constants.SERVICE_CATALOG) || []
  const item = serviceCatalogCategories.find((c) => service.categoryId === c.id)
  if (item && item.name) {
    return item.name
  }
  return null
})

const formFields = computed(() => {
  const fields = (form.fields || []).filter((f) => !f.isSystemField && f.inputType !== 'api')
  if (isPortalLogin.value) {
    if (props.isApproval) {
      return fields.filter((f) => f.useOnPortal)
    }
    return getFieldByRequesterAccess(
      fields.filter((f) => f.useOnPortal),
      user.value
    )
  }
  return fields
})

const isFormRulesActive = computed(() => {
  if (
    formRulesSupportedModules.indexOf(constants.SERVICE_CATALOG) >= 0 &&
    formRulesContext.hasServiceCatalogFormRules
  ) {
    return true
  }
  return false
})

const additionalInfoDisabled = computed(() => {
  if (props.disabled || service.archived) {
    return true
  }
  return isFormRulesActive.value
})

const giveExternalUpdateOptoin = computed(() => {
  return !props.disabled && !service.archived && isFormRulesActive.value
})

// Only meaningful when the helper is actually mounted, otherwise the flag would
// land on a plain div.
const runsReadOnlyScripts = computed(
  () => props.useFormHelpterProvider && additionalInfoDisabled.value
)

// Methods
const getCustomRules = () => {
  const serviceCatalogId = props.resource.serviceCatalogId
  if (serviceCatalogId) {
    getServiceCatalogCustomRulesInfoApi([serviceCatalogId]).then((data) => {
      if (data[serviceCatalogId]) {
        serviceCatalogNoteRequiredFields.value = data[serviceCatalogId].noteRules || []
        serviceCatalogDialogFields.value = data[serviceCatalogId].dialogRules || []
      } else {
        serviceCatalogNoteRequiredFields.value = []
      }
    })
  }
}

const handleNoteAdded = (data) => {
  const changes = { noteData: data, ...pendingChanges.value }
  if (showDialogRule(changes)) {
    noteDrawer.value.closeForm()
    pendingChanges.value = changes
    return Promise.resolve()
  }
  return handleFormSubmitted(changes, true).then(() => {
    noteDrawer.value.closeForm()
    // Note: refreshTicket method was not defined in the original component
    // You may need to emit an event or call a parent method
    emit('refresh')
  })
}

const handleConfirmDialogRule = () => {
  return handleFormSubmitted({ ...pendingChanges.value }, true).then(() => {
    dialogRulesConfirmModalRef.value.handleHide()
  })
}

const handleCheckUpdatedFieldAvailableInNoteRequiredField = (noteRequiredFields, change) => {
  let isUpdated = false
  noteRequiredFields.forEach((field) => {
    if (field in change) {
      const isSame = Array.isArray(change[field])
        ? !isEqual(change[field], props.resource[field])
        : change[field] !== props.resource[field]

      if (isSame) {
        isUpdated = true
        return isUpdated
      }
    }
  })
  return isUpdated
}

const getService = () => {
  // On the technician side use the detail endpoint, which skips the
  // "Manage Service Catalog" publish/draft validation. The requester portal
  // (isPortalLogin) keeps the original endpoint with its prefix handling.
  const fetchPromise = isPortalLogin.value
    ? getServiceCatalogApi(
        props.resource.serviceCatalogId,
        { archived: true, skipValidate: true },
        true
      )
    : getServiceCatalogDetailApi(props.resource.serviceCatalogId, {
        archived: true,
      })

  fetchPromise.then((data) => {
    Object.assign(service, data)
    getServiceForm(data.archived)
    getCustomRules()
    loading.value = false
  })
}

const getServiceForm = (isArchived = false) => {
  if (props.serviceCatalogForm) {
    Object.assign(form, props.serviceCatalogForm)
    return Promise.resolve(form)
  }
  getFormApi(
    constants.SERVICE_CATALOG,
    service.id,
    {
      archived: isArchived,
    },
    isPortalLogin.value
  ).then((data) => {
    Object.assign(form, data)
  })
}

const showDialogRule = (change) => {
  const dialogFields = serviceCatalogDialogFields.value.map((i) => `${i}`)
  return (
    handleCheckUpdatedFieldAvailableInNoteRequiredField(dialogFields, change) &&
    dialogRulesConfirmModalRef.value?.showIfQualified(
      change,
      dialogFields,
      undefined,
      props.resource
    )
  )
}

const handleFormSubmitted = (update, forceUpdate = false) => {
  const fieldIds = flattenFields(form.fields).map((f) => f.id)
  const noteRequiredFields = serviceCatalogNoteRequiredFields.value.map((i) => `${i}`)
  if (
    Intersection(noteRequiredFields, Object.keys(update)).length &&
    forceUpdate === false &&
    handleCheckUpdatedFieldAvailableInNoteRequiredField(noteRequiredFields, update)
  ) {
    pendingChanges.value = update
    noteDrawer.value.openForm()
    return Promise.resolve()
  } else if (!forceUpdate && showDialogRule(update)) {
    pendingChanges.value = update
    return Promise.resolve()
  }
  processing.value = true
  return updateApi(
    constants.REQUEST,
    {
      id: props.resource.id,
      ...('noteData' in update ? { ...update.noteData } : {}),
      ...Pick(update, fieldIds),
    },
    isPortalLogin.value
  )
    .then(() => {
      emit('refresh')
    })
    .finally(() => (processing.value = false))
}

const handleEditCustomField = () => {
  if (!props.disabled && !service.archived) {
    emit('edit-request-info-tab')
  }
}

// Lifecycle hooks
const collapsehandler = () => {
  loading.value = true
}

const expandhandler = () => {
  loading.value = false
}

onMounted(() => {
  // Fetch categories for service catalog if not already fetched
  categoryStore.fetch(constants.SERVICE_CATALOG)

  getService()
  Bus.on('app:collapse:additional:info', collapsehandler)
  Bus.on('app:expand:additional:info', expandhandler)
})

onBeforeUnmount(() => {
  Bus.off('app:collapse:additional:info', collapsehandler)
  Bus.off('app:expand:additional:info', expandhandler)
})
</script>

<style scoped>
.whitespace-no-wrap {
  white-space: nowrap;
}
</style>
