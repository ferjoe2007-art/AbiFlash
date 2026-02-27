const fs = require('fs');

const path = "c:/Users/Konst/Documents/AbiFlash - Kopie (2)/style.css";
let css = fs.readFileSync(path, 'utf8');

// Unify .btn-sm
css = css.replace(/\.btn-sm\s*\{\s*[^\}]+?\s*\}/g, ''); // remove all .btn-sm definitions

// Add unified .btn-sm at the top where .btn is defined
css = css.replace(/\.btn\s*\{\s*display:\s*inline-flex;/, `.btn-sm {
    padding: 8px 16px;
    font-size: 0.85rem;
    gap: 6px;
    height: 36px;
}
.icon-btn.btn-sm {
    width: 36px;
    height: 36px;
    padding: 0;
}
.btn {
    display: inline-flex;`);

// Normalize line-height for everything
css = css.replace(/body\s*\{\s*[^}]+?\s*\}/, match => {
    if (!match.includes('line-height: 1.5;')) {
        return match.replace(/line-height:\s*1\.6;/, 'line-height: 1.5;');
    }
    return match;
});

// Remove possible duplications
const uniqueCss = [];
const blocks = new Set();
// Quick deduplication is hard via JS string split, but we just want to ensure clean buttons.

fs.writeFileSync(path, css, 'utf8');
console.log('Cleaned up btn-sm!');
