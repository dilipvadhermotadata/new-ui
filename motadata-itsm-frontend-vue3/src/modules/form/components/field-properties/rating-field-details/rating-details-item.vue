<template>
  <MRow :gutter="0">
    <MCol v-if="ratingType !== 'custom'" :size="4">
      <div>
        <FlotoFormItem
          :id="`emoji-${item.guid}`"
          v-model="item.emoji"
          :label="`${tc(ratingType)} ${scaleNumber}`"
          :vid="`${item.guid}-emoji`"
          class="flex-1 ml-2"
          :disabled="disabled"
          rules="required"
        >
          <EmojiPicker
            v-model="item.emoji"
            :disabled="ratingType === 'star'"
            @update:modelValue="update({ ...item, emoji: $event })"
          />
        </FlotoFormItem>
      </div>
    </MCol>
    <MCol v-if="ratingType === 'custom'" :size="6">
      <div>
        <FlotoFormItem
          v-if="!item.emojiFileSrc"
          :model-value="item.emojiFileSrc"
          :id="`emoji-${item.guid}`"
          :label="`${tc(ratingType)} ${scaleNumber}`"
          :vid="`${item.guid}-emoji`"
          class="flex-1 ml-2"
          rules="required"
        >
          <FlotoAttachment
            v-if="!item.emojiFileSrc"
            id="icon-attachment-input"
            v-model="item.emojiFileSrc"
            as-link
            :disabled="disabled"
            :show-upload-list="false"
            use-public-api
            :max-files="1"
            :allowed-extensions="['png', 'jpg', 'jpeg', 'svg', 'gif']"
            :button-text="`${tc('upload')}`"
            @update:model-value="handleChangeCustomEmoji($event)"
          />
        </FlotoFormItem>
        <FlotoFormItem v-else :label="`${tc(ratingType)} ${scaleNumber}`">
          <div
            class="preview-custom-emoji mt-1"
            :style="{
              float: isRtl ? 'right' : 'left',
            }"
          >
            <MIcon
              name="times-circle"
              class="remove-icon text-secondary-red cursor-pointer"
              :disabled="disabled"
              @click="handleChangeCustomEmoji([])"
            />
            <img loading="lazy" :src="item.emojiFileSrc" style="height: 22px" />
          </div>
        </FlotoFormItem>
      </div>
    </MCol>
    <MCol :size="ratingType === 'custom' ? 6 : 8" class="flex items-center">
      <FlotoFormItem
        :model-value="item.description"
        :label="`${tc('description')}`"
        :vid="`${item.guid}-description`"
        rules="required|short_text"
      >
        <div class="flex items-center">
          <MInput v-model="item.description" :disabled="disabled" />
          <MTooltip v-if="!disabled">
            <template v-slot:trigger>
              <FlotoAnchorLink
                :aria-label="t('delete')"
                class="pl-2"
                style="align-self: normal"
                @click="remove"
              >
                <MIcon name="trash-alt" class="text-secondary-red" />
              </FlotoAnchorLink>
            </template>
            {{ t('delete') }}
          </MTooltip>
        </div>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@state/auth/authStore'
import { buildGenericImageUrlFromRefFileName } from '@data/attachment'
import EmojiPicker from '@/components/emoji-picker.vue'

defineOptions({
  name: 'RatingDetailsItem',
})

// Props
const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  scaleNumber: { type: Number, required: true },
  update: { type: Function, default: undefined },
  remove: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  ratingType: { type: String, required: true },
})

// Composables
const { t, tc } = useI18n()
const authStore = useAuthStore()

// Computed properties
const isRtl = computed(() => authStore.isRtl)

// Methods
const handleChangeCustomEmoji = (data) => {
  if (data.length) {
    props.update({
      ...props.item,
      emojiFileRefName: data[0].refFileName,
      emojiFileSrc: buildGenericImageUrlFromRefFileName(data[0].refFileName),
    })
  } else {
    props.update({
      ...props.item,
      emojiFileRefName: null,
      emojiFileSrc: undefined,
    })
  }
}

const handleChange = (change) => {
  let newData = {
    ...change,
  }
  props.update(newData)
}
</script>

<style lang="less" scoped>
.preview-custom-emoji {
  border: 1px solid var(--neutral-lighter);
  padding: 0.5rem;
  position: relative;
  border-radius: 4px;

  .remove-icon {
    position: absolute;
    top: -12px;
    right: -10px;
  }
}
</style>
