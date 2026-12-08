<template>
  <MRow
    ref="rootRef"
    :gutter="0"
    class="bg-gradient bordered border-neutral-light px-2 py-2 rounded mb-2"
  >
    <MCol :size="6" class="pr-1">
      <FlotoFormItem
        v-model="companyIdComputed"
        :label="tc('company')"
        :placeholder="tc('company')"
        rules="required|nonzero"
        auto-focus
      >
        <CompanyPicker v-model="companyIdComputed" as-input :options="availableCompanyOptions" />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6" class="pl-1">
      <div ref="prefixContainerRef" class="flex items-center">
        <FlotoFormItem
          v-model="prefixValueComputed"
          :label="`${tc('category_prefix')}`"
          class="category-prefix-style block"
          :disabled="disabled"
          :rules="companyCategoryPrefixValidationRules"
        >
          <template v-slot:before-input>
            <KeywordSelector
              ref="keywordPopup"
              :available-keywords="availableKeywords"
              :module-name="moduleName"
              placement="bottomRight"
              @selected="insertKeywordForCompanyCategoryPrefix"
              @hide="companyPrefixKeywordSelectorHide"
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
            <span class="my-4">
              <b> {{ `${tc('preview')}: ` }} </b>
              <span style="text-transform: uppercase">
                {{ resolvePrefixKeywords(prefixValueComputed) }}
              </span>
            </span>
          </template>
        </FlotoFormItem>
        <div class="ml-4">
          <FlotoAnchorLink :ar-label="t('delete')" @click.prevent="remove">
            <MTooltip>
              <template v-slot:trigger>
                <MButton variant="transparent" class="small-icon-button">
                  <MIcon name="trash-alt" class="text-secondary-red" />
                </MButton>
              </template>
              {{ t('delete') }}
            </MTooltip>
          </FlotoAnchorLink>
        </div>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import { keyEvents } from '@/utils/keyevents'

const { t, tc } = useI18n()

defineOptions({
  name: 'CompanyWiseCategoryMappingItem',
})

const props = defineProps({
  item: {
    type: Object,
    default: () => ({}),
  },
  availableKeywords: {
    type: Object,
    default: undefined,
  },
  moduleName: {
    type: String,
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  remove: {
    type: Function,
    default: undefined,
  },
  update: {
    type: Function,
    default: undefined,
  },
  availableCompanyOptions: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['change'])

const rootRef = ref(null)
const companyPrefixCount = ref(0)
const keywordPopup = ref(null)
const anchorLinkRef = ref(null)
// Native div ref — FlotoFormItem may render as a Vue 3 fragment (multiple root nodes), in which
// case component.$el points to a comment/text node and querySelector('input') returns null.
// Attaching the ref to the wrapping <div> (a real DOM element) makes the input lookup reliable.
const prefixContainerRef = ref(null)

// Vue 2 used v-model="item.companyId" / v-model="item.prefixValue" directly on the template,
// which mutated the prop object in-place. Vue 3 forbids prop mutation, so we use writable
// computeds that route every change through props.update() — the parent (MultipleFormItems)
// then produces a new immutable array and emits it up the chain.
const companyIdComputed = computed({
  get() {
    return props.item?.companyId
  },
  set(companyId) {
    props.update({ ...props.item, companyId })
  },
})

const prefixValueComputed = computed({
  get() {
    return props.item?.prefixValue || ''
  },
  set(prefixValue) {
    props.update({ ...props.item, prefixValue })
  },
})

const companyCategoryPrefixValidationRules = computed(() => {
  const rules = {
    string_without_space: true,
    required: true,
  }
  if (companyPrefixCount.value < 2) {
    rules.min_value = 2
  }
  if (companyPrefixCount.value > 24) {
    rules.max_value = 24
  }
  return rules
})

const handleKeyDown = ($event) => {
  if ($event instanceof KeyboardEvent && $event.key === keyEvents.SPACE) {
    $event.preventDefault()
    if (anchorLinkRef.value) {
      anchorLinkRef.value.click()
    }
  }
}

const insertKeywordForCompanyCategoryPrefix = (keyword) => {
  const input = prefixContainerRef.value?.querySelector('input')
  if (input) {
    const currentSelection = input.selectionStart
    const requestBody = `${(input.value || '').substring(0, currentSelection)}#$#${
      keyword.keyword
    }#$#${(input.value || '').substring(currentSelection)}`
    prefixValueComputed.value = requestBody.split('#$#').join('')
    nextTick(() => {
      input.focus()
      input.selectionStart = currentSelection + keyword.keyword.length + 2
    })
  }
}

const resolvePrefixKeywords = (categoryPrefix) => {
  categoryPrefix = (categoryPrefix || '').toUpperCase()
  if (categoryPrefix.length > 0) {
    const keywordRegex = /({#).*?(#})/g
    const extractFormat = /(?<={#)(.*?)(?=#})/g
    let addedKeywords = categoryPrefix.match(keywordRegex) || []
    let resolvedKeywords = []
    addedKeywords.forEach((keyword) => {
      let currentKeyword = keyword.match(extractFormat)
      resolvedKeywords.push(currentKeyword[0] ? Moment().format(currentKeyword[0]) : '')
    })
    let previewText = categoryPrefix
    for (let i = 0; i < addedKeywords.length; i++) {
      let newRegex = new RegExp(addedKeywords[i], 'g')
      previewText = previewText.replace(newRegex, resolvedKeywords[i])
    }
    let correction = addedKeywords.filter((value) => value === '{#M#}' || value === '{#D#}')
    companyPrefixCount.value = previewText.length + correction.length
    return previewText
  }
  return ''
}

const companyPrefixKeywordSelectorHide = () => {
  prefixContainerRef.value?.querySelector('input')?.focus()
}
</script>
