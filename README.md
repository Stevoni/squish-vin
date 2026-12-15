# squish-vin

Generate a squish VIN from a full VIN.

**Live page:** https://stevoni.github.io/squish-vin/

A squish VIN is a 10-character key made from a 17-character VIN: positions 1–8 plus positions 10–11. The check digit (position 9) and serial number (positions 12–17) are dropped.

```
1FD0X5GT8HED88162  ->  1FD0X5GTHE
```

## Features

- Paste one VIN or many (one per line); results update as you type.
- Cleans up pasted input: case, spaces, dashes, quotes and backticks.
- Rejects wrong lengths and the letters I, O and Q.
- Validates the check digit where it is mandatory (North America and China) and warns on a mismatch, which usually means a typo.
- Shows the region of manufacture from the first character.
- Copy one result, all squish VINs, or a CSV.
- Runs entirely in the browser; no data leaves the page.

## Limits

- Only 17-character VINs (1981 and later) can be squished. Older VINs had no standard format.
- Squish VINs are mainly a North American insurance key. The rule works on any 17-character VIN, but outside North America position 9 is often not a check digit.

## Using the library

`squish.js` works as a browser global (`window.SquishVIN`) or a CommonJS module:

```js
const SquishVIN = require('./squish.js');

SquishVIN.squish('1FD0X5GT8HED88162');
// {
//   input: '1FD0X5GT8HED88162',
//   vin: '1FD0X5GT8HED88162',
//   squish: '1FD0X5GTHE',
//   region: 'North America',
//   checkDigit: { actual: '8', expected: '8', valid: true, required: true },
//   errors: [],
//   warnings: []
// }

SquishVIN.squishMany('VIN1\nVIN2');  // array of results
SquishVIN.computeCheckDigit(vin);   // '0'-'9' or 'X'
SquishVIN.getRegion(vin);           // { name, checkDigitRequired }
```

`squish` is `null` when the input can't be squished; `errors` says why.

## Development

No dependencies. Requires Node 18+ for tests.

```
npm test
```

## CI and deployment

`.github/workflows/test-then-deploy.yml` runs the tests on every push and pull request. On a push to `main`, if the tests pass, it deploys `index.html` and `squish.js` to GitHub Pages. A failing test blocks the deploy.

One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

To redeploy without a code change: **Actions → Test then deploy → Run workflow**.
