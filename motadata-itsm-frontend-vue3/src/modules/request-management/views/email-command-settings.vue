<template>
  <AdminPage>
    <MRow class="px-4 flex-1 mb-4 email-command-setting">
      <MCol :size="12">
        <MRow>
          <MCol :size="6">
            <FlotoForm :submit-text="t('update')" :loading="processing" @submit="handleSubmit">
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem
                    id="email-command-input"
                    v-model="data.emailCommand"
                    :label="tc('email_command')"
                    :placeholder="tc('email_command')"
                    rules="required"
                  />
                </MCol>
              </MRow>
              <MDivider />
              {{ tc('preview') }}
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem id="to-input" v-model="to" :label="tc('to')" disabled />
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem
                    id="subject-input"
                    v-model="subject"
                    :label="tc('subject')"
                    disabled
                  />
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="12">
                  <FlotoFormItem :label="tc('content')">
                    <div class="p-2 outer-border rounded">
                      <FlotoRichEditor
                        id="content-input"
                        v-model="content"
                        disabled
                        :no-bg-white="true"
                        class="ant-input-disabled"
                      />
                    </div>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MDivider />
              <template #reset>
                <FlotoLink
                  id="cancel-btn"
                  as-button
                  variant="default"
                  :to="getModuleRoute('admin')"
                >
                  {{ t('cancel') }}
                </FlotoLink>
              </template>
            </FlotoForm>
          </MCol>
          <MCol :size="3">
            <MRow>
              <MCol :size="12"><h6>Available Commands</h6></MCol>
            </MRow>
            <div class="bordered rounded border-neutral-light shadow-md">
              <div
                v-for="(item, key, index) in availableCommands"
                :key="key"
                class="p-3 border-neutral-light"
                :class="{
                  'border-bot': index !== Object.keys(availableCommands).length - 1,
                }"
              >
                <MRow>
                  <MCol :size="4">
                    <strong>{{ key }} </strong>
                  </MCol>
                  <MCol :size="6">{{ item }}</MCol>
                </MRow>
              </div>
            </div>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '../../organization/tenant-prefrences-api'

defineOptions({ name: 'EmailCommandSettings' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const processing = ref(false)
const data = ref({})
const to = ref('support@motadata.com')
const subject = ref('[INC-1] Request Received : Email Not working')
const availableCommands = ref({
  Status: 'In Progress',
  Priority: 'Medium',
  Impact: 'Low',
  Urgency: 'Low',
  SupportLevel: 'Tier 1',
  Agent: 'john@motadata.com',
  'Technician Group': 'Sales',
})

const content = computed(() => {
  return `<p>Hi,</p><br />
      <p>@${data.value.emailCommand}  "Impact":"Low", "Urgency":"Urgent" @${data.value.emailCommand}</p><br />
      <p>Your issue is resolved now.</p><br />
      <p>Thanks,</p>
      <p>Agent Name.</p>
      <p></p>`
})

// Fetch tenant preferences (equivalent to Vue 2 created())
getTenantPrefrencesApi().then((result) => {
  data.value = result
})

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(data.value, 'email_command_settings')
    .then((result) => {
      data.value = { ...result }
    })
    .finally(() => (processing.value = false))
}
</script>

<style lang="less" scoped>
.outer-border {
  border: 1px solid var(--border-color);
}
</style>
