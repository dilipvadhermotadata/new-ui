<template>
  <MRow>
    <MCol :size="12">
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :placeholder="__t('ldap_config_name')"
            rules="required|short_text"
            :label="t('name')"
        /></MCol>
        <!-- <MCol :size="6">
          <FlotoFormItem
            id="url-input"
            v-model="formData.url"
            :placeholder="__t('ldap_url_example')"
            rules="required|short_text"
            :label="__t('urlcapital')"
        /></MCol> -->
      </MRow>
      <MRow>
        <MCol :size="12" class="mb-2">
          <MultipleFormItems
            :key="urlsRenderKey"
            v-model="formData.urls"
            button-size="small"
            :show-icon="false"
            :max-items="5"
            :add-btn-text="t('add_url')"
          >
            <template v-slot:add-item="{ add }">
              <div
                class="mt-0 flex items-center justify-center border-dashed border-1 border-neutral-light rounded p-2 cursor-pointer"
                @click="add"
              >
                <MIcon name="plus" class="mr-2" />
                <span>{{ t('add_url') }}</span>
              </div>
            </template>

            <template v-slot="{ item, remove, update, index }">
              <div :key="item.id" class="flex items-start">
                <FlotoFormItem
                  id="url-input"
                  :vid="`url-${index}`"
                  rules="required|short_text"
                  v-model="item.url"
                  :label="index === 0 ? __t('urlcapital') : ''"
                  :validation-label="__t('urlcapital')"
                  class="w-full mb-0"
                >
                  <MInput v-model="item.url" :placeholder="__t('ldap_url_example')">
                    <template v-if="index === 0" v-slot:suffix>
                      <span class="text-primary mt-1">{{ t('primary') }}</span>
                    </template>
                  </MInput>
                </FlotoFormItem>

                <div v-if="index > 0" class="ml-2">
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        variant="neutral-lighter"
                        :aria-label="t('primary')"
                        class="p-0 flex items-center"
                        @click="manageSequence(item, index)"
                      >
                        <MIcon name="star" type="fal" class="text-primary" size="md" />
                      </MButton>
                    </template>
                    <span>{{ t('primary') }}</span>
                  </MTooltip>
                </div>
                <div v-if="index > 0" class="ml-2">
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        variant="neutral-lighter"
                        :aria-label="t('delete')"
                        class="p-0"
                        @click="remove"
                      >
                        <MIcon name="trash-alt" class="text-secondary-red" />
                      </MButton>
                    </template>
                    <span>{{ t('delete') }}</span>
                  </MTooltip>
                </div>
              </div>
            </template>
          </MultipleFormItems>
          <small class="text-light mt-2 flex items-center">
            <MIcon name="info-circle" class="text-light mr-1" />
            {{ t('ldap_url_note') }}
          </small>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="base-list-picker"
            :label="__t('base_dn')"
            rules="required"
            v-model="formData.baseList"
          >
            <FlotoTagsPicker
              v-model="formData.baseList"
              :title="tc('base_dn')"
              type="base_dn"
              use-y-margin
              :rules="{
                // eslint-disable-next-line
                short_text: true,
              }"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="userdn-input"
            v-model="formData.userDn"
            :placeholder="t('dynamic_value', { value: 'user1@example.com' })"
            rules="required|short_text"
            :label="__t('user_id')"
        /></MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <PasswordInput
            id="password-input"
            v-model="formData.password"
            :label="t('password')"
            vid="password"
            rules="required|short_text"
            :wrapper-col="{ xs: 5 }"
            :placeholder="t('password')"
        /></MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="groupbase-input"
            v-model="formData.groupBase"
            :placeholder="__t('group_base')"
            :label="__t('group_base')"
        /></MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="notification-email-picker"
            :label="tc('email', 2)"
            rules="required"
            v-model="formData.notificationEmail"
          >
            <FlotoTagsPicker
              v-model="formData.notificationEmail"
              type="email"
              :placeholder="__t('notification_email_placeholder')"
              :label="__t('notification_email')"
            /> </FlotoFormItem
        ></MCol>
        <MCol :size="6">
          <FlotoFormItem id="server-type-picker" :label="t('server_type')">
            <FlotoDropdownPicker
              :model-value="formData.serverType"
              as-input
              :options="serverTypeOptions"
              @update:model-value="formData.serverType = $event"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <!-- <MRow>
        <MCol :size="12">
          <FlotoFormItem id="certificate" :label="__tc('certificate')">
            <FlotoAttachment
              v-model="formData.certificates"
              :max-files="1"
              ignore-preference-validation
              :button-text="t('upload_certificate')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow> -->
      <MRow>
        <MCol :size="12">
          <MCheckbox
            id="block-missing-users"
            :checked="formData.blockUnFoundUser"
            @change="(val) => (formData.blockUnFoundUser = val)"
          >
            {{ __t('block_missing_users') }}
          </MCheckbox>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="integration-connector-picker"
            class="mt-2"
            :label="t('integration_connector')"
          >
            <IntegrationConnectorPicker
              :model-value="formData.integrationConnectorId"
              searchable
              as-input
              @update:model-value="handleConnectorChange"
            />
          </FlotoFormItem>
          <FlotoConfirmModal
            v-if="pendingConnectorId !== null"
            :open="true"
            @cancel="pendingConnectorId = null"
            @confirm="applyConnectorChange"
          >
            <template #icon>
              <MIcon name="exclamation-circle" class="w-full text-secondary-orange" size="3x" />
            </template>
            <template #message>
              {{ __t('confirm_change_running_integration_connector') }}
            </template>
          </FlotoConfirmModal>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { onMounted, computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@components/password-input.vue'
import IntegrationConnectorPicker from '@components/data-picker/integration-connector-picker.vue'
import MultipleFormItems from '@components/multiple-form-item.vue'
import { generateId } from '@utils/id'

defineOptions({ name: 'Configuration' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t, tc, __t } = useI18n()

const urlsRenderKey = ref(0)
const pendingConnectorId = ref(null)

const serverTypeOptions = computed(() => [
  { text: tc('microsoft_ad'), key: 'microsoft_ad' },
  { text: tc('open_ldap'), key: 'open_ldap' },
])

onMounted(() => {
  if (!props.formData.urls || props.formData.urls.length === 0) {
    props.formData.urls = [
      {
        guid: generateId(),
      },
    ]
  }
})

function handleConnectorChange(value) {
  if (
    props.formData.executionStatus === 'Running' &&
    value !== props.formData.integrationConnectorId
  ) {
    pendingConnectorId.value = value
    return
  }
  props.formData.integrationConnectorId = value
}

function applyConnectorChange() {
  props.formData.integrationConnectorId = pendingConnectorId.value
  pendingConnectorId.value = null
}

function manageSequence(item, index) {
  const itemIndex = props.formData.urls.findIndex((url, i) => i === index)

  if (itemIndex > 0) {
    const movedItem = props.formData.urls[itemIndex]
    props.formData.urls.splice(itemIndex, 1)
    props.formData.urls.unshift(movedItem)
    urlsRenderKey.value++
  }
}
</script>
