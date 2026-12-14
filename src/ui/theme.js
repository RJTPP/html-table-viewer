/* ---------- Theme ---------- */
var THEMES = ['auto', 'light', 'dark'];
function applyTheme(t) {
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  E.themeBtn.innerHTML = t === 'dark' ? ICON.moon : t === 'light' ? ICON.sun : ICON.auto;
  E.themeBtn.title = 'Theme: ' + (t === 'auto' ? 'match system' : t) + ' (click to change)';
  E.themeBtn.setAttribute('aria-label', E.themeBtn.title);
}
var theme = 'auto';
try { theme = localStorage.getItem('htv:theme') || 'auto'; } catch (e) {}
if (THEMES.indexOf(theme) < 0) theme = 'auto';
applyTheme(theme);
E.themeBtn.addEventListener('click', function () {
  theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  applyTheme(theme);
  try { localStorage.setItem('htv:theme', theme); } catch (e) {}
});

