import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const frontendRoot = join(__dirname, '..');

const APP_CSS_PATH = process.env.CONTRAST_APP_CSS || join(frontendRoot, 'src', 'App.css');
const ADMIN_CSS_PATH =
  process.env.CONTRAST_ADMIN_CSS || join(frontendRoot, 'src', 'styles', 'Admin.css');

const MIN_NON_TEXT_CONTRAST = 3.0;
const MIN_FOCUS_OUTLINE_PX = 2;

const failures = [];

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Parse top-level and nested CSS style rules without external dependencies.
 * Returns an array of { selector, declarations, atRule } objects.
 */
function parseRules(css) {
  const cleaned = stripComments(css);
  const rules = [];

  function walk(input, atRule = null) {
    let i = 0;
    const len = input.length;

    while (i < len) {
      while (i < len && /\s/.test(input[i])) i++;
      if (i >= len) break;

      const braceOpen = input.indexOf('{', i);
      const semi = input.indexOf(';', i);

      // Handle top-level @import / @charset without blocks
      if (semi !== -1 && (braceOpen === -1 || semi < braceOpen)) {
        i = semi + 1;
        continue;
      }
      if (braceOpen === -1) break;

      const prelude = input.slice(i, braceOpen).trim();
      let depth = 1;
      let j = braceOpen + 1;
      while (j < len && depth > 0) {
        if (input[j] === '{') depth++;
        else if (input[j] === '}') depth--;
        j++;
      }

      const body = input.slice(braceOpen + 1, j - 1);
      if (prelude.startsWith('@')) {
        walk(body, prelude);
      } else {
        const declarations = parseDeclarations(body);
        rules.push({ selector: prelude, declarations, atRule });
      }
      i = j;
    }
  }

  walk(cleaned);
  return rules;
}

function parseDeclarations(body) {
  const decls = new Map();
  for (const part of body.split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (prop && val) {
      decls.set(prop, val);
    }
  }
  return decls;
}

function splitSelectors(selectorList) {
  return selectorList
    .split(',')
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
}

function extractTokens(rules, targetSelectors) {
  const tokens = new Map();
  for (const rule of rules) {
    if (rule.atRule) continue;
    const selectors = splitSelectors(rule.selector);
    if (!selectors.some((sel) => targetSelectors.includes(sel))) continue;
    for (const [prop, val] of rule.declarations.entries()) {
      if (prop.startsWith('--')) {
        tokens.set(prop, val);
      }
    }
  }
  return tokens;
}

function resolveCssValue(rawValue, tokens, depth = 0) {
  if (!rawValue || depth > 8) return rawValue;
  const trimmed = rawValue.trim();
  const varMatch = trimmed.match(/^var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*([^)]+))?\s*\)$/);
  if (!varMatch) return trimmed;
  const [, varName, fallback] = varMatch;
  if (tokens.has(varName)) {
    return resolveCssValue(tokens.get(varName), tokens, depth + 1);
  }
  if (fallback) {
    return resolveCssValue(fallback, tokens, depth + 1);
  }
  return trimmed;
}

function parseColor(colorStr) {
  if (!colorStr) return null;
  const value = colorStr.trim().toLowerCase();

  const hex3 = value.match(/^#([0-9a-f]{3})$/);
  if (hex3) {
    const [r, g, b] = hex3[1].split('').map((c) => parseInt(c + c, 16));
    return { r, g, b, a: 1 };
  }

  const hex6 = value.match(/^#([0-9a-f]{6})$/);
  if (hex6) {
    const h = hex6[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }

  const rgbMatch = value.match(
    /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/
  );
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
      a: rgbMatch[4] === undefined ? 1 : Number(rgbMatch[4]),
    };
  }

  return null;
}

function compositeOver(fg, bg) {
  const a = fg.a;
  return {
    r: a * fg.r + (1 - a) * bg.r,
    g: a * fg.g + (1 - a) * bg.g,
    b: a * fg.b + (1 - a) * bg.b,
    a: 1,
  };
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fgColor, bgColor) {
  const effectiveFg = fgColor.a < 1 ? compositeOver(fgColor, bgColor) : fgColor;
  const l1 = relativeLuminance(effectiveFg);
  const l2 = relativeLuminance(bgColor);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractBorderColorValue(declarations) {
  if (declarations.has('border-color')) {
    return declarations.get('border-color');
  }
  const border = declarations.get('border');
  if (!border) return null;
  const varMatch = border.match(/var\([^)]+\)/);
  if (varMatch) return varMatch[0];
  const rgbaMatch = border.match(/rgba?\([^)]+\)/);
  if (rgbaMatch) return rgbaMatch[0];
  const hexMatch = border.match(/#[0-9a-fA-F]{3,6}\b/);
  if (hexMatch) return hexMatch[0];
  return null;
}

function collectDeclarationsForSelector(rules, targetSelector) {
  const merged = new Map();
  let found = false;
  for (const rule of rules) {
    if (rule.atRule) continue;
    const selectors = splitSelectors(rule.selector);
    if (selectors.includes(targetSelector)) {
      found = true;
      for (const [prop, val] of rule.declarations.entries()) {
        merged.set(prop, val);
      }
    }
  }
  return found ? merged : null;
}

function checkTokenPairs(label, tokens, tokenName, surfaceNames) {
  const rawToken = tokens.get(tokenName);
  if (!rawToken) {
    failures.push(`${label}: Missing required interactive border token "${tokenName}".`);
    return;
  }
  const tokenColor = parseColor(resolveCssValue(rawToken, tokens));
  if (!tokenColor) {
    failures.push(`${label}: Could not parse color for "${tokenName}" ("${rawToken}").`);
    return;
  }

  for (const surfaceName of surfaceNames) {
    const rawSurface = tokens.get(surfaceName);
    if (!rawSurface) {
      failures.push(`${label}: Missing surface token "${surfaceName}".`);
      continue;
    }
    const surfaceColor = parseColor(resolveCssValue(rawSurface, tokens));
    if (!surfaceColor) {
      failures.push(`${label}: Could not parse color for "${surfaceName}" ("${rawSurface}").`);
      continue;
    }
    const ratio = contrastRatio(tokenColor, surfaceColor);
    console.log(
      `[contrast-check] ${label} token ${tokenName} (${rawToken}) on ${surfaceName} (${rawSurface}): ${ratio.toFixed(2)}:1`
    );
    if (ratio < MIN_NON_TEXT_CONTRAST) {
      failures.push(
        `${label}: Token ${tokenName} (${rawToken}) on ${surfaceName} (${rawSurface}) measures ${ratio.toFixed(2)}:1, below ${MIN_NON_TEXT_CONTRAST.toFixed(1)}:1 WCAG 2.2 SC 1.4.11 minimum.`
      );
    }
  }
}

function checkSelectorBorders(label, rules, tokens, checks) {
  for (const check of checks) {
    const declarations = collectDeclarationsForSelector(rules, check.selector);
    if (!declarations) {
      failures.push(`${label}: Expected selector "${check.selector}" not found.`);
      continue;
    }

    const rawBorder = extractBorderColorValue(declarations);
    if (!rawBorder) {
      failures.push(
        `${label}: Selector "${check.selector}" does not declare a border or border-color.`
      );
      continue;
    }

    const resolvedBorder = resolveCssValue(rawBorder, tokens);
    const borderColor = parseColor(resolvedBorder);
    if (!borderColor) {
      failures.push(
        `${label}: Could not parse border color "${rawBorder}" (resolved "${resolvedBorder}") for "${check.selector}".`
      );
      continue;
    }

    const resolvedBase = resolveCssValue(check.surface, tokens);
    let surfaceColor = parseColor(resolvedBase);
    if (!surfaceColor) {
      failures.push(`${label}: Could not parse surface "${check.surface}" for "${check.selector}".`);
      continue;
    }

    if (check.overlay) {
      const overlayColor = parseColor(resolveCssValue(check.overlay, tokens));
      if (overlayColor) {
        surfaceColor = compositeOver(overlayColor, surfaceColor);
      }
    }

    const ratio = contrastRatio(borderColor, surfaceColor);
    console.log(
      `[contrast-check] ${label} ${check.selector} (${rawBorder} -> ${resolvedBorder}) on ${check.surfaceLabel || check.surface}: ${ratio.toFixed(2)}:1`
    );

    if (ratio < MIN_NON_TEXT_CONTRAST) {
      failures.push(
        `${label}: Selector "${check.selector}" border (${rawBorder} -> ${resolvedBorder}) measures ${ratio.toFixed(2)}:1 on ${check.surfaceLabel || check.surface}, below ${MIN_NON_TEXT_CONTRAST.toFixed(1)}:1.`
      );
    }
  }
}

function checkFocusVisibleRules(label, rules, requireGlobalFocusRing) {
  let foundGlobal2px = false;

  for (const rule of rules) {
    const selectors = splitSelectors(rule.selector);
    const focusSelectors = selectors.filter(
      (sel) => sel.includes(':focus-visible') && !sel.includes(':not(:focus-visible)')
    );
    if (focusSelectors.length === 0) continue;

    const outline = rule.declarations.get('outline');
    const outlineWidth = rule.declarations.get('outline-width');

    if (outline) {
      const normalized = outline.trim().toLowerCase();
      if (normalized === 'none' || normalized === '0' || normalized === '0px') {
        failures.push(
          `${label}: "${focusSelectors.join(', ')}" suppresses keyboard focus with "outline: ${outline}" (WCAG 2.2 SC 2.4.7 / F78).`
        );
        continue;
      }
      const pxMatch = normalized.match(/^([0-9.]+)px\b/);
      if (pxMatch) {
        const widthPx = Number(pxMatch[1]);
        if (widthPx < MIN_FOCUS_OUTLINE_PX) {
          failures.push(
            `${label}: "${focusSelectors.join(', ')}" overrides :focus-visible with "${outline}" (${widthPx}px < ${MIN_FOCUS_OUTLINE_PX}px minimum).`
          );
        } else if (focusSelectors.includes(':focus-visible') && !rule.atRule) {
          foundGlobal2px = true;
        }
      }
    }

    if (outlineWidth) {
      const pxMatch = outlineWidth.trim().toLowerCase().match(/^([0-9.]+)px\b/);
      if (pxMatch && Number(pxMatch[1]) < MIN_FOCUS_OUTLINE_PX) {
        failures.push(
          `${label}: "${focusSelectors.join(', ')}" weakens :focus-visible with "outline-width: ${outlineWidth}" (< ${MIN_FOCUS_OUTLINE_PX}px minimum).`
        );
      }
    }
  }

  if (requireGlobalFocusRing && !foundGlobal2px) {
    failures.push(
      `${label}: Missing global ":focus-visible" rule with at least ${MIN_FOCUS_OUTLINE_PX}px outline.`
    );
  }
}

// Parse App.css and Admin.css
const appCss = readFileSync(APP_CSS_PATH, 'utf8');
const adminCss = readFileSync(ADMIN_CSS_PATH, 'utf8');

const appRules = parseRules(appCss);
const adminRules = parseRules(adminCss);

const appTokens = extractTokens(appRules, [':root']);
const adminTokens = extractTokens(adminRules, ['.cms-shell', '.cms-login-page']);

// 1. Verify semantic interactive border tokens against all relevant surfaces
checkTokenPairs('App.css', appTokens, '--border-interactive', [
  '--bg-primary',
  '--bg-secondary',
  '--bg-card',
  '--bg-card-hover',
]);

checkTokenPairs('Admin.css', adminTokens, '--cms-border-interactive', [
  '--cms-bg',
  '--cms-surface-low',
  '--cms-surface',
  '--cms-surface-high',
]);

// 2. Verify audited interactive controls in App.css (default and hover states)
checkSelectorBorders('App.css', appRules, appTokens, [
  { selector: '.hero-social-pill', surface: 'var(--bg-card)', surfaceLabel: '--bg-card' },
  {
    selector: '.hero-social-pill:hover',
    surface: 'var(--bg-card)',
    overlay: 'var(--accent-glow)',
    surfaceLabel: '--accent-glow over --bg-card',
  },
  {
    selector: '.career-preview-card',
    surface: 'var(--bg-secondary)',
    surfaceLabel: '--bg-secondary',
  },
  {
    selector: '.career-preview-card:hover',
    surface: 'var(--bg-card)',
    surfaceLabel: '--bg-card',
  },
  { selector: '.filter-chip', surface: 'var(--bg-secondary)', surfaceLabel: '--bg-secondary' },
  {
    selector: '.filter-chip:hover',
    surface: 'var(--bg-secondary)',
    overlay: 'rgba(0, 229, 255, 0.06)',
    surfaceLabel: 'hover tint over --bg-secondary',
  },
  {
    selector: '.featured-toggle-btn',
    surface: 'var(--bg-secondary)',
    surfaceLabel: '--bg-secondary',
  },
  {
    selector: '.featured-toggle-btn:hover',
    surface: 'var(--bg-secondary)',
    surfaceLabel: '--bg-secondary',
  },
  { selector: '.filter-reset-btn', surface: 'var(--bg-card)', surfaceLabel: '--bg-card' },
  {
    selector: '.filter-reset-btn:hover',
    surface: 'var(--bg-card)',
    overlay: 'var(--accent-glow)',
    surfaceLabel: '--accent-glow over --bg-card',
  },
  {
    selector: '.error-boundary-button.secondary',
    surface: 'var(--bg-card)',
    surfaceLabel: '--bg-card',
  },
  {
    selector: '.error-boundary-button.secondary:hover',
    surface: 'var(--bg-card)',
    overlay: 'var(--accent-glow)',
    surfaceLabel: '--accent-glow over --bg-card',
  },
  {
    selector: 'a.contact-link-item:hover',
    surface: 'var(--bg-card)',
    overlay: 'var(--accent-glow)',
    surfaceLabel: '--accent-glow over --bg-card',
  },
]);

// 3. Verify audited interactive controls in Admin.css
checkSelectorBorders('Admin.css', adminRules, adminTokens, [
  {
    selector: '.cms-signout-btn',
    surface: 'var(--cms-surface-low)',
    surfaceLabel: '--cms-surface-low',
  },
  {
    selector: '.cms-search-input',
    surface: 'var(--cms-surface)',
    surfaceLabel: '--cms-surface',
  },
  { selector: '.cms-input', surface: 'var(--cms-surface)', surfaceLabel: '--cms-surface' },
  { selector: '.cms-select', surface: 'var(--cms-surface)', surfaceLabel: '--cms-surface' },
  { selector: '.cms-textarea', surface: 'var(--cms-surface)', surfaceLabel: '--cms-surface' },
  {
    selector: '.cms-switch',
    surface: 'var(--cms-surface-high)',
    surfaceLabel: '--cms-surface-high',
  },
  {
    selector: '.cms-dropzone',
    surface: 'var(--cms-surface-low)',
    surfaceLabel: '--cms-surface-low',
  },
  {
    selector: '.cms-btn-secondary',
    surface: 'var(--cms-surface)',
    surfaceLabel: '--cms-surface',
  },
]);

// 4. Verify :focus-visible outline guardrails (no sub-2px overrides)
checkFocusVisibleRules('App.css', appRules, true);
checkFocusVisibleRules('Admin.css', adminRules, false);

if (failures.length > 0) {
  console.error('\n[contrast-check] FAILED:');
  for (const msg of failures) {
    console.error(`  - ${msg}`);
  }
  process.exit(1);
}

console.log('[contrast-check] PASSED');
