import Transform from 'lodash/transform'
import IsEqual from 'lodash/isEqual'
import IsObject from 'lodash/isObject'

export function getObjectDifference(object, base) {
  function changes(object, base) {
    return Transform(object, function (result, value, key) {
      if (!IsEqual(value, base[key])) {
        result[key] = IsObject(value) && IsObject(base[key]) ? changes(value, base[key]) : value
      }
    })
  }
  return changes(object, base)
}
