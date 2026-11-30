// Zero-FOUC theme bootstrap script for strict CSP (script-src 'self').
(function () {
  try {
    if (localStorage.getItem('cyrene-theme') === 'light') document.documentElement.classList.add('light');
    if (localStorage.getItem('cyrene-theme') === 'dark') document.documentElement.classList.remove('light');
    var tc = localStorage.getItem('cyrene-theme-color');
    if (tc) document.documentElement.dataset.themeColor = tc;
    var bgCfg = JSON.parse(localStorage.getItem('cyrene_wallpaper_config') || '{}');
    if (bgCfg && bgCfg.enabled) {
      document.documentElement.classList.add('custom-background');
      if (bgCfg.surfaceAlpha !== undefined && bgCfg.surfaceAlpha !== null) document.documentElement.style.setProperty('--app-surface-alpha', String(bgCfg.surfaceAlpha));
      if (bgCfg.glassBlur !== undefined) {
        var blur = bgCfg.glassBlur + 'px';
        document.documentElement.style.setProperty('--app-glass-blur', blur);
        document.documentElement.style.setProperty('--glass-blur', blur);
        document.documentElement.style.setProperty('--blur-lg', blur);
        document.documentElement.style.setProperty('--blur-md', blur);
      }
    }
  } catch (e) {}
})();
