/*
 * squish.js - Squish VIN generator.
 *
 * A squish VIN is a 10-character key built from a 17-character VIN:
 * positions 1-8 (WMI + VDS) followed by positions 10-11 (model year + plant).
 * The check digit (position 9) and the serial number (positions 12-17)
 * are dropped.
 *
 * Works as a browser global (window.SquishVIN) and as a CommonJS module.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SquishVIN = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VIN_LENGTH = 17;
  // ISO 3779 transliteration values for the check digit calculation.
  var TRANSLITERATION = {
    A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
    J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
    S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9
  };
  var WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

  /**
   * Region of manufacture from the first VIN character (ISO 3780).
   * checkDigitRequired: whether position 9 is a mandatory check digit there.
   */
  function getRegion(vin) {
    var c = (vin || '').charAt(0);
    if (c === 'L') return { name: 'China', checkDigitRequired: true };
    if (c >= '1' && c <= '5') return { name: 'North America', checkDigitRequired: true };
    if (c >= '6' && c <= '7') return { name: 'Oceania', checkDigitRequired: false };
    if (c >= '8' && c <= '9') return { name: 'South America', checkDigitRequired: false };
    if (c === '0') return { name: 'South America', checkDigitRequired: false };
    if (c >= 'A' && c <= 'H') return { name: 'Africa', checkDigitRequired: false };
    if (c >= 'J' && c <= 'R') return { name: 'Asia', checkDigitRequired: false };
    if (c >= 'S' && c <= 'Z') return { name: 'Europe', checkDigitRequired: false };
    return { name: 'Unknown', checkDigitRequired: false };
  }

  /**
   * Uppercase and strip everything that is not a letter or digit
   * (spaces, dashes, quotes, backticks pasted from chat or spreadsheets).
   */
  function normalize(input) {
    return String(input == null ? '' : input).toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  /** Expected check digit ('0'-'9' or 'X') for a 17-character VIN. */
  function computeCheckDigit(vin) {
    var sum = 0;
    for (var i = 0; i < VIN_LENGTH; i++) {
      var ch = vin.charAt(i);
      var value = /[0-9]/.test(ch) ? Number(ch) : TRANSLITERATION[ch];
      if (value === undefined) return null;
      sum += value * WEIGHTS[i];
    }
    var remainder = sum % 11;
    return remainder === 10 ? 'X' : String(remainder);
  }

  /** Squish VIN for an already-normalized 17-character VIN (no validation). */
  function toSquish(vin) {
    return vin.slice(0, 8) + vin.slice(9, 11);
  }

  /**
   * Full analysis of one input VIN.
   * Returns { input, vin, squish, region, checkDigit, errors, warnings }.
   * squish is null when the VIN cannot be squished (errors is non-empty).
   */
  function squish(input) {
    var vin = normalize(input);
    var result = {
      input: input,
      vin: vin,
      squish: null,
      region: null,
      checkDigit: null,
      errors: [],
      warnings: []
    };

    if (vin.length === 0) {
      result.errors.push('Empty input.');
      return result;
    }

    // I, O and Q are never used in a VIN (too easily confused with 1 and 0).
    var bad = vin.replace(/[A-HJ-NPR-Z0-9]/g, '');
    if (bad) {
      result.errors.push(
        'Contains ' + bad.split('').join(', ') +
        ' (I, O and Q are not used in VINs; did you mean 1 or 0?).'
      );
    }

    if (vin.length !== VIN_LENGTH) {
      var msg = vin.length + ' characters; a VIN has 17.';
      if (vin.length < VIN_LENGTH && vin.length >= 5) {
        msg += ' Pre-1981 VINs were shorter and have no standard squish VIN.';
      }
      result.errors.push(msg);
    }

    if (result.errors.length) return result;

    var region = getRegion(vin);
    var expected = computeCheckDigit(vin);
    var actual = vin.charAt(8);
    result.region = region.name;
    result.checkDigit = {
      actual: actual,
      expected: expected,
      valid: actual === expected,
      required: region.checkDigitRequired
    };
    result.squish = toSquish(vin);

    if (!result.checkDigit.valid && region.checkDigitRequired) {
      result.warnings.push(
        'Check digit is ' + actual + ', expected ' + expected +
        '. The VIN probably has a typo.'
      );
    }
    return result;
  }

  /** Analyse many VINs, one per line (blank lines ignored). */
  function squishMany(text) {
    return String(text == null ? '' : text)
      .split(/\r?\n/)
      .filter(function (line) { return line.trim() !== ''; })
      .map(squish);
  }

  return {
    normalize: normalize,
    computeCheckDigit: computeCheckDigit,
    getRegion: getRegion,
    toSquish: toSquish,
    squish: squish,
    squishMany: squishMany
  };
});
