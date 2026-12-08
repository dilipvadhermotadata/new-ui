<template>
  <a @click="trigger">
    <slot>
      <MButton id="settings-btn" variant="default">
        {{ tc('setting', 2) }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template #header>
        {{ tc('wake_on_lan_setting', 2) }}
      </template>
      <div :style="{ width: 'fit-content' }">
        <MRow>
          <MCol>
            <FlotoFormItem
              id="boot-time-input"
              :label="tc('waiting_time_for_machine_boot')"
              rules="min_value:5|max_value:60|nonzero|required"
              v-model="formData.bootTime"
            >
              <MInputGroup compact class="input-group-container">
                <div class="w-full">
                  <MInputNumber
                    v-model="formData.bootTime"
                    :precision="0"
                    type="number"
                    :min="5"
                    :max="60"
                  />
                </div>
                <div
                  class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                  style="display: inline-flex"
                >
                  {{ tc('minutes', 2) }}
                </div>
              </MInputGroup>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <FlotoFormItem
              id="port-input"
              :label="tc('wol_port')"
              rules="min_value:1|max_value:65535|nonzero|required"
              v-model="formData.port"
            >
              <MInputNumber
                v-model="formData.port"
                :precision="0"
                :min="1"
                :max="65535"
                type="number"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </div>
      <template #actions="{ submit, hide, processing }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getWOLSettingsApi, updateWOLSettingsApi } from '../../api/wake-on-lan-api.js'

defineOptions({ name: 'WakeOnLanSettingsDrawer' })

const { tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  getWOLSettingsApi().then((data) => {
    formData.value = data
  })
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const handleSubmit = () => {
  updateWOLSettingsApi(formData.value).then((data) => {
    formData.value = data
  })
  isDrawerOpen.value = false
}
</script>

<style lang="less" scoped>
.input-group-container {
  top: 0 !important;
  display: flex !important;
}
</style>
