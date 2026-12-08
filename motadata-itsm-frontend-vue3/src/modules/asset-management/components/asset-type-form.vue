<template>
  <MPopover
    ref="mPopoverRef"
    trigger="click"
    :placement="popoverPlacment"
    overlay-class-name="form-overlay"
    :overlay-style="{ minWidth: '450px' }"
    @hide="emit('hide')"
  >
    <template v-slot:trigger>
      <slot name="trigger" />
    </template>
    <template #content>
      <MRow>
        <MCol>
          <h6 class="text-primary"><slot name="heading" /></h6>
        </MCol>
      </MRow>
      <FlotoForm ref="form" layout="vertical" @submit="onSubmit">
        <template v-if="isUpdateableOob">
          <FlotoFormItem
            v-if="!barcodeprefix"
            id="name-input"
            rules="required|short_text"
            :label="t('name')"
            v-model="assetType.name"
          >
            <MInput v-model="assetType.name" :placeholder="t('name')" />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="barcodeprefix"
            id="barcode-prefix-input"
            v-model="assetType.barCodePrefix"
            rules="min:2|max:4|short_text|alphanumeric"
            :label="__t('barcode_prefix')"
          >
            <MInput v-model="assetType.barCodePrefix" :placeholder="__t('barcode_prefix')" />
          </FlotoFormItem>
          <FlotoFormItem v-if="!barcodeprefix" :validation-label="t('asset_type_icon')">
            <FlotoAttachment
              id="icon-attachment-input"
              v-model="assetType.iconAttachment"
              as-link
              :show-upload-list="false"
              :max-files="1"
              :allowed-extensions="['png', 'jpg', 'jpeg']"
              :button-text="t('upload_asset_type_icon')"
              @change="handleChangeImage($event, 'icon')"
            />
          </FlotoFormItem>
          <FlotoFormItem v-if="assetType.iconSrc && !barcodeprefix" :label="t('preview')">
            <div class="preview-icon mt-1" :style="{ float: isRtl ? 'right' : 'left' }">
              <MIcon
                name="times-circle"
                class="remove-icon text-secondary-red cursor-pointer"
                @click="handleChangeImage([], 'icon')"
              />
              <img loading="lazy" :src="assetType.iconSrc" style="max-height: 60px" />
            </div>
          </FlotoFormItem>
        </template>
        <FlotoFormItem
          id="asset-prefix"
          v-model="assetType.assetTypePrefix"
          :rules="validationRules"
          :label="t('asset_prefix')"
          :placeholder="t('asset_prefix')"
        />
        <template v-slot:submit>
          <MButton
            id="update-save-btn"
            type="submit"
            :loading="processing"
            variant="primary"
            class="mx-1"
          >
            {{ assetType.id ? t('update') : t('save') }}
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
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { buildImageUrlFromRefFileName } from '@/data/attachment'
import { updateAssetTypeApi, createAssetTypeApi } from '../api/asset-type-api.js'

defineOptions({ name: 'AssetTypeForm' })

const { t, __t } = useI18n()
const { isRtl } = useAuthComputed()

const props = defineProps({
  parent: { type: Object, default: undefined },
  barcodeprefix: { type: Boolean, default: false },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  item: { type: Object, default: undefined },
  actionType: { type: String, default: undefined },
  type: {
    type: String,
    default() {
      return 'assettype'
    },
  },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['hide', 'update', 'add'])

const mPopoverRef = ref(null)
const form = ref(null)
const processing = ref(false)
const assetType = ref({ ...props.defaultValue })

const popoverPlacment = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

const isUpdateableOob = computed(() => {
  if (props.actionType === 'edit_action' && (props.item || {}).id) {
    if ((props.item || {}).canEdit === false) {
      return false
    } else {
      return true
    }
  }
  return true
})

const validationRules = computed(() => {
  return { min: 2, max: 10 }
})

watch(
  () => props.defaultValue,
  (newValue) => {
    assetType.value = { ...newValue }
  }
)

function handleChangeImage(data, propKey) {
  if (data.length) {
    assetType.value = {
      ...assetType.value,
      fileRefName: data[0].refFileName,
      [`${propKey}Src`]: buildImageUrlFromRefFileName(data[0].refFileName),
    }
  } else {
    assetType.value = {
      ...assetType.value,
      fileRefName: null,
      [`${propKey}Src`]: undefined,
    }
  }
}

function hide() {
  mPopoverRef.value?.hide()
  assetType.value = { ...props.defaultValue }
}

function onSubmit() {
  processing.value = true
  const fn = assetType.value.id ? updateAssetTypeApi : createAssetTypeApi
  const data = { ...assetType.value }
  if (props.parent) {
    data.parentId = props.parent.id
  }
  fn(props.moduleName, props.type, data)
    .then((response) => {
      emit(assetType.value.id ? 'update' : 'add', response)
      hide()
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
<style lang="less" scoped>
.preview-icon {
  border-style: solid;
  border-color: var(--neutral-lighter);
  border-width: 1px;
  padding: 0.5rem;
  position: relative;
  border-radius: 8px;
  .remove-icon {
    position: absolute;
    top: -12px;
    right: -10px;
  }
}
</style>
