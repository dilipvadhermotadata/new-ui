<template>
  <div>
    <FlotoForm
      v-if="editing"
      ref="formRef"
      layout="vertical"
      :show-notification="false"
      @submit="handleSave"
    >
      <MRow
        class="border-b border-t-0 border-l-0 border-r-0 border-solid border-neutral-lighter p-1 pt-2 items-start"
      >
        <template v-if="moduleName === Constants.ASSET">
          <MCol :size="4" class="pr-2">
            <FlotoFormItem
              id="asset-type-picker"
              :validation-label="tc('asset')"
              :rules="assetStatusValidation"
              v-model="formData.assetStatusId"
            >
              <FlotoStatusPicker
                v-model="formData.assetStatusId"
                as-input
                :module-name="Constants.ASSET"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="4" class="pr-2">
            <FlotoFormItem
              id="ci-type-picker"
              :validation-label="tc('ci')"
              :rules="ciStatusValidation"
              v-model="formData.ciStatusId"
            >
              <FlotoStatusPicker
                v-model="formData.ciStatusId"
                as-input
                :module-name="Constants.CMDB"
              />
            </FlotoFormItem>
          </MCol>
        </template>
        <template v-else>
          <MCol :size="4" class="pr-2">
            <FlotoFormItem
              id="ci-type-picker"
              :validation-label="tc('ci')"
              :rules="ciStatusValidation"
              v-model="formData.ciStatusId"
            >
              <FlotoStatusPicker
                v-model="formData.ciStatusId"
                as-input
                :module-name="Constants.CMDB"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="4" class="pr-2">
            <FlotoFormItem
              id="asset-type-picker"
              :validation-label="tc('asset')"
              :rules="assetStatusValidation"
              v-model="formData.assetStatusId"
            >
              <FlotoStatusPicker
                v-model="formData.assetStatusId"
                as-input
                :module-name="Constants.ASSET"
              />
            </FlotoFormItem>
          </MCol>
        </template>
        <MCol :size="4" class="!flex items-center pt-2">
          <MIcon
            name="check"
            class="mr-2 cursor-pointer text-secondary-green md-text-base"
            @click="triggerSubmit"
          />
          <MIcon
            name="times"
            class="mr-2 cursor-pointer text-secondary-red md-text-base"
            @click="handleCancel"
          />
        </MCol>
      </MRow>
      <template #submit><span /></template>
    </FlotoForm>
    <template v-else>
      <MRow
        class="border-b border-t-0 border-l-0 border-r-0 border-solid border-neutral-lighter p-1"
      >
        <template v-if="moduleName === Constants.ASSET">
          <MCol :size="4">
            <FlotoStatusPicker
              v-model="item.assetStatusId"
              placeholder="---"
              disabled
              :module-name="Constants.ASSET"
            />
          </MCol>
          <MCol :size="4">
            <FlotoStatusPicker
              v-model="item.ciStatusId"
              placeholder="---"
              disabled
              :module-name="Constants.CMDB"
            />
          </MCol>
        </template>
        <template v-else>
          <MCol :size="4">
            <FlotoStatusPicker
              v-model="item.ciStatusId"
              placeholder="---"
              disabled
              :module-name="Constants.CMDB"
            />
          </MCol>
          <MCol :size="4">
            <FlotoStatusPicker
              v-model="item.assetStatusId"
              placeholder="---"
              disabled
              :module-name="Constants.ASSET"
            />
          </MCol>
        </template>
        <MCol :size="4" class="!flex">
          <MTooltip v-if="!editing">
            <template #trigger>
              <MButton
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
                @click="handleEdit"
              >
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ tc('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="!editing && item.canDelete"
            class="mx-2"
            only-icon
            :message="
              t('confirm_delete_item', {
                item: t('status_mapping'),
              })
            "
            @confirm="handleRemove"
          />
        </MCol>
      </MRow>
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
defineOptions({
  name: 'StatusMappingRow',
})

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  add: { type: Function, default: undefined },
  update: { type: Function, default: undefined },
  submitFn: { type: Function, required: true, default: (e) => e },
  deleteFn: { type: Function, required: true, default: (e) => e },
  remove: { type: Function, default: undefined },
  validate: { type: Function, default: undefined },
  type: { type: String, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const editing = ref(!props.item.id)
const formData = ref({ ...props.item })
const formRef = ref(null)

function triggerSubmit() {
  formRef.value?.submit()
}

const assetStatusValidation = computed(() => {
  const rules = {
    required: true,
    nonzero: true,
  }
  if (formData.value.ciStatusId) {
    rules.required = false
    rules.nonzero = false
  }
  return rules
})

const ciStatusValidation = computed(() => {
  const rules = {
    required: true,
    nonzero: true,
  }
  if (formData.value.assetStatusId) {
    rules.required = false
    rules.nonzero = false
  }
  return rules
})

function handleSave() {
  props.submitFn(formData.value).then(() => {
    props.update(formData.value)
    editing.value = false
  })
}

function handleEdit() {
  editing.value = true
  formData.value = { ...props.item }
}

function handleCancel() {
  if (!props.item.id) {
    props.remove()
  }
  editing.value = false
}

function handleRemove() {
  props.deleteFn(props.item).then(() => {
    props.remove()
  })
}
</script>
