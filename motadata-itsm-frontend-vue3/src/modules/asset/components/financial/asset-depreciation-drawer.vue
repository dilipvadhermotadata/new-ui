<template>
  <a @click="trigger">
    <slot>
      <MButton v-if="!useIcon" id="configure-depreciation-btn">
        {{ t('configure_depreciation') }}
      </MButton>
      <MTooltip v-else>
        <template v-slot:trigger>
          <MButton variant="primary" class="!flex items-center primary rounded px-2">
            <MIcon name="cog" size="lg" />
          </MButton>
        </template>
        {{ t('configure_depreciation') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ t('configure_depreciation') }}
      </template>
      <MAlert
        v-if="errorMessage && formData.depreciationDerivation === 'product_level'"
        :closable="false"
        class="!my-2"
        banner
        type="error"
      >
        <div style="white-space: pre-line">{{ errorMessage }}</div>
      </MAlert>
      <MAlert
        v-if="formData.depreciationDerivation === 'product_level' && formData.productName"
        :closable="false"
        class="!my-2"
        banner
        type="info"
      >
        <div style="white-space: pre-line">{{ tc('product') }}: {{ formData.productName }}</div>
      </MAlert>
      <div class="px-2">
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="depreciation-derivation-radio"
              :label="`${t('depreciation_derivation')}`"
              rules="required"
              v-model="formData.depreciationDerivation"
            >
              <MRadioGroup
                v-model="formData.depreciationDerivation"
                :options="depreciationDerivationOptionsList"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </div>
      <DepreciationForm
        v-if="shouldDisplayForm"
        v-model="formData"
        :disabled="formData.depreciationDerivation !== 'asset_level'"
        :reset-form="resetForm"
        :module-name="moduleName"
      />
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton
          v-if="shouldDisplayUpdateBtn"
          id="update-btn"
          :loading="processing"
          @click="submit"
        >
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CloneDeep from 'lodash/cloneDeep'
import {
  createDepreciationApi,
  updateDepreciationApi,
  getDepreciationByDerivationApi,
} from '@/modules/asset-management/api/depreciation-api'
import { depreciationDerivationOptions } from '@/modules/asset-management/helpers/depreciation'
import DepreciationForm from '@/modules/asset-management/components/product-depreciation/depreciation-form.vue'

defineOptions({ name: 'AssetDepreciationDrawer' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  defaultData: { type: Object, default: () => ({}) },
  useIcon: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])
const { t, tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})
const errorMessage = ref(null)
const depreciationDerivationOptionsList = depreciationDerivationOptions()

const shouldDisplayUpdateBtn = computed(() => !errorMessage.value)
const shouldDisplayForm = computed(() => {
  if (formData.value.depreciationDerivation === 'do_not_deprecate') return false
  if (
    errorMessage.value &&
    (formData.value.depreciationDerivation === 'do_not_deprecate' ||
      formData.value.depreciationDerivation === 'product_level')
  ) {
    return false
  }
  return true
})

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  formData.value = CloneDeep(props.defaultData)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  if (formData.value.id) {
    return updateDepreciationApi(formData.value).then(() => {
      isDrawerOpen.value = false
      emit('refresh')
    })
  }
  return createDepreciationApi(props.moduleName, props.resource.id, {
    ...formData.value,
  }).then(() => {
    isDrawerOpen.value = false
    emit('refresh')
  })
}

function resetForm(data) {
  formData.value = { ...data }
}

function getDepreciationByDerivation(newValue, oldValue) {
  if (newValue !== oldValue) {
    getDepreciationByDerivationApi(props.moduleName, props.resource.id, newValue)
      .then((data) => {
        if (data.depreciationDerivation) {
          formData.value = data
        } else {
          formData.value = {
            depreciationDerivation: newValue,
            depreciationMethod: null,
          }
        }
        errorMessage.value = null
      })
      .catch((e) => {
        errorMessage.value = ((e.response || {}).data || {}).userMessage
        formData.value = {
          depreciationDerivation: newValue,
          depreciationMethod: null,
        }
      })
  }
}

watch(
  () => formData.value.depreciationDerivation,
  (nv, ov) => getDepreciationByDerivation(nv, ov),
  { immediate: true }
)
</script>
