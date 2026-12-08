/**
 * Translate data before sending to server
 * @param {object} data
 * @returns {object}
 */
export function transformRegisterData(data) {
  return {
    userFullName: data.name,
    userEmail: data.email,
    password: data.password,
    companyName: data.companyName,
    tenantIdentifier: data.subDomain,
    timezone: data.timezone,
    contantNumber: data.contactNo,
  }
}
