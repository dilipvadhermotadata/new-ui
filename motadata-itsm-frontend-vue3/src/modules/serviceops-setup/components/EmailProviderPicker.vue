<template>
  <div class="flex flex-1 flex-wrap cursor-pointer gap-4">
    <div
      v-for="option in providerOptions"
      :key="option.key"
      :class="{
        active: selectedKey === option.key,
        'email-provider-item': true,
        'opacity-50 cursor-not-allowed': disabled,
      }"
      class="rounded border border-solid border-neutral-light bg-gradient p-1 flex items-center gap-2"
      @click="!disabled && handleSelect(option.key)"
    >
      <img
        loading="lazy"
        v-if="option.image"
        class="provider-logo"
        :src="option.image"
        height="22"
        width="22"
        alt="Microsoft"
      />
      <MIcon v-else :name="option.icon" size="lg" class="text-primary" />
      <span>{{ option.text }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
defineOptions({
  name: 'EmailProviderPicker',
})
const { t, te } = useI18n()
const props = defineProps({
  modelValue: { type: String, default: 'outlook' },
  connectType: { type: String, default: 'graph' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'update:connectType', 'change'])

const SELECTION_BY_KEY = {
  microsoft365: { emailProvider: 'outlook', mapiConnectType: 'graph' },
  ews: { emailProvider: 'outlook', mapiConnectType: 'ews' },
  other: { emailProvider: 'other', mapiConnectType: null },
}

const providerOptions = computed(() => [
  {
    key: 'microsoft365',
    text: t('sign_in_with_microsoft_365'),
    image: '/images/ms-symbollockup_mssymbol.png',
  },
  {
    key: 'ews',
    text: t('sign_in_with_exchange_web_services'),
    image: '/images/ms-symbollockup_mssymbol.png',
  },
  {
    key: 'other',
    text: t('other'),
    icon: 'envelope',
  },
])

const selectedKey = computed(() => {
  if (props.modelValue !== 'outlook') {
    return props.modelValue
  }
  return props.connectType === 'ews' ? 'ews' : 'microsoft365'
})

const handleSelect = (key) => {
  if (props.disabled) {
    return
  }
  const { emailProvider, mapiConnectType } = SELECTION_BY_KEY[key] || SELECTION_BY_KEY.other
  emit('update:modelValue', emailProvider)
  emit('update:connectType', mapiConnectType)
  emit('change', emailProvider, mapiConnectType)
}
</script>

<style lang="less" scoped>
.email-provider-item {
  &:hover,
  &.active {
    background-color: var(--outline-button-hover-bg);
    border-color: var(--primary);
  }
}

.provider-logo {
  display: block;
}
</style>
