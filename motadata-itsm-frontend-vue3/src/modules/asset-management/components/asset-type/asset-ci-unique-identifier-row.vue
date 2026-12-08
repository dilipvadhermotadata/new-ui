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
        <MCol :size="6" class="mr-2">
          <FlotoFormItem
            id="asset-type-picker"
            :validation-label="tc('asset')"
            rules="required|nonzero"
            v-model="formData.uniqueIdentifierFields"
          >
            <FlotoDropdownPicker
              v-model="formData.uniqueIdentifierFields"
              as-input
              multiple
              searchable
              :allow-clear="false"
              :options="supportedOptions"
            />
          </FlotoFormItem>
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
        <MCol :size="6">
          <FlotoDropdownPicker
            :value="item.uniqueIdentifierFields"
            as-input
            multiple
            searchable
            disabled
            as-tag
            :allow-clear="false"
            :options="supportedOptions"
          />
        </MCol>
        <MCol :size="6">
          <MIcon
            v-if="!editing"
            id="item-drag-btn"
            name="arrows"
            class="mx-1 text-primary drag-handle cursor-move"
          />
          <MTooltip v-if="!editing">
            <template v-slot:trigger>
              <MIcon name="pencil" class="cursor-pointer text-primary mx-1" @click="handleEdit" />
            </template>
            {{ tc('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="!editing"
            class="mx-1"
            :message="t('confirm_delete_item', { item: tc(type) })"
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

defineOptions({ name: 'AssetCiUniqueIdentifireRow' })

const { t, tc } = useI18n()

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  add: { type: Function, default: undefined },
  update: { type: Function, default: undefined },
  submitFn: { type: Function, required: true, default: (e) => e },
  deleteFn: { type: Function, required: true, default: (e) => e },
  remove: { type: Function, default: undefined },
  validate: { type: Function, default: undefined },
  type: { type: String, required: true },
  supportedOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const editing = ref(props.item.id ? false : true)
const formData = ref({ ...props.item })

function handleSave() {
  props.submitFn(formData.value).then(() => {
    props.update(formData.value)
    editing.value = false
  })
}

function handleEdit() {
  editing.value = true
  formData.value = { ...props.item }
}

function handleCancel() {
  if (!props.item.id) {
    props.remove()
  }
  editing.value = false
}

function handleRemove() {
  props.deleteFn(props.item).then(() => {
    props.remove()
  })
}
</script>
