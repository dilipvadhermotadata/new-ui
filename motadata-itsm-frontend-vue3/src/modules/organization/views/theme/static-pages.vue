<template>
  <FlotoContentLoader :loading="false">
    <MRow class="px-2" :class="{ 'pr-4': !withSubmit }">
      <MCol :size="12">
        <Splitpanes class="flex flex-no-wrap flex-1 min-h-0">
          <Pane
            :size="10"
            min-size="10"
            class="!left-side-list-view-panel flex flex-col min-h-0 transition-width"
          >
            <FlotoForm
              id="static-page-form"
              :key="`${formData.pageType}-${renderCount}`"
              layout="vertical"
              @submit="handleSubmit"
            >
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem
                    id="page-names-picker"
                    :label="t('page_name')"
                    rules="required"
                    v-model="formData.pageType"
                  >
                    <FlotoDropdownPicker
                      :model-value="formData.pageType"
                      as-input
                      searchable
                      :placeholder="t('select_page_name')"
                      :allow-clear="false"
                      :options="pageNameOptions"
                      @update:model-value="handlePageTypeChange"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="formData.pageType">
                <MCol :size="12">
                  <FlotoFormItem class="switch-form-item" :label="tc('enabled')">
                    <MSwitch
                      id="enabled-switch"
                      :checked="formData.enabled"
                      :disabled="!formData.pageType"
                      size="small"
                      @change="(val) => (formData.enabled = val)"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem id="page-content-input" :label="tc('page_content')">
                    <div style="height: 60vh" class="static-page-content">
                      <CodeEditor v-model="formData.pageContent" :disabled="!formData.pageType" />
                    </div>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MDivider v-if="withSubmit" />
              <template #submit="{ submit }">
                <div v-if="withSubmit" class="flex justify-end pr-2">
                  <MButton class="mx-1" :loading="processing" @click="submit">
                    {{ tc('update') }}
                  </MButton>
                  <MButton class="mx-1" variant="default" @click="() => handleRestToDefault()">
                    {{ tc('reset_to_default') }}
                  </MButton>
                </div>
                <span v-else />
              </template>
            </FlotoForm>
          </Pane>
          <Pane
            :size="10"
            min-size="10"
            class="right-side-list-view-panel flex flex-col min-h-0 transition-width"
          >
            <div class="iframecontainer">
              <h6 class="mb-0">{{ tc('preview') }}</h6>
              <iframe ref="iframeRef"> </iframe>
            </div>
          </Pane>
        </Splitpanes>
      </MCol>
    </MRow>
    <FlotoConfirmModal
      :open="showConfirmChangePage ? true : false"
      no-icon-shadow
      @cancel="cancelChangePage"
      @confirm="changePage"
    >
      <template #icon>
        <MIcon name="exclamation-circle" class="w-full text-secondary-orange" size="3x" />
      </template>
      <template #message>
        {{ t('confirm_reset_form') }}
      </template>
    </FlotoConfirmModal>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SortBy from 'lodash/sortBy'
import { Splitpanes, Pane } from 'splitpanes'
import { useBrandingComputed, useBrandingMethods } from '@/state/branding/helpers'
import CodeEditor from '@components/code-editor.vue'
import { getFormPreview, formValidationMap } from '@src/js/static-page-script'
import * as cheerio from 'cheerio'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({ name: 'StaticPages' })

const props = defineProps({
  withSubmit: { type: Boolean, default: true },
  modelValue: { type: Array, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const { branding } = useBrandingComputed()
const { updateBranding, fetchBranding } = useBrandingMethods()
const { errorNotification } = useNotifications()

const pendingChanges = ref(null)
const processing = ref(false)
const formData = reactive({})
const showConfirmChangePage = ref(false)
const renderCount = ref(1)
const iframeRef = ref(null)

const pagesCustomization = computed({
  get() {
    if (!props.withSubmit) {
      return props.modelValue
    }
    return branding.pagesCustomization
  },
  set(value) {
    return [...value]
  },
})

const pageNameOptions = computed(() => {
  return SortBy(
    (pagesCustomization.value || []).map((option) => {
      return { key: option.pageType, text: tc(option.pageType) }
    }),
    'key'
  )
})

watch(
  () => formData.pageContent,
  (newValue) => {
    if (iframeRef.value) {
      getFormPreview(iframeRef.value, newValue || '')
    }
  },
  { immediate: true }
)

watch(
  formData,
  () => {
    const updatedIndex = (pagesCustomization.value || [])
      .map((p) => p.pageType)
      .indexOf(formData.pageType)
    if (updatedIndex !== -1) {
      const updatedList = [
        ...pagesCustomization.value.slice(0, updatedIndex),
        { ...formData },
        ...pagesCustomization.value.slice(updatedIndex + 1),
      ]
      emit('update:modelValue', updatedList)
    }
  },
  { immediate: true }
)

function handleRestToDefault() {
  pendingChanges.value = {
    ...formData,
    pageContent: '',
    enabled: false,
  }
  handlePageTypeChange(formData.pageType)
}

function handlePageTypeChange(value) {
  showConfirmChangePage.value = value
}

function cancelChangePage() {
  showConfirmChangePage.value = null
  pendingChanges.value = null
}

function changePage() {
  const data = pendingChanges.value
    ? pendingChanges.value
    : {
        ...((pagesCustomization.value || []).find(
          (p) => p.pageType === showConfirmChangePage.value
        ) || {}),
      }
  Object.keys(formData).forEach((key) => delete formData[key])
  Object.assign(formData, data)
  showConfirmChangePage.value = null
  pendingChanges.value = null
  renderCount.value++
}

function handleSubmit() {
  processing.value = true
  const error = checkValidations(formData.pageContent)
  if (error) {
    processing.value = false
    return
  }
  const updatedIndex = (pagesCustomization.value || [])
    .map((p) => p.pageType)
    .indexOf(formData.pageType)
  if (updatedIndex !== -1) {
    const updatedList = [
      ...pagesCustomization.value.slice(0, updatedIndex),
      { ...formData },
      ...pagesCustomization.value.slice(updatedIndex + 1),
    ]
    updateBranding({
      payload: {
        ...branding,
        pagesCustomization: updatedList,
      },
      msg: tc('theme'),
    })
      .then(() => {
        fetchBranding()
        processing.value = false
      })
      .catch(() => {
        processing.value = false
      })
  }
}

function checkValidations(data) {
  if (data) {
    const $ = cheerio.load(data)
    const error = formValidationMap[formData.pageType]($)
    if (error) {
      errorNotification({
        duration: 5,
        message: tc('error'),
        description: error,
      })
    }
    return error
  }
}

defineExpose({ handleRestToDefault })
</script>

<style lang="less" scoped>
.iframecontainer {
  height: 100%;

  iframe {
    width: 100%;
    height: 78vh;
    border-color: initial;
    border-style: inset;
    border-image: initial;
    border-width: 2px;
  }
}
</style>
<style lang="less">
.static-page-content {
  .cm-editor {
    min-height: 60vh;
    background-color: var(--code-mirror-bg);
  }
  .CodeMirror-scroll {
    height: 60vh;
  }
}
</style>
