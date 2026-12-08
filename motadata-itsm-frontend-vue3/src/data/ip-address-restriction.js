export function transformIpAddressRestriction(data) {
  return {
    id: data.id,
    name: data.name,
    ipAddressRestrictionType: data.ipAddressRestrictionType,
    restrictedUserType: data.restrictedUserType,
    ipRangeType: data.ipRangeType,
    isEnable: data.isEnable,
    ipRangeStart: data.ipRangeStart,
    ipRangeEnd: data.ipRangeEnd,
    description: data.description,
    ipList: data.ipList ? data.ipList.join(',') : '',
  }
}

export function transformIpAddressRestrictionForServer(data) {
  return {
    name: data.name,
    ipAddressRestrictionType: data.ipAddressRestrictionType,
    restrictedUserType: data.restrictedUserType,
    ipRangeType: data.ipRangeType,
    isEnable: data.isEnable || false,
    ipRangeStart: data.ipRangeStart,
    ipRangeEnd: data.ipRangeEnd,
    description: data.description,
    ipList: data.ipList ? data.ipList.split(',') : [],
  }
}
