const API_BASE = '/api';
const TOKEN_KEY = 'live_todo_token';

const state = {
  authMode: 'login',
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: null,
  todos: [],
  kind: 'task',
  filter: 'all',
  search: '',
  liveJson: [],
  drawerOpen: false,
  editingId: null,
};

const els = {
  authView: document.getElementById('auth-view'),
  authCard: document.querySelector('.auth-card'),
  appView: document.getElementById('app-view'),
  tabLogin: document.getElementById('tab-login'),
  tabSignup: document.getElementById('tab-signup'),
  authForm: document.getElementById('auth-form'),
  displayNameGroup: document.getElementById('display-name-group'),
  authDisplayName: document.getElementById('auth-display-name'),
  authUsername: document.getElementById('auth-username'),
  authPassword: document.getElementById('auth-password'),
  togglePasswordBtn: document.getElementById('toggle-password-btn'),
  authError: document.getElementById('auth-error'),
  authSubmitBtn: document.getElementById('auth-submit-btn'),
  profileAvatar: document.getElementById('profile-avatar'),
  profileName: document.getElementById('profile-name'),
  logoutBtn: document.getElementById('logout-btn'),
  toggleJsonBtn: document.getElementById('toggle-json-btn'),
  closeJsonBtn: document.getElementById('close-json-btn'),
  copyJsonBtn: document.getElementById('copy-json-btn'),
  workspace: document.querySelector('.workspace'),
  jsonDrawer: document.getElementById('json-drawer'),
  liveJsonCode: document.getElementById('live-json-code'),
  jsonSyncMeta: document.getElementById('json-sync-meta'),
  kindButtons: document.querySelectorAll('.kind-btn'),
  todoForm: document.getElementById('todo-form'),
  todoInput: document.getElementById('todo-input'),
  addSubmitBtn: document.getElementById('add-submit-btn'),
  searchInput: document.getElementById('search-input'),
  clearCompletedBtn: document.getElementById('clear-completed-btn'),
  todoList: document.getElementById('todo-list'),
  emptyState: document.getElementById('empty-state'),
  emptyTitle: document.getElementById('empty-title'),
  emptyDesc: document.getElementById('empty-desc'),
  filterTabs: document.querySelectorAll('.tab'),
  countAll: document.getElementById('count-all'),
  countPending: document.getElementById('count-pending'),
  countCompleted: document.getElementById('count-completed'),
  countIdeas: document.getElementById('count-ideas'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  progressFill: document.getElementById('progress-fill'),
  progressTrack: document.querySelector('.progress-track'),
  toastContainer: document.getElementById('toast-container'),
};

function showToast(title, subtitle = '', type = 'success') {
  const icons = {
    success: '✓',
    error: '!',
    info: 'i',
  };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.textContent = icons[type] || '✓';

  const body = document.createElement('div');
  body.className = 'toast-body';

  const titleEl = document.createElement('div');
  titleEl.className = 'toast-title';
  titleEl.textContent = title;
  body.appendChild(titleEl);

  if (subtitle) {
    const subEl = document.createElement('div');
    subEl.className = 'toast-sub';
    subEl.textContent = subtitle;
    body.appendChild(subEl);
  }

  const bar = document.createElement('div');
  bar.className = 'toast-bar';

  toast.appendChild(icon);
  toast.appendChild(body);
  toast.appendChild(bar);
  els.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 200);
  }, 2800);
}

function authHeaders() {
  return state.token ? { Authorization: `Bearer ${state.token}` } : {};
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...authHeaders(),
    },
  });

  if (res.status === 401 && path !== '/auth/login' && path !== '/auth/signup') {
    logout(false);
    throw new Error('Session expired. Please login again.');
  }
  return res;
}

function setAuthMode(mode) {
  state.authMode = mode;
  const isSignup = mode === 'signup';
  els.tabLogin.classList.toggle('active', !isSignup);
  els.tabSignup.classList.toggle('active', isSignup);
  els.tabLogin.setAttribute('aria-selected', String(!isSignup));
  els.tabSignup.setAttribute('aria-selected', String(isSignup));
  els.displayNameGroup.classList.toggle('hidden', !isSignup);
  els.authSubmitBtn.textContent = isSignup ? 'Create Profile' : 'Login to Workspace';
  els.authError.classList.add('hidden');
  els.authError.textContent = '';
}

function showAuthError(msg) {
  els.authError.textContent = msg;
  els.authError.classList.remove('hidden');
  els.authCard.classList.remove('shake');
  void els.authCard.offsetWidth;
  els.authCard.classList.add('shake');
}

function enterWorkspace(user) {
  state.user = user;
  const label = user.displayName || user.username;
  els.profileAvatar.textContent = label.charAt(0).toUpperCase();
  els.profileName.textContent = `${label} (@${user.username})`;
  els.authView.classList.add('hidden');
  els.appView.classList.remove('hidden');
}

function logout(showNotice = true) {
  state.token = '';
  state.user = null;
  state.todos = [];
  state.liveJson = [];
  localStorage.removeItem(TOKEN_KEY);
  els.appView.classList.add('hidden');
  els.authView.classList.remove('hidden');
  els.authPassword.value = '';
  if (showNotice) showToast('Signed out', 'See you next time!', 'info');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightJson(data) {
  const raw = JSON.stringify(data, null, 2);
  const escaped = escapeHtml(raw);
  return escaped.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number';
      if (/^"/.test(match)) {
        cls = /:$/.test(match) ? 'json-key' : 'json-string';
      } else if (/true|false/.test(match)) {
        cls = 'json-boolean';
      } else if (/null/.test(match)) {
        cls = 'json-null';
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

function formatTimestamp(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function fetchTodos() {
  const res = await apiFetch('/todos');
  if (!res.ok) throw new Error('Failed to load items');
  state.todos = await res.json();
  renderTodos();
}

async function fetchLiveJson() {
  const res = await apiFetch('/json-live');
  if (!res.ok) throw new Error('Failed to load live JSON');
  state.liveJson = await res.json();
  els.liveJsonCode.innerHTML = highlightJson(state.liveJson);
  els.jsonSyncMeta.textContent = `${state.liveJson.length} record${state.liveJson.length === 1 ? '' : 's'}`;
}

async function refreshAll() {
  await Promise.all([fetchTodos(), fetchLiveJson()]);
}

function getFilteredTodos() {
  let list = state.todos;
  if (state.filter === 'pending') {
    list = list.filter((t) => t.kind !== 'idea' && !t.completed);
  } else if (state.filter === 'completed') {
    list = list.filter((t) => t.kind !== 'idea' && t.completed);
  } else if (state.filter === 'ideas') {
    list = list.filter((t) => t.kind === 'idea');
  }

  const q = state.search.trim().toLowerCase();
  if (q) {
    list = list.filter((t) => t.text.toLowerCase().includes(q));
  }
  return list;
}

function updateSummary() {
  const tasks = state.todos.filter((t) => t.kind !== 'idea');
  const ideas = state.todos.filter((t) => t.kind === 'idea');
  const completed = tasks.filter((t) => t.completed).length;
  const pending = tasks.length - completed;
  const pct = tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);

  els.countAll.textContent = state.todos.length;
  els.countPending.textContent = pending;
  els.countCompleted.textContent = completed;
  els.countIdeas.textContent = ideas.length;

  els.progressLabel.textContent = `${completed} of ${tasks.length} task${tasks.length === 1 ? '' : 's'} completed`;
  els.progressPercent.textContent = `${pct}%`;
  els.progressFill.style.width = `${pct}%`;
  els.progressTrack.setAttribute('aria-valuenow', String(pct));

  els.clearCompletedBtn.classList.toggle('hidden', completed === 0);
}

function updateEmptyState(filteredCount) {
  if (filteredCount > 0) {
    els.emptyState.classList.add('hidden');
    return;
  }

  els.emptyState.classList.remove('hidden');
  if (state.search.trim()) {
    els.emptyTitle.textContent = 'No matching items';
    els.emptyDesc.textContent = `Nothing matched "${state.search.trim()}".`;
  } else if (state.filter === 'ideas') {
    els.emptyTitle.textContent = 'No ideas saved yet';
    els.emptyDesc.textContent = 'Switch the toggle to Idea above and capture your thoughts.';
  } else if (state.filter === 'completed') {
    els.emptyTitle.textContent = 'No completed tasks yet';
    els.emptyDesc.textContent = 'Check off a task to see it here.';
  } else if (state.filter === 'pending') {
    els.emptyTitle.textContent = 'All caught up!';
    els.emptyDesc.textContent = 'You have no pending tasks.';
  } else {
    els.emptyTitle.textContent = 'Nothing here yet';
    els.emptyDesc.innerHTML =
      'Add a task or switch to <strong>Idea</strong> above to jot down your thoughts.';
  }
}

function renderTodos() {
  updateSummary();
  const filtered = getFilteredTodos();
  els.todoList.innerHTML = '';
  updateEmptyState(filtered.length);

  if (filtered.length === 0) return;

  filtered.forEach((todo) => {
    const isIdea = todo.kind === 'idea';
    const li = document.createElement('li');
    li.className = `todo-item ${todo.completed ? 'completed' : ''} ${isIdea ? 'is-idea' : ''}`;
    li.dataset.id = todo._id;

    if (isIdea) {
      const badge = document.createElement('span');
      badge.className = 'idea-badge';
      badge.textContent = 'Idea';
      li.appendChild(badge);
    } else {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'todo-checkbox';
      checkbox.checked = Boolean(todo.completed);
      checkbox.setAttribute(
        'aria-label',
        `Mark "${todo.text}" as ${todo.completed ? 'pending' : 'completed'}`
      );
      checkbox.addEventListener('change', () => toggleTodo(todo._id, checkbox.checked));
      li.appendChild(checkbox);
    }

    if (state.editingId === todo._id) {
      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'todo-edit-input';
      editInput.value = todo.text;
      editInput.setAttribute('aria-label', 'Edit text');

      const commitEdit = async () => {
        const nextText = editInput.value.trim();
        state.editingId = null;
        if (nextText && nextText !== todo.text) {
          await updateTodoText(todo._id, nextText);
        } else {
          renderTodos();
        }
      };

      editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitEdit();
        } else if (e.key === 'Escape') {
          state.editingId = null;
          renderTodos();
        }
      });

      editInput.addEventListener('blur', commitEdit);
      li.appendChild(editInput);
      setTimeout(() => editInput.focus(), 0);
    } else {
      const content = document.createElement('div');
      content.className = 'todo-content';

      const span = document.createElement('span');
      span.className = 'todo-text';
      span.textContent = todo.text;
      span.title = 'Double-click to edit';
      span.addEventListener('dblclick', () => {
        state.editingId = todo._id;
        renderTodos();
      });

      const meta = document.createElement('span');
      meta.className = 'todo-meta';
      meta.textContent = formatTimestamp(todo.createdAt);

      content.appendChild(span);
      content.appendChild(meta);
      li.appendChild(content);
    }

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      state.editingId = todo._id;
      renderTodos();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'icon-btn delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTodo(todo._id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    li.appendChild(actions);

    els.todoList.appendChild(li);
  });
}

async function createTodo(text, kind) {
  const res = await apiFetch('/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, kind }),
  });
  if (!res.ok) throw new Error('Failed to save item');
  await refreshAll();
  showToast(
    kind === 'idea' ? 'Idea saved' : 'Task added',
    'Saved to your profile',
    'success'
  );
}

async function toggleTodo(id, completed) {
  const res = await apiFetch(`/todos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed }),
  });
  if (!res.ok) throw new Error('Failed to update task');
  await refreshAll();
  showToast(
    completed ? 'Task completed' : 'Task reopened',
    '',
    completed ? 'success' : 'info'
  );
}

async function updateTodoText(id, text) {
  const res = await apiFetch(`/todos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error('Failed to edit item');
  await refreshAll();
  showToast('Updated', 'Changes saved', 'success');
}

async function deleteTodo(id) {
  const res = await apiFetch(`/todos/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete item');
  await refreshAll();
  showToast('Deleted', 'Removed from your list', 'info');
}

async function clearCompleted() {
  const res = await apiFetch('/todos/completed', {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to clear completed tasks');
  await refreshAll();
  showToast('Completed tasks cleared', '', 'info');
}

function setDrawerOpen(open) {
  state.drawerOpen = open;
  els.jsonDrawer.classList.toggle('hidden', !open);
  els.workspace.classList.toggle('drawer-open', open);
  els.toggleJsonBtn.classList.toggle('active', open);
  els.toggleJsonBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    fetchLiveJson().catch(console.error);
  }
}

els.tabLogin.addEventListener('click', () => setAuthMode('login'));
els.tabSignup.addEventListener('click', () => setAuthMode('signup'));

els.togglePasswordBtn.addEventListener('click', () => {
  const isPwd = els.authPassword.type === 'password';
  els.authPassword.type = isPwd ? 'text' : 'password';
  els.togglePasswordBtn.textContent = isPwd ? 'Hide' : 'Show';
});

els.authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.authError.classList.add('hidden');

  const username = els.authUsername.value.trim();
  const password = els.authPassword.value;
  const displayName = els.authDisplayName.value.trim();

  const endpoint = state.authMode === 'signup' ? '/auth/signup' : '/auth/login';
  const payload =
    state.authMode === 'signup'
      ? { username, password, displayName }
      : { username, password };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showAuthError(data.error || 'Authentication failed');
      return;
    }

    state.token = data.token;
    localStorage.setItem(TOKEN_KEY, data.token);
    enterWorkspace(data.user);
    await refreshAll();
    showToast(
      state.authMode === 'signup' ? 'Profile created' : 'Welcome back',
      `Signed in as @${data.user.username}`,
      'success'
    );
  } catch (err) {
    showAuthError('Unable to reach server. Please try again.');
    showToast('Connection error', 'Please try again', 'error');
  }
});

els.logoutBtn.addEventListener('click', () => logout(true));

els.kindButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.kind = btn.dataset.kind;
    els.kindButtons.forEach((b) => b.classList.toggle('active', b === btn));
    if (state.kind === 'idea') {
      els.todoInput.placeholder = 'Write a new idea or note...';
      els.addSubmitBtn.textContent = '+ Save Idea';
    } else {
      els.todoInput.placeholder = 'Write a new task...';
      els.addSubmitBtn.textContent = '+ Add Task';
    }
  });
});

els.todoForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = els.todoInput.value.trim();
  if (!text) return;
  els.todoInput.value = '';
  try {
    await createTodo(text, state.kind);
  } catch (err) {
    console.error(err);
    showToast('Could not save', 'Please try again', 'error');
  }
});

els.searchInput.addEventListener('input', (e) => {
  state.search = e.target.value;
  renderTodos();
});

els.clearCompletedBtn.addEventListener('click', () => {
  clearCompleted().catch((err) => {
    console.error(err);
    showToast('Could not clear', 'Please try again', 'error');
  });
});

els.filterTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    state.filter = tab.dataset.filter;
    els.filterTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    renderTodos();
  });
});

els.toggleJsonBtn.addEventListener('click', () => {
  setDrawerOpen(!state.drawerOpen);
});

els.closeJsonBtn.addEventListener('click', () => {
  setDrawerOpen(false);
});

els.copyJsonBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(state.liveJson, null, 2));
    showToast('Copied!', 'Live JSON copied to clipboard', 'success');
  } catch {
    showToast('Copy failed', 'Clipboard access denied', 'error');
  }
});

(async function init() {
  if (!state.token) return;
  try {
    const res = await apiFetch('/auth/me');
    if (!res.ok) {
      logout(false);
      return;
    }
    const data = await res.json();
    enterWorkspace(data.user);
    await refreshAll();
  } catch {
    logout(false);
  }
})();
