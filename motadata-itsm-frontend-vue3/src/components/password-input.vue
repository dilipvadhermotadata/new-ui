<template>
  <MPopover
    v-model:open="isPolicyPopoverVisible"
    :placement="policyPopoverPosition"
    overlay-class-name="password-policy-popover"
    trigger="manual"
  >
    <template #trigger>
      <FlotoFormItem
        ref="passwordFormItem"
        :validation-label="validationLabel"
        :model-value="innerValue"
        v-bind="attrs"
      >
        <MInput
          ref="inputRef"
          v-model="innerValue"
          :read-only="isReadOnly"
          :type="type"
          v-bind="attrs"
          @paste="onPaste"
          @copy="onCopy"
          @focus="handleInputFocus"
          @blur="handleInputBlur"
        >
          <template v-for="(_, name) in $slots" #[name]="nestedSlot" :key="name">
            <slot :name="name" v-bind="nestedSlot" />
          </template>
          <template #suffix>
            <MTooltip v-if="isCapsLock">
              <template #trigger>
                <MIcon name="exclamation-triangle" class="text-secondary-orange mx-1" />
              </template>
              {{ 'Caps Lock' }}
            </MTooltip>
            <MIcon
              v-if="!alwaysVisible && !disableShowPassword"
              :name="`${type === 'password' ? 'eye' : 'eye-slash'}`"
              size="lg"
              class="cursor-pointer text-neutral-light"
              @click="toggleType"
            />
          </template>
        </MInput>
      </FlotoFormItem>
    </template>
    <template #content>
      <div
        v-if="passwordPolicy && Object.keys(passwordPolicy).length > 0"
        class="password-policy-content"
      >
        <ul class="policy-rules-list">
          <li v-for="policy in Object.keys(passwordPolicy)" :key="policy">
            <MIcon
              :name="invalidPolicies.indexOf(policy) >= 0 ? 'times' : 'check'"
              :class="{
                '!text-secondary-red': invalidPolicies.indexOf(policy) >= 0,
                '!text-secondary-green': invalidPolicies.indexOf(policy) === -1,
              }"
              class="!mr-2"
              size="lg"
            />
            <span>
              {{ getPolicyText(policy) }}
            </span>
          </li>
        </ul>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount, useAttrs, useSlots } from 'vue'
import Pick from 'lodash/pick'
import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'
import { getPasswordPolicyApi } from '@modules/organization/password-policy-api'
import { validatePasswordWithPolicies } from '@src/validations'
import { useI18n } from '@/composables/useI18n'

// Constants
const policyTextMap = {
  minLength: 'min_length',
  minUpperCaseLength: 'min_upper_case_length',
  minLowerCaseLength: 'min_lower_case_length',
  minNumericCharacterLength: 'min_numeric_character_length',
  minSpecialCharacterLength: 'min_special_character_length',
}

const availablePolicies = [
  'minLength',
  'minUpperCaseLength',
  'minLowerCaseLength',
  'minNumericCharacterLength',
  'minSpecialCharacterLength',
]

defineOptions({
  name: 'PasswordInput',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: { type: String, default: undefined },
  usePolicy: { type: Boolean, default: false },
  policyPopoverPosition: { type: String, default: 'left' },
  validationLabel: { type: String, default: 'password' },
  enabledEncryption: { type: Boolean, default: true },
  alwaysVisible: { type: Boolean, default: false },
  allowPaste: { type: Boolean, default: true },
  disableShowPassword: { type: Boolean, default: false },
  autofocus: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t, tc } = useI18n()
const $attrs = useAttrs()
const $slots = useSlots()

// Reactive data
const type = ref(props.alwaysVisible ? 'text' : 'password')
const passwordPolicy = ref(null)
const isFocused = ref(false)
const isReadOnly = ref(true)
const isCapsLock = ref(false)
const isPolicyPopoverVisible = ref(false)

// Refs
const passwordFormItem = ref(null)
const inputRef = ref(null)

const focus = () => {
  nextTick().then(() => {
    inputRef.value.focus()
  })
}

defineExpose({ focus })

// Computed properties
const attrs = computed(() => {
  if (props.usePolicy && passwordPolicy.value) {
    const { ...attributes } = $attrs
    attributes.rules = {
      required: true,
      password: [passwordPolicy.value],
    }
    return attributes
  }
  return $attrs
})

const shouldShowPolicyPopover = computed(() => {
  const shouldOpen = props.usePolicy && isFocused.value && passwordPolicy.value !== null

  return shouldOpen
})

const innerValue = computed({
  get() {
    // decrypt value
    const value = props.enabledEncryption
      ? getDecryptedPassword(props.modelValue)
      : props.modelValue
    return value
  },
  set(v) {
    const value = props.enabledEncryption ? getEncryptedPassword(v) : v
    emit('update:modelValue', value)
  },
})

const invalidPolicies = computed(() => {
  const value = innerValue.value || ''
  const policies = passwordPolicy.value || {}

  if (!props.usePolicy || Object.keys(policies).length === 0) {
    return []
  }

  const result = validatePasswordWithPolicies(value, {
    policies,
    getInvalidPolicies: true,
  })
  return result
})

// Methods
let keyupHandler = null

const onPaste = (e) => {
  if (!props.allowPaste) {
    e.preventDefault()
  }
}

const onCopy = (e) => {
  e.preventDefault()
}

const bindEvents = () => {
  document.addEventListener('keyup', keyupHandler)
}

const unbindEvents = () => {
  document.removeEventListener('keyup', keyupHandler)
}

const handleInputFocus = () => {
  isFocused.value = true
  isReadOnly.value = false
}

const handleInputBlur = () => {
  // Add a small delay to prevent popover from closing too quickly when user clicks on popover
  setTimeout(() => {
    // Only close if the popover is not being hovered
    if (
      !isPolicyPopoverVisible.value ||
      !document.querySelector('.password-policy-popover:hover')
    ) {
      isFocused.value = false
    }
  }, 200)
}

const getPolicyText = (policy) => {
  const args = { length: passwordPolicy.value[policy] }
  const translationKey = `passwordPolicy.${policyTextMap[policy]}`
  const translatedText = t(translationKey, args)

  // Fallback to English if translation is missing
  const fallbacks = {
    minLength: `Minimum ${args.length} characters`,
    minUpperCaseLength: `At least ${args.length} uppercase letter(s)`,
    minLowerCaseLength: `At least ${args.length} lowercase letter(s)`,
    minNumericCharacterLength: `At least ${args.length} number(s)`,
    minSpecialCharacterLength: `At least ${args.length} special character(s)`,
  }

  return translatedText || fallbacks[policy] || `${policy}: ${args.length}`
}

const getPolicy = async () => {
  if (props.usePolicy) {
    try {
      const data = await getPasswordPolicyApi()
      let policyData = {}
      Object.keys(Pick(data, availablePolicies)).forEach((policy) => {
        if (data[policy]) {
          policyData[policy] = data[policy]
        }
      })

      passwordPolicy.value = Object.keys(policyData).length ? policyData : null
    } catch (error) {
      passwordPolicy.value = null
    }
  } else {
    passwordPolicy.value = null
  }
}

const toggleType = () => {
  if (props.disableShowPassword) {
    type.value = 'password'
  } else {
    type.value = type.value === 'text' ? 'password' : 'text'
  }
}

// Initialize keyup handler
keyupHandler = (event) => {
  try {
    if (!event || typeof event !== 'object') {
      return
    }

    if (event.key === 'CapsLock' && isCapsLock.value) {
      isCapsLock.value = false
      return
    }

    // Safely check if getModifierState method exists before calling it
    if (event.getModifierState && typeof event.getModifierState === 'function') {
      try {
        isCapsLock.value = event.getModifierState('CapsLock')
      } catch (error) {
        isCapsLock.value = false
      }
    } else {
      isCapsLock.value = false
    }
  } catch (error) {
    isCapsLock.value = false
  }
}

// Watchers
watch(() => props.usePolicy, getPolicy, { immediate: true })

// Watch for password policy changes to trigger validation
watch(
  passwordPolicy,
  (newPolicy) => {
    // The computedRules will automatically update when passwordPolicy changes
    // This will trigger re-validation in VeeValidate
  },
  { deep: true }
)

// Watch for changes in shouldShowPolicyPopover and update the visible state
watch(
  shouldShowPolicyPopover,
  (newValue) => {
    isPolicyPopoverVisible.value = newValue
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  bindEvents()
  if (props.autofocus) focus()
})

onBeforeUnmount(() => {
  unbindEvents()
})
</script>

<style lang="less" scoped>
.password-policy-content {
  max-width: 400px;
  padding: 0px !important;
}
.policy-rules-list {
  padding: 0 !important;
  margin: 0 !important;

  li {
    list-style: none;
    padding: 4px 0 !important;
    display: flex;
    align-items: center;
    font-size: 12px;

    span {
      margin-left: 4px;
    }
  }
}
</style>

<style>
.password-policy-popover {
  z-index: 1050 !important;
}

.password-policy-popover .ant-popover-content {
  padding: 0px !important;
}

.password-policy-popover .ant-popover-inner {
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 4px !important;
}
</style>
