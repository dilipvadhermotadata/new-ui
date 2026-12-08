<template>
  <FlotoDrawerForm :open="open" @cancel="$emit('hide')" @submit="onSubmit">
    <template v-slot:header>
      <span v-if="category.id"> {{ t('edit_category') }} </span>
      <span v-if="parent">
        {{ t('add_sub_category_of') }}
        {{ parent.name }}
      </span>
      <span v-if="!category.id && !parent">{{ t('add_category') }}</span>
    </template>
    <FlotoFormItem
      id="name-input"
      v-model="category.name"
      :label="t('name')"
      :placeholder="t('name')"
      rules="required|subject"
    />
    <div
      v-if="
        [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
          moduleName
        ) >= 0
      "
    >
      <FlotoFormItem
        id="content"
        v-model="categoryPrefix"
        :rules="validationRules"
        :label="t('category_prefix')"
        class="category-prefix-style"
        :placeholder="t('category_prefix')"
      >
        <template
          v-if="
            [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
              moduleName
            ) >= 0
          "
          v-slot:before-input
        >
          <KeywordSelector
            ref="keywordPopup"
            :available-keywords="availableKeywords"
            :module-name="Constants.CATEGORY"
            placement="bottomRight"
            @selected="insertKeywordForCategoryPrefix"
            @hide="prefixKeywordSelectorHide"
          />
        </template>
        <template v-slot:after-input>
          <span class="my-4">
            <b>{{ `${tc('preview')}: ` }}</b>
            <span style="text-transform: uppercase">
              {{ resolveKeywords(categoryPrefix) }}
            </span>
          </span>
        </template>
      </FlotoFormItem>
      <CompanyWiseCategoryMapping
        v-if="enableMsp && moduleName === Constants.REQUEST"
        :value="category.companyWisePrefix"
        :module-name="Constants.REQUEST"
        :disabled="disabled"
        :available-company-category-keywords="availableKeywords"
        @change="category.companyWisePrefix = $event"
      />
    </div>
    <FlotoFormItem :label="t('color')" :placeholder="t('color')">
      <ColorPicker id="color-picker" v-model="category.color" />
    </FlotoFormItem>
    <template v-slot:actions="{ submit }">
      <MButton id="save-update-btn" :loading="processing" @click="submit">
        {{ category.id ? t('update') : t('save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="$emit('hide')">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { updateCategoryApi, createCategoryApi } from '../category-api'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import CompanyWiseCategoryMapping from './company-wise-category-mapping.vue'
import ColorPicker from '@/components/color-picker.vue'

defineOptions({ name: 'CategoryDrawer' })

const { t, tc } = useI18n()
const { enableMsp } = useMspConfigComputed()

const props = defineProps({
  open: { type: Boolean, default: false },
  parent: { type: Object, default: undefined },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  moduleName: { type: String, required: true },
  availableKeywords: { type: Object, default: undefined },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['hide', 'add', 'update'])

const processing = ref(false)
const category = ref({ color: '#cecece', ...props.defaultValue })
const prefixCount = ref(0)

const categoryPrefix = computed({
  get() {
    return (category.value || {}).categoryPrefix
  },
  set(value) {
    category.value = { ...category.value, categoryPrefix: value }
  },
})

const validationRules = computed(() => {
  const rules = {
    required: Boolean(category.value.id),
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

watch(
  () => props.defaultValue,
  (newValue) => {
    if (props.open) {
      category.value = { color: '#cecece', ...newValue }
    }
  }
)

function onSubmit() {
  processing.value = true
  const data = { ...category.value }
  if (props.parent) {
    data.parentId = props.parent.id
  }
  const fn = category.value.id ? updateCategoryApi : createCategoryApi
  return fn(props.moduleName, data)
    .then((response) => {
      processing.value = false
      emit(category.value.id ? 'update' : 'add', response, props.parent)
      emit('hide')
    })
    .finally(() => {
      processing.value = false
    })
}

function prefixKeywordSelectorHide() {
  const el = document.getElementById('content')?.querySelector('input')
  if (el) el.focus()
}

function insertKeywordForCategoryPrefix(keyword) {
  const el = document.getElementById('content')?.querySelector('input')
  if (!el) return
  const currentSelection = el.selectionStart
  const requestBody = `${(el.value || '').substring(
    0,
    currentSelection
  )}#$#${keyword.keyword}#$#${(el.value || '').substring(currentSelection)}`
  categoryPrefix.value = requestBody.split('#$#').join('')
  nextTick(() => {
    el.focus()
    el.selectionStart = currentSelection + keyword.keyword.length + 2
  })
}

function resolveKeywords(catPrefix) {
  catPrefix = (catPrefix || '').toUpperCase()
  if (catPrefix.length > 0) {
    const keywordRegex = /({#).*?(#})/g
    const extractFormat = /(?<={#)(.*?)(?=#})/g
    const correction = {
      '#M#': '#MM#',
      '#D#': '#DD#',
    }
    Object.keys(correction).forEach((key) => {
      catPrefix = catPrefix.replaceAll(key, correction[key])
    })
    let addedKeywords = catPrefix.match(keywordRegex) || []
    let resolvedKeywords = []
    addedKeywords.forEach((keyword) => {
      let currentKeyword = keyword.match(extractFormat)
      if (currentKeyword[0]) {
        resolvedKeywords.push(Moment().format(currentKeyword[0]))
      } else {
        resolvedKeywords.push('')
      }
    })
    let previewText = catPrefix
    for (let i = 0; i < addedKeywords.length; i++) {
      let newRegex = new RegExp(addedKeywords[i], 'g')
      previewText = previewText.replace(newRegex, resolvedKeywords[i])
    }
    prefixCount.value = previewText.length
    return previewText
  }
}
</script>

<style lang="less">
.category-prefix-style {
  input {
    text-transform: uppercase;
  }
}
</style>
