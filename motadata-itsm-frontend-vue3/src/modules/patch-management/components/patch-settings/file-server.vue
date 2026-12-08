<template>
  <div class="flex flex-1 flex-col">
    <div class="tabs">
      <MAffix>
        <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
          <MTabPane key="configuration" :tab="tc('configuration')" />
          <MTabPane key="server_list" :tab="tc('server_list')" />
          <MTabPane
            key="file_server_credential_profile"
            :tab="tc('file_server_credential_profile')"
          />
          <MTabPane key="file_server_build" :tab="tc('file_server_build')" />
        </MTab>
      </MAffix>
    </div>
    <div class="flex flex-col flex-1">
      <FileServerConfiguration v-if="currentTab === 'configuration'" />
      <FileServerList v-if="currentTab === 'server_list'" searchable allow-bulk-action />
      <credentialProfileList
        v-if="currentTab === 'file_server_credential_profile'"
        selectable
        searchable
        allow-bulk-action
        :credential-type="constants.FILE_SERVER"
      />
      <FileServerBuildTab v-if="currentTab === 'file_server_build'" />
    </div>
    <div class="flex flex-col flex-1 mt-2">
      <MRow>
        <MCol :size="6">
          <div class="h3-div font-semibold text-primary mb-4">
            {{ tc('recommended_action') }}
          </div>
          <div
            class="bg-gradient rounded p-4 items-center border border-solid border-neutral-lighter"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center">
                <div class="medium-icon-button mr-2">
                  <MIcon name="shield-alt" class="text-primary" size="lg" />
                </div>
                <div>
                  <div class="font-medium text-primary mb-1">
                    {{ tc('patch_control') }}
                  </div>
                  <div class="text-neutral-darker">
                    {{ tc('patch_control_description') }}
                  </div>
                </div>
              </div>
              <MButton variant="transparent" :shadow="false" @click="navigateToPatchControl">
                <span class="text-primary">{{ tc('configure') }}</span>
                <MIcon name="arrow-right" class="ml-1 text-primary" />
              </MButton>
            </div>
          </div>
        </MCol>
      </MRow>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import FileServerList from './file-server-list.vue'
import credentialProfileList from '@modules/asset-management/components/discovery-component/credential-profile-list.vue'
import FileServerBuildTab from './file-server-build.vue'
import FileServerConfiguration from './file-server-config.vue'

defineOptions({ name: 'FileServer' })

const emit = defineEmits(['navigate'])
const { tc } = useI18n()
const constants = Constants
const currentTab = ref('configuration')

function navigateToPatchControl() {
  emit('navigate', 'patch_control')
}
</script>
