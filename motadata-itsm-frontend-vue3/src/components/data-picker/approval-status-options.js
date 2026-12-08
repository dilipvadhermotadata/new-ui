import { getRootPluaralTranslator } from '@utils/get-module-translator'

const __tc = getRootPluaralTranslator()

export function ApprovalStatusOptions() {
  return [
    { id: 'not_requested', key: 'not_requested', text: __tc('not_requested') },
    { id: 'pending', key: 'pending', text: __tc('pending') },
    { id: 'approved', key: 'approved', text: __tc('approved') },
    { id: 'rejected', key: 'rejected', text: __tc('rejected') },
    { id: 'ignored', key: 'ignored', text: __tc('ignored') },
    { id: 'pre_approved', key: 'pre_approved', text: __tc('pre_approved') },
    { id: 'referred_back', key: 'referred_back', text: __tc('referred_back') },
  ]
}

export const CheckerApprovalStatusOptions = () => [
  { id: 'pending', key: 'pending', text: __tc('pending') },
  { id: 'completed', key: 'completed', text: __tc('completed') },
]

export const vulnApprovalStatus = () => [
  { id: 'approved', key: 'approved', text: __tc('approved') },
  { id: 'decline', key: 'decline', text: __tc('decline') },
]