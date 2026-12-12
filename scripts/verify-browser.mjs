import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { findChromeBinary, launchPageCdp, startStaticServer } from './lib/cdp.mjs'
import { contrastRatio } from './lib/color.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const TOKENS = JSON.parse(readFileSync(resolve(ROOT, 'tokens/source.json'), 'utf8'))

function rgbToHex(rgb) {
  const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  assert.ok(m, `Expected rgb() string, got ${rgb}`)
  return '#' + [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('')
}

function assertHexClose(actualHex, expectedHex, label) {
  const a = [1, 3, 5].map((i) => Number.parseInt(actualHex.slice(i, i + 2), 16))
  const e = [1, 3, 5].map((i) => Number.parseInt(expectedHex.slice(i, i + 2), 16))
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(a[i] - e[i]) <= 1, `${label}: got ${actualHex}, expected ${expectedHex}`)
  }
}

async function verifyStructureAndFont(cdp) {
  const s = await cdp.evalExpr(`(() => {
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(el => Number(el.tagName[1]));
    const probe = document.getElementById('btn-layer-probe');
    const skip = document.querySelector('.kf-skip-link');
    return {
      fontLoaded: [...document.fonts].some(f => f.family.includes('Shelfwake Title') && f.status === 'loaded'),
      headings,
      hasLandmarks: Boolean(
        document.querySelector('main')
        && document.querySelector('header')
        && document.querySelector('[role="group"][aria-label="Specimen controls"]'),
      ),
      hasSkipLink: Boolean(skip && skip.getAttribute('href') === '#main-content'),
      layerOverrideBg: getComputedStyle(probe).backgroundColor,
    };
  })()`)
  assert.ok(s.fontLoaded, 'Shelfwake Title webfont must load')
  assert.ok(s.hasLandmarks && s.hasSkipLink)
  for (let i = 1; i < s.headings.length; i++) {
    assert.ok(s.headings[i] <= s.headings[i - 1] + 1, `Skipped heading level in ${JSON.stringify(s.headings)}`)
  }
  assertHexClose(
    rgbToHex(s.layerOverrideBg),
    TOKENS.surfaces.oceanic.light.accent,
    'Unlayered utility must override @layer kuroform.components',
  )
}

async function verifyEightModes(cdp) {
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  let checkedModes = 0
  for (const surface of ['oceanic', 'slate']) {
    for (const theme of ['light', 'dark']) {
      for (const contrastMode of ['normal', 'more']) {
        const modeKey =
          theme === 'dark'
            ? contrastMode === 'more'
              ? 'darkHighContrast'
              : 'dark'
            : contrastMode === 'more'
              ? 'lightHighContrast'
              : 'light'
        const expected = TOKENS.surfaces[surface][modeKey]
        const res = await cdp.evalExpr(`(() => {
          document.documentElement.setAttribute('data-surface', ${JSON.stringify(surface)});
          document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)});
          document.documentElement.setAttribute('data-contrast', ${JSON.stringify(contrastMode)});
          const body = getComputedStyle(document.body);
          const btn = getComputedStyle(document.getElementById('btn-primary'));
          const cardElev = getComputedStyle(document.getElementById('card-elevated'));
          const callout = getComputedStyle(document.getElementById('callout-info'));
          const badge = getComputedStyle(document.getElementById('badge-success'));
          const badgeSolid = getComputedStyle(document.getElementById('badge-solid-primary'));
          return {
            bodyBg: body.backgroundColor,
            bodyFg: body.color,
            btnBg: btn.backgroundColor,
            btnFg: btn.color,
            cardElevShadow: cardElev.boxShadow,
            cardElevRadius: cardElev.borderTopLeftRadius,
            calloutBg: callout.backgroundColor,
            calloutFg: callout.color,
            badgeBg: badge.backgroundColor,
            badgeFg: badge.color,
            badgeSolidBg: badgeSolid.backgroundColor,
            badgeSolidFg: badgeSolid.color,
          };
        })()`)

        const minText = contrastMode === 'more' ? 7.0 : 4.5
        assertHexClose(rgbToHex(res.bodyBg), expected.background, `${surface}.${modeKey}.background`)
        assertHexClose(rgbToHex(res.bodyFg), expected.foreground, `${surface}.${modeKey}.foreground`)
        assertHexClose(rgbToHex(res.btnBg), expected.primary, `${surface}.${modeKey}.primary`)
        assert.ok(contrastRatio(rgbToHex(res.bodyFg), rgbToHex(res.bodyBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.btnFg), rgbToHex(res.btnBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.calloutFg), rgbToHex(res.calloutBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.badgeFg), rgbToHex(res.badgeBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.badgeSolidFg), rgbToHex(res.badgeSolidBg)) >= minText)
        const FLAT_SHADOW = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px'
        if (surface === 'oceanic' && theme === 'light') {
          assert.ok(res.cardElevShadow !== 'none' && res.cardElevShadow !== FLAT_SHADOW, 'Oceanic light elevated card needs shadow')
        } else {
          assert.equal(res.cardElevShadow, FLAT_SHADOW, `${surface}.${theme} card must remain flat`)
        }
        assert.equal(res.cardElevRadius, surface === 'oceanic' ? '20px' : '12px')
        checkedModes++
      }
    }
  }
  await cdp.send('Emulation.setEmulatedMedia', { features: [] })
  return checkedModes
}

async function verifyNestedCascade(cdp, baseUrl) {
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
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
  const FLAT_SHADOW = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px'
  assertHexClose(rgbToHex(nested.slateDarkBg), TOKENS.surfaces.slate.dark.background, 'Nested Slate Dark background')
  assertHexClose(rgbToHex(nested.slateDarkBtnBg), TOKENS.surfaces.slate.dark.primary, 'Nested Slate Dark primary')
  assert.equal(nested.slateDarkCardShadow, FLAT_SHADOW)
  assertHexClose(rgbToHex(nested.innerOceanicLightBg), TOKENS.surfaces.oceanic.light.background, 'dark > light background')
  assertHexClose(rgbToHex(nested.innerOceanicLightPrimary), TOKENS.surfaces.oceanic.light.primary, 'dark > light primary')
  assertHexClose(rgbToHex(nested.threeLevelHcBg), TOKENS.surfaces.oceanic.lightHighContrast.background, 'slate > oceanic > contrast bg')
  assertHexClose(rgbToHex(nested.threeLevelHcPrimary), TOKENS.surfaces.oceanic.lightHighContrast.primary, 'slate > oceanic > contrast primary')
  assert.ok(nested.nestedOceanicCardShadow !== 'none' && nested.nestedOceanicCardShadow !== FLAT_SHADOW, 'Nested Oceanic card inside Slate must restore shadow')
  assert.equal(nested.nestedOceanicCardRadius, '20px', 'Nested Oceanic card inside Slate must restore 20px radius')
  assertHexClose(rgbToHex(nested.oceanicToSlateHcBg), TOKENS.surfaces.slate.lightHighContrast.background, 'oceanic > slate+contrast bg')
  assertHexClose(rgbToHex(nested.oceanicToSlateHcPrimary), TOKENS.surfaces.slate.lightHighContrast.primary, 'oceanic > slate+contrast primary')
  assertHexClose(rgbToHex(nested.compatPrimaryHc), TOKENS.surfaces.oceanic.lightHighContrast.primary, 'compat --sw-primary HC')
  assertHexClose(rgbToHex(nested.compatDangerHc), TOKENS.surfaces.oceanic.lightHighContrast.danger, 'compat --sw-danger HC')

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
      + '<div data-contrast="more"><div id="csys" data-contrast="system" style="background:var(--background)"></div></div>'
      + '<div data-theme="dark"><div data-theme="system"><div id="tsys" class="kf-card">Card</div></div></div>'
      + '<div id="darkCls" class="dark" style="background:var(--background)"><div id="dCard" class="kf-card"></div><div data-theme="light" id="dLight" style="background:var(--background)"><div id="dlCard" class="kf-card"></div></div></div>'
      + '<div data-surface="slate" id="sCard" style="border-radius:var(--kf-card-radius);box-shadow:var(--kf-card-shadow);border:1px solid var(--kf-card-elevated-border)"></div>'
      + '<div data-surface="slate" id="sRing" style="box-shadow:0 0 0 3px rgb(8, 126, 118), var(--kf-card-shadow)"></div>'
      + '<div data-contrast="more"><div id="hcElev" class="kf-card kf-card-elevated"></div></div>';
    document.body.appendChild(f);
    await new Promise((r) => { f.onload = r; });
    const g = (id) => f.contentWindow.getComputedStyle(f.contentDocument.getElementById(id));
    const [sCs, cSysCs, tSysCs, dClsCs, dCardCs, dLightCs, dlCardCs, sCardCs, sRingCs, hcElevCs] = ['sprobe', 'csys', 'tsys', 'darkCls', 'dCard', 'dLight', 'dlCard', 'sCard', 'sRing', 'hcElev'].map(g);
    const out = {
      shadcnAccentMuted: sCs.backgroundColor, shadcnKfAccent: sCs.color, shadcnChart2: sCs.borderTopColor,
      contrastSystemResetBg: cSysCs.backgroundColor, systemCardShadowInsideDark: tSysCs.boxShadow,
      darkClsBg: dClsCs.backgroundColor, darkClsCardShadow: dCardCs.boxShadow, darkClsCardRadius: dCardCs.borderTopLeftRadius,
      nestedLightInsideDarkBg: dLightCs.backgroundColor, nestedLightInsideDarkCardShadow: dlCardCs.boxShadow,
      slateCardRadius: sCardCs.borderTopLeftRadius, slateCardShadow: sCardCs.boxShadow, slateCardElevBorder: sCardCs.borderTopColor,
      slateRingShadow: sRingCs.boxShadow, hcElevBorder: hcElevCs.borderTopColor,
    };
    f.remove();
    return out;
  })()`)
  assertHexClose(rgbToHex(edgeProbes.shadcnAccentMuted), TOKENS.surfaces.oceanic.light.muted, 'shadcn --accent')
  assertHexClose(rgbToHex(edgeProbes.shadcnKfAccent), TOKENS.surfaces.oceanic.light.accent, 'shadcn --kf-accent')
  assertHexClose(rgbToHex(edgeProbes.shadcnChart2), TOKENS.surfaces.oceanic.light.chart2, 'shadcn --chart2')
  assertHexClose(rgbToHex(edgeProbes.contrastSystemResetBg), TOKENS.surfaces.oceanic.light.background, 'nested data-contrast=system')
  assert.ok(edgeProbes.systemCardShadowInsideDark !== 'none' && edgeProbes.systemCardShadowInsideDark !== FLAT_SHADOW, 'nested data-theme=system in light OS restores shadow')
  assertHexClose(rgbToHex(edgeProbes.darkClsBg), TOKENS.surfaces.oceanic.dark.background, '.dark class background')
  assert.equal(edgeProbes.darkClsCardShadow, FLAT_SHADOW, '.dark class flattens oceanic card shadow')
  assert.equal(edgeProbes.darkClsCardRadius, '20px', 'oceanic --kf-card-radius stays 20px')
  assertHexClose(rgbToHex(edgeProbes.nestedLightInsideDarkBg), TOKENS.surfaces.oceanic.light.background, 'nested [data-theme=light] inside .dark')
  assert.ok(edgeProbes.nestedLightInsideDarkCardShadow !== 'none' && edgeProbes.nestedLightInsideDarkCardShadow !== FLAT_SHADOW, 'nested [data-theme=light] inside .dark restores card shadow')
  assert.equal(edgeProbes.slateCardRadius, '12px', 'slate --kf-card-radius is 12px')
  assert.equal(edgeProbes.slateCardShadow, FLAT_SHADOW, 'slate --kf-card-shadow is transparent zero shadow')
  assert.ok(edgeProbes.slateRingShadow.includes('rgb(8, 126, 118)'), 'focus ring composes alongside flat --kf-card-shadow')
  assertHexClose(rgbToHex(edgeProbes.slateCardElevBorder), TOKENS.surfaces.slate.light.borderStrong, 'slate --kf-card-elevated-border')
  assertHexClose(rgbToHex(edgeProbes.hcElevBorder), TOKENS.surfaces.oceanic.lightHighContrast.border, 'nested data-contrast=more elevated card border')
}

async function verifyMediaKeyboardAndReflow(cdp) {
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  assert.notEqual(await cdp.evalExpr(`getComputedStyle(document.getElementById('btn-primary')).transitionDuration`), '0s')

  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-contrast', value: 'more' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  })
  const mediaRes = await cdp.evalExpr(`(() => {
    document.documentElement.removeAttribute('data-surface');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-contrast');
    return {
      bodyBg: getComputedStyle(document.body).backgroundColor,
      durationBase: getComputedStyle(document.documentElement).getPropertyValue('--kf-duration-base').trim(),
      btnTransition: getComputedStyle(document.getElementById('btn-primary')).transitionDuration,
    };
  })()`)
  assertHexClose(rgbToHex(mediaRes.bodyBg), TOKENS.surfaces.oceanic.darkHighContrast.background, 'Emulated dark+HC')
  assert.equal(mediaRes.durationBase, '0ms')
  assert.equal(mediaRes.btnTransition, '0s')

  const normalOverride = await cdp.evalExpr(`(() => {
    document.documentElement.setAttribute('data-contrast', 'normal');
    return getComputedStyle(document.body).backgroundColor;
  })()`)
  assertHexClose(rgbToHex(normalOverride), TOKENS.surfaces.oceanic.dark.background, 'data-contrast=normal override')

  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  const fcBadge = await cdp.evalExpr(`(() => {
    const cs = getComputedStyle(document.getElementById('badge-success'));
    return { style: cs.borderTopStyle, width: cs.borderTopWidth };
  })()`)
  assert.equal(fcBadge.style, 'solid')
  assert.equal(fcBadge.width, '1px')
  await cdp.send('Emulation.setEmulatedMedia', { features: [] })

  await cdp.evalExpr(`document.getElementById('btn-open-dialog').focus()`)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' })
  const focusInfo = await cdp.evalExpr(`(() => {
    const el = document.activeElement;
    return { id: el?.id || null, outline: getComputedStyle(el).outlineStyle };
  })()`)
  assert.equal(focusInfo.id, 'btn-layer-probe')
  assert.notEqual(focusInfo.outline, 'none')

  await cdp.evalExpr(`document.getElementById('demo-dialog').showModal()`)
  assert.equal(await cdp.evalExpr(`document.getElementById('demo-dialog').open`), true)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  assert.equal(await cdp.evalExpr(`!document.getElementById('demo-dialog').open`), true)

  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 2, mobile: true })
  await cdp.evalExpr(`document.documentElement.setAttribute('data-density', 'compact')`)
  assert.equal(await cdp.evalExpr(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), true)
  const targetHeight = await cdp.evalExpr(`document.getElementById('btn-primary').getBoundingClientRect().height`)
  const fieldHeight = await cdp.evalExpr(`document.getElementById('field-valid').getBoundingClientRect().height`)
  assert.ok(targetHeight >= 44, `Touch button height ${targetHeight}px < 44px`)
  assert.ok(fieldHeight >= 44, `Touch field height ${fieldHeight}px < 44px`)
  return targetHeight
}

async function runChecks() {
  const chrome = findChromeBinary()
  assert.ok(chrome, 'Headless Chromium binary not found ($CHROME_PATH)')
  const userDataDir = mkdtempSync(resolve(tmpdir(), 'kuroform-chrome-'))
  const { server, baseUrl } = await startStaticServer(ROOT)
  let ws
  let child
  try {
    const launched = await launchPageCdp(chrome, userDataDir)
    child = launched.child
    ws = launched.ws
    const { cdp } = launched
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Network.enable')
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })

    const loadDone = new Promise((res) => {
      const timer = setInterval(() => {
        if (cdp.events.some((e) => e.method === 'Page.loadEventFired')) {
          clearInterval(timer)
          res()
        }
      }, 25)
    })
    await cdp.send('Page.navigate', { url: `${baseUrl}/specimen/index.html` })
    await loadDone
    await cdp.evalExpr(`(() => {
      document.documentElement.setAttribute('data-surface', 'oceanic');
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.setAttribute('data-contrast', 'normal');
      return document.fonts.ready.then(() => true);
    })()`)

    await verifyStructureAndFont(cdp)
    const checkedModes = await verifyEightModes(cdp)
    await verifyNestedCascade(cdp, baseUrl)
    const targetHeight = await verifyMediaKeyboardAndReflow(cdp)

    const errs = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error'))
    const badHttp = cdp.events.filter((e) => e.method === 'Network.responseReceived' && e.params?.response?.status >= 400)
    assert.equal(errs.length, 0)
    assert.equal(badHttp.length, 0)

    console.log(
      JSON.stringify({
        status: 'PASS',
        checkedModes,
        nestedCascade: 'PASS',
        emulatedMedia: 'PASS',
        keyboardAndDialog: 'PASS',
        reflow320px: 'PASS',
        coarseTouchTargetPx: targetHeight,
      }),
    )
  } finally {
    if (ws && ws.readyState === WebSocket.OPEN) ws.close()
    if (child) {
      await new Promise((resolveKill) => {
        if (child.exitCode !== null) return resolveKill()
        child.once('exit', resolveKill)
        child.kill('SIGKILL')
        setTimeout(resolveKill, 500)
      })
    }
    server.close()
    rmSync(userDataDir, { recursive: true, force: true })
  }
}

runChecks().catch((err) => {
  console.error(err)
  process.exit(1)
})
