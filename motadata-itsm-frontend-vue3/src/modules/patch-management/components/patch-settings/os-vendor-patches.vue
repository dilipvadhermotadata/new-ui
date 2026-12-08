<template>
  <FlotoContentLoader :loading="false">
    <div class="tabs">
      <MAffix>
        <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
          <MTabPane key="red_hat_patch_setting" :tab="tc('red_hat_patch_setting')" />
          <MTabPane key="suse_enterprise_linux" :tab="tc('suse_enterprise_linux')" />
        </MTab>
      </MAffix>
    </div>
    <div class="flex flex-col flex-1">
      <RedHatPatchSettings v-if="currentTab === 'red_hat_patch_setting'" class="mt-2" />
      <SuseEnterpriseLinux v-if="currentTab === 'suse_enterprise_linux'" />
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import RedHatPatchSettings from '../../views/red-hat-patch-settings.vue'
import SuseEnterpriseLinux from '../../views/suse-enterprise-linux.vue'

defineOptions({ name: 'OsVendorPatches' })

const { tc } = useI18n()

const currentTab = ref('red_hat_patch_setting')
</script>
