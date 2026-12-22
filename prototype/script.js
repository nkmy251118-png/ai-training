// =====================================================================
// タスクボード プロトタイプ
// ・サーバーとDBの代わりに、下の「モックAPI」がメモリ上のダミーデータを扱う
// ・リロードすると初期状態に戻る
// ・エラー表示の確認用：URLの末尾に次を付けて開く
//     ?error=load  … 起動時の読み込みに失敗する（M-04）
//     ?error=save  … 追加・編集・削除・移動・並び替えに失敗する（M-03）
// =====================================================================

// ---------------------------------------------------------------------
// メッセージ一覧（画面設計「5. メッセージ一覧」）
// ---------------------------------------------------------------------
const MESSAGES = {
  M01: 'このカードを削除しますか？',
  M02: 'タイトルを入力してください',
  M03: '保存できませんでした。サーバーが起動しているか確認してください',
  M04: 'データを読み込めませんでした。サーバーが起動しているか確認してください',
};

const PRIORITY_LABELS = { high: '高', medium: '中', low: '低' };

// ---------------------------------------------------------------------
// モックAPI（API設計と同じ形でデータをやり取りする）
// 本番では、各関数の中身を fetch に置き換える
// ---------------------------------------------------------------------
const api = (() => {
  const errorMode = new URLSearchParams(location.search).get('error');

  // DB の代わりのダミーデータ（DB設計の初期データ＋サンプルカード）
  const lists = [
    { id: 1, name: '未着手', position: 1 },
    { id: 2, name: '進行中', position: 2 },
    { id: 3, name: '完了', position: 3 },
  ];
  let cards = [
    { id: 1, listId: 1, title: '書籍を返却する', description: '', priority: null, due: null, position: 1 },
    { id: 2, listId: 1, title: '年末の挨拶メールを送る', description: '取引先リストを確認してから送る', priority: 'low', due: '2026-12-25', position: 2 },
    { id: 3, listId: 1, title: '企画書を作成する', description: '来週の会議で使う資料。前回の議事録を見直し、課題と対応案を3つずつまとめる。予算の見積もりも添付する。', priority: 'high', due: '2026-12-18', position: 3 },
    { id: 4, listId: 1, title: '経費精算をする', description: '', priority: 'medium', due: '2026-12-15', position: 4 },
    { id: 5, listId: 2, title: '画面設計書のレビュー', description: 'プロトタイプを見ながら認識を合わせる', priority: 'medium', due: null, position: 1 },
    { id: 6, listId: 3, title: '要件定義書を作成する', description: '', priority: 'high', due: '2026-12-01', position: 1 },
  ];
  let nextId = 7;

  // 通信している雰囲気を出すため、少し待ってから結果を返す
  function respond(fn, failWhen) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (errorMode === failWhen) {
          reject(new Error('mock error'));
          return;
        }
        resolve(fn());
      }, 150);
    });
  }

  const copy = (value) => JSON.parse(JSON.stringify(value));

  // 指定したリストのカードを並び順で返す（exceptId のカードは除く）
  const ordered = (listId, exceptId) =>
    cards
      .filter((c) => c.listId === listId && c.id !== exceptId)
      .sort((a, b) => a.position - b.position);

  // 並び順を 1, 2, 3 … と振り直す
  const renumber = (list) => list.forEach((c, i) => { c.position = i + 1; });

  // カードを、所属リストの position 番目（1始まり）に差し込む。省略時は一番下
  function placeCard(card, fromListId, position) {
    const target = ordered(card.listId, card.id);
    const index = position === undefined
      ? target.length
      : Math.min(Math.max(position - 1, 0), target.length);
    target.splice(index, 0, card);
    renumber(target);
    if (fromListId !== card.listId) renumber(ordered(fromListId));
  }

  return {
    // A-01 リストとカードの一覧を取得（GET /api/lists）
    getLists() {
      return respond(() =>
        copy(
          [...lists]
            .sort((a, b) => a.position - b.position)
            .map((list) => ({
              ...list,
              cards: ordered(list.id).map(({ listId, ...card }) => card),
            }))
        ), 'load');
    },

    // A-02 カードを追加（POST /api/cards）… リストの一番下に追加
    createCard(data) {
      return respond(() => {
        const card = { id: nextId++, ...data, position: ordered(data.listId).length + 1 };
        cards.push(card);
        return copy(card);
      }, 'save');
    },

    // A-03 カードを編集・移動（PATCH /api/cards/{id}）
    // listId / position を送ると、そのリストのその位置に置く（position 省略時は一番下）
    updateCard(id, changes) {
      return respond(() => {
        const card = cards.find((c) => c.id === id);
        const { position, ...fields } = changes;
        const fromListId = card.listId;
        Object.assign(card, fields);
        if (changes.listId !== undefined || position !== undefined) {
          placeCard(card, fromListId, position);
        }
        return copy(card);
      }, 'save');
    },

    // A-04 カードを削除（DELETE /api/cards/{id}）
    deleteCard(id) {
      return respond(() => {
        const card = cards.find((c) => c.id === id);
        cards = cards.filter((c) => c.id !== id);
        renumber(ordered(card.listId));
      }, 'save');
    },

    // A-05（追加候補）リスト内の並び順をまとめて保存（PUT /api/lists/{id}/order）
    // 並び替えボタンで使う。cardIds の順に上から並べる
    reorderCards(listId, cardIds) {
      return respond(() => {
        cardIds.forEach((id, i) => {
          const card = cards.find((c) => c.id === id && c.listId === listId);
          if (card) card.position = i + 1;
        });
      }, 'save');
    },
  };
})();

// ---------------------------------------------------------------------
// 画面の状態
// ---------------------------------------------------------------------
let boardData = [];      // A-01 で受け取ったリストとカード
let editing = null;      // 入力画面の対象 { listId, card }（card が null なら追加）
let draggingCard = null; // ドラッグ中のカード { id, listId, index }

const board = document.getElementById('board');
const messageBar = document.getElementById('message-bar');
const dialog = document.getElementById('card-dialog');
const form = document.getElementById('card-form');
const dialogTitle = document.getElementById('dialog-title');
const inputTitle = document.getElementById('input-title');
const inputDescription = document.getElementById('input-description');
const inputPriority = document.getElementById('input-priority');
const inputDue = document.getElementById('input-due');
const titleError = document.getElementById('title-error');
const descriptionError = document.getElementById('description-error');
const dialogError = document.getElementById('dialog-error');
const deleteButton = document.getElementById('delete-button');
const cancelButton = document.getElementById('cancel-button');

// ドロップする位置を示す線
const dropIndicator = document.createElement('div');
dropIndicator.className = 'drop-indicator';

// ---------------------------------------------------------------------
// メッセージ表示（M-03 / M-04 は画面上部）
// ---------------------------------------------------------------------
function showMessage(text) {
  messageBar.textContent = text;
  messageBar.hidden = false;
}

function hideMessage() {
  messageBar.hidden = true;
}

// ---------------------------------------------------------------------
// ボード画面の表示（F-01）
// ---------------------------------------------------------------------
async function loadBoard() {
  try {
    boardData = await api.getLists();
    render();
  } catch {
    showMessage(MESSAGES.M04);
  }
}

function render() {
  board.innerHTML = '';
  for (const list of boardData) {
    board.appendChild(createListElement(list));
  }
}

function createListElement(list) {
  const section = document.createElement('section');
  section.className = 'list';

  // ② リスト見出し：リスト名（枚数）＋ 並び替えボタン
  const header = document.createElement('div');
  header.className = 'list-header';

  const heading = document.createElement('h2');
  heading.className = 'list-title';
  heading.textContent = list.name;
  const count = document.createElement('span');
  count.className = 'count';
  count.textContent = `（${list.cards.length}）`;
  heading.appendChild(count);

  const sortButtons = document.createElement('div');
  sortButtons.className = 'sort-buttons';
  sortButtons.append(
    createSortButton('優先度順', list, 'priority'),
    createSortButton('期限順', list, 'due'),
  );

  header.append(heading, sortButtons);

  // ③ カード
  const cardsBox = document.createElement('div');
  cardsBox.className = 'cards';
  list.cards.forEach((card, index) => {
    cardsBox.appendChild(createCardElement(card, list.id, index));
  });

  // ④ ＋ カードを追加
  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'add-button';
  addButton.textContent = '＋ カードを追加';
  addButton.addEventListener('click', () => openDialog(list.id, null));

  section.append(header, cardsBox, addButton);
  setupDropTarget(section, cardsBox, list.id);
  return section;
}

function createCardElement(card, listId, index) {
  const el = document.createElement('article');
  el.className = 'card';
  el.draggable = true;

  const title = document.createElement('p');
  title.className = 'card-title';
  title.textContent = card.title;
  el.appendChild(title);

  // 説明文・優先度・期限が空のときは、その項目を表示しない
  if (card.description) {
    const description = document.createElement('p');
    description.className = 'card-description';
    description.textContent = card.description;
    el.appendChild(description);
  }

  if (card.priority || card.due) {
    const meta = document.createElement('div');
    meta.className = 'card-meta';
    if (card.priority) {
      const priority = document.createElement('span');
      priority.className = `priority priority-${card.priority}`;
      priority.textContent = PRIORITY_LABELS[card.priority];
      meta.appendChild(priority);
    }
    if (card.due) {
      const due = document.createElement('span');
      due.className = 'due';
      due.textContent = `期限 ${card.due.replaceAll('-', '/')}`; // YYYY/MM/DD
      meta.appendChild(due);
    }
    el.appendChild(meta);
  }

  el.addEventListener('click', () => openDialog(listId, card));

  // ドラッグしている間は、そのカードを薄く表示する
  el.addEventListener('dragstart', (event) => {
    draggingCard = { id: card.id, listId, index };
    event.dataTransfer.effectAllowed = 'move';
    el.classList.add('dragging');
  });
  el.addEventListener('dragend', () => {
    el.classList.remove('dragging');
    draggingCard = null;
    clearDropMarks();
  });

  return el;
}

// ---------------------------------------------------------------------
// 並び替えボタン（押したときに一度だけ並べ替える。その後は自由に動かせる）
// ---------------------------------------------------------------------
const PRIORITY_RANK = { high: 1, medium: 2, low: 3 }; // なし は最後

function compareByPriority(a, b) {
  return (PRIORITY_RANK[a.priority] ?? 4) - (PRIORITY_RANK[b.priority] ?? 4);
}

function compareByDue(a, b) {
  if (a.due === b.due) return 0;
  if (!a.due) return 1; // 期限なしは最後
  if (!b.due) return -1;
  return a.due < b.due ? -1 : 1; // 期限が近い順
}

const SORTERS = {
  // 優先度が同じなら期限が近い順。それも同じなら今の並び順のまま
  priority: (a, b) => compareByPriority(a, b) || compareByDue(a, b),
  // 期限が同じなら優先度が高い順。それも同じなら今の並び順のまま
  due: (a, b) => compareByDue(a, b) || compareByPriority(a, b),
};

function createSortButton(label, list, key) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sort-button';
  button.textContent = label;
  button.title = `このリストを${label}に並べ替えます`;
  button.disabled = list.cards.length < 2;
  button.addEventListener('click', () => sortList(list, key));
  return button;
}

async function sortList(list, key) {
  const sortedIds = [...list.cards].sort(SORTERS[key]).map((c) => c.id);
  const currentIds = list.cards.map((c) => c.id);
  if (sortedIds.join() === currentIds.join()) return; // すでにその順なら何もしない

  try {
    await api.reorderCards(list.id, sortedIds);
    hideMessage();
    await loadBoard();
  } catch {
    showMessage(MESSAGES.M03);
  }
}

// ---------------------------------------------------------------------
// カード移動・並び替え（ドラッグ&ドロップ）
// 同じリストの中でも、別のリストでも、離した位置に置く
// ---------------------------------------------------------------------

// マウスの高さから、何番目（0始まり）に入れるかを求める（ドラッグ中のカードは数えない）
function getDropIndex(cardsBox, clientY) {
  const others = [...cardsBox.querySelectorAll('.card:not(.dragging)')];
  const index = others.findIndex((el) => {
    const rect = el.getBoundingClientRect();
    return clientY < rect.top + rect.height / 2;
  });
  return { others, index: index === -1 ? others.length : index };
}

function clearDropMarks() {
  dropIndicator.remove();
  document.querySelectorAll('.drop-target').forEach((e) => e.classList.remove('drop-target'));
}

function setupDropTarget(section, cardsBox, listId) {
  section.addEventListener('dragover', (event) => {
    if (!draggingCard) return;
    event.preventDefault();

    // 別のリストの上にいるときは、移動先のリストを枠で強調する
    if (draggingCard.listId !== listId) section.classList.add('drop-target');

    const { others, index } = getDropIndex(cardsBox, event.clientY);
    const samePlace = draggingCard.listId === listId && draggingCard.index === index;
    if (samePlace) {
      dropIndicator.remove(); // 元の位置なら線を出さない
    } else if (others[index]) {
      cardsBox.insertBefore(dropIndicator, others[index]);
    } else {
      cardsBox.appendChild(dropIndicator);
    }
  });

  section.addEventListener('dragleave', (event) => {
    if (!section.contains(event.relatedTarget)) {
      section.classList.remove('drop-target');
      if (section.contains(dropIndicator)) dropIndicator.remove();
    }
  });

  section.addEventListener('drop', async (event) => {
    event.preventDefault();
    if (!draggingCard) return;
    const { index } = getDropIndex(cardsBox, event.clientY);
    const moving = draggingCard;
    clearDropMarks();

    // 同じリストの同じ位置で離したときは何もしない
    if (moving.listId === listId && moving.index === index) return;

    const changes = { position: index + 1 };
    if (moving.listId !== listId) changes.listId = listId;

    try {
      await api.updateCard(moving.id, changes);
      hideMessage();
      await loadBoard();
    } catch {
      showMessage(MESSAGES.M03); // カードは元の位置のまま
    }
  });
}

// ---------------------------------------------------------------------
// カード入力画面（F-02 / F-03 / F-04）
// ---------------------------------------------------------------------
function openDialog(listId, card) {
  editing = { listId, card };

  dialogTitle.textContent = card ? 'カードを編集' : 'カードを追加';
  inputTitle.value = card ? card.title : '';
  inputDescription.value = card ? card.description : '';
  inputPriority.value = card && card.priority ? card.priority : '';
  inputDue.value = card && card.due ? card.due : '';
  deleteButton.hidden = !card; // 削除は編集のときだけ

  clearErrors();
  dialog.showModal();
  inputTitle.focus(); // 開いたらタイトル欄にカーソルを置く
}

function closeDialog() {
  dialog.close();
  editing = null;
}

function clearErrors() {
  titleError.hidden = true;
  descriptionError.hidden = true;
  dialogError.hidden = true;
  inputTitle.classList.remove('invalid');
  inputDescription.classList.remove('invalid');
}

function showDialogError() {
  dialogError.textContent = MESSAGES.M03;
  dialogError.hidden = false;
  showMessage(MESSAGES.M03);
}

// 入力チェック（機能要件「3. 入力チェック」）
function validate() {
  clearErrors();
  let ok = true;

  const title = inputTitle.value.trim();
  if (title === '') {
    titleError.textContent = MESSAGES.M02;
    ok = false;
  } else if (title.length > 100) {
    titleError.textContent = 'タイトルは100文字以内で入力してください';
    ok = false;
  }
  if (!ok) {
    titleError.hidden = false;
    inputTitle.classList.add('invalid');
  }

  if (inputDescription.value.length > 1000) {
    descriptionError.textContent = '説明文は1000文字以内で入力してください';
    descriptionError.hidden = false;
    inputDescription.classList.add('invalid');
    ok = false;
  }

  if (!ok) inputTitle.focus();
  return ok;
}

// ⑧ 保存
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!validate()) return;

  const data = {
    title: inputTitle.value.trim(),
    description: inputDescription.value,
    priority: inputPriority.value || null,
    due: inputDue.value || null,
  };

  try {
    if (editing.card) {
      await api.updateCard(editing.card.id, data);
    } else {
      await api.createCard({ listId: editing.listId, ...data });
    }
    hideMessage();
    closeDialog();
    await loadBoard();
  } catch {
    showDialogError(); // 入力画面のまま、入力内容は残す
  }
});

// ⑥ 削除
deleteButton.addEventListener('click', async () => {
  if (!confirm(MESSAGES.M01)) return; // キャンセルなら入力画面に戻る

  try {
    await api.deleteCard(editing.card.id);
    hideMessage();
    closeDialog();
    await loadBoard();
  } catch {
    showDialogError();
  }
});

// ⑦ キャンセル（Escキーは dialog 要素が自動で閉じる）
cancelButton.addEventListener('click', closeDialog);
dialog.addEventListener('close', () => {
  editing = null;
});

// ---------------------------------------------------------------------
// 起動
// ---------------------------------------------------------------------
loadBoard();
