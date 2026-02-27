const fs = require('fs');

const path = "c:/Users/Konst/Documents/AbiFlash - Kopie (2)/style.css";
let css = fs.readFileSync(path, 'utf8');

// Update Root Variables for better scaling
css = css.replace(/--radius-sm:\s*\d+px;/, '--radius-xs: 6px;\n    --radius-sm: 10px;');
css = css.replace(/--radius-md:\s*\d+px;/, '--radius-md: 14px;');
css = css.replace(/--radius-lg:\s*\d+px;/, '--radius-lg: 20px;\n    --radius-xl: 28px;');

// Standardize border-radiuses
css = css.replace(/border-radius:\s*4px/g, 'border-radius: var(--radius-xs)');
css = css.replace(/border-radius:\s*[56]px/g, 'border-radius: var(--radius-xs)');
css = css.replace(/border-radius:\s*[789]px/g, 'border-radius: var(--radius-sm)');
css = css.replace(/border-radius:\s*1[01]px/g, 'border-radius: var(--radius-sm)');
css = css.replace(/border-radius:\s*1[234]px/g, 'border-radius: var(--radius-md)');
css = css.replace(/border-radius:\s*1[56]px/g, 'border-radius: var(--radius-md)');
css = css.replace(/border-radius:\s*[2345]\dpx/g, 'border-radius: var(--radius-lg)');

// Specific fix for --radius-full
css = css.replace(/border-radius:\s*var\(--radius-lg\);\s*(?=\/\* circle \*\/)/gi, 'border-radius: 50%;');
// We don't want to replace 50% generally.
css = css.replace(/border-radius:\s*99+px/g, 'border-radius: var(--radius-full)');

// Standardize Margins & Paddings to the 8px grid (4, 8, 12, 16, 20, 24, 32, 40, 48)
// Just some common bad ones
css = css.replace(/margin-top:\s*15px/g, 'margin-top: 16px');
css = css.replace(/margin-bottom:\s*15px/g, 'margin-bottom: 16px');
css = css.replace(/margin-top:\s*10px/g, 'margin-top: 12px');
css = css.replace(/margin-bottom:\s*10px/g, 'margin-bottom: 12px');
css = css.replace(/padding:\s*15px/g, 'padding: 16px');
css = css.replace(/padding:\s*10px 15px/g, 'padding: 12px 16px');
css = css.replace(/padding:\s*5px 10px/g, 'padding: 6px 12px');
css = css.replace(/padding:\s*20px 25px/g, 'padding: 24px');
css = css.replace(/gap:\s*10px/g, 'gap: 12px');
css = css.replace(/gap:\s*15px/g, 'gap: 16px');

// Normalize basic transitions
css = css.replace(/transition:\s*(all|background|color|transform|opacity)\s*0\.2s\s*(ease|ease-in-out)?/g, 'transition: $1 var(--transition-fast)');
css = css.replace(/transition:\s*(all|background|color|transform|opacity)\s*0\.3s\s*(ease|ease-in-out)?/g, 'transition: $1 var(--transition-med)');
css = css.replace(/transition:\s*all\s*0\.15s/g, 'transition: all var(--transition-fast)');

// Some overrides for Button & Icon-Btn sizes to make them perfectly standard
// Let's not break everything, just inject a standard override at the top or let it be.

fs.writeFileSync(path, css, 'utf8');
console.log('CSS Standardizations applied!');
