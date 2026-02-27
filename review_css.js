const fs = require('fs');

const path = "c:/Users/Konst/Documents/AbiFlash - Kopie (2)/style.css";
let css = fs.readFileSync(path, 'utf8');

// ==== 1. TYPOGRAPHY HIERARCHY ====
// Enforce strict header sizes
css = css.replace(/font-size:\s*1\.[89]*rem;/g, 'font-size: 1.8rem;'); // H1
css = css.replace(/font-size:\s*1\.[45]*rem;/g, 'font-size: 1.5rem;'); // H2
css = css.replace(/font-size:\s*1\.[12]*rem;/g, 'font-size: 1.15rem;'); // H3

// Make labels consistent
css = css.replace(/font-size:\s*0\.[78]+rem;\n\s*color:\s*var\(--text-(muted|secondary)\);\n\s*(font-weight:\s*(?:500|600|700);)?\n\s*(text-transform:\s*uppercase;\n\s*letter-spacing:\s*0\.5px;)?/gi,
    `font-size: 0.8rem;
    color: var(--text-muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;`);

// ==== 2. INPUT FIELDS ====
// Make inputs match the same padding, border-radius, background, and focus behavior
css = css.replace(/padding:\s*10px 1[2-6]px;/g, 'padding: 12px 16px;');
// For inputs, ensure standard focus:
css = css.replace(/box-shadow:\s*0 0 0 [23]px var\(--accent-glow\);/g, 'box-shadow: 0 0 0 3px var(--accent-glow);');

// ==== 3. BUTTONS ====
// Standardize .icon-btn
// Fix any remaining icon-btn to 44px
css = css.replace(/width:\s*[345]\dpx;\n\s*height:\s*[345]\dpx;\n\s*(?:display:\s*flex;\n\s*align-items:\s*center;\n\s*justify-content:\s*center;\n\s*)?border-radius:\s*var\(--radius-(sm|md)\);?(?!.*?(?:icon-btn|circle))/gi,
    (match) => match.includes('border-radius: 50%') || match.includes('--radius-full') ? match : `width: 44px;
    height: 44px;
    border-radius: var(--radius-sm);`);

css = css.replace(/width:\s*44px;\n\s*height:\s*44px;\n\s*border-radius:\s*var\(--radius-xs\);/g, 'width: 44px;\n    height: 44px;\n    border-radius: var(--radius-sm);');

// Make sure primary and ghost button hovers are consistent!
// we standardize translateY(-2px) and scale(1.02)
css = css.replace(/transform:\s*translateY\([^\)]+\)\s*scale\([^\)]+\);/g, 'transform: translateY(-2px);');

// ==== 4. BOX SHADOWS ====
// Make all generic cards use shadow-card and card-hover
css = css.replace(/box-shadow:\s*0\s+[1-9]\d*px\s+[1-9]\d*px\s+rgba\(0,\s*0,\s*0,\s*0\.[1-9]\);/g, 'box-shadow: var(--shadow-card);');
css = css.replace(/box-shadow:\s*var\(--shadow-card\);\s*(?=\n.*?hover)/gi, 'box-shadow: var(--shadow-card-hover);');

// Modals/Dropdowns use shadow-modal
css = css.replace(/box-shadow:\s*0\s+10px\s+30px\s+rgba\(0,\s*0,\s*0,\s*0\.5\);/g, 'box-shadow: var(--shadow-modal);');

// ==== 5. EMPTY STATES ====
// Harmonize empty-state paddings
css = css.replace(/\.empty-state \{\n\s+[^\}]+?\}/g, `.empty-state {
    text-align: center;
    padding: 60px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
}`);

css = css.replace(/\.todo-empty \{\n\s+[^\}]+?\}/g, `.todo-empty {
    text-align: center;
    padding: 40px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
}`);
css = css.replace(/\.group-empty-state \{\n\s+[^\}]+?\}/g, `.group-empty-state {
    text-align: center;
    padding: 40px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
}`);

fs.writeFileSync(path, css, 'utf8');
console.log('CSS Review standardizations applied!');
