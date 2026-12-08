/* eslint-disable */
/**
 * Moment.js Java Date Format Parser Plugin
 * Converts between Java date format strings and Moment.js format strings.
 *
 * Vue 2: Uses UMD with require('moment'). Vue 3/Vite: Uses ESM import (no require).  // nosemgrep: no-require
 * Same logic as vue2-code - only the loading mechanism changed for ESM compatibility.
 */
import moment from 'moment'

var javaDateFormats = {}
var momentDateFormats = {}

var javaFormatMapping = {
  d: 'D',
  dd: 'DD',
  y: 'YYYY',
  yy: 'YY',
  yyy: 'YYYY',
  yyyy: 'YYYY',
  a: 'A',
  A: 'A',
  M: 'M',
  MM: 'MM',
  MMM: 'MMM',
  MMMM: 'MMMM',
  h: 'h',
  hh: 'hh',
  H: 'H',
  HH: 'HH',
  m: 'm',
  mm: 'mm',
  s: 's',
  ss: 'ss',
  S: 'SSS',
  SS: 'SSS',
  SSS: 'SSS',
  E: 'ddd',
  EE: 'ddd',
  EEE: 'ddd',
  EEEE: 'dddd',
  EEEEE: 'dddd',
  EEEEEE: 'dddd',
  D: 'DDD',
  w: 'W',
  ww: 'WW',
  z: 'ZZ',
  zzzz: 'Z',
  Z: 'ZZ',
  X: 'ZZ',
  XX: 'ZZ',
  XXX: 'Z',
  u: 'E',
}

var momentFormatMapping = {
  D: 'd',
  DD: 'dd',
  YY: 'yy',
  YYY: 'yyyy',
  YYYY: 'yyyy',
  a: 'a',
  A: 'a',
  M: 'M',
  MM: 'MM',
  MMM: 'MMM',
  MMMM: 'MMMM',
  h: 'h',
  hh: 'hh',
  H: 'H',
  HH: 'HH',
  m: 'm',
  mm: 'mm',
  s: 's',
  ss: 'ss',
  S: 'S',
  SS: 'S',
  SSS: 'S',
  ddd: 'E',
  dddd: 'EEEE',
  DDD: 'D',
  W: 'w',
  WW: 'ww',
  ZZ: 'z',
  Z: 'XXX',
  E: 'u',
}

function translateFormat(formatString, mapping) {
  var len = formatString.length,
    i = 0,
    startIndex = -1,
    lastChar = null
  var resultString = ''
  for (; i < len; i++) {
    var currentChar = formatString.charAt(i)
    if (lastChar === null || lastChar !== currentChar) {
      if (startIndex !== -1) {
        var tempString = formatString.substring(startIndex, i)
        resultString += mapping[tempString] || tempString
      }
      startIndex = i
    }
    lastChar = currentChar
  }
  if (startIndex !== -1) {
    var temp = formatString.substring(startIndex, i)
    resultString += mapping[temp] || temp
  }
  return resultString
}

function init(momentJS) {
  if (!momentJS) {
    throw new Error('Moment JDateFormatParser Plugin - Cannot find moment.js instance.')
  }

  momentJS.fn.__translateJavaFormat = translateFormat

  momentJS.fn.toMomentFormatString = function (formatString) {
    if (!javaDateFormats[formatString]) {
      var mapped = ''
      var regexp = /[^']+|('[^']*')/g
      var part
      while ((part = regexp.exec(formatString))) {
        part = part[0]
        mapped += part.match(/'(.*?)'/)
          ? '[' + part.substring(1, part.length - 1) + ']'
          : translateFormat(part, javaFormatMapping)
      }
      javaDateFormats[formatString] = mapped
    }
    return javaDateFormats[formatString]
  }

  momentJS.fn.formatWithJDF = function (formatString) {
    return this.format(this.toMomentFormatString(formatString))
  }

  momentJS.fn.toJDFString = function (formatString) {
    if (!momentDateFormats[formatString]) {
      momentDateFormats[formatString] = translateFormat(formatString, momentFormatMapping)
    }
    return momentDateFormats[formatString]
  }
}

init(moment)

export default init
