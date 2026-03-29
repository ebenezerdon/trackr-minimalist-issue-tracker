window.App = window.App || {};

(function() {
  let state = {
    data: { swimlanes: [], tasks: [] },
    draggedTaskId: null,
    activeModal: null,
    editingTaskId: null,
    activeView: 'active'
  };

  App.UI = {
    init: function() {
      state.data = App.Store.getData();
      this.renderBoard();
      this.setupGlobalListeners();
    },

    setActiveView: function(view) {
      state.activeView = view === 'backlog' ? 'backlog' : 'active';
      this.updateViewToggleUI();
      this.renderBoard();
    },

    updateViewToggleUI: function() {
      $('.board-view-toggle').each(function() {
        const $btn = $(this);
        const isActive = $btn.data('view') === state.activeView;

        $btn.attr('aria-pressed', isActive ? 'true' : 'false');
        $btn.toggleClass('bg-gray-100 text-gray-900', isActive);
        $btn.toggleClass('text-gray-500 hover:text-gray-900 hover:bg-gray-50', !isActive);
      });
    },

    renderBoard: function() {
      const $board = $('#board-container');
      if (!$board.length) return;

      this.updateViewToggleUI();
      $board.empty();

      if (state.activeView === 'backlog') {
        this.renderBacklogView($board);
      } else {
        this.renderActiveBoardView($board);
      }
    },

    renderActiveBoardView: function($board) {
      const lanes = [...state.data.swimlanes]
        .filter(function(lane) { return lane.id !== 'lane-backlog'; })
        .sort(function(a, b) { return a.order - b.order; });

      lanes.forEach(lane => {
        const laneTasks = state.data.tasks
          .filter(function(t) { return t.statusId === lane.id; })
          .sort(function(a, b) { return a.order - b.order; });

        const $column = this.createSwimlaneElement(lane, laneTasks);
        $board.append($column);
      });

      const $newColBtn = $(`
        <div class="flex-shrink-0 w-80 flex flex-col">
          <button id="btn-add-lane" class="h-12 border border-dashed border-gray-300 rounded-xl text-gray-500 hover:text-gray-800 hover:border-gray-400 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 font-medium">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
            New Status
          </button>
        </div>
      `);
      $board.append($newColBtn);
    },

    renderBacklogView: function($board) {
      const backlogLane = state.data.swimlanes.find(function(lane) {
        return lane.id === 'lane-backlog';
      }) || { id: 'lane-backlog', title: 'Backlog' };

      const backlogTasks = state.data.tasks
        .filter(function(task) { return task.statusId === 'lane-backlog'; })
        .sort(function(a, b) {
          if ((a.order || 0) !== (b.order || 0)) return (a.order || 0) - (b.order || 0);
          return (b.createdAt || 0) - (a.createdAt || 0);
        });

      const $view = $(`
        <section class="w-full max-w-6xl mx-auto">
          <div class="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div class="px-6 py-5 border-b border-gray-100 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div class="flex items-center gap-3">
                  <h2 class="text-2xl font-semibold text-gray-900">${App.Helpers.escapeHTML(backlogLane.title)}</h2>
                  <span class="px-2.5 py-1 rounded-full bg-gray-100 text-sm font-medium text-gray-600">${backlogTasks.length}</span>
                </div>
                <p class="mt-1 text-sm text-gray-500">Prioritized work that has not been pulled into the active sprint yet.</p>
              </div>
              <button class="btn-create-task-in-lane inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded-lg transition-colors shadow-sm" data-lane-id="lane-backlog">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
                Create issue
              </button>
            </div>
            <div class="divide-y divide-gray-100">
            </div>
          </div>
        </section>
      `);

      const $list = $view.find('.divide-y');

      if (!backlogTasks.length) {
        $list.append(`
          <div class="px-6 py-16 text-center">
            <div class="max-w-md mx-auto border border-dashed border-gray-200 rounded-2xl px-6 py-10 bg-gray-50/60">
              <p class="text-lg font-medium text-gray-700">Backlog is empty</p>
              <p class="mt-2 text-sm text-gray-500">Capture ideas here before moving them into Todo or another active status.</p>
            </div>
          </div>
        `);
      } else {
        backlogTasks.forEach(task => {
          $list.append(this.createBacklogRowElement(task));
        });
      }

      $board.append($view);
    },

    createSwimlaneElement: function(lane, tasks) {
      const $lane = $(`
        <div class="swimlane flex-shrink-0 w-80 flex flex-col bg-gray-50/50 rounded-2xl border border-gray-200/60 max-h-full">
          <div class="p-4 flex items-center justify-between border-b border-gray-100 bg-white/50 backdrop-blur-sm rounded-t-2xl sticky top-0 z-10">
            <div class="flex items-center gap-3">
              <h3 class="font-semibold text-gray-800">${App.Helpers.escapeHTML(lane.title)}</h3>
              <span class="px-2 py-0.5 rounded-full bg-gray-200 text-xs font-medium text-gray-600">${tasks.length}</span>
            </div>
            <button class="p-1.5 text-gray-400 hover:text-gray-800 hover:bg-gray-100 rounded-md transition-colors btn-lane-menu" data-id="${lane.id}">
               <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z"></path></svg>
            </button>
          </div>
          <div class="swimlane-drop-zone flex-1 overflow-y-auto p-3 space-y-3 min-h-[150px]" data-lane-id="${lane.id}">
          </div>
          <div class="p-3 mt-auto bg-white/30 rounded-b-2xl">
             <button class="btn-create-task-in-lane w-full py-2 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 hover:bg-gray-100/80 rounded-lg transition-colors px-3" data-lane-id="${lane.id}">
               <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
               Create issue
             </button>
          </div>
        </div>
      `);

      const $dropZone = $lane.find('.swimlane-drop-zone');

      if (tasks.length === 0) {
        $dropZone.append(`
          <div class="empty-state text-center py-6 px-4 border border-dashed border-gray-200 rounded-xl">
            <p class="text-sm text-gray-400">No issues</p>
          </div>
        `);
      } else {
        tasks.forEach(task => {
          $dropZone.append(this.createTaskElement(task));
        });
      }

      $dropZone.on('dragover', function(e) {
        e.preventDefault();
        $dropZone.addClass('drag-over');
      });

      $dropZone.on('dragleave', function() {
        $dropZone.removeClass('drag-over');
      });

      $dropZone.on('drop', function(e) {
        e.preventDefault();
        $dropZone.removeClass('drag-over');
        const taskId = state.draggedTaskId;
        if (taskId) {
          App.UI.moveTask(taskId, lane.id);
        }
      });

      return $lane;
    },

    createTaskElement: function(task) {
      const shortId = 'TRK-' + String(task.id).substring(3, 7).toUpperCase();

      const $task = $(`
        <div class="task-card bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-grab active:cursor-grabbing group relative"
             draggable="true"
             data-task-id="${task.id}">
          <div class="flex justify-between items-start mb-2">
            <span class="text-[11px] font-medium text-gray-400 tracking-wider">${shortId}</span>
            <div class="opacity-0 group-hover:opacity-100 transition-opacity">
                <button class="text-gray-400 hover:text-gray-800 bg-gray-50 hover:bg-gray-100 p-1 rounded btn-edit-task" data-task-id="${task.id}" title="Edit">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                </button>
            </div>
          </div>
          <h4 class="text-sm font-semibold text-gray-800 leading-snug mb-1">${App.Helpers.escapeHTML(task.title)}</h4>
          ${task.description ? `<p class="text-xs text-gray-500 line-clamp-2">${App.Helpers.escapeHTML(task.description)}</p>` : ''}
        </div>
      `);

      $task.on('dragstart', function(e) {
        state.draggedTaskId = task.id;
        setTimeout(function() {
          $task.addClass('is-dragging');
        }, 0);
        if (e.originalEvent.dataTransfer) {
          e.originalEvent.dataTransfer.setData('text/plain', task.id);
          e.originalEvent.dataTransfer.effectAllowed = 'move';
        }
      });

      $task.on('dragend', function() {
        $task.removeClass('is-dragging');
        state.draggedTaskId = null;
      });

      return $task;
    },

    createBacklogRowElement: function(task) {
      const shortId = 'TRK-' + String(task.id).substring(3, 7).toUpperCase();
      const createdLabel = this.formatRelativeDate(task.createdAt);
      const $row = $(`
        <article class="group px-6 py-4 hover:bg-gray-50/80 transition-colors">
          <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-3 mb-2 flex-wrap">
                <span class="text-[11px] font-semibold tracking-[0.2em] text-gray-400">${shortId}</span>
                <span class="px-2 py-0.5 rounded-full bg-gray-100 text-xs font-medium text-gray-600">Backlog</span>
                <span class="text-xs text-gray-400">Created ${App.Helpers.escapeHTML(createdLabel)}</span>
              </div>
              <h3 class="text-base font-semibold text-gray-900 leading-snug">${App.Helpers.escapeHTML(task.title)}</h3>
              ${task.description ? `<p class="mt-1 text-sm text-gray-500 max-w-3xl leading-6">${App.Helpers.escapeHTML(task.description)}</p>` : '<p class="mt-1 text-sm text-gray-400 italic">No description</p>'}
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" class="btn-edit-task px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" data-task-id="${task.id}">Edit</button>
              <button type="button" class="btn-move-task px-3 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded-lg transition-colors" data-task-id="${task.id}" data-target-lane="lane-todo">Move to Todo</button>
            </div>
          </div>
        </article>
      `);

      return $row;
    },

    formatRelativeDate: function(timestamp) {
      if (!timestamp) return 'recently';
      const diffMs = Date.now() - timestamp;
      const minute = 60 * 1000;
      const hour = 60 * minute;
      const day = 24 * hour;

      if (diffMs < hour) {
        const mins = Math.max(1, Math.floor(diffMs / minute));
        return mins + 'm ago';
      }
      if (diffMs < day) {
        const hours = Math.max(1, Math.floor(diffMs / hour));
        return hours + 'h ago';
      }
      const days = Math.max(1, Math.floor(diffMs / day));
      return days + 'd ago';
    },

    moveTask: function(taskId, newLaneId) {
      const taskIndex = state.data.tasks.findIndex(t => t.id === taskId);
      if (taskIndex > -1 && state.data.tasks[taskIndex].statusId !== newLaneId) {
        state.data.tasks[taskIndex].statusId = newLaneId;
        const laneTasks = state.data.tasks.filter(t => t.statusId === newLaneId);
        const maxOrder = laneTasks.length > 0 ? Math.max(...laneTasks.map(t => t.order || 0)) : 0;
        state.data.tasks[taskIndex].order = maxOrder + 1;
        this.saveAndRender();
      }
    },

    saveAndRender: function() {
      App.Store.saveData(state.data);
      this.renderBoard();
    },

    openModal: function(modalId) {
      $('.modal-container').addClass('hidden').removeClass('flex');
      const $modal = $('#' + modalId);
      $modal.removeClass('hidden').addClass('flex animate-fade-in');
      $modal.find('.modal-content').addClass('animate-slide-up');
      state.activeModal = modalId;

      setTimeout(function() {
        $modal.find('input[type="text"], textarea').first().focus();
      }, 100);
    },

    closeModal: function() {
      if (!state.activeModal) return;
      const $modal = $('#' + state.activeModal);
      $modal.addClass('hidden').removeClass('flex animate-fade-in');
      $modal.find('form').trigger('reset');
      state.activeModal = null;
      state.editingTaskId = null;
    },

    populateStatusSelect: function($select, selectedId) {
      $select.empty();
      state.data.swimlanes
        .slice()
        .sort((a, b) => a.order - b.order)
        .forEach(function(lane) {
          const isSelected = lane.id === selectedId ? 'selected' : '';
          $select.append(`<option value="${lane.id}" ${isSelected}>${App.Helpers.escapeHTML(lane.title)}</option>`);
        });
    },

    showToast: function(message, type) {
      const toastType = type || 'success';
      const icon = toastType === 'success'
        ? `<svg class="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>`
        : `<svg class="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`;

      const $toast = $(`
        <div class="fixed bottom-6 right-6 bg-white border border-gray-200 shadow-lg rounded-xl p-4 flex items-center gap-3 z-50 animate-toast">
          ${icon}
          <p class="text-sm font-medium text-gray-800">${App.Helpers.escapeHTML(message)}</p>
        </div>
      `);

      $('body').append($toast);
      setTimeout(function() {
        $toast.fadeOut(300, function() {
          $(this).remove();
        });
      }, 3000);
    },

    setupGlobalListeners: function() {
      const self = this;

      $(document).off('click.boardViewToggle').on('click.boardViewToggle', '.board-view-toggle', function() {
        self.setActiveView($(this).data('view'));
      });

      $(document).off('click.modalClose').on('click.modalClose', '.btn-close-modal, .modal-backdrop-bg', function(e) {
        if (e.target === this) self.closeModal();
      });

      $(document).off('keydown.modalEscape').on('keydown.modalEscape', function(e) {
        if (e.key === 'Escape' && state.activeModal) self.closeModal();
      });

      $(document).off('click.newIssue').on('click.newIssue', '#btn-new-issue', function() {
        self.populateStatusSelect($('#task-status'), state.data.swimlanes[0] ? state.data.swimlanes[0].id : null);
        $('#modal-title-text').text('New Issue');
        $('#btn-delete-task').hide();
        self.openModal('modal-task');
      });

      $(document).off('click.createTaskInLane').on('click.createTaskInLane', '.btn-create-task-in-lane', function() {
        const laneId = $(this).data('lane-id');
        self.populateStatusSelect($('#task-status'), laneId);
        $('#modal-title-text').text('New Issue');
        $('#btn-delete-task').hide();
        self.openModal('modal-task');
      });

      $(document).off('click.editTask').on('click.editTask', '.btn-edit-task', function(e) {
        e.stopPropagation();
        const taskId = $(this).data('task-id');
        const task = state.data.tasks.find(t => t.id === taskId);
        if (!task) return;

        state.editingTaskId = taskId;
        $('#task-title').val(task.title);
        $('#task-description').val(task.description || '');
        self.populateStatusSelect($('#task-status'), task.statusId);
        $('#modal-title-text').text('Edit Issue');
        $('#btn-delete-task').show();
        self.openModal('modal-task');
      });

      $(document).off('click.moveTask').on('click.moveTask', '.btn-move-task', function() {
        const taskId = $(this).data('task-id');
        const targetLane = $(this).data('target-lane');
        self.moveTask(taskId, targetLane);
        self.showToast('Issue moved to Todo');
      });

      $('#form-task').off('submit').on('submit', function(e) {
        e.preventDefault();
        const title = $('#task-title').val().trim();
        const description = $('#task-description').val().trim();
        const statusId = $('#task-status').val();

        if (!title) {
          self.showToast('Title is required', 'error');
          return;
        }

        if (state.editingTaskId) {
          const task = state.data.tasks.find(t => t.id === state.editingTaskId);
          if (task) {
            task.title = title;
            task.description = description;
            task.statusId = statusId;
            self.showToast('Issue updated');
          }
        } else {
          const newTask = {
            id: App.Helpers.generateId(),
            title: title,
            description: description,
            statusId: statusId,
            order: state.data.tasks.filter(t => t.statusId === statusId).length,
            createdAt: Date.now()
          };
          state.data.tasks.push(newTask);
          self.showToast('Issue created');
        }

        self.saveAndRender();
        self.closeModal();
      });

      $('#btn-delete-task').off('click').on('click', function() {
        if (!state.editingTaskId) return;
        if (confirm('Are you sure you want to delete this issue?')) {
          state.data.tasks = state.data.tasks.filter(t => t.id !== state.editingTaskId);
          self.saveAndRender();
          self.closeModal();
          self.showToast('Issue deleted');
        }
      });

      $(document).off('click.addLane').on('click.addLane', '#btn-add-lane', function() {
        self.openModal('modal-lane');
      });

      $('#form-lane').off('submit').on('submit', function(e) {
        e.preventDefault();
        const title = $('#lane-title').val().trim();
        if (!title) {
          self.showToast('Status name is required', 'error');
          return;
        }

        const newLane = {
          id: App.Helpers.generateId(),
          title: title,
          order: state.data.swimlanes.length
        };
        state.data.swimlanes.push(newLane);

        self.saveAndRender();
        self.closeModal();
        self.showToast('Status created');
      });

      $(document).off('click.laneMenu').on('click.laneMenu', '.btn-lane-menu', function() {
        const laneId = $(this).data('id');
        const laneTasks = state.data.tasks.filter(t => t.statusId === laneId);

        if (laneTasks.length > 0) {
          alert('Cannot delete a status that contains issues. Move or delete the issues first.');
          return;
        }

        if (confirm('Delete this status column?')) {
          state.data.swimlanes = state.data.swimlanes.filter(l => l.id !== laneId);
          self.saveAndRender();
          self.showToast('Status deleted');
        }
      });

      $('#btn-reset-data').off('click').on('click', function() {
        if (confirm('Reset all data to default examples?')) {
          state.data = App.Store.reset();
          self.renderBoard();
          self.showToast('Data reset to defaults');
        }
      });
    }
  };
})();