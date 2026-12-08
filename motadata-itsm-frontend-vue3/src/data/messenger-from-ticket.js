import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'

export function transformMessengerFromTicket(messengerfromticket) {
  return {
    id: messengerfromticket.id,
    clientId: messengerfromticket.clientId
      ? getDecryptedPassword(messengerfromticket.clientId)
      : undefined,
    enabled: !messengerfromticket.disabled,
  }
}

export function transformMessengerFromTicketForServer(messengerfromticket) {
  return {
    clientId: messengerfromticket.clientId
      ? getEncryptedPassword(messengerfromticket.clientId)
      : undefined,
    disabled: !messengerfromticket.enabled,
  }
}
