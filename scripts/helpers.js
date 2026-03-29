window.App = window.App || {};

(function() {
  App.Helpers = {
    generateId: function() {
      return 'id-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now().toString(36);
    },

    debounce: function(func, wait) {
      let timeout;
      return function executedFunction(...args) {
        const later = () => {
          clearTimeout(timeout);
          func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
      };
    },

    escapeHTML: function(str) {
      if (!str) return '';
      return str.replace(/[&<>'"/]/g, function (s) {
        const entityMap = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
            '/': '&#x2F;'
        };
        return entityMap[s];
      });
    }
  };

  // LocalStorage Wrapper
  const STORE_KEY = 'trackr_app_data_v1';
  
  const defaultData = {
    swimlanes: [
      { id: 'lane-backlog', title: 'Backlog', order: 0 },
      { id: 'lane-todo', title: 'Todo', order: 1 },
      { id: 'lane-inprogress', title: 'In Progress', order: 2 },
      { id: 'lane-done', title: 'Done', order: 3 }
    ],
    tasks: [
      { id: 't-1', title: 'Design marketing site', description: 'Create high-fidelity mockups for the new landing page.', statusId: 'lane-todo', order: 0, createdAt: Date.now() },
      { id: 't-2', title: 'Setup CI/CD pipeline', description: 'Ensure all tests run on PR.', statusId: 'lane-inprogress', order: 0, createdAt: Date.now() - 100000 },
      { id: 't-3', title: 'Write documentation', description: 'Document the new API endpoints.', statusId: 'lane-backlog', order: 0, createdAt: Date.now() - 200000 },
      { id: 't-4', title: 'Fix navigation bug', description: 'Mobile menu doesn\'t close on click.', statusId: 'lane-done', order: 0, createdAt: Date.now() - 300000 }
    ]
  };

  App.Store = {
    getData: function() {
      try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {
        console.error('Failed to parse local storage data', e);
      }
      // Return clone of default data to prevent reference mutation
      return JSON.parse(JSON.stringify(defaultData));
    },

    saveData: function(data) {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(data));
      } catch (e) {
        console.error('Failed to save to local storage', e);
      }
    },
    
    reset: function() {
      localStorage.removeItem(STORE_KEY);
      return this.getData();
    }
  };
})();