<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="prefix-input"
                v-model="prefixComputed"
                :rules="prefixValidation"
                :label="titleComputed"
                class="category-prefix-style"
                :placeholder="titleComputed"
              >
                <template v-slot:before-input>
                  <KeywordSelector
                    ref="keywordPopup"
                    :available-keywords="availableKeywords"
                    @selected="insertKeywordForPrefix"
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
                      <small>
                        {{ t('insert_placeholder') }}
                      </small>
                    </a>
                  </KeywordSelector>
                </template>
                <template v-slot:after-input>
                  <span class="my-4">
                    <b>{{ `${tc('preview')}: ` }}</b>
                    <span style="text-transform: uppercase">
                      {{ resolveKeywords(prefixComputed) }}
                    </span>
                  </span>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="moduleName === Constants.PURCHASE">
            <MCol :size="6">
              <FlotoFormItem
                id="purchase-asset-starting-number"
                v-model="formData.purchaseStartingNumber"
                :label="`${tc('purchase_starting_number')} `"
                :placeholder="`${tc('purchase_starting_number')}`"
                type="number"
                :precision="0"
              >
                <template v-slot:after-input>
                  <span class="my-4">
                    <b>{{ t('current_purchase_order_number') }}</b>
                    <span style="text-transform: uppercase">
                      {{ formData.purchaseCurrentNumber }}
                    </span>
                  </span>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="moduleName === Constants.PURCHASE">
            <MCol :size="6">
              <FlotoFormItem
                id="purchase-asset-padding-number"
                v-model="formData.purchaseSequenceNumberPadding"
                :label="`${tc('purchase_sequence_number_padding')} `"
                :placeholder="`${tc('purchase_sequence_number_padding')}`"
                type="number"
                :precision="0"
                :rules="validationRules"
              />
            </MCol>
          </MRow>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end mb-2">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed, nextTick } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { keyEvents } from '@utils/keyevents'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import { getTenantPrefrencesApi, updateTenantPrefrencesApi } from '../tenant-prefrences-api'
import { getCategoryKeywordsApi } from '../../category/category-api'

defineOptions({ name: 'PrefixPreferenceForm' })

const props = defineProps({
  moduleName: { type: String, default: undefined },
  type: { type: String, default: undefined },
})

const { t, tc } = useI18n()

const { getModuleRoute } = useModules()
const { fetchTenantPreferences } = usePreferenceMethods()

const keywordPopup = ref(null)
const anchorLinkRef = ref(null)

const loading = ref(true)
const processing = ref(false)
const formData = reactive({})
const prefixCount = ref(0)
const availableKeywords = ref({})
const unTouchedData = ref({})

const titleComputed = computed(() =>
  props.moduleName === Constants.PURCHASE ? t('purchase_order_prefix') : t('contract_prefix')
)

const prefixComputed = computed({
  get() {
    return (formData[`${props.moduleName}Prefix`] || '').toUpperCase()
  },
  set(newValue) {
    formData[`${props.moduleName}Prefix`] = newValue
  },
})

const validationRules = computed(() => ({
  min_value: 1,
  max_value: 9,
}))

const prefixValidation = computed(() => {
  const rules = {
    required: true,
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

getTenantPrefrencesApi()
  .then((data) => {
    Object.assign(formData, data)
    loading.value = false
  })
  .finally(() => {
    getCategoryKeywordsApi(props.moduleName, props.moduleName).then((data) => {
      availableKeywords.value = data
    })
  })

function handleKeyDown($event) {
  const buttonRef = anchorLinkRef.value
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef) {
        buttonRef.click()
      }
    }
  }
}

function prefixKeywordSelectorHide() {
  const el = document.querySelector('#prefix-input input')
  if (el) el.focus()
}

function insertKeywordForPrefix(keyword) {
  const el = document.querySelector('#prefix-input input')
  if (!el) return
  let input = el
  const currentSelection = el.selectionStart
  const requestBody = `${(input.value || '').substr(
    0,
    currentSelection
  )}#$#${keyword.keyword}#$#${(input.value || '').substr(currentSelection)}`
  formData[`${props.moduleName}Prefix`] = requestBody.split('#$#').join('')
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function resolveKeywords(categoryPrefix) {
  categoryPrefix = (categoryPrefix || '').toUpperCase()
  if (categoryPrefix || ''.length > 0) {
    const keywordRegex = /({#).*?(#})/g
    const extractFormat = /(?<={#)(.*?)(?=#})/g
    const correction = {
      '#M#': '#MM#',
      '#D#': '#DD#',
    }
    Object.keys(correction).forEach((key) => {
      categoryPrefix = categoryPrefix.replaceAll(key, correction[key])
    })
    let addedKeywords = categoryPrefix.match(keywordRegex) || []
    let resolvedKeywords = []
    addedKeywords.forEach((keyword) => {
      let currentKeyword = keyword.match(extractFormat)
      if (currentKeyword[0]) {
        if (currentKeyword[0] === 'YYYY-YY') {
          resolvedKeywords.push(getFinancialYear())
        } else {
          resolvedKeywords.push(Moment().format(currentKeyword[0]))
        }
      } else {
        resolvedKeywords.push('')
      }
    })
    let previewText = categoryPrefix
    var i
    for (i = 0; i < addedKeywords.length; i++) {
      let newRegex = new RegExp(addedKeywords[i], 'g')
      previewText = previewText.replace(newRegex, resolvedKeywords[i])
    }
    prefixCount.value = previewText.length
    return previewText
  }
}

function getFinancialYear() {
  // The financial year starts from April and ends in March
  const date = new Date()
  let currentYear, previousYear

  // If the current month is greater than April, the current year is the
  // next financial year
  if (date.getMonth() >= 3) {
    currentYear = Moment().add(1, 'years').format('YY')
    previousYear = Moment().format('YYYY')
  } else {
    currentYear = Moment().format('YY')
    previousYear = Moment(currentYear, 'YYYY').subtract(1, 'years').format('YYYY')
  }

  return previousYear + '-' + currentYear // YYYY-YY
}

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, props.type)
    .then((data) => {
      unTouchedData.value = { ...data }
      Object.assign(formData, data)
      fetchTenantPreferences()
    })
    .finally(() => (processing.value = false))
}
</script>
