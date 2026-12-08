import { getRootTranslator } from '@/utils/get-module-translator'
const __t = getRootTranslator()

// Backend rejects more than this many individual requesters on Restricted access (code 553)
export const MAX_RESTRICTED_REQUESTERS = 1000

export const serviceCatelogPermissionMap = () => {
  return [
    { text: __t('public'), key: 'public' },
    { text: __t('all_logged_in_users'), key: 'all_logged_user' },
    { text: __t('restricted'), key: 'restricted' },
  ]
}
