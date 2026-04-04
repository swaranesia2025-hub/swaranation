const fs = require('fs');
let code = fs.readFileSync('src/app/page.tsx', 'utf-8');
code = code.replace(/className=\{\`\$\{\}\s+(.*?)\`\}/g, 'className="$1"');
code = code.replace(/headingClassName=\{\}/g, 'headingClassName=""');
fs.writeFileSync('src/app/page.tsx', code);
