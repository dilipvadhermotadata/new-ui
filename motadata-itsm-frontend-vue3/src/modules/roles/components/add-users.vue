<template>
  <MPopover
    ref="mPopoverRef"
    trigger=""
    placement="bottomLeft"
    :overlay-style="{ minWidth: '450px' }"
    :z-index="50"
    :get-popup-container="getPopupContainer"
    :open="isOpen"
    @openChange="handleVisibleChange"
    @hide="$emit('hide')"
  >
    <template v-slot:trigger>
      <FlotoAnchorLink
        :aria-label="t('add_user')"
        class="flex items-center mb-2"
        @click="isOpen = !isOpen"
      >
        <MIcon name="plus-circle" size="lg" class="mx-1"></MIcon>
        {{ t('add_user') }}
      </FlotoAnchorLink>
    </template>
    <template #content>
      <MRow>
        <MCol>
          <h6 class="text-primary">{{ t('add_user') }}</h6>
        </MCol>
      </MRow>
      <FlotoForm ref="form" layout="vertical" @submit="onSubmit">
        <FlotoFormItem id="user-picker" :label="tc('user')">
          <FlotoTechnicianPicker
            v-model="users"
            :exclude-ids="excludeIds"
            :additional-options="cxoUsers"
            hide-tenant
            multiple
          />
        </FlotoFormItem>
        <template v-slot:submit>
          <MButton id="add-btn" type="submit" :loading="processing" variant="primary">
            {{ t('add') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AddUsers' })

const props = defineProps({
  excludeIds: {
    type: Array,
    default() {
      return []
    },
  },
  cxoUsers: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['submit', 'hide'])

const { t, tc } = useI18n()

const mPopoverRef = ref(null)
const processing = ref(false)
const users = ref([])
const isOpen = ref(false)

// Render inside the page's stacking context so the admin sidebar (z 60) can sit above it.
const getPopupContainer = () => document.querySelector('.contentContainer') || document.body

function handleVisibleChange(visible) {
  isOpen.value = visible
}

function hide() {
  isOpen.value = false
  users.value = []
}

function onSubmit() {
  emit('submit', users.value)
  hide()
}
</script>
