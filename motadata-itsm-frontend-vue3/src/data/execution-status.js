import { getRootTranslator } from '@utils/get-module-translator'

/**
 * The single deployment status that replaced Installation Status and Download Status.
 * Keys match the server enum (ExecutionStatus); the order is the deployment lifecycle.
 * color is a --exec-* variable from style.css, shared by the list cell and the analytics charts;
 * busy makes the indicator a spinning ring instead of a solid dot.
 */
export const executionStatusOptions = () => {
  const t = getRootTranslator()
  return [
    {
      key: 'awaiting_download',
      text: t('awaiting_download'),
      color: 'var(--exec-awaiting-download)',
    },
    {
      key: 'downloading_file_server',
      text: t('downloading_file_server'),
      color: 'var(--exec-downloading-file-server)',
      busy: true,
    },
    {
      key: 'downloading_dmz',
      text: t('downloading_dmz'),
      color: 'var(--exec-downloading-dmz)',
      busy: true,
    },
    {
      key: 'downloading_distribution_server',
      text: t('downloading_distribution_server'),
      color: 'var(--exec-downloading-distribution)',
      busy: true,
    },
    {
      key: 'awaiting_endpoint_delivery',
      text: t('awaiting_endpoint_delivery'),
      color: 'var(--exec-awaiting-endpoint-delivery)',
    },
    {
      key: 'queued_on_endpoint',
      text: t('queued_on_endpoint'),
      color: 'var(--exec-queued-on-endpoint)',
    },
    {
      key: 'downloading_endpoint',
      text: t('downloading_endpoint'),
      color: 'var(--exec-downloading-endpoint)',
      busy: true,
    },
    {
      key: 'download_completed',
      text: t('download_completed'),
      color: 'var(--exec-download-completed)',
    },
    {
      key: 'resolving_dependencies',
      text: t('resolving_dependencies'),
      color: 'var(--exec-resolving-dependencies)',
      busy: true,
    },
    { key: 'not_applicable', text: t('not_applicable'), color: 'var(--exec-not-applicable)' },
    { key: 'installing', text: t('installing'), color: 'var(--exec-installing)', busy: true },
    { key: 'successful', text: t('successful'), color: 'var(--exec-successful)' },
    { key: 'checksum_failed', text: t('checksum_failed'), color: 'var(--exec-checksum-failed)' },
    { key: 'cancelled', text: t('cancelled'), color: 'var(--exec-cancelled)' },
    { key: 'failed', text: t('failed'), color: 'var(--exec-failed)' },
  ]
}

export const executionStatusByKey = () =>
  executionStatusOptions().reduce((map, option) => {
    map[option.key] = option
    return map
  }, {})
