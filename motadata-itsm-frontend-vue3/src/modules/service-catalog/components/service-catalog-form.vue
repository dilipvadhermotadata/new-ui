<template>
  <FlotoFixedView :gutter="0">
    <FlotoPageHeader
      use-divider
      class="px-4"
      :use-padding="false"
      :back-link="backLink"
      :title="formData.id ? formData.name : `${t('create_service')} `"
    >
      <!-- <template v-if="formData.id" #before-title>
        <img loading="lazy" :src="formData.image" height="30" width="30" class="mr-2" />
      </template> -->
      <template #after-title>
        <MButton
          id="update-create-btn"
          class="mx-2"
          :loading="globalProcessing"
          @click="triggerSubmit"
        >
          {{ t(formData.id ? 'update' : 'create') }}
        </MButton>
        <FlotoLink id="cancel-btn" as-button variant="default" :to="backLink">
          {{ t('cancel') }}
        </FlotoLink>
      </template>
    </FlotoPageHeader>
    <div class="flex flex-col h-100 overflow-x-hidden">
      <FlotoScrollView>
        <MRow class="flex-1" :gutter="0">
          <FlotoForm ref="basicForm" @submit="handleSubmit">
            <MCol auto-size class="px-4" :size="10">
              <div class="flex items-start gap-4">
                <ImageSelector
                  ref="imageSelector"
                  bordered
                  :model-value="formData.image"
                  :size="72"
                  @remove="handleRemoveImage"
                />
                <div class="flex flex-col gap-2 flex-1 ml-1">
                  <MCol :size="8" class="px-4">
                    <MRow :gutter="0">
                      <MCol :size="12">
                        <MRow :gutter="0" class="flex-1">
                          <MCol :size="12">
                            <MRow :gutter="0">
                              <MCol :size="6">
                                <FlotoFormItem
                                  id="name"
                                  v-model="formData.name"
                                  :label="`${tc('service_name')} `"
                                  rules="required|subject"
                                  :placeholder="`${tc('service_name')} `"
                                />
                              </MCol>
                            </MRow>
                          </MCol>
                          <MCol :size="12">
                            <MRow :gutter="0">
                              <MCol :size="12">
                                <FlotoFormItem
                                  id="service-description"
                                  v-model="formData.serviceDescription"
                                  :rows="4"
                                  :label="`${tc('service_description')} `"
                                  :placeholder="t('description_instruction')"
                                  rules="description"
                                  type="textarea"
                                />
                              </MCol>
                            </MRow>
                          </MCol>
                          <MCol :size="12">
                            <MRow :gutter="16">
                              <MCol :size="6">
                                <FlotoFormItem
                                  id="category-picker"
                                  v-model="formData.categoryId"
                                  :label="tc('category')"
                                  rules="required|nonzero"
                                >
                                  <FlotoServiceCategoryPicker
                                    v-model="formData.categoryId"
                                    class="w-full"
                                    :label="`${tc('service_category', 2)}`"
                                    as-input
                                  />
                                </FlotoFormItem>
                              </MCol>
                              <MCol :size="6">
                                <FlotoFormItem id="status" :label="tc('status')">
                                  <FlotoDropdownPicker
                                    v-model="formData.status"
                                    :options="statusOptions"
                                    as-input
                                  />
                                </FlotoFormItem>
                              </MCol>
                            </MRow>
                          </MCol>
                          <MCol :size="12">
                            <MRow :gutter="16">
                              <MCol :size="6">
                                <FlotoFormItem
                                  id="access-permission"
                                  v-model="formData.accessLevel"
                                  :label="`${tc('access_permission')}`"
                                  rules="required"
                                >
                                  <FlotoDropdownPicker
                                    v-model="formData.accessLevel"
                                    as-input
                                    :options="serviceCatelogPermissionMap"
                                  />
                                </FlotoFormItem>
                              </MCol>
                              <MCol :size="6">
                                <FlotoFormItem
                                  id="subject"
                                  v-model="subject"
                                  :label="t('subject')"
                                  rules="required|ticket_subject"
                                  :placeholder="t('subject')"
                                >
                                  <template #before-input>
                                    <KeywordSelector
                                      ref="requestBodyKeywordPopup"
                                      :module-name="constants.SERVICE_CATALOG"
                                      placement="bottomRight"
                                      :available-keywords="availableKeywords"
                                      @selected="insertKeywordForRequestBody"
                                      @hide="requestBodyKeywordSelectorHide"
                                    >
                                      <a
                                        ref="anchorLinkRef"
                                        tabindex="0"
                                        role="button"
                                        :aria-label="t('insert_placeholder')"
                                        class="keyword-trigger"
                                        @keydown="handleKeyDown"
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
                          </MCol>
                          <MCol :size="12">
                            <MRow :gutter="16">
                              <MCol v-if="isRestrictedAccess" :size="6">
                                <FlotoFormItem
                                  id="requester-groups"
                                  v-model="formData.requesterGroups"
                                  :label="`${tc('requester_group_access_level')}`"
                                >
                                  <FlotoRequesterGroupPicker
                                    v-model="formData.requesterGroups"
                                    multiple
                                    as-input
                                    mandatory-selection
                                  />
                                </FlotoFormItem>
                              </MCol>
                              <MCol v-if="isRestrictedAccess" :size="6">
                                <FlotoFormItem
                                  id="requesters"
                                  v-model="formData.requesterUsers"
                                  :label="`${tc('requester_access_level')}`"
                                  :rules="restrictedRequesterRules"
                                >
                                  <FlotoRequesterPicker
                                    v-model="formData.requesterUsers"
                                    multiple
                                    as-input
                                  />
                                </FlotoFormItem>
                              </MCol>
                              <MCol v-if="enableMsp" :size="6">
                                <FlotoFormItem
                                  id="company"
                                  :label="`${tc('company_access_level')} `"
                                >
                                  <CompanyPicker v-model="formData.companyIds" multiple as-input />
                                </FlotoFormItem>
                              </MCol>
                            </MRow>
                          </MCol>
                          <MCol v-if="hasAssetModule" :size="12">
                            <MRow :gutter="0">
                              <MCol :size="12">
                                <FlotoFormItem
                                  class="switch-form-item"
                                  :label="t('allow_requester_link_asset')"
                                >
                                  <MSwitch
                                    id="allow-requester-link-my-asset"
                                    :checked="formData.allowRequesterToLinkMyAsset"
                                    :size="switchSize"
                                    @change="
                                      (val) =>
                                        resetForm({
                                          ...formData,
                                          allowRequesterToLinkMyAsset: val,
                                          allowToLinkOthersAsset: false,
                                          autoLinkRequesterAsset: false,
                                        })
                                    "
                                  />
                                </FlotoFormItem>
                              </MCol>
                            </MRow>
                          </MCol>
                          <template v-if="hasAssetModule && formData.allowRequesterToLinkMyAsset">
                            <MCol :size="12">
                              <MRow :gutter="0">
                                <MCol :size="12">
                                  <FlotoFormItem
                                    class="switch-form-item"
                                    :label="t('allow_requester_access_other_assets')"
                                  >
                                    <MSwitch
                                      id="allow-requester-link-my-asset"
                                      :checked="formData.allowToLinkOthersAsset"
                                      :size="switchSize"
                                      @change="(val) => (formData.allowToLinkOthersAsset = val)"
                                    />
                                  </FlotoFormItem>
                                </MCol>
                              </MRow>
                            </MCol>
                            <MCol :size="12">
                              <MRow :gutter="0">
                                <MCol :size="12">
                                  <FlotoFormItem
                                    class="switch-form-item"
                                    :label="t('auto_link_requester_assets')"
                                  >
                                    <MSwitch
                                      id="allow-requester-link-my-asset"
                                      :checked="formData.autoLinkRequesterAsset"
                                      :size="switchSize"
                                      @change="(val) => (formData.autoLinkRequesterAsset = val)"
                                    />
                                  </FlotoFormItem>
                                </MCol>
                              </MRow>
                            </MCol>
                          </template>
                          <MCol v-if="hasCmdbModule" :size="12">
                            <MRow :gutter="0">
                              <MCol :size="12">
                                <FlotoFormItem
                                  class="switch-form-item"
                                  :label="t('allow_requester_link_ci')"
                                >
                                  <MSwitch
                                    id="allow-requester-link-my-asset"
                                    :checked="formData.allowRequesterToLinkMyCi"
                                    :size="switchSize"
                                    @change="
                                      (val) =>
                                        resetForm({
                                          ...formData,
                                          allowRequesterToLinkMyCi: val,
                                          allowToLinkOthersCi: false,
                                          autoLinkRequesterCi: false,
                                        })
                                    "
                                  />
                                </FlotoFormItem>
                              </MCol>
                            </MRow>
                          </MCol>
                          <template v-if="hasCmdbModule && formData.allowRequesterToLinkMyCi">
                            <MCol :size="12">
                              <MRow :gutter="0">
                                <MCol :size="12">
                                  <FlotoFormItem
                                    class="switch-form-item"
                                    :label="t('allow_requester_access_other_ci')"
                                  >
                                    <MSwitch
                                      id="allow-requester-link-my-asset"
                                      :checked="formData.allowToLinkOthersCi"
                                      :size="switchSize"
                                      @change="(val) => (formData.allowToLinkOthersCi = val)"
                                    />
                                  </FlotoFormItem>
                                </MCol>
                              </MRow>
                            </MCol>
                            <MCol :size="12">
                              <MRow :gutter="0">
                                <MCol :size="12">
                                  <FlotoFormItem
                                    class="switch-form-item"
                                    :label="t('auto_link_requester_ci')"
                                  >
                                    <MSwitch
                                      id="allow-requester-link-my-asset"
                                      :checked="formData.autoLinkRequesterCi"
                                      :size="switchSize"
                                      @change="(val) => (formData.autoLinkRequesterCi = val)"
                                    />
                                  </FlotoFormItem>
                                </MCol>
                              </MRow>
                            </MCol>
                          </template>
                          <MCol :size="12">
                            <MRow :gutter="0">
                              <MCol :size="6">
                                <FlotoFormItem
                                  v-model="formData.amount"
                                  :label="`${tc('cost')}`"
                                  rules="min_value:1|max_value"
                                >
                                  <MInputGroup compact class="input-group-container mb-2">
                                    <MInputNumber
                                      id="cost"
                                      v-model="formData.amount"
                                      :precision="2"
                                    />
                                    <CurrencyPicker
                                      v-model="formData.currencyId"
                                      :allow-clear="false"
                                    />
                                  </MInputGroup>
                                </FlotoFormItem>
                              </MCol>
                            </MRow>
                          </MCol>
                          <MCol :size="12">
                            <MRow :gutter="0">
                              <MCol :size="12">
                                <FlotoFormItem
                                  class="switch-form-item"
                                  :label="__t('show_on_requester_form')"
                                >
                                  <MSwitch
                                    id="show-on-requester-form"
                                    :checked="formData.showInCustomerPortalAmount"
                                    :size="switchSize"
                                    :disabled="formData.amount <= 0"
                                    @change="(val) => (formData.showInCustomerPortalAmount = val)"
                                  />
                                </FlotoFormItem>
                              </MCol>
                            </MRow>
                          </MCol>
                        </MRow>
                      </MCol>
                    </MRow>
                  </MCol>
                </div>
              </div>
            </MCol>
            <template #submit>
              <span />
            </template>
          </FlotoForm>
          <MCol :size="12" class="my-2">
            <slot />
          </MCol>
        </MRow>
      </FlotoScrollView>
    </div>
  </FlotoFixedView>
</template>

<script setup>
defineOptions({ name: 'ServiceCatalogForm' })

import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import ImageSelector from '@/components/image-selector.vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { buildImageUrlFromRefFileName } from '@/data/attachment'
import { DraftPublishedStatusOptions } from '@/utils/status'

// Composables
const { __t, t, tc } = useI18n()
const { getModuleRoute } = useModules()
import { getServiceCatalogKeywordsApi } from '@/state/keyword/api'
import { searchCategoriesApi } from '../../category/category-api'
import {
  serviceCatelogPermissionMap as getServiceCatelogPermissionMap,
  MAX_RESTRICTED_REQUESTERS,
} from '../utils/option-map'
import { keyEvents } from '@utils/keyevents'
import { useLicenseComputed } from '@/state/license'
import { useMspConfigComputed } from '@/state/msp-config'
import { useModules } from '@/composables/useModules'
import constants from '@/constants'

// Props
const props = defineProps({
  defaultValue: { type: Object, required: true },
  category: { type: [Object, Number, String, Array], default: undefined },
  processing: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['submit'])

// Refs
const basicForm = ref(null)
const imageSelector = ref(null)
const requestBodyKeywordPopup = ref(null)
const anchorLinkRef = ref(null)
const internalProcessing = ref(false)
const formData = ref({ ...props.defaultValue })
const availableKeywords = ref({})
const switchSize = 'small'
const statusOptions = DraftPublishedStatusOptions()
const serviceCatelogPermissionMap = getServiceCatelogPermissionMap()

const { availableModules } = useLicenseComputed()
const { enableMsp } = useMspConfigComputed()

const availableModulesInLicense = computed(() => availableModules.value)

const hasAssetModule = computed(() => availableModulesInLicense.value.includes(constants.ASSET))
const hasCmdbModule = computed(() => availableModulesInLicense.value.includes(constants.CMDB))

const subject = computed({
  get: () => formData.value.subject,
  set: (value) => {
    formData.value = { ...formData.value, subject: value }
  },
})

const globalProcessing = computed(() => props.processing || internalProcessing.value)

// Access Permission = Restricted: requesters are capped at 1000 by the backend; groups have no limit
const isRestrictedAccess = computed(() => formData.value.accessLevel === 'restricted')
const restrictedRequesterRules = { array_max_length: MAX_RESTRICTED_REQUESTERS }

// Group and requester selections only apply to Restricted access
watch(
  () => formData.value.accessLevel,
  (newAccessLevel) => {
    if (newAccessLevel !== 'restricted') {
      formData.value.requesterGroups = []
      formData.value.requesterUsers = []
    }
  }
)

const route = useRoute()
const selectedCategory = computed(() => {
  if (props.defaultValue.categoryId) {
    return (props.category || []).find((c) => c.id === props.defaultValue.categoryId) || undefined
  }
  return undefined
})

const backLink = computed(() =>
  getModuleRoute(
    'service-catalog',
    '',
    selectedCategory.value
      ? {
          query: {
            category: selectedCategory.value.id,
            ...(route.query.searchTerm ? { searchTerm: route.query.searchTerm } : {}),
            ...(route.query.filterType ? { filterType: route.query.filterType } : {}),
          },
        }
      : {}
  )
)

// Watch
watch(
  () => props.defaultValue,
  (newValue) => {
    formData.value = { ...newValue }
  },
  { deep: true }
)

// Methods
const handleKeyDown = ($event) => {
  if ($event instanceof KeyboardEvent && $event.key === keyEvents.SPACE) {
    $event.preventDefault()
    if (anchorLinkRef.value) {
      anchorLinkRef.value.click()
    }
  }
}

const insertKeywordForRequestBody = (keyword) => {
  const input = document.querySelector('#subject input')
  if (!input) return
  const currentSelection = input.selectionStart
  const requestBody = `${(input.value || '').substr(0, currentSelection)}${
    keyword.keyword
  }${(input.value || '').substr(currentSelection)}`
  subject.value = requestBody
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
  })
}

const requestBodyKeywordSelectorHide = () => {
  document.querySelector('#subject input')?.focus()
}

const transformCategories = ({ items }) => {
  return items.map((c) => ({ text: c.name, key: c.id }))
}

const searchCategories = (name, selectedName) => {
  return searchCategoriesApi(constants.SERVICE_CATALOG, { name, selectedName })
}

const handleRemoveImage = () => {
  formData.value = {
    ...formData.value,
    imageRef: undefined,
    image: '/service-placeholder-1.png',
  }
}

const triggerSubmit = () => {
  basicForm.value.submit()
}

const handleSubmit = () => {
  internalProcessing.value = true
  imageSelector.value.getFile().then((image) => {
    const data = {
      ...formData.value,
      ...(image ? { imageRef: image } : {}),
      image: image ? buildImageUrlFromRefFileName(image.refFileName) : '/service-placeholder-1.png',
    }
    emit('submit', data)
    nextTick(() => {
      internalProcessing.value = false
    })
  })
}

const resetForm = (data) => {
  formData.value = { ...data }
}

// Lifecycle
onMounted(() => {
  const serviceCatalogId = formData.value.id || 0
  getServiceCatalogKeywordsApi(serviceCatalogId, {
    definedPropertyType: 'service_catalog_create',
  }).then((data) => {
    availableKeywords.value = data.keywords
  })
})
</script>
