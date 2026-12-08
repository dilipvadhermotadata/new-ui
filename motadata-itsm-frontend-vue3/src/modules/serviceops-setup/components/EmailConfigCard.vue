<template>
  <div class="rounded border border-neutral-lighter p-6 bg-gradient">
    <div class="flex items-start justify-between mb-4">
      <div class="flex items-center gap-3">
        <div class="p-3 bg-success-lightest rounded-full">
          <MIcon name="check-circle" class="text-success" size="lg" />
        </div>
        <div>
          <h3 class="text-lg font-semibold text-neutral-darkest m-0 mb-1">
            {{ config.name || t('email_configuration') }}
          </h3>
          <p class="text-sm text-light m-0">
            <span class="font-medium">{{ t('email_provider') }}: &nbsp;</span>
            <span class="capitalize">{{ getProviderDisplayName(config.emailProvider) }}</span>
            <span v-if="connectTypeDisplayName"> ({{ connectTypeDisplayName }})</span>
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <EmailTestConnectionButton
          v-if="config.outgoingConfigId"
          mode="outgoing"
          :config-id="config.outgoingConfigId"
        />
        <FlotoDeleteBtn
          :message="t('confirm_delete_item', { item: t('email_config') })"
          @confirm="$emit('delete')"
        />
      </div>
    </div>

    <div class="mt-4">
      <!-- Basic Info -->
      <div class="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p class="text-xs text-light mb-1">{{ t('name') }}</p>
          <p class="text-sm font-medium text-neutral-darkest m-0">
            {{ config.name || '—' }}
          </p>
        </div>
        <div>
          <p class="text-xs text-light mb-1">{{ t('email') }}</p>
          <p class="text-sm font-medium text-neutral-darkest m-0">
            {{ config.email || '—' }}
          </p>
        </div>
      </div>

      <!-- Outgoing and Incoming configuration for "other" provider -->
      <div v-if="config.emailProvider === 'other'" class="space-y-4 mb-4">
        <div>
          <div v-if="config.outgoing" class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-xs text-light mb-1">{{ t('protocol') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0 uppercase">
                {{ config.outgoing.protocol || '—' }}
              </p>
            </div>
            <div>
              <p class="text-xs text-light mb-1">{{ t('server') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0">
                {{ config.outgoing.server || '—' }}
              </p>
            </div>
            <div>
              <p class="text-xs text-light mb-1">{{ t('port') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0">
                {{ config.outgoing.port || '—' }}
              </p>
            </div>
            <div>
              <p class="text-xs text-light mb-1">{{ t('sender_name') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0">
                {{ config.outgoing.senderName || '—' }}
              </p>
            </div>
            <div>
              <p class="text-xs text-light mb-1">{{ t('reply_to_email') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0">
                {{ config.outgoing.replyToEmail || '—' }}
              </p>
            </div>
          </div>
        </div>

        <!-- <div>
          <p class="text-xs text-light font-semibold mb-2 uppercase">{{ t('incoming') }}</p>
          <div v-if="config.incoming" class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-xs text-light mb-1">{{ t('protocol') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0 uppercase">{{ config.incoming.protocol || '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-light mb-1">{{ t('server') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0">{{ config.incoming.server || '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-light mb-1">{{ t('port') }}</p>
              <p class="text-sm font-medium text-neutral-darkest m-0">{{ config.incoming.port || '—' }}</p>
            </div>
          </div>
          <p v-else class="text-sm text-light m-0">{{ t('not_configured') }}</p>
        </div> -->
      </div>

      <!-- Outlook Provider - Only Outgoing -->
      <div
        v-else-if="config.emailProvider === 'outlook' && config.outgoing"
        class="grid grid-cols-2 gap-4 mb-4"
      >
        <div>
          <p class="text-xs text-light mb-1">{{ t('protocol') }}</p>
          <p class="text-sm font-medium text-neutral-darkest m-0 uppercase">
            {{ config.outgoing.protocol || '—' }}
          </p>
        </div>
        <div>
          <p class="text-xs text-light mb-1">{{ t('server') }}</p>
          <p class="text-sm font-medium text-neutral-darkest m-0">
            {{ config.outgoing.server || '—' }}
          </p>
        </div>
        <div>
          <p class="text-xs text-light mb-1">{{ t('reply_to_email') }}</p>
          <p class="text-sm font-medium text-neutral-darkest m-0">
            {{ config.outgoing.replyToEmail || '—' }}
          </p>
        </div>
      </div>

      <!-- Common Fields for "other" provider -->
      <div v-if="config.emailProvider === 'other'" class="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p class="text-xs text-light mb-1">{{ t('security_type') }}</p>
          <p class="text-sm font-medium text-neutral-darkest m-0 uppercase">
            {{ config.securityType || '—' }}
          </p>
        </div>
        <div>
          <p class="text-xs text-light mb-1">{{ t('authentication_type') }}</p>
          <p class="text-sm font-medium text-neutral-darkest m-0 capitalize">
            {{ config.emailAuthType || '—' }}
          </p>
        </div>
      </div>

      <!-- Status -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <p class="text-xs text-light mb-1">{{ t('status') }}</p>
          <p class="text-sm font-medium text-success m-0 flex items-center gap-2">
            <MIcon name="check-circle" class="mr-1" />
            {{ t('configured') }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import EmailTestConnectionButton from './EmailTestConnectionButton.vue'

defineOptions({
  name: 'EmailConfigCard',
})

const props = defineProps({
  config: {
    type: Object,
    required: true,
    default: () => ({}),
  },
})

defineEmits(['delete'])

const { t } = useI18n()

// Helper: Get provider display name
const getProviderDisplayName = (provider) => {
  const names = {
    outlook: t('microsoft_outlook'),
    other: t('other'),
  }
  return names[provider] || provider
}

const connectTypeDisplayName = computed(() => {
  if (props.config.emailProvider !== 'outlook') {
    return ''
  }
  return props.config.mapiConnectType === 'ews'
    ? t('exchange_web_services')
    : t('microsoft_graph_api')
})
</script>

<style scoped>
/* Styles are handled by Tailwind utility classes */
</style>
