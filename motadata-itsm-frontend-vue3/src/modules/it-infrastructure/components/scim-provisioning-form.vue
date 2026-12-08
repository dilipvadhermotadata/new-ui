<template>
  <MRow class="scim-provisioning-form" :gutter="0">
    <MCol :size="12">
      <FlotoFormItem
        id="name-input"
        v-model="formData.name"
        :label="tc('name')"
        :placeholder="tc('name')"
        rules="required"
      />
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :label="tc('description')"
        :placeholder="tc('description')"
        type="textarea"
        :rows="3"
      />
    </MCol>
    <MCol :size="12" class="mb-3">
      <label class="label">
        {{ tc('scim_endpoint') }}
      </label>
      <MInput
        id="scim-endpoint"
        class="mt-1 input-disabled-container"
        :model-value="scimEndpoint"
        disabled
      >
        <template v-slot:addonAfter>
          <MTooltip>
            <template v-slot:trigger>
              <span
                role="button"
                tabindex="0"
                class="cursor-pointer"
                @keydown.enter="copyText(scimEndpoint)"
                @mouseleave="copiedText = false"
                @click="copyText(scimEndpoint)"
              >
                <MIcon name="copy" class="action-menu-icon current-color" />
              </span>
            </template>
            {{ copiedText ? tc('copied') : tc('click_to_copy') }}
          </MTooltip>
        </template>
      </MInput>
    </MCol>
    <MCol v-if="formData.id" :size="12" class="mb-3 input-disabled-container">
      <label class="label">
        {{ tc('bearer_token') }}
      </label>
      <MInput
        id="bearer-token-input"
        class="mt-1"
        :model-value="getDecryptedPassword(formData.bearerToken)"
        disabled
      >
        <template v-slot:addonAfter>
          <MTooltip>
            <template v-slot:trigger>
              <span
                role="button"
                tabindex="0"
                class="cursor-pointer"
                @keydown.enter="copyText(getDecryptedPassword(formData.bearerToken))"
                @mouseleave="copiedText = false"
                @click="copyText(getDecryptedPassword(formData.bearerToken))"
              >
                <MIcon name="copy" class="action-menu-icon current-color" />
              </span>
            </template>
            {{ copiedText ? tc('copied') : tc('click_to_copy') }}
          </MTooltip>
        </template>
      </MInput>
    </MCol>

    <MCol class="mt-4" :size="12">
      <p class="text-base font-semibold text-neutral mb-1">
        {{ t('provisioning_type') }}
      </p>
    </MCol>

    <MCol
      v-for="provisioningType in provisioningTypes"
      :key="provisioningType.key"
      class="mt-1"
      :size="12"
    >
      <MCollapse
        :active-key="
          (formData[provisioningType.text] || {}).canManage ? provisioningType.key : null
        "
        class="collapse-menu"
        @change="
          (key) => {
            if (formData[provisioningType.text]) formData[provisioningType.text].canManage = !!key
          }
        "
      >
        <MCollapsePanel :key="provisioningType.key">
          <template v-slot:header>
            <h6 class="mb-0 flex items-center">
              <MIcon :name="provisioningType.icon" class="mr-2" />
              {{ tc(provisioningType.text) }}
              <small class="ml-auto mr-6">
                <span @click.stop>
                  <MSwitch
                    key="userProvisioning"
                    :checked="(formData[provisioningType.text] || {}).canManage"
                    size="small"
                    @change="
                      (val) => {
                        if (formData[provisioningType.text])
                          formData[provisioningType.text].canManage = val
                      }
                    "
                  />
                </span>
              </small>
            </h6>
          </template>
          <div class="flex flex-col" style="row-gap: 10px">
            <MCheckbox
              :checked="formData[provisioningType.text].canCreate"
              @change="(val) => (formData[provisioningType.text].canCreate = val)"
              class="mx-2"
            >
              {{ tc('create') }}
            </MCheckbox>
            <MCheckbox
              :checked="formData[provisioningType.text].canUpdate"
              @change="(val) => (formData[provisioningType.text].canUpdate = val)"
              class="mx-2"
            >
              {{ tc('update') }}
            </MCheckbox>
            <MCheckbox
              :checked="formData[provisioningType.text].canDelete"
              @change="(val) => (formData[provisioningType.text].canDelete = val)"
              class="mx-2"
            >
              {{ tc(provisioningType.text === 'user' ? 'archive' : 'delete') }}
            </MCheckbox>
          </div>

          <div
            class="flex flex-col flex-1 border border-solid rounded border-neutral-lighter my-2 !px-3"
          >
            <MCol class="mt-2" :size="12">
              <p class="text-sm font-semibold text-neutral mb-1">
                {{ t('value_field', { value: tc(provisioningType.text) }) }}
              </p>
            </MCol>

            <MCol class="mt-1" :size="12">
              <ScimMappingItems
                :model-value="mapping[provisioningType.text]"
                :mapping-options="mappingOptions[provisioningType.text]"
                :can-add="provisioningType.canAdd"
                :provisioning-type="provisioningType.text"
                :scim-attribute-prefix="SCIM_CUSTOM_ATTRIBUTE_PREFIX"
                @update:model-value="(value) => handleMappingChange(value, provisioningType.text)"
              />
            </MCol>
          </div>
        </MCollapsePanel>
      </MCollapse>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { getDecryptedPassword } from '@utils/password'
import ScimMappingItems from './scim-mapping-items.vue'

defineOptions({ name: 'ScimProvisioningForm' })

const { t, tc } = useI18n()
const { tenantPrefrences } = usePreferenceComputed()
const { userFields } = useFormComputed()

const SCIM_CUSTOM_ATTRIBUTE_PREFIX = 'urn:ietf:params:scim:schemas:extension:motadata:2.0:User:'

const provisioningTypes = [
  {
    text: 'user',
    icon: 'user',
    key: 'userProvisioning',
    canAdd: true,
  },
  {
    text: 'group',
    icon: 'users',
    key: 'groupProvisioning',
    canAdd: false,
  },
]

const props = defineProps({
  formData: {
    type: Object,
    required: true,
  },
  resetForm: {
    type: Function,
    default: () => {},
  },
  supportedData: {
    type: Object,
    default: () => {
      return {
        userMappingOptions: [],
        groupMappingOptions: [],
      }
    },
  },
})

const copiedText = ref(false)

const customInputFields = computed(() => {
  return (userFields({ exclude: ['system'] }) || [])
    .filter((field) => {
      return field.inputType === 'text'
    })
    .map((field) => {
      return {
        ...field,
        text: field.title,
        key: field.paramName || field.id,
      }
    })
})

const mappingOptions = computed(() => {
  return {
    user: [
      ...customInputFields.value,
      ...(props.supportedData.userMappingOptions || []).map((field) => {
        return {
          ...field,
          disabled: true,
        }
      }),
    ].map((field) => {
      const isMatched = (props.formData.userAttributes || []).some(
        (opt) =>
          opt.key === field.key ||
          opt.key === field.id ||
          Number(opt.key) === Number(field.id) ||
          Number(opt.key) === Number(field.key)
      )
      return {
        ...field,
        disabled: isMatched,
      }
    }),
    group: (props.supportedData.groupMappingOptions || []).map((field) => {
      return {
        ...field,
        disabled: true,
      }
    }),
  }
})

const scimEndpoint = computed(() => {
  return `${tenantPrefrences.value.baseUrl.value}/api/scim/v2/`
})

const mapping = computed(() => {
  return {
    user: props.formData.userAttributes || [],
    group: props.formData.groupAttributes || [],
  }
})

// created() logic — runs at setup time (before mount)
if (!props.formData.id) {
  const { userAttributes = {}, groupAttributes = {} } = props.supportedData

  props.resetForm({
    ...props.formData,
    userAttributes: userAttributes || [],
    groupAttributes: groupAttributes || [],
  })
}

function handleMappingChange(mappingItems, provisioningType) {
  props.resetForm({
    ...props.formData,
    [`${provisioningType}Attributes`]: mappingItems,
  })
}

function copyText(text) {
  copyToClipboard(text)
  copiedText.value = true
}
</script>

<style lang="less">
.scim-provisioning-form {
  .label {
    color: var(--neutral-regular);
  }

  .@{ant-prefix}-input-group-addon {
    border-top-right-radius: 8px;
    border-bottom-right-radius: 8px;
  }
}
</style>
