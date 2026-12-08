<template>
  <MPopover v-model:open="isOpen" ref="mPopoverRef" trigger="click" :placement="placement">
    <template v-slot:trigger="{ show }">
      <slot name="trigger" :show="show">
        <MTooltip>
          <template v-slot:trigger>
            <MButton
              variant="transparent"
              :shadow="false"
              class="small-icon-button cursor-pointer"
              @click.stop="isOpen = true"
            >
              <MIcon id="reset-password" name="key" size="lg" />
            </MButton>
          </template>
          {{ tc('set_password') }}
        </MTooltip>
      </slot>
    </template>
    <template #content>
      <MRow :gutter="0">
        <MCol class="color-picker-container">
          <MRow>
            <MCol>
              <h6 class="text-primary">
                <slot name="heading">
                  {{ tc('set_password') }}
                </slot>
              </h6>
            </MCol>
          </MRow>
          <FlotoForm layout="vertical" style="width: 350px" @submit="handleSubmit">
            <PasswordInput
              v-model="formData.oneTimePassword"
              vid="password"
              :validation-label="t('password')"
              :use-policy="!usePassword"
              rules="required|min:8"
              :placeholder="t('password')"
            >
              <template v-slot:prefix>
                <MIcon name="unlock-alt" />
              </template>
            </PasswordInput>
            <PasswordInput
              v-model="formData.confirmPassword"
              :placeholder="t('confirm_password')"
              :validation-label="t('confirm_password')"
              rules="required|confirmed:password"
            >
              <template v-slot:prefix>
                <MIcon name="unlock-alt" />
              </template>
            </PasswordInput>
            <template v-slot:submit="{ submit }">
              <div class="flex justify-end">
                <MButton
                  variant="primary"
                  :loading="processing"
                  rounded
                  class="mr-2"
                  @click="submit"
                >
                  {{ t('update') }}
                </MButton>
                <MButton variant="default" rounded @click="hide">
                  {{ t('cancel') }}
                </MButton>
              </div>
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import PasswordInput from '@components/password-input.vue'

defineOptions({ name: 'RequesterSetPasswordPopover' })

const props = defineProps({
  updateFn: { type: Function, required: true },
  placement: {
    type: String,
    default() {
      return 'bottomLeft'
    },
  },
})

const { t, tc } = useI18n()
const { tenantPrefrences } = usePreferenceComputed()

const mPopoverRef = ref(null)
const processing = ref(false)
const isOpen = ref(false)
const formData = reactive({})

const usePassword = computed(() => tenantPrefrences.value.showPassword)

function handleSubmit() {
  processing.value = true
  props
    .updateFn({ oneTimePassword: formData.oneTimePassword })
    .then(() => {
      hide()
    })
    .catch(() => {
      processing.value = false
    })
}

function hide() {
  isOpen.value = false
  if (mPopoverRef.value && mPopoverRef.value.hide) {
    mPopoverRef.value.hide()
  }
  Object.keys(formData).forEach((key) => delete formData[key])
  processing.value = false
}
</script>

<style scoped>
.color-picker-container .vc-sketch {
  padding: 0;
  box-shadow: none;
}
</style>
