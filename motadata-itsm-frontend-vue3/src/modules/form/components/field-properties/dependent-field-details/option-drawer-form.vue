<template>
  <FlotoDrawerForm :open="open" width="40%" @cancel="$emit('hide')" @submit="onSubmit">
    <template v-slot:header> {{ t('add_option') }} </template>
    <MRow>
      <MCol :size="12">
        <div v-for="(item, index) in list" :key="item" class="flex flex-col">
          <InlineEdit
            :field="t(type)"
            :model-value="item"
            :rules="{
              required: true,
              // eslint-disable-next-line
              short_text: false,
              max: 255,
            }"
            :check-duplicate="handleDuplicateCheck"
            @update:model-value="handleUpdate($event, index)"
            @remove="handleRemove(item)"
          />
        </div>
      </MCol>
    </MRow>
    <MRow v-if="addOption">
      <MCol>
        <InlineEdit
          :field="t(type)"
          add-mode
          :rules="{
            required: true,
            // eslint-disable-next-line
            short_text: false,
            max: 255,
          }"
          :check-duplicate="handleDuplicateCheck"
          @cancel="addOption = false"
          @update:model-value="handleAdd"
        />
      </MCol>
    </MRow>
    <MRow class="mt-2">
      <MCol>
        <MButton v-if="!addOption" size="small" outline @click="addOption = true">
          {{ t('add_type', { type: t(type) }) }}
        </MButton>
      </MCol>
    </MRow>

    <template v-slot:actions="{ submit }">
      <MButton
        id="save-update-btn"
        :disabled="list.length === 0"
        :loading="processing"
        class="mx-1"
        @click="submit"
      >
        {{ t('save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="() => $emit('hide')">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import InlineEdit from '@components/inline-edit/inline-edit.vue'
import { generateId } from '@utils/id'

defineOptions({
  name: 'OptionDrawerDrawer',
})

// Props
const props = defineProps({
  type: {
    type: String,
    default() {
      return 'option'
    },
  },
  parent: {
    type: Object,
    default: undefined,
  },
  apiFn: {
    type: Function,
    required: true,
  },
  open: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['hide', 'submit'])

// Composables
const { t } = useI18n()

// Reactive data
const list = ref([])
const addOption = ref(true)
const processing = ref(false)

// Methods
const hide = () => {
  list.value = []
  addOption.value = true
  emit('hide')
}

const handleUpdate = (item, index) => {
  list.value = [...list.value.slice(0, index), item, ...list.value.slice(index + 1)]
}

const handleRemove = (item) => {
  list.value = list.value.filter((f) => f !== item)
}

const handleDuplicateCheck = (value, exclude) => {
  let occurences = 0
  list.value
    .filter((f) => f !== exclude)
    .forEach((o) => {
      if (o === value) {
        occurences++
      }
    })
  return occurences > 0
}

const handleAdd = (item) => {
  list.value = [...list.value, item]
  addOption.value = false
}

const onSubmit = () => {
  processing.value = true
  const data = list.value.map((name) => {
    const d = { name }
    if (props.parent) {
      d.parentId = props.parent.id
    }
    return { ...d, id: d.id || generateId() }
  })
  return props
    .apiFn(data)
    .then((response) => {
      emit('submit', response, props.parent)
      hide()
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
