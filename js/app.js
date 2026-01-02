/**
 * MyMemo - PWA 메모장 앱
 * 메인 JavaScript 파일
 */

// ========================================
// 상수 및 전역 변수
// ========================================
const STORAGE_KEY = 'mymemo_data';
const SETTINGS_KEY = 'mymemo_settings';

// 앱 상태
let memos = [];
let currentMemoId = null;
let currentFilter = 'all'; // 'all' | 'important' | 'favorite'
let currentSort = 'newest'; // 'newest' | 'oldest'
let isSecretUnlocked = false; // 비밀 메모 잠금 해제 상태
let pendingSecretAction = null; // 비밀번호 확인 후 실행할 작업

// ========================================
// DOM 요소
// ========================================
const elements = {
  // 헤더
  headerTitle: document.querySelector('.header__title'),

  // 메인 화면
  memoList: document.getElementById('memoList'),
  searchInput: document.getElementById('searchInput'),
  filterAllBtn: document.getElementById('filterAllBtn'),
  filterImportantBtn: document.getElementById('filterImportantBtn'),
  filterFavoriteBtn: document.getElementById('filterFavoriteBtn'),
  sortSelect: document.getElementById('sortSelect'),
  addMemoBtn: document.getElementById('addMemoBtn'),

  // 더보기 메뉴
  menuBtn: document.getElementById('menuBtn'),
  menuOverlay: document.getElementById('menuOverlay'),
  exportBtn: document.getElementById('exportBtn'),
  importBtn: document.getElementById('importBtn'),
  darkModeBtn: document.getElementById('darkModeBtn'),
  changePasswordBtn: document.getElementById('changePasswordBtn'),
  fileInput: document.getElementById('fileInput'),

  // 비밀번호 모달
  passwordModal: document.getElementById('passwordModal'),
  passwordModalTitle: document.getElementById('passwordModalTitle'),
  passwordModalDesc: document.getElementById('passwordModalDesc'),
  passwordInput: document.getElementById('passwordInput'),
  passwordConfirmInput: document.getElementById('passwordConfirmInput'),
  passwordCancelBtn: document.getElementById('passwordCancelBtn'),
  passwordConfirmBtn: document.getElementById('passwordConfirmBtn'),

  // 메모 작성/수정 모달
  memoModal: document.getElementById('memoModal'),
  modalTitle: document.getElementById('modalTitle'),
  modalBackBtn: document.getElementById('modalBackBtn'),
  modalSaveBtn: document.getElementById('modalSaveBtn'),
  memoTextarea: document.getElementById('memoTextarea'),

  // 상세보기 모달
  detailModal: document.getElementById('detailModal'),
  detailBackBtn: document.getElementById('detailBackBtn'),
  detailFavoriteBtn: document.getElementById('detailFavoriteBtn'),
  detailImportantBtn: document.getElementById('detailImportantBtn'),
  detailContent: document.getElementById('detailContent'),
  detailEditBtn: document.getElementById('detailEditBtn'),
  detailDeleteBtn: document.getElementById('detailDeleteBtn'),
  detailShareBtn: document.getElementById('detailShareBtn'),
  detailCopyBtn: document.getElementById('detailCopyBtn'),
};

// ========================================
// 유틸리티 함수
// ========================================

/**
 * 고유 ID 생성
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * 날짜 포맷팅
 */
function formatDate(timestamp) {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}.${month}.${day} ${hours}:${minutes}`;
}

/**
 * 텍스트 미리보기 (첫 줄 또는 일부만)
 */
function getPreviewText(content, maxLength = 100) {
  if (!content) return '(빈 메모)';
  const text = content.trim();
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

// ========================================
// LocalStorage 관련 함수
// ========================================

/**
 * 메모 데이터 저장
 */
function saveMemos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(memos));
}

/**
 * 메모 데이터 불러오기
 */
function loadMemos() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      memos = JSON.parse(data);
    } catch (e) {
      console.error('메모 데이터 파싱 오류:', e);
      memos = [];
    }
  }
}

/**
 * 설정 저장
 */
function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * 설정 불러오기
 */
function loadSettings() {
  const data = localStorage.getItem(SETTINGS_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch (e) {
      console.error('설정 데이터 파싱 오류:', e);
    }
  }
  return { theme: 'light', fontSize: 'medium', sort: 'newest' };
}

// ========================================
// 메모 CRUD 함수
// ========================================

/**
 * 새 메모 생성
 */
function createMemo(content, image = null) {
  const memo = {
    id: generateId(),
    content: content,
    image: image,
    isImportant: false,
    isFavorite: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  memos.unshift(memo);
  saveMemos();
  return memo;
}

/**
 * 메모 조회
 */
function getMemo(id) {
  return memos.find(memo => memo.id === id);
}

/**
 * 메모 수정
 */
function updateMemo(id, updates) {
  const index = memos.findIndex(memo => memo.id === id);
  if (index !== -1) {
    memos[index] = {
      ...memos[index],
      ...updates,
      updatedAt: Date.now(),
    };
    saveMemos();
    return memos[index];
  }
  return null;
}

/**
 * 메모 삭제
 */
function deleteMemo(id) {
  const index = memos.findIndex(memo => memo.id === id);
  if (index !== -1) {
    memos.splice(index, 1);
    saveMemos();
    return true;
  }
  return false;
}

/**
 * 비밀 표시 토글
 */
function toggleImportant(id) {
  const memo = getMemo(id);
  if (memo) {
    memo.isImportant = !memo.isImportant;
    memo.updatedAt = Date.now();
    saveMemos();
    return memo;
  }
  return null;
}

/**
 * 즐겨찾기 토글
 */
function toggleFavorite(id) {
  const memo = getMemo(id);
  if (memo) {
    memo.isFavorite = !memo.isFavorite;
    memo.updatedAt = Date.now();
    saveMemos();
    return memo;
  }
  return null;
}

// ========================================
// UI 렌더링 함수
// ========================================

/**
 * 메모 목록 렌더링
 */
function renderMemoList() {
  const searchTerm = elements.searchInput.value.toLowerCase().trim();

  // 필터링
  let filteredMemos = memos;

  // 비밀 메모 필터
  if (currentFilter === 'important') {
    filteredMemos = filteredMemos.filter(memo => memo.isImportant);
  }

  // 즐겨찾기 필터
  if (currentFilter === 'favorite') {
    filteredMemos = filteredMemos.filter(memo => memo.isFavorite);
  }

  // 검색어 필터
  if (searchTerm) {
    filteredMemos = filteredMemos.filter(memo =>
      memo.content.toLowerCase().includes(searchTerm)
    );
  }

  // 정렬
  filteredMemos = [...filteredMemos].sort((a, b) => {
    if (currentSort === 'newest') {
      return b.updatedAt - a.updatedAt;
    } else {
      return a.updatedAt - b.updatedAt;
    }
  });

  // 목록 렌더링
  if (filteredMemos.length === 0) {
    elements.memoList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">📝</div>
        <p>${searchTerm ? '검색 결과가 없습니다.' : '메모가 없습니다.'}</p>
        <p>${searchTerm ? '' : '+ 버튼을 눌러 새 메모를 추가하세요.'}</p>
      </div>
    `;
    return;
  }

  elements.memoList.innerHTML = filteredMemos.map(memo => `
    <article class="memo-card" data-id="${memo.id}">
      <div class="memo-card__header">
        <span class="memo-card__date">${formatDate(memo.updatedAt)}</span>
        <div class="memo-card__actions">
          <button
            class="memo-card__favorite-btn ${memo.isFavorite ? 'active' : ''}"
            data-id="${memo.id}"
            aria-label="즐겨찾기"
          >
            ${memo.isFavorite ? '♥' : '♡'}
          </button>
          <button
            class="memo-card__important-btn ${memo.isImportant ? 'active' : ''}"
            data-id="${memo.id}"
            aria-label="비밀 표시"
          >
            ${memo.isImportant ? '★' : '☆'}
          </button>
        </div>
      </div>
      <div class="memo-card__content">${escapeHtml(getPreviewText(memo.content))}</div>
      ${memo.image ? `<img src="${memo.image}" alt="첨부 이미지" class="memo-card__image">` : ''}
    </article>
  `).join('');
}

/**
 * HTML 이스케이프 (XSS 방지)
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * 필터 버튼 상태 업데이트
 */
function updateFilterButtons() {
  elements.filterAllBtn.classList.toggle('active', currentFilter === 'all');
  elements.filterImportantBtn.classList.toggle('active', currentFilter === 'important');
  elements.filterFavoriteBtn.classList.toggle('active', currentFilter === 'favorite');
}

// ========================================
// 모달 관련 함수
// ========================================

/**
 * 메모 작성/수정 모달 열기
 */
function openMemoModal(memoId = null) {
  currentMemoId = memoId;

  if (memoId) {
    const memo = getMemo(memoId);
    if (memo) {
      elements.modalTitle.textContent = '메모 수정';
      elements.memoTextarea.value = memo.content;
    }
  } else {
    elements.modalTitle.textContent = '새 메모';
    elements.memoTextarea.value = '';
  }

  elements.memoModal.classList.remove('hidden');
  elements.memoTextarea.focus();
}

/**
 * 메모 작성/수정 모달 닫기
 */
function closeMemoModal() {
  elements.memoModal.classList.add('hidden');
  elements.memoTextarea.value = '';
  currentMemoId = null;
}

/**
 * 메모 저장
 */
function saveMemo() {
  const content = elements.memoTextarea.value.trim();

  if (!content) {
    alert('메모 내용을 입력해주세요.');
    return;
  }

  if (currentMemoId) {
    updateMemo(currentMemoId, { content });
  } else {
    createMemo(content);
  }

  closeMemoModal();
  renderMemoList();
}

/**
 * 상세보기 모달 열기
 */
function openDetailModal(memoId) {
  currentMemoId = memoId;
  const memo = getMemo(memoId);

  if (!memo) return;

  elements.detailContent.innerHTML = `
    <div>${escapeHtml(memo.content).replace(/\n/g, '<br>')}</div>
    ${memo.image ? `<img src="${memo.image}" alt="첨부 이미지" class="detail-content__image">` : ''}
  `;

  elements.detailFavoriteBtn.textContent = memo.isFavorite ? '♥' : '♡';
  elements.detailFavoriteBtn.classList.toggle('active', memo.isFavorite);

  elements.detailImportantBtn.textContent = memo.isImportant ? '★' : '☆';
  elements.detailImportantBtn.classList.toggle('active', memo.isImportant);

  elements.detailModal.classList.remove('hidden');
}

/**
 * 상세보기 모달 닫기
 */
function closeDetailModal() {
  elements.detailModal.classList.add('hidden');
  currentMemoId = null;
}

// ========================================
// 더보기 메뉴 함수
// ========================================

/**
 * 메뉴 열기
 */
function openMenu() {
  elements.menuOverlay.classList.remove('hidden');
}

/**
 * 메뉴 닫기
 */
function closeMenu() {
  elements.menuOverlay.classList.add('hidden');
}

// ========================================
// 백업/복원 함수
// ========================================

/**
 * 메모 내보내기
 */
function exportMemos() {
  if (memos.length === 0) {
    alert('내보낼 메모가 없습니다.');
    return;
  }

  const data = JSON.stringify(memos, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const date = new Date();
  const fileName = `mymemo_backup_${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();

  URL.revokeObjectURL(url);
  alert('메모를 내보냈습니다.');
  closeMenu();
}

/**
 * 메모 가져오기
 */
function importMemos(file) {
  const reader = new FileReader();

  reader.onload = function(e) {
    try {
      const importedMemos = JSON.parse(e.target.result);

      if (!Array.isArray(importedMemos)) {
        throw new Error('올바른 형식이 아닙니다.');
      }

      // 유효성 검사
      const validMemos = importedMemos.filter(memo =>
        memo.id && memo.content !== undefined && memo.createdAt
      );

      if (validMemos.length === 0) {
        alert('가져올 수 있는 메모가 없습니다.');
        return;
      }

      if (!confirm(`${validMemos.length}개의 메모를 가져오시겠습니까?\n(기존 메모는 유지됩니다.)`)) {
        return;
      }

      // 중복 ID 방지를 위해 새 ID 부여
      validMemos.forEach(memo => {
        memo.id = generateId();
        memos.unshift(memo);
      });

      saveMemos();
      renderMemoList();
      alert(`${validMemos.length}개의 메모를 가져왔습니다.`);
    } catch (error) {
      console.error('가져오기 오류:', error);
      alert('파일을 읽는 중 오류가 발생했습니다.\n올바른 JSON 파일인지 확인해주세요.');
    }
  };

  reader.readAsText(file);
  closeMenu();
}

// ========================================
// 테마 및 설정 함수
// ========================================

/**
 * 다크모드 토글
 */
function toggleDarkMode() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const newTheme = isDark ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', newTheme);
  elements.darkModeBtn.textContent = newTheme === 'dark' ? '라이트모드' : '다크모드';

  const settings = loadSettings();
  settings.theme = newTheme;
  saveSettings(settings);
}

/**
 * 글자 크기 변경
 */
function setFontSize(size) {
  document.documentElement.setAttribute('data-font-size', size);

  // 버튼 상태 업데이트
  document.querySelectorAll('.font-size-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.size === size);
  });

  const settings = loadSettings();
  settings.fontSize = size;
  saveSettings(settings);
}

/**
 * 설정 적용
 */
function applySettings() {
  const settings = loadSettings();

  // 테마 적용
  document.documentElement.setAttribute('data-theme', settings.theme);
  elements.darkModeBtn.textContent = settings.theme === 'dark' ? '라이트모드' : '다크모드';

  // 글자 크기 적용
  document.documentElement.setAttribute('data-font-size', settings.fontSize);
  document.querySelectorAll('.font-size-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.size === settings.fontSize);
  });

  // 정렬 적용
  currentSort = settings.sort || 'newest';
  elements.sortSelect.value = currentSort;
}

// ========================================
// 비밀번호 관련 함수
// ========================================

/**
 * 비밀번호 존재 여부 확인
 */
function hasPassword() {
  const settings = loadSettings();
  return !!settings.secretPassword;
}

/**
 * 비밀번호 검증
 */
function verifyPassword(password) {
  const settings = loadSettings();
  return settings.secretPassword === password;
}

/**
 * 비밀번호 저장
 */
function setPassword(password) {
  const settings = loadSettings();
  settings.secretPassword = password;
  saveSettings(settings);
}

/**
 * 비밀번호 모달 열기
 * @param {string} mode - 'verify' | 'setup' | 'change'
 * @param {Function} onSuccess - 성공 시 콜백
 */
function openPasswordModal(mode, onSuccess) {
  pendingSecretAction = onSuccess;

  // 모달 초기화
  elements.passwordInput.value = '';
  elements.passwordConfirmInput.value = '';
  elements.passwordConfirmInput.classList.add('hidden');

  if (mode === 'setup') {
    elements.passwordModalTitle.textContent = '비밀번호 설정';
    elements.passwordModalDesc.textContent = '비밀 메모에 사용할 비밀번호를 설정하세요.';
    elements.passwordConfirmInput.classList.remove('hidden');
  } else if (mode === 'change') {
    elements.passwordModalTitle.textContent = '비밀번호 변경';
    elements.passwordModalDesc.textContent = '새로운 비밀번호를 입력하세요.';
    elements.passwordConfirmInput.classList.remove('hidden');
  } else {
    elements.passwordModalTitle.textContent = '비밀번호 입력';
    elements.passwordModalDesc.textContent = '비밀 메모에 접근하려면 비밀번호를 입력하세요.';
  }

  elements.passwordModal.dataset.mode = mode;
  elements.passwordModal.classList.remove('hidden');
  elements.passwordInput.focus();
}

/**
 * 비밀번호 모달 닫기
 */
function closePasswordModal() {
  elements.passwordModal.classList.add('hidden');
  elements.passwordInput.value = '';
  elements.passwordConfirmInput.value = '';
  pendingSecretAction = null;
}

/**
 * 비밀번호 확인 처리
 */
function handlePasswordConfirm() {
  const mode = elements.passwordModal.dataset.mode;
  const password = elements.passwordInput.value;
  const confirmPassword = elements.passwordConfirmInput.value;

  if (password.length < 4) {
    alert('비밀번호는 4자리 이상이어야 합니다.');
    return;
  }

  if (mode === 'setup' || mode === 'change') {
    if (password !== confirmPassword) {
      alert('비밀번호가 일치하지 않습니다.');
      return;
    }
    setPassword(password);
    alert(mode === 'setup' ? '비밀번호가 설정되었습니다.' : '비밀번호가 변경되었습니다.');
    isSecretUnlocked = true;
  } else {
    if (!verifyPassword(password)) {
      alert('비밀번호가 올바르지 않습니다.');
      return;
    }
    isSecretUnlocked = true;
  }

  closePasswordModal();

  if (pendingSecretAction) {
    pendingSecretAction();
    pendingSecretAction = null;
  }
}

/**
 * 비밀 메모 접근 시 비밀번호 확인
 */
function requirePassword(onSuccess) {
  if (isSecretUnlocked) {
    onSuccess();
    return;
  }

  if (!hasPassword()) {
    openPasswordModal('setup', onSuccess);
  } else {
    openPasswordModal('verify', onSuccess);
  }
}

// ========================================
// 공유 및 복사 함수
// ========================================

/**
 * 메모 공유
 */
async function shareMemo() {
  const memo = getMemo(currentMemoId);
  if (!memo) return;

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'MyMemo',
        text: memo.content,
      });
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('공유 오류:', error);
      }
    }
  } else {
    // Web Share API를 지원하지 않는 경우 복사로 대체
    copyMemo();
  }
}

/**
 * 메모 복사
 */
async function copyMemo() {
  const memo = getMemo(currentMemoId);
  if (!memo) return;

  try {
    await navigator.clipboard.writeText(memo.content);
    alert('클립보드에 복사되었습니다.');
  } catch (error) {
    console.error('복사 오류:', error);
    alert('복사에 실패했습니다.');
  }
}

// ========================================
// 이벤트 리스너 등록
// ========================================

function initEventListeners() {
  // 타이틀 클릭 시 새로고침
  elements.headerTitle.addEventListener('click', () => {
    location.reload();
  });

  // 새 메모 추가 버튼
  elements.addMemoBtn.addEventListener('click', () => openMemoModal());

  // 메모 목록 클릭 (이벤트 위임)
  elements.memoList.addEventListener('click', (e) => {
    // 즐겨찾기 버튼 클릭
    const favoriteBtn = e.target.closest('.memo-card__favorite-btn');
    if (favoriteBtn) {
      e.stopPropagation();
      const id = favoriteBtn.dataset.id;
      toggleFavorite(id);
      renderMemoList();
      return;
    }

    // 비밀 표시 버튼 클릭
    const importantBtn = e.target.closest('.memo-card__important-btn');
    if (importantBtn) {
      e.stopPropagation();
      const id = importantBtn.dataset.id;
      toggleImportant(id);
      renderMemoList();
      return;
    }

    // 메모 카드 클릭
    const card = e.target.closest('.memo-card');
    if (card) {
      const memoId = card.dataset.id;
      const memo = getMemo(memoId);
      if (memo && memo.isImportant) {
        requirePassword(() => {
          openDetailModal(memoId);
        });
      } else {
        openDetailModal(memoId);
      }
    }
  });

  // 검색
  elements.searchInput.addEventListener('input', () => {
    renderMemoList();
  });

  // 필터 버튼
  elements.filterAllBtn.addEventListener('click', () => {
    currentFilter = 'all';
    updateFilterButtons();
    renderMemoList();
  });

  elements.filterImportantBtn.addEventListener('click', () => {
    requirePassword(() => {
      currentFilter = 'important';
      updateFilterButtons();
      renderMemoList();
    });
  });

  elements.filterFavoriteBtn.addEventListener('click', () => {
    currentFilter = 'favorite';
    updateFilterButtons();
    renderMemoList();
  });

  // 정렬 변경
  elements.sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    const settings = loadSettings();
    settings.sort = currentSort;
    saveSettings(settings);
    renderMemoList();
  });

  // 더보기 메뉴
  elements.menuBtn.addEventListener('click', openMenu);
  elements.menuOverlay.addEventListener('click', (e) => {
    if (e.target === elements.menuOverlay) {
      closeMenu();
    }
  });

  // 메뉴 항목
  elements.exportBtn.addEventListener('click', exportMemos);
  elements.importBtn.addEventListener('click', () => elements.fileInput.click());
  elements.fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      importMemos(e.target.files[0]);
      e.target.value = ''; // 초기화
    }
  });
  elements.darkModeBtn.addEventListener('click', toggleDarkMode);
  elements.changePasswordBtn.addEventListener('click', () => {
    closeMenu();
    if (hasPassword()) {
      requirePassword(() => {
        openPasswordModal('change', null);
      });
    } else {
      openPasswordModal('setup', null);
    }
  });

  // 비밀번호 모달
  elements.passwordCancelBtn.addEventListener('click', closePasswordModal);
  elements.passwordConfirmBtn.addEventListener('click', handlePasswordConfirm);
  elements.passwordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      if (elements.passwordConfirmInput.classList.contains('hidden')) {
        handlePasswordConfirm();
      } else {
        elements.passwordConfirmInput.focus();
      }
    }
  });
  elements.passwordConfirmInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handlePasswordConfirm();
    }
  });

  // 글자 크기 버튼
  document.querySelectorAll('.font-size-btn').forEach(btn => {
    btn.addEventListener('click', () => setFontSize(btn.dataset.size));
  });

  // 메모 모달
  elements.modalBackBtn.addEventListener('click', closeMemoModal);
  elements.modalSaveBtn.addEventListener('click', saveMemo);

  // 상세보기 모달
  elements.detailBackBtn.addEventListener('click', closeDetailModal);
  elements.detailFavoriteBtn.addEventListener('click', () => {
    toggleFavorite(currentMemoId);
    const memo = getMemo(currentMemoId);
    if (memo) {
      elements.detailFavoriteBtn.textContent = memo.isFavorite ? '♥' : '♡';
      elements.detailFavoriteBtn.classList.toggle('active', memo.isFavorite);
    }
    renderMemoList();
  });
  elements.detailImportantBtn.addEventListener('click', () => {
    toggleImportant(currentMemoId);
    const memo = getMemo(currentMemoId);
    if (memo) {
      elements.detailImportantBtn.textContent = memo.isImportant ? '★' : '☆';
      elements.detailImportantBtn.classList.toggle('active', memo.isImportant);
    }
    renderMemoList();
  });
  elements.detailEditBtn.addEventListener('click', () => {
    closeDetailModal();
    openMemoModal(currentMemoId);
  });
  elements.detailDeleteBtn.addEventListener('click', () => {
    if (confirm('이 메모를 삭제하시겠습니까?')) {
      deleteMemo(currentMemoId);
      closeDetailModal();
      renderMemoList();
    }
  });
  elements.detailShareBtn.addEventListener('click', shareMemo);
  elements.detailCopyBtn.addEventListener('click', copyMemo);

  // 키보드 단축키
  document.addEventListener('keydown', (e) => {
    // ESC로 모달 닫기
    if (e.key === 'Escape') {
      if (!elements.passwordModal.classList.contains('hidden')) {
        closePasswordModal();
      } else if (!elements.memoModal.classList.contains('hidden')) {
        closeMemoModal();
      } else if (!elements.detailModal.classList.contains('hidden')) {
        closeDetailModal();
      } else if (!elements.menuOverlay.classList.contains('hidden')) {
        closeMenu();
      }
    }
  });
}

// ========================================
// 앱 초기화
// ========================================

function init() {
  loadMemos();
  applySettings();
  renderMemoList();
  initEventListeners();
  console.log('MyMemo 앱이 초기화되었습니다.');
}

// DOM 로드 후 초기화
document.addEventListener('DOMContentLoaded', init);
