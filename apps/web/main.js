const messagesElement = document.querySelector('#messages');
const inputElement = document.querySelector('#message-input');
const sendButton = document.querySelector('#send-button');
const clearButton = document.querySelector('#clear-button');
const errorElement = document.querySelector('#error');
const memoryFilter = document.querySelector('#memory-filter');
const memoryCategory = document.querySelector('#memory-category');
const memoryContent = document.querySelector('#memory-content');
const memoryImportance = document.querySelector('#memory-importance');
const memoryForm = document.querySelector('#memory-form');
const memoryList = document.querySelector('#memory-list');
const memoryError = document.querySelector('#memory-error');
const clearMemoriesButton = document.querySelector('#clear-memories-button');
let isLoading = false;
let categories = [];

function setError(element, message) {
  element.textContent = message || '';
  element.hidden = !message;
}

function renderMessages(messages) {
  messagesElement.innerHTML = '';

  if (messages.length === 0) {
    messagesElement.innerHTML = '<div class="empty-state"><h2>Start a local conversation</h2><p>Phase 2 keeps long-term memory separate from temporary chat history.</p></div>';
    return;
  }

  for (const message of messages) {
    const article = document.createElement('article');
    article.className = `message ${message.role}`;
    const label = document.createElement('span');
    label.textContent = message.role === 'user' ? 'You' : 'ORIGIN';
    const content = document.createElement('p');
    content.textContent = message.content;
    article.append(label, content);
    messagesElement.append(article);
  }

  messagesElement.scrollTop = messagesElement.scrollHeight;
}

function setLoading(value) {
  isLoading = value;
  sendButton.disabled = value || !inputElement.value.trim();
  sendButton.textContent = value ? 'Sending…' : 'Send';

  const existing = document.querySelector('.loading');
  if (existing) existing.remove();
  if (value) {
    const loading = document.createElement('div');
    loading.className = 'loading';
    loading.textContent = 'ORIGIN is thinking…';
    messagesElement.append(loading);
  }
}

async function sendMessage() {
  const message = inputElement.value.trim();
  if (!message || isLoading) return;

  setError(errorElement, '');
  inputElement.value = '';
  setLoading(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Message failed.');
    renderMessages(data.conversation);
  } catch (error) {
    setError(errorElement, error instanceof Error ? error.message : 'Something went wrong.');
  } finally {
    setLoading(false);
  }
}

async function clearConversation() {
  setError(errorElement, '');
  await fetch('/api/conversation', { method: 'DELETE' });
  renderMessages([]);
}

async function loadMemories() {
  const category = memoryFilter.value ? `?category=${encodeURIComponent(memoryFilter.value)}` : '';
  const response = await fetch(`/api/memories${category}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not load memories.');

  categories = data.categories;
  fillCategoryOptions();
  renderMemories(data.memories);
}

function fillCategoryOptions() {
  if (memoryCategory.options.length > 0) return;
  for (const category of categories) {
    memoryCategory.add(new Option(category.replaceAll('_', ' '), category));
    memoryFilter.add(new Option(category.replaceAll('_', ' '), category));
  }
}

function renderMemories(memories) {
  memoryList.innerHTML = '';
  if (memories.length === 0) {
    memoryList.innerHTML = '<p class="memory-empty">No saved memories yet.</p>';
    return;
  }

  for (const memory of memories) {
    const item = document.createElement('article');
    item.className = `memory-item ${memory.enabled ? '' : 'disabled'}`;
    item.innerHTML = `
      <div class="memory-meta">
        <strong>${memory.category.replaceAll('_', ' ')}</strong>
        <span>Importance ${memory.importance}</span>
        <span>${memory.enabled ? 'Enabled' : 'Disabled'}</span>
      </div>
      <textarea aria-label="Edit memory">${escapeHtml(memory.content)}</textarea>
      <div class="actions compact">
        <button data-action="toggle" type="button">${memory.enabled ? 'Disable' : 'Enable'}</button>
        <button data-action="save" type="button">Save edit</button>
        <button data-action="delete" class="danger" type="button">Delete</button>
      </div>`;
    item.querySelector('[data-action="toggle"]').addEventListener('click', () => updateMemory(memory.id, { enabled: !memory.enabled }));
    item.querySelector('[data-action="save"]').addEventListener('click', () => updateMemory(memory.id, { content: item.querySelector('textarea').value }));
    item.querySelector('[data-action="delete"]').addEventListener('click', () => deleteMemory(memory.id));
    memoryList.append(item);
  }
}

async function createMemory(event) {
  event.preventDefault();
  setError(memoryError, '');
  await apiWrite('/api/memories', 'POST', {
    category: memoryCategory.value,
    content: memoryContent.value,
    importance: Number(memoryImportance.value),
    enabled: true,
  });
  memoryContent.value = '';
  await loadMemories();
}

async function updateMemory(id, patch) {
  setError(memoryError, '');
  await apiWrite(`/api/memories/${id}`, 'PATCH', patch);
  await loadMemories();
}

async function deleteMemory(id) {
  setError(memoryError, '');
  await apiWrite(`/api/memories/${id}`, 'DELETE');
  await loadMemories();
}

async function clearAllMemories() {
  const confirmText = window.prompt('Type CLEAR ALL MEMORIES to permanently delete every saved memory.');
  if (confirmText !== 'CLEAR ALL MEMORIES') return;
  setError(memoryError, '');
  await apiWrite('/api/memories', 'DELETE', { confirm: confirmText });
  await loadMemories();
}

async function apiWrite(url, method, body) {
  const response = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    const message = data.error || 'Memory action failed.';
    setError(memoryError, message);
    throw new Error(message);
  }
  return data;
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

inputElement.addEventListener('input', () => {
  sendButton.disabled = isLoading || !inputElement.value.trim();
});
inputElement.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});
sendButton.addEventListener('click', sendMessage);
clearButton.addEventListener('click', clearConversation);
memoryForm.addEventListener('submit', (event) => createMemory(event).catch(() => {}));
memoryFilter.addEventListener('change', () => loadMemories().catch((error) => setError(memoryError, error.message)));
clearMemoriesButton.addEventListener('click', () => clearAllMemories().catch(() => {}));
sendButton.disabled = true;
loadMemories().catch((error) => setError(memoryError, error.message));
