<template>
  <FlotoAnchorLink :aria-label="t('change_super_admin')" @click="triggerAction">
    <slot name="trigger">
      <a class="mr-2">
        <MIcon name="user-edit" class="mr-2" />
      </a>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      @cancel="handleDrawer"
      @hide="handleDrawer"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ t('change_super_admin') }}
      </template>
      <FlotoFormItem
        :label="tc('technician')"
        rules="required|nonzero"
        v-model="formData.newUserId"
      >
        <FlotoTechnicianPicker
          v-model="formData.newUserId"
          as-input
          :exclude-blocked-technicians="true"
        />
      </FlotoFormItem>
      <FlotoFormItem>
        <MCheckbox v-model:checked="formData.archive">
          {{ tc('archive_current_super_admin') }}
        </MCheckbox>
      </FlotoFormItem>
      <template v-slot:actions="{ submit, hide }">
        <MButton class="mr-2" variant="primary" :loading="processing" @click="submit">
          {{ tc('change') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { changeSuperAdmin } from '../../users-api'

defineOptions({ name: 'ChangeAdminDrawer' })

const props = defineProps({
  id: { type: Number, required: true },
})

const emit = defineEmits(['trigger', 'change'])

const { t, tc } = useI18n()
const { fetchTechnicians } = useTechnicianMethods()

const isDrawerOpen = ref(false)
const processing = ref(false)
const formData = reactive({
  newUserId: 0,
  archive: false,
})

function handleDrawer() {
  isDrawerOpen.value = false
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    // The drawer stays mounted, so a previous pick must not carry into the next admin change.
    Object.assign(formData, { newUserId: 0, archive: false })
    processing.value = false
    isDrawerOpen.value = true
    fetchTechnicians()
  }, 400)
}

function handleSubmit() {
  processing.value = true
  changeSuperAdmin(formData)
    .then(() => {
      emit('change')
      handleDrawer()
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
