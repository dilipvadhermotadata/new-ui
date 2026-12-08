<template>
  <MRow :gutter="0">
    <MCol>
      <FlotoFormItem
        id="name"
        v-model="formData.name"
        :label="t('name')"
        auto-focus
        rules="required|subject"
        :placeholder="t('name')"
      />
      <FlotoFormItem
        id="description"
        v-model="formData.description"
        :label="t('description')"
        :rows="2"
        :placeholder="t('description_instruction')"
        type="textarea"
        rules="required"
      />
      <FlotoFormItem
        id="content"
        v-model="formData.categoryPrefix"
        :label="`${t('category_prefix')}`"
        class="category-prefix-style"
        :placeholder="`${t('category_prefix')}`"
        :rules="validationRules"
      >
        <template v-slot:before-input>
          <KeywordSelector
            v-if="moduleName === constants.SERVICE_CATALOG"
            ref="keywordPopup"
            :available-keywords="availableKeywords"
            :module-name="moduleName"
            placement="bottomRight"
            @selected="insertKeywordForCategoryPrefix"
            @hide="prefixKeywordSelectorHide"
          >
            <a
              ref="anchorLinkRef"
              tabindex="0"
              role="button"
              :aria-label="t('insert_placeholder')"
              class="keyword-trigger"
              @keydown="handleKeyDown"
            >
              <small> {{ t('insert_placeholder') }} </small>
            </a>
          </KeywordSelector>
        </template>
        <template v-slot:after-input>
          <b>{{ `${tc('preview')}: ` }}</b>
          <span style="text-transform: uppercase" class="my-4">
            {{ resolveKeywords(formData.categoryPrefix) }}
          </span>
        </template>
      </FlotoFormItem>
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
      <FlotoFormItem
        v-if="isRestrictedAccess"
        id="requester-groups"
        v-model="formData.requesterGroupIds"
        :label="`${tc('requester_group_access_level')}`"
      >
        <FlotoRequesterGroupPicker v-model="formData.requesterGroupIds" multiple as-input />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="isRestrictedAccess"
        id="requesters"
        v-model="formData.requesterIds"
        :label="`${tc('requester_access_level')}`"
        :rules="restrictedRequesterRules"
      >
        <FlotoRequesterPicker v-model="formData.requesterIds" multiple as-input />
      </FlotoFormItem>
      <FlotoFormItem v-if="enableMsp" id="company" :label="`${t('company_access_level')}`">
        <CompanyPicker
          :model-value="formData.companyIds"
          multiple
          as-input
          @update:model-value="handleCompanyAccessLevelChange"
        />
      </FlotoFormItem>
      <CompanyWiseCategoryMapping
        v-if="enableMsp && (formData.companyIds || []).length > 0"
        :value="formData.companyWisePrefix"
        :module-name="constants.SERVICE_CATALOG"
        :available-company-category-keywords="availableKeywords"
        :allowed-company-ids="formData.companyIds"
        @change="handleCompanyWisePrefixChange"
      />
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'ServiceCategoryForm' })

import { ref, computed, watch, nextTick } from 'vue'
import Moment from 'moment'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import CompanyWiseCategoryMapping from '@/modules/category/components/company-wise-category-mapping.vue'
import {
  serviceCatelogPermissionMap as getServiceCatelogPermissionMap,
  MAX_RESTRICTED_REQUESTERS,
} from '../utils/option-map'
import { keyEvents } from '@/utils/keyevents'
import { useMspConfigComputed } from '@/state/msp-config'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()
// Props
const props = defineProps({
  folder: { type: Object, required: true },
  resetForm: { type: Function, default: undefined },
  availableKeywords: { type: Object, default: undefined },
  moduleName: {
    type: String,
    default: () => constants.SERVICE_CATALOG,
  },
})

// Emits
const emit = defineEmits(['change'])

// Refs
const keywordPopup = ref(null)
const anchorLinkRef = ref(null)
const prefixCount = ref(0)
const preparedCompanyIds = ref([])

// Computed
const serviceCatelogPermissionMap = getServiceCatelogPermissionMap()
const { enableMsp } = useMspConfigComputed()
const formData = computed({
  get: () => props.folder,
  set: (data) => emit('change', { ...props.folder, ...data }),
})

// Access Permission = Restricted: requesters are capped at 1000 by the backend; groups have no limit
const isRestrictedAccess = computed(() => formData.value.accessLevel === 'restricted')
const restrictedRequesterRules = { array_max_length: MAX_RESTRICTED_REQUESTERS }

// Group and requester selections only apply to Restricted access
watch(
  () => props.folder.accessLevel,
  (newAccessLevel) => {
    if (newAccessLevel !== 'restricted') {
      const cleared = { requesterGroupIds: [], requesterIds: [] }
      // The crud container owns the editing item; replace it instead of mutating the prop
      if (props.resetForm) {
        props.resetForm({ ...props.folder, ...cleared })
      } else {
        formData.value = cleared
      }
    }
  }
)
const validationRules = computed(() => {
  const rules = {
    required: Boolean(formData.value.id),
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

// Methods
const handleKeyDown = (event) => {
  if (event instanceof KeyboardEvent && event.key === keyEvents.SPACE) {
    event.preventDefault()
    if (anchorLinkRef.value) {
      anchorLinkRef.value.click()
    }
  }
}

const handlePrefixChange = (value) => {
  props.resetForm({
    ...formData.value,
    categoryPrefix: value.toUpperCase(),
  })
}

const prefixKeywordSelectorHide = () => {
  const input = document.querySelector('#content input')
  input?.focus()
}

const insertKeywordForCategoryPrefix = (keyword) => {
  const el = document.querySelector('#content input')
  if (!el) return
  const currentSelection = el.selectionStart
  const requestBody = `${(el.value || '').substr(0, currentSelection)}#$#${keyword.keyword}#$#${(el.value || '').substr(currentSelection)}`
  formData.value.categoryPrefix = requestBody.split('#$#').join('')
  nextTick(() => {
    el.focus()
    el.selectionStart = currentSelection + keyword.keyword.length + 2
  })
}

const resolveKeywords = (categoryPrefix) => {
  categoryPrefix = (categoryPrefix || '').toUpperCase()
  if (!categoryPrefix) return ''
  const keywordRegex = /({#).*?(#})/g
  const extractFormat = /(?<={#)(.*?)(?=#})/g
  const correction = {
    '#M#': '#MM#',
    '#D#': '#DD#',
  }
  Object.keys(correction).forEach((key) => {
    categoryPrefix = categoryPrefix.replaceAll(key, correction[key])
  })
  const addedKeywords = categoryPrefix.match(keywordRegex) || []
  const resolvedKeywords = addedKeywords.map((keyword) => {
    const currentKeyword = keyword.match(extractFormat)
    return currentKeyword?.[0] ? Moment().format(currentKeyword[0]) : ''
  })
  let previewText = categoryPrefix
  addedKeywords.forEach((keyword, index) => {
    const newRegex = new RegExp(keyword, 'g')
    previewText = previewText.replace(newRegex, resolvedKeywords[index])
  })
  prefixCount.value = previewText.length
  return previewText
}

const handleCompanyAccessLevelChange = (value) => {
  if ((formData.value.companyWisePrefix || []).length > 0) {
    formData.value.companyWisePrefix = []
  }
  formData.value.companyIds = value
}

// CompanyWiseCategoryMapping still uses the Vue 2 `value`/`change` contract, so `v-model`
// (modelValue/update:modelValue) silently drops every update here.
const handleCompanyWisePrefixChange = (value) => {
  formData.value.companyWisePrefix = value
}
</script>

<style lang="less" scoped>
.category-prefix-style {
  input {
    text-transform: uppercase;
  }
}
</style>
