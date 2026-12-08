<template>
  <div>
    <MRow
      v-if="editing"
      class="border-b border-t-0 border-l-0 border-r-0 border-solid border-neutral-lighter p-1 pt-2"
    >
      <FlotoForm
        layout="vertical"
        class="flex-grow flex"
        :show-notification="false"
        @submit="handleSave"
      >
        <MCol :size="4" class="mr-2">
          <FlotoFormItem
            v-if="editing"
            id="oid-lablel-input"
            v-model="formData.oidLablel"
            auto-focus
            :validation-label="__tc('display_name')"
            :placeholder="__tc('display_name')"
            rules="required|short_text"
          />
        </MCol>
        <MCol :size="4" class="mr-2">
          <FlotoFormItem
            v-if="editing"
            id="oid-input"
            v-model="formData.oid"
            :validation-label="__tc('oid')"
            :placeholder="__tc('oid')"
            rules="required|system_oid"
          />
        </MCol>
        <template v-slot:submit="{ submit }">
          <MIcon
            v-if="editing"
            name="check"
            class="mr-2 mt-2 cursor-pointer text-secondary-green md-text-base"
            @click="submit"
          />
          <MIcon
            v-if="editing"
            name="times"
            class="mr-2 mt-2 cursor-pointer text-secondary-red md-text-base"
            @click="handleCancel"
          />
        </template>
      </FlotoForm>
    </MRow>
    <template v-else>
      <MRow
        class="border-b border-t-0 border-l-0 border-r-0 border-solid border-neutral-lighter p-1"
      >
        <MCol :size="4">
          {{ item.oidLablel || '---' }}
        </MCol>
        <MCol :size="4">
          {{ item.oid || '---' }}
        </MCol>
        <MCol :size="4">
          <MTooltip v-if="!editing">
            <template v-slot:trigger>
              <MIcon name="pencil" class="cursor-pointer text-primary" @click="handleEdit" />
            </template>
            {{ tc('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="!editing"
            only-icon
            class="mx-2"
            :message="t('confirm_delete_item', { item: __tc(type) })"
            @confirm="handleRemove"
          />
        </MCol>
      </MRow>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PropertyRow' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  add: { type: Function, default: undefined },
  update: { type: Function, default: undefined },
  remove: { type: Function, default: undefined },
  validate: { type: Function, default: undefined },
  type: { type: String, required: true },
})

const editing = ref(true)
const formData = reactive({
  ...props.item,
})

function handleSave() {
  props.update(formData)
  editing.value = false
}

function handleEdit() {
  editing.value = true
  Object.assign(formData, { ...props.item })
}

function handleCancel() {
  if (!(props.item.oidLablel && props.item.oid)) {
    return handleRemove()
  }
  editing.value = false
}

function handleRemove() {
  props.remove()
}
</script>
