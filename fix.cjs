const fs = require('fs');
const path = require('path');

const viewsDir = path.join(__dirname, 'src/views');
const viewFiles = fs.readdirSync(viewsDir).filter(f => f.endsWith('.vue'));

// 1. Taglines & translateY
viewFiles.forEach(file => {
  let content = fs.readFileSync(path.join(viewsDir, file), 'utf8');
  content = content.replace(/<p class="tagline">.*?<\/p>/g, '<p class="tagline">你的智能书包管家</p>');
  content = content.replace(/transform:\s*translateY\(-?\d+px\);?/g, '');
  // also add width: 100% to header-main in case it's missing in homeview
  if (file === 'HomeView.vue') {
    content = content.replace(/\.header-main\s*\{/g, '.header-main { width: 100%;');
  }
  fs.writeFileSync(path.join(viewsDir, file), content);
});

// App.vue translateY
let appVue = fs.readFileSync(path.join(__dirname, 'src/App.vue'), 'utf8');
appVue = appVue.replace(/transform:\s*translateY\(-?\d+px\);?/g, '');
fs.writeFileSync(path.join(__dirname, 'src/App.vue'), appVue);

// 2. Remove chevron
let schedVue = fs.readFileSync(path.join(viewsDir, 'ScheduleView.vue'), 'utf8');
schedVue = schedVue.replace(/<svg\s+.*?class="chevron"[^>]*>.*?<\/svg>/g, '');
schedVue = schedVue.replace(/\.chevron\s*\{[^}]+\}/g, '');
fs.writeFileSync(path.join(viewsDir, 'ScheduleView.vue'), schedVue);

// 3. Fix dark mode by overriding style.css completely
const styleCssPath = path.join(__dirname, 'src/style.css');
fs.writeFileSync(styleCssPath, `
:root {
  font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.5;
  font-weight: 400;
  /* FORCED LIGHT MODE fallback to fix white-on-white text in standard dark mode environments */
  color-scheme: light;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
a { font-weight: 500; color: #646cff; text-decoration: inherit; }
a:hover { color: #535bf2; }
button {
  border-radius: 8px; border: 1px solid transparent; padding: 0.6em 1.2em; font-size: 1em;
  font-weight: 500; font-family: inherit; background-color: #1a1a1a; cursor: pointer; transition: border-color 0.25s;
}
button:hover { border-color: #646cff; }
button:focus, button:focus-visible { outline: 4px auto -webkit-focus-ring-color; }
`);
