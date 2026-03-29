$(function() {
  try {
    // Contract enforcement
    const hasApp = !!window.App;
    const hasInit = hasApp && typeof window.App.UI !== 'undefined' && typeof window.App.UI.init === 'function';
    
    if (!hasApp || !hasInit) {
      console.error('[Contract] Missing App or App.UI.init', {
        hasApp,
        hasInit,
        availableKeys: hasApp ? Object.keys(window.App || {}) : []
      });
      return;
    }
    
    // Start the application UI logic
    App.UI.init();
    
  } catch (e) {
    console.error('Initialization failed', e);
  }
});