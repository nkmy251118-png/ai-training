// ===== データの保存・読み込み =====
// localStorage に保存すると、ブラウザを閉じてもデータが残る
const STORAGE_KEY = 'task-board-tasks';

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// タスク1件の形：
// { id, title, description, priority, due, status }
// status は 'todo'（未着手） / 'doing'（進行中） / 'done'（完了）
let tasks = loadTasks();

const PRIORITY_LABELS = { high: '高', medium: '中', low: '低' };

// ===== 画面の描画 =====
function render() {
  document.querySelectorAll('.list').forEach((list) => {
    const status = list.dataset.status;
    const container = list.querySelector('.cards');
    const listTasks = tasks.filter((task) => task.status === status);

    container.innerHTML = '';
    listTasks.forEach((task) => container.appendChild(createCardElement(task)));
    list.querySelector('.count').textContent = listTasks.length;
  });
}

function createCardElement(task) {
  const card = document.createElement('div');
  card.className = 'card';
  card.draggable = true;
  card.dataset.id = task.id;

  // 入力内容は textContent で入れる（HTMLとして解釈させないため）
  const title = document.createElement('p');
  title.className = 'card-title';
  title.textContent = task.title;
  card.appendChild(title);

  if (task.description) {
    const description = document.createElement('p');
    description.className = 'card-description';
    description.textContent = task.description;
    card.appendChild(description);
  }

  const meta = document.createElement('div');
  meta.className = 'card-meta';

  if (task.priority) {
    const priority = document.createElement('span');
    priority.className = `badge priority-${task.priority}`;
    priority.textContent = `優先度：${PRIORITY_LABELS[task.priority]}`;
    meta.appendChild(priority);
  }

  if (task.due) {
    const due = document.createElement('span');
    due.className = 'badge';
    due.textContent = `期限：${task.due.replaceAll('-', '/')}`;
    meta.appendChild(due);
  }

  card.appendChild(meta);

  // クリックで編集画面を開く
  card.addEventListener('click', () => openDialog(task.status, task));

  // ドラッグ開始時に、どのカードを動かしているかを記録する
  card.addEventListener('dragstart', (event) => {
    event.dataTransfer.setData('text/plain', task.id);
    card.classList.add('dragging');
  });
  card.addEventListener('dragend', () => card.classList.remove('dragging'));

  return card;
}

// ===== ドラッグ&ドロップ（リスト側） =====
document.querySelectorAll('.list').forEach((list) => {
  list.addEventListener('dragover', (event) => {
    event.preventDefault(); // これがないとドロップできない
    list.classList.add('drag-over');
  });

  list.addEventListener('dragleave', (event) => {
    // リスト内の子要素へ移っただけのときは無視する
    if (!list.contains(event.relatedTarget)) {
      list.classList.remove('drag-over');
    }
  });

  list.addEventListener('drop', (event) => {
    event.preventDefault();
    list.classList.remove('drag-over');

    const id = event.dataTransfer.getData('text/plain');
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === list.dataset.status) return;

    // 移動したカードはリストの一番下に置く
    tasks = tasks.filter((t) => t.id !== id);
    task.status = list.dataset.status;
    tasks.push(task);

    saveTasks();
    render();
  });
});

// ===== 追加・編集ダイアログ =====
const dialog = document.getElementById('card-dialog');
const form = document.getElementById('card-form');
const dialogTitle = document.getElementById('dialog-title');
const inputTitle = document.getElementById('input-title');
const inputDescription = document.getElementById('input-description');
const inputPriority = document.getElementById('input-priority');
const inputDue = document.getElementById('input-due');
const deleteButton = document.getElementById('delete-button');
const cancelButton = document.getElementById('cancel-button');

let editingId = null;      // 編集中のカードID（新規追加のときは null）
let targetStatus = 'todo'; // 新規追加するリスト

function openDialog(status, task = null) {
  targetStatus = status;
  editingId = task ? task.id : null;

  dialogTitle.textContent = task ? 'カードを編集' : 'カードを追加';
  inputTitle.value = task ? task.title : '';
  inputDescription.value = task ? task.description : '';
  inputPriority.value = task ? task.priority : '';
  inputDue.value = task ? task.due : '';
  deleteButton.hidden = !task; // 削除ボタンは編集時だけ表示

  dialog.showModal();
  inputTitle.focus();
}

// 各リストの「+ カードを追加」ボタン
document.querySelectorAll('.add-button').forEach((button) => {
  button.addEventListener('click', () => {
    openDialog(button.closest('.list').dataset.status);
  });
});

// 保存
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const title = inputTitle.value.trim();
  if (!title) {
    inputTitle.focus();
    return;
  }

  const values = {
    title,
    description: inputDescription.value.trim(),
    priority: inputPriority.value,
    due: inputDue.value,
  };

  if (editingId) {
    const task = tasks.find((t) => t.id === editingId);
    Object.assign(task, values);
  } else {
    tasks.push({ id: createId(), status: targetStatus, ...values });
  }

  saveTasks();
  render();
  dialog.close();
});

// 削除
deleteButton.addEventListener('click', () => {
  if (!confirm('このカードを削除しますか？')) return;

  tasks = tasks.filter((t) => t.id !== editingId);
  saveTasks();
  render();
  dialog.close();
});

cancelButton.addEventListener('click', () => dialog.close());

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ===== 起動時 =====
render();
