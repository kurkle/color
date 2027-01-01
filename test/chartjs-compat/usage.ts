import type { ChartOptions } from 'chart.js'

import color, { Color } from '@kurkle/color'

// Chart.js 4.6.4 declares `getHoverColor(value: string): string`, with separate
// overloads returning `CanvasGradient` and `CanvasPattern` for those inputs.
// The implementation in dist/chunks/helpers.dataset.js is:
//
//   function getHoverColor(value) {
//     return isPatternOrGradient(value) ? value : new Color(value).saturate(0.5).darken(0.1).hexString();
//   }
//
// The string branch calls `hexString()`, which returns `undefined` for an
// invalid color string. The equivalent call is typed as `string | undefined`
// here, exposing the mismatch with Chart.js's declared `string` return type.
//
// @ts-expect-error The equivalent call can return undefined.
const chartjsVerbatim: string = new Color('#f00').saturate(0.5).darken(0.1).hexString()

// The pattern a consumer must actually use against @kurkle/color >= 0.5.
const corrected: string = new Color('#f00').saturate(0.5).darken(0.1).hexString() ?? '#f00'

// A corrected value is exactly what Chart.js expects wherever it accepts a
// color.
const opts: ChartOptions<'line'> = {
  elements: { line: { borderColor: corrected } },
}

// Rest of the public surface Chart.js and its plugins (e.g.
// chartjs-plugin-autocolors) rely on.
const valid: boolean = new Color('#f00').valid
const rgb = new Color('#f00').rgb
const rgbString: string | undefined = new Color('#f00').rgbString()
const hslString: string | undefined = new Color('#f00').hslString()
const mixed: Color = new Color('#f00').mix(new Color('#00f'), 0.5)
const cloned: Color = new Color('#f00').clone()
const alphaed: Color = new Color('#f00').alpha(0.5)

// The default export is the documented UMD entry point (README links to it
// as `import color from '@kurkle/color'`). Guards against stripInternal
// accidentally stripping it from the declarations again.
const fromFactory: Color = color('#f00')

void chartjsVerbatim
void opts
void valid
void rgb
void rgbString
void hslString
void mixed
void cloned
void alphaed
void fromFactory
