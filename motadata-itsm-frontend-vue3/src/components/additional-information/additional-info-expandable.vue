<template>
  <FlotoExpandableView
    v-if="formFields.length > 0"
    ref="expandableRef"
    :default-expanded="defaultExpanded"
  >
    <template v-slot:trigger="{ toggle, expanded }">
      <MDivider orientation="end">
        <FlotoAnchorLink
          :aria-label="t(expanded ? 'less_details' : 'more_details')"
          class="md-text-sm"
          @click="toggle"
        >
          {{ t(expanded ? 'less_details' : 'more_details') }}
          <MIcon :name="`chevron-${expanded ? 'up' : 'down'}`" />
        </FlotoAnchorLink>
      </MDivider>
    </template>
    <slot>
      <MRow :gutter="16">
        <MCol
          :class="{
            'bg-neutral-lightest': giveExternalUpdateOptoin,
            'py-2 px-6': giveExternalUpdateOptoin,
            rounded: giveExternalUpdateOptoin,
            'min-w-0': true,
          }"
        >
          <MRow>
            <MCol
              v-if="giveExternalUpdateOptoin"
              :size="12"
              style="justify-content: flex-end"
              class="flex"
            >
              <MButton
                :disabled="disabled"
                variant="neutral-light"
                class="!mx-1"
                :shadow="false"
                shape="circle"
                @click="handleEditCustomField"
              >
                <MIcon name="pencil" />
              </MButton>
            </MCol>
            <MCol :size="colSize">
              <AdditionalInfo
                ref="additionalInfoRef"
                :disabled="additionalInfoDisabled"
                :is-approval="isApproval"
                :is-form-rules-available="isFormRulesAvailable"
                v-bind="attrs"
                :module-name="moduleName"
              />
              <!-- AdditionalInfo renders no actions of its own; drive its form
                   through the exposed submit() so validation still runs. -->
              <MButton
                v-if="!additionalInfoDisabled"
                :loading="additionalInfoRef?.updating"
                @click="additionalInfoRef?.submit()"
              >
                {{ t('update') }}
              </MButton>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </slot>
  </FlotoExpandableView>
</template>

<script setup>
import { ref, computed, onBeforeUnmount, useAttrs } from 'vue'
import Bus from '@/utils/emitter'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import AdditionalInfo from './additional-info.vue'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useFormStore } from '@/state/form'
import { useAuthComputed } from '@/state/auth/helpers'

const { t } = useI18n()
const formStore = useFormStore()

// Define props
const props = defineProps({
  disabled: { type: Boolean, default: false },
  defaultExpanded: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  colSize: { type: Number, default: 8 },
  isFormRulesAvailable: { type: Boolean, default: false },
})

// Define emits
const emit = defineEmits(['edit-additional-info'])

// Reactive state
const expandableRef = ref(null)
const additionalInfoRef = ref(null)
const showMoreDetails = ref(false)

// Get auth computed properties
const { isPortalLogin, user } = useAuthComputed()

// Inherit attributes
const attrs = useAttrs()

// Computed properties
const formFields = computed(() => {
  const fields = formStore.getFields(props.moduleName)

  if (!fields) {
    throw new Error(`given module ${props.moduleName} is not found in store`)
  }

  if ([constants.REQUEST, constants.PROJECT, constants.TASK].includes(props.moduleName)) {
    if (isPortalLogin.value) {
      const portalFields = formStore
        .getFields(props.moduleName, {
          exclude: ['system', 'api'],
        })
        .filter((f) => f.useOnPortal)

      if (props.isApproval) {
        return portalFields
      }
      return getFieldByRequesterAccess(portalFields, user.value)
    }
    return formStore.getFields(props.moduleName, {
      exclude: ['system', 'api'],
    })
  }

  if (props.moduleName === constants.PURCHASE) {
    return formStore
      .getFields(props.moduleName)
      .filter((f) => !f.attributes.costField || f.attributes.costField === 'false')
  }

  return formStore.getFields(props.moduleName)
})

const additionalInfoDisabled = computed(() => {
  if (props.moduleName !== constants.REQUEST) {
    return props.disabled
  }
  if (props.disabled) {
    return props.disabled
  }
  return props.isFormRulesAvailable
})

const giveExternalUpdateOptoin = computed(() => {
  return !props.disabled && props.isFormRulesAvailable
})

// Methods
const collapse = () => {
  if (expandableRef.value) {
    expandableRef.value.collapse()
  }
}

const handleEditCustomField = () => {
  if (!props.disabled) {
    emit('edit-additional-info')
  }
}

// Event handlers
const collapseHandler = () => {
  collapse()
}

Bus.on('app:collapse:additional:info', collapseHandler)

onBeforeUnmount(() => {
  Bus.off('app:collapse:additional:info', collapseHandler)
})
</script>
