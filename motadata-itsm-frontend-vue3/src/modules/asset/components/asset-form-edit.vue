<template>
  <FlotoDrawerForm :open="open" width="65%" @cancel="emit('cancel')" @submit="handleSubmit">
    <template #header>
      <slot name="title"> {{ t('edit') }}: {{ resource.name }} </slot>
    </template>
    <FlotoContentLoader v-if="!formConsumerLoaded" :loading="true" style="position: absolute" />
    <AssetForm
      v-if="showForm"
      ref="assetFormRef"
      :model-value="formData"
      :module-name="Constants.ASSET"
      :apply-form-rules="true"
      :processing="processing"
      :with-submit="true"
      :asset-model="assetModel"
      @change="handleChange"
      @submit="handleFormSubmit"
      @data-fetching="(event) => (dataFetching = event)"
    />

    <template #actions="{ hide, submit }">
      <MButton
        variant="primary"
        class="mr-2"
        :loading="processing"
        :disabled="dataFetching"
        @click="submit"
      >
        {{ t('update') }}
      </MButton>
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { inject } from 'vue'
import AssetForm from '@modules/asset/components/asset-form.vue'
import { getChangedProperties } from '@utils/object-difference'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'

defineOptions({
  name: 'AssetFormEdit',
  inheritAttrs: false,
})

const props = defineProps({
  open: { type: Boolean, default: false },
  submitFn: { type: Function, required: true },
  unTouchedResource: {
    type: Object,
    default: undefined,
  },
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
  moduleName: {
    type: String,
    default: Constants.ASSET,
  },
  assetModel: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['cancel'])

const { t } = useI18n()

// Inject form contexts
const formRulesContext = inject('formRulesContext', {
  isFormRuleQualified: () => {},
})

const formScriptContext = inject('formScriptContext', {
  form: null,
})

// Template refs
const assetFormRef = ref(null)

// Reactive state
const width = ref(window.innerWidth - 300)
const formData = ref({ ...props.resource })
const processing = ref(false)
const formConsumerLoaded = ref(false)
const showForm = ref(false)
const dataFetching = ref(true)

// Methods
const handleChange = (data) => {
  formData.value = {
    ...formData.value,
    ...data,
  }
}

const handleFormSubmit = (submittedData, fieldRulesState) => {
  processing.value = true
  const updatedData = submittedData || formData.value
  const updatedDataDiff = props.unTouchedResource
    ? getChangedProperties(props.unTouchedResource, updatedData)
    : updatedData
  props.submitFn(updatedDataDiff).finally(() => {
    processing.value = false
  })
}

const handleSubmit = () => {
  if (assetFormRef.value && assetFormRef.value.submit) {
    assetFormRef.value.submit()
  }
}

// Lifecycle
onMounted(() => {
  if (props.open) {
    setTimeout(() => {
      showForm.value = true
      formConsumerLoaded.value = true
    }, 300)
  }
})
</script>
