<template>
  <div class="w-full flex-1 min-h-full flex flex-col px-0">
    <div class="flex flex-col p-4 bg-gradient bordered border-neutral-light rounded">
      <div class="flex items-center gap-2 mb-2">
        <MIcon name="book-open" size="lg" />
        <span class="text-base font-semibold">
          {{ tc('configure_suse_subscription') }}
        </span>
      </div>
      <ol
        class="text-regular ml-6 mb-0 list-decimal"
        style="color: var(--neutral-regular); line-height: 2"
      >
        <li>
          {{ t('sign_in_to_suse_customer_center_at') }}
          <a
            href="https://scc.suse.com/subscriptions"
            target="_blank"
            class="hover:underline"
          >
            https://scc.suse.com/subscriptions
          </a>
        </li>
        <li>{{ t('select_your_active_suse_subscription') }}</li>
        <li>{{ t('copy_the_registration_code_from_your_subscription_details') }}</li>
        <li>{{ t('paste_the_registration_code_under_the_actions_column') }}</li>
      </ol>
    </div>
    <div class="tabs mb-2 mt-6">
      <MAffix>
        <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
          <MTabPane key="suse_configuration" :tab="tc('configuration')" />
          <MTabPane key="available_repositories" :tab="tc('available_repositories')" />
        </MTab>
      </MAffix>
    </div>
    <SuseConfiguration v-if="currentTab === 'suse_configuration'" />
    <AvailableRepositories v-if="currentTab === 'available_repositories'" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SuseConfiguration from '../components/patch-settings/suse-enterprise-linux/suse-configuration.vue'
import AvailableRepositories from '../components/patch-settings/suse-enterprise-linux/available-repositories.vue'

defineOptions({ name: 'SuseEnterpriseLinux' })

const { t, tc } = useI18n()

const currentTab = ref('suse_configuration')
</script>
