const fs = require('fs');

const path = "c:/Users/Konst/Documents/AbiFlash - Kopie (2)/style.css";
let css = fs.readFileSync(path, 'utf8');

css = css.replace(/\.subjects-grid\s*\{[\s\S]*?\}/, `.subjects-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 24px;
}`);

css = css.replace(/\.abi-cards-grid\s*\{[\s\S]*?\}/, `.abi-cards-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 24px;
}`);

// Check if any elements overlap or jump. I've standardized transition, borders, shadows, and paddings already.
// I'll ensure .abi-subject-card and .subject-card have the same height alignment (stretch).
css = css.replace(/\.abi-subject-card\s*\{/g, '.abi-subject-card {\n    display: flex;\n    flex-direction: column;');
css = css.replace(/\.subject-card\s*\{/g, '.subject-card {\n    display: flex;\n    flex-direction: column;');

// Push the bottom parts (buttons etc) down so cards stretch beautifully
// In abi-subject-card, .sc-parts should have margin-top: auto
css = css.replace(/\.sc-parts\s*\{/, '.sc-parts {\n    margin-top: auto;');


// Ensure positive/negative colors are exclusively green and red.
// Already done by standardized text colors var(--green) and var(--red).

fs.writeFileSync(path, css, 'utf8');
console.log('Grid and flex layouts perfectly cleaned!');
