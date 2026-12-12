import assert from 'node:assert/strict'
import { contrastRatio } from './color.mjs'

const FLAT_SHADOW = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px'

export async function verifyNestedCascade(cdp, baseUrl, { tokens, rgbToHex, assertHexClose }) {
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: 'light' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  })
  const nested = await cdp.evalExpr(`(async () => {
    document.documentElement.setAttribute('data-surface', 'oceanic');
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-contrast', 'normal');
    const outer = document.createElement('div');
    outer.setAttribute('data-surface', 'slate');
    outer.setAttribute('data-theme', 'dark');
    outer.setAttribute('data-contrast', 'more');
    const inner = document.createElement('div');
    inner.setAttribute('data-surface', 'oceanic');
    inner.setAttribute('data-theme', 'light');
    inner.setAttribute('data-contrast', 'normal');
    inner.style.backgroundColor = 'var(--background)';
    inner.style.color = 'var(--primary)';
    const innerHc = document.createElement('div');
    innerHc.setAttribute('data-contrast', 'more');
    innerHc.style.backgroundColor = 'var(--background)';
    innerHc.style.color = 'var(--primary)';
    const innerCard = document.createElement('div');
    innerCard.className = 'kf-card';
    inner.append(innerHc, innerCard);

    const sameElSlate = document.createElement('div');
    sameElSlate.setAttribute('data-surface', 'slate');
    sameElSlate.setAttribute('data-contrast', 'more');
    sameElSlate.style.backgroundColor = 'var(--background)';
    sameElSlate.style.color = 'var(--primary)';
    const oceanicWrap = document.createElement('div');
    oceanicWrap.setAttribute('data-surface', 'oceanic');
    oceanicWrap.setAttribute('data-theme', 'light');
    oceanicWrap.appendChild(sameElSlate);

    const compatLink = document.createElement('link');
    compatLink.rel = 'stylesheet';
    compatLink.href = ${JSON.stringify(`${baseUrl}/web/compat/shelfwake.css`)};
    document.head.appendChild(compatLink);
    await new Promise((r) => { compatLink.onload = r; });
    const compatProbe = document.createElement('div');
    compatProbe.setAttribute('data-contrast', 'more');
    compatProbe.style.color = 'var(--sw-primary)';
    compatProbe.style.backgroundColor = 'var(--sw-danger)';
    document.body.append(outer, oceanicWrap, compatProbe);
    outer.appendChild(inner);
    const out = {
      slateDarkBg: getComputedStyle(document.getElementById('nested-slate-dark')).backgroundColor,
      slateDarkBtnBg: getComputedStyle(document.getElementById('nested-primary-btn')).backgroundColor,
      slateDarkCardShadow: getComputedStyle(document.getElementById('nested-slate-card')).boxShadow,
      innerOceanicLightBg: getComputedStyle(inner).backgroundColor,
      innerOceanicLightPrimary: getComputedStyle(inner).color,
      threeLevelHcBg: getComputedStyle(innerHc).backgroundColor,
      threeLevelHcPrimary: getComputedStyle(innerHc).color,
      nestedOceanicCardShadow: getComputedStyle(innerCard).boxShadow,
      nestedOceanicCardRadius: getComputedStyle(innerCard).borderTopLeftRadius,
      oceanicToSlateHcBg: getComputedStyle(sameElSlate).backgroundColor,
      oceanicToSlateHcPrimary: getComputedStyle(sameElSlate).color,
      compatPrimaryHc: getComputedStyle(compatProbe).color,
      compatDangerHc: getComputedStyle(compatProbe).backgroundColor,
    };
    outer.remove();
    oceanicWrap.remove();
    compatProbe.remove();
    compatLink.remove();
    return out;
  })()`)
  assertHexClose(rgbToHex(nested.slateDarkBg), tokens.surfaces.slate.dark.background, 'Nested Slate Dark background')
  assertHexClose(rgbToHex(nested.slateDarkBtnBg), tokens.surfaces.slate.dark.primary, 'Nested Slate Dark primary')
  assert.equal(nested.slateDarkCardShadow, FLAT_SHADOW)
  assertHexClose(rgbToHex(nested.innerOceanicLightBg), tokens.surfaces.oceanic.light.background, 'dark > light background')
  assertHexClose(rgbToHex(nested.innerOceanicLightPrimary), tokens.surfaces.oceanic.light.primary, 'dark > light primary')
  assertHexClose(rgbToHex(nested.threeLevelHcBg), tokens.surfaces.oceanic.lightHighContrast.background, 'slate > oceanic > contrast bg')
  assertHexClose(rgbToHex(nested.threeLevelHcPrimary), tokens.surfaces.oceanic.lightHighContrast.primary, 'slate > oceanic > contrast primary')
  assert.ok(nested.nestedOceanicCardShadow !== 'none' && nested.nestedOceanicCardShadow !== FLAT_SHADOW, 'Nested Oceanic card inside Slate must restore shadow')
  assert.equal(nested.nestedOceanicCardRadius, '20px', 'Nested Oceanic card inside Slate must restore 20px radius')
  assertHexClose(rgbToHex(nested.oceanicToSlateHcBg), tokens.surfaces.slate.lightHighContrast.background, 'oceanic > slate+contrast bg')
  assertHexClose(rgbToHex(nested.oceanicToSlateHcPrimary), tokens.surfaces.slate.lightHighContrast.primary, 'oceanic > slate+contrast primary')
  assertHexClose(rgbToHex(nested.compatPrimaryHc), tokens.surfaces.oceanic.lightHighContrast.primary, 'compat --sw-primary HC')
  assertHexClose(rgbToHex(nested.compatDangerHc), tokens.surfaces.oceanic.lightHighContrast.danger, 'compat --sw-danger HC')

  const twBg = await cdp.evalExpr(`(async () => {
    const frame = document.createElement('iframe');
    frame.srcdoc = '<!doctype html><style>@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;</style>'
      + '<link rel="stylesheet" href="' + ${JSON.stringify(`${baseUrl}/web/kuroform.css`)} + '">'
      + '<link rel="stylesheet" href="' + ${JSON.stringify(`${baseUrl}/web/components.css`)} + '">'
      + '<style>@layer utilities { .tw-probe { background-color: rgb(12, 34, 56); } }</style>'
      + '<button class="kf-btn kf-btn-primary tw-probe" id="p">Probe</button>';
    document.body.appendChild(frame);
    await new Promise((r) => { frame.onload = r; });
    const bg = frame.contentWindow.getComputedStyle(frame.contentDocument.getElementById('p')).backgroundColor;
    frame.remove();
    return bg;
  })()`)
  assert.equal(twBg, 'rgb(12, 34, 56)', 'Pre-declared @layer utilities must override @layer kuroform.components')

  const edgeProbes = await cdp.evalExpr(`(async () => {
    const f = document.createElement('iframe');
    const link = (p) => '<link rel="stylesheet" href="' + ${JSON.stringify(baseUrl)} + p + '">';
    f.srcdoc = '<!doctype html>' + link('/web/kuroform.css') + link('/web/shadcn.css') + link('/web/components.css')
      + '<div id="sprobe" style="background:var(--accent);color:var(--kf-accent);border-color:var(--chart2)"></div>'
      + '<span id="sBadge" class="kf-badge kf-badge-accent">Accent</span>'
      + '<div id="sCallout" class="kf-callout kf-callout-info">Info</div>'
      + '<div id="flt" class="kf-floating">Floating</div>'
      + '<div id="densDef" style="height:var(--kf-control-height);width:var(--kf-table-head-height);padding-top:var(--kf-table-cell-pad-y);border-radius:var(--kf-tile-radius);border:1px solid var(--kf-subtle-control-border)"></div>'
      + '<div data-density="compact" id="densCmp" style="height:var(--kf-control-height);width:var(--kf-table-head-height);padding-top:var(--kf-table-cell-pad-y)"></div>'
      + '<div data-surface="slate" data-contrast="more" id="tileSlateHc" style="border-radius:var(--kf-tile-radius);border:1px solid var(--kf-subtle-control-border)"></div>'
      + '<div data-contrast="more"><div id="csys" data-contrast="system" style="background:var(--background)"></div></div>'
      + '<div data-theme="dark"><div data-theme="system"><div id="tsys" class="kf-card">Card</div></div></div>'
      + '<div id="darkCls" class="dark" style="background:var(--background)"><div id="dCard" class="kf-card"></div><div data-theme="light" id="dLight" style="background:var(--background)"><div id="dlCard" class="kf-card"></div></div><div data-theme="system" id="dSys" style="background:var(--background)"><div id="dSysCard" class="kf-card"></div></div></div>'
      + '<div data-surface="slate" id="sCard" style="border-radius:var(--kf-card-radius);box-shadow:var(--kf-card-shadow);border:1px solid var(--kf-card-elevated-border)"></div>'
      + '<div data-surface="slate" id="sRing" style="box-shadow:0 0 0 3px rgb(8, 126, 118), var(--kf-card-shadow)"></div>'
      + '<div data-contrast="more"><div id="hcElev" class="kf-card kf-card-elevated"></div></div>';
    document.body.appendChild(f);
    await new Promise((r) => { f.onload = r; });
    const g = (id) => f.contentWindow.getComputedStyle(f.contentDocument.getElementById(id));
    const [
      sCs, sBadgeCs, sCalloutCs, fltCs, densDefCs, densCmpCs, tileSlateHcCs,
      cSysCs, tSysCs, dClsCs, dCardCs, dLightCs, dlCardCs, dSysCs, dSysCardCs,
      sCardCs, sRingCs, hcElevCs,
    ] = [
      'sprobe', 'sBadge', 'sCallout', 'flt', 'densDef', 'densCmp', 'tileSlateHc',
      'csys', 'tsys', 'darkCls', 'dCard', 'dLight', 'dlCard', 'dSys', 'dSysCard',
      'sCard', 'sRing', 'hcElev',
    ].map(g);
    const out = {
      shadcnAccentMuted: sCs.backgroundColor, shadcnKfAccent: sCs.color, shadcnChart2: sCs.borderTopColor,
      badgeAccentBg: sBadgeCs.backgroundColor, badgeAccentFg: sBadgeCs.color, calloutInfoBorder: sCalloutCs.borderTopColor,
      fltBg: fltCs.backgroundColor, fltFg: fltCs.color, fltBorder: fltCs.borderTopColor, fltShadow: fltCs.boxShadow,
      defControlH: densDefCs.height, defHeadH: densDefCs.width, defCellPadY: densDefCs.paddingTop,
      defTileRadius: densDefCs.borderTopLeftRadius, defSubtleBorder: densDefCs.borderTopColor,
      cmpControlH: densCmpCs.height, cmpHeadH: densCmpCs.width, cmpCellPadY: densCmpCs.paddingTop,
      slateTileRadius: tileSlateHcCs.borderTopLeftRadius, hcSubtleBorder: tileSlateHcCs.borderTopColor,
      contrastSystemResetBg: cSysCs.backgroundColor, systemCardShadowInsideDark: tSysCs.boxShadow,
      darkClsBg: dClsCs.backgroundColor, darkClsCardShadow: dCardCs.boxShadow, darkClsCardRadius: dCardCs.borderTopLeftRadius,
      nestedLightInsideDarkBg: dLightCs.backgroundColor, nestedLightInsideDarkCardShadow: dlCardCs.boxShadow,
      nestedSystemInsideDarkBg: dSysCs.backgroundColor, nestedSystemInsideDarkCardShadow: dSysCardCs.boxShadow,
      slateCardRadius: sCardCs.borderTopLeftRadius, slateCardShadow: sCardCs.boxShadow, slateCardElevBorder: sCardCs.borderTopColor,
      slateRingShadow: sRingCs.boxShadow, hcElevBorder: hcElevCs.borderTopColor,
    };
    f.remove();
    return out;
  })()`)
  assertHexClose(rgbToHex(edgeProbes.shadcnAccentMuted), tokens.surfaces.oceanic.light.muted, 'shadcn --accent')
  assertHexClose(rgbToHex(edgeProbes.shadcnKfAccent), tokens.surfaces.oceanic.light.accent, 'shadcn --kf-accent')
  assertHexClose(rgbToHex(edgeProbes.shadcnChart2), tokens.surfaces.oceanic.light.chart2, 'shadcn --chart2')
  assertHexClose(rgbToHex(edgeProbes.badgeAccentFg), tokens.surfaces.oceanic.light.accent, '.kf-badge-accent uses --kf-accent alongside shadcn.css')
  assert.ok(contrastRatio(rgbToHex(edgeProbes.badgeAccentFg), rgbToHex(edgeProbes.badgeAccentBg)) >= 4.5, '.kf-badge-accent must pass AA alongside shadcn.css')
  assertHexClose(rgbToHex(edgeProbes.calloutInfoBorder), tokens.surfaces.oceanic.light.accent, '.kf-callout-info uses --kf-accent alongside shadcn.css')
  assertHexClose(rgbToHex(edgeProbes.fltBg), tokens.surfaces.oceanic.light.elevated, '.kf-floating background')
  assertHexClose(rgbToHex(edgeProbes.fltFg), tokens.surfaces.oceanic.light.foreground, '.kf-floating foreground')
  assertHexClose(rgbToHex(edgeProbes.fltBorder), tokens.surfaces.oceanic.light.borderStrong, '.kf-floating borderStrong')
  assert.ok(edgeProbes.fltShadow !== 'none' && edgeProbes.fltShadow !== FLAT_SHADOW, '.kf-floating retains large shadow')
  assert.equal(edgeProbes.defControlH, '36px', 'comfortable --kf-control-height')
  assert.equal(edgeProbes.defHeadH, '40px', 'comfortable --kf-table-head-height')
  assert.equal(edgeProbes.defCellPadY, '12px', 'comfortable --kf-table-cell-pad-y')
  assert.equal(edgeProbes.cmpControlH, '32px', 'compact --kf-control-height')
  assert.equal(edgeProbes.cmpHeadH, '32px', 'compact --kf-table-head-height')
  assert.equal(edgeProbes.cmpCellPadY, '8px', 'compact --kf-table-cell-pad-y')
  assert.equal(edgeProbes.defTileRadius, '12px', 'oceanic --kf-tile-radius')
  assert.equal(edgeProbes.slateTileRadius, '8px', 'slate --kf-tile-radius')
  assert.equal(edgeProbes.defSubtleBorder, 'rgba(0, 0, 0, 0)', 'normal contrast --kf-subtle-control-border is transparent')
  assertHexClose(rgbToHex(edgeProbes.hcSubtleBorder), tokens.surfaces.slate.lightHighContrast.borderStrong, 'high contrast --kf-subtle-control-border uses borderStrong')
  assertHexClose(rgbToHex(edgeProbes.contrastSystemResetBg), tokens.surfaces.oceanic.light.background, 'nested data-contrast=system')
  assert.ok(edgeProbes.systemCardShadowInsideDark !== 'none' && edgeProbes.systemCardShadowInsideDark !== FLAT_SHADOW, 'nested data-theme=system in light OS restores shadow')
  assertHexClose(rgbToHex(edgeProbes.darkClsBg), tokens.surfaces.oceanic.dark.background, '.dark class background')
  assert.equal(edgeProbes.darkClsCardShadow, FLAT_SHADOW, '.dark class flattens oceanic card shadow')
  assert.equal(edgeProbes.darkClsCardRadius, '20px', 'oceanic --kf-card-radius stays 20px')
  assertHexClose(rgbToHex(edgeProbes.nestedLightInsideDarkBg), tokens.surfaces.oceanic.light.background, 'nested [data-theme=light] inside .dark')
  assert.ok(edgeProbes.nestedLightInsideDarkCardShadow !== 'none' && edgeProbes.nestedLightInsideDarkCardShadow !== FLAT_SHADOW, 'nested [data-theme=light] inside .dark restores card shadow')
  assertHexClose(rgbToHex(edgeProbes.nestedSystemInsideDarkBg), tokens.surfaces.oceanic.light.background, 'nested [data-theme=system] inside .dark on light OS')
  assert.ok(edgeProbes.nestedSystemInsideDarkCardShadow !== 'none' && edgeProbes.nestedSystemInsideDarkCardShadow !== FLAT_SHADOW, 'nested [data-theme=system] inside .dark restores card shadow')
  assert.equal(edgeProbes.slateCardRadius, '12px', 'slate --kf-card-radius is 12px')
  assert.equal(edgeProbes.slateCardShadow, FLAT_SHADOW, 'slate --kf-card-shadow is transparent zero shadow')
  assert.ok(edgeProbes.slateRingShadow.includes('rgb(8, 126, 118)'), 'focus ring composes alongside flat --kf-card-shadow')
  assertHexClose(rgbToHex(edgeProbes.slateCardElevBorder), tokens.surfaces.slate.light.borderStrong, 'slate --kf-card-elevated-border')
  assertHexClose(rgbToHex(edgeProbes.hcElevBorder), tokens.surfaces.oceanic.lightHighContrast.border, 'nested data-contrast=more elevated card border')
}
