<template>
  <MRow :gutter="16">
    <MCol :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('subject_common_name')">
        {{ certificate.subjectCommonName || '-' }}
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('valid_from')">
        {{ formatDateTime(certificate.validFrom) }}
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('valid_until')">
        <div class="flex flex-wrap items-center gap-2">
          <span>{{ formatDateTime(certificate.validUntil) }}</span>
          <MTag
            v-if="expiryLabel(certificate.daysRemaining)"
            :closable="false"
            :style="daysBandTagStyle(certificate.daysBand)"
          >
            {{ expiryLabel(certificate.daysRemaining) }}
          </MTag>
        </div>
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('issuer_name')">
        {{ certificate.issuerName || '-' }}
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol v-if="certificate.issuerOrganization" :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('issuer_organization')">
        {{ certificate.issuerOrganization }}
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('certificate_chain')">
        <MTag :closable="false" :style="chainTagStyle">
          <MIcon
            :name="certificate.fullChainProvided ? 'check-circle' : 'exclamation-triangle'"
            size="sm"
          />
          <span class="ml-1">
            {{ certificate.fullChainProvided ? t('chain_complete') : t('chain_incomplete') }}
          </span>
        </MTag>
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol v-if="certificate.intermediateCa" :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('intermediate_ca')">
        {{ certificate.intermediateCa }}
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol v-if="certificate.rootCa" :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="t('root_ca')">
        {{ certificate.rootCa }}
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol v-if="certificate.fileName" :size="12" :md="6" :xl="4">
      <FlotoFormItemReadOnly :label="tc('file')">
        <div class="flex flex-wrap items-center gap-2">
          <MIcon name="paperclip" size="sm" class="text-neutral-light" />
          <span class="text-ellipsis">{{ certificate.fileName }}</span>
          <MTag v-if="certificate.format" :closable="false" :style="neutralTagStyle">
            {{ certificate.format }}
          </MTag>
        </div>
      </FlotoFormItemReadOnly>
    </MCol>
    <MCol :size="12">
      <FlotoFormItemReadOnly :label="t('covered_domains')">
        <div class="flex flex-wrap gap-1">
          <MTag
            v-for="san in certificate.subjectAlternativeNames"
            :key="san"
            :closable="false"
            :style="neutralTagStyle"
          >
            {{ san }}
          </MTag>
          <span v-if="!(certificate.subjectAlternativeNames || []).length">-</span>
        </div>
      </FlotoFormItemReadOnly>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { colors } from '@/utils/color'
import { useI18n } from '@/composables/useI18n'
import { useSslCertificateDisplay } from '../../composables/useSslCertificateDisplay'

defineOptions({ name: 'SslCertificateFacts' })

const props = defineProps({
  certificate: { type: Object, required: true },
})

const { t, tc } = useI18n()
const { formatDateTime, expiryLabel, daysBandTagStyle, tagStyle } = useSslCertificateDisplay()

const chainTagStyle = computed(() =>
  tagStyle(props.certificate.fullChainProvided ? colors.success : colors.warning)
)

const neutralTagStyle = computed(() => tagStyle(colors['neutral-light']))
</script>
