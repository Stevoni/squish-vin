'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const SquishVIN = require('../squish.js');

test('squishes known VINs (positions 1-8 + 10-11)', () => {
  const cases = {
    '1FD0X5GT8HED88162': '1FD0X5GTHE',
    '1FDUF5GY5BEC88382': '1FDUF5GYBE',
    '1FDAF5HR3AEB09717': '1FDAF5HRAE',
    '2GC4YPE7XR1254616': '2GC4YPE7R1',
    '1HGCM82633A004352': '1HGCM8263A',
  };
  for (const [vin, expected] of Object.entries(cases)) {
    const r = SquishVIN.squish(vin);
    assert.equal(r.squish, expected, vin);
    assert.deepEqual(r.errors, [], vin);
    assert.deepEqual(r.warnings, [], vin);
  }
});

test('squish VIN is always 10 characters', () => {
  assert.equal(SquishVIN.squish('1FD0X5GT8HED88162').squish.length, 10);
});

test('normalizes case, whitespace and pasted punctuation', () => {
  assert.equal(SquishVIN.squish('  1fd0x5gt8hed88162 ').squish, '1FD0X5GTHE');
  assert.equal(SquishVIN.squish('`2GC4YPE7XR1254616`').squish, '2GC4YPE7R1');
  assert.equal(SquishVIN.squish('1FD-0X5-GT8-HED-88162').squish, '1FD0X5GTHE');
  assert.equal(SquishVIN.normalize(null), '');
});

test('computes check digits, including X', () => {
  assert.equal(SquishVIN.computeCheckDigit('1FD0X5GT8HED88162'), '8');
  assert.equal(SquishVIN.computeCheckDigit('2GC4YPE7XR1254616'), 'X');
  assert.equal(SquishVIN.computeCheckDigit('11111111111111111'), '1');
});

test('rejects wrong lengths', () => {
  const long = SquishVIN.squish('F2GC4YPE7XR1254616');
  assert.equal(long.squish, null);
  assert.match(long.errors[0], /18 characters/);

  const short = SquishVIN.squish('1FD0X5GT8HED8816');
  assert.equal(short.squish, null);
  assert.match(short.errors[0], /16 characters/);
});

test('flags pre-1981 length VINs', () => {
  const r = SquishVIN.squish('F10GCB12345');
  assert.equal(r.squish, null);
  assert.match(r.errors.join(' '), /Pre-1981/);
});

test('rejects I, O and Q', () => {
  const r = SquishVIN.squish('1FD0X5GT8HEO88162');
  assert.equal(r.squish, null);
  assert.match(r.errors[0], /Contains O/);
});

test('rejects empty input', () => {
  const r = SquishVIN.squish('   ');
  assert.equal(r.squish, null);
  assert.deepEqual(r.errors, ['Empty input.']);
});

test('warns on bad check digit where it is required (North America)', () => {
  const r = SquishVIN.squish('1FD0X5GT9HED88162');
  assert.equal(r.squish, '1FD0X5GTHE');
  assert.equal(r.checkDigit.valid, false);
  assert.equal(r.checkDigit.required, true);
  assert.match(r.warnings[0], /expected 8/);
});

test('warns on bad check digit where it is required (China)', () => {
  const good = SquishVIN.squish('LVSHCAMB3CE000001');
  assert.equal(good.region, 'China');
  assert.equal(good.checkDigit.valid, true);
  assert.deepEqual(good.warnings, []);

  const bad = SquishVIN.squish('LVSHCAMB0CE000001');
  assert.equal(bad.checkDigit.required, true);
  assert.match(bad.warnings[0], /expected 3/);
});

test('does not warn on check digit outside NA/China', () => {
  const r = SquishVIN.squish('WVWZZZ1JZXW000001');
  assert.equal(r.region, 'Europe');
  assert.equal(r.squish, 'WVWZZZ1JXW');
  assert.equal(r.checkDigit.valid, false);
  assert.equal(r.checkDigit.required, false);
  assert.deepEqual(r.warnings, []);
});

test('detects region from first character', () => {
  const regions = {
    '1': 'North America', '5': 'North America',
    'J': 'Asia', 'K': 'Asia', 'L': 'China', 'R': 'Asia',
    'S': 'Europe', 'W': 'Europe', 'Z': 'Europe',
    'A': 'Africa', 'H': 'Africa',
    '6': 'Oceania', '7': 'Oceania',
    '8': 'South America', '9': 'South America',
  };
  for (const [c, name] of Object.entries(regions)) {
    assert.equal(SquishVIN.getRegion(c).name, name, c);
  }
});

test('squishMany handles one VIN per line and skips blanks', () => {
  const results = SquishVIN.squishMany('1FD0X5GT8HED88162\r\n\n  \n1FDUF5GY5BEC88382\nBADVIN');
  assert.equal(results.length, 3);
  assert.equal(results[0].squish, '1FD0X5GTHE');
  assert.equal(results[1].squish, '1FDUF5GYBE');
  assert.equal(results[2].squish, null);
});
