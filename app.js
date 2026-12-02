const DEFAULT_PROJECT_NAME = "세종천안 2공구 (주)한화";
// 일차 슬롯: 일반 모드는 기존처럼 기본 5개. 관리자 모드에서 전체 2일차 표시나 추가/삭제/이름변경을 조정합니다.
const DEFAULT_DAY_SLOT_COUNT = 5;
const HANJUNG_DEFAULT_DAY_COUNT = 3;
const TWO_DAY_SLOT_COUNT = 2;
const MAX_DAY_SLOT_COUNT = 12;
// 현행 서버의 photo_entries_day_no_check 상한. 로컬과 기존 슬롯은 유지합니다.
const CLOUD_MAX_DAY_SLOT_COUNT = 5;
const DEFAULT_TEMPERATURE_SLOT_COUNT = 2;
const MAX_TEMPERATURE_SLOT_COUNT = 12;
const DAY_SLOT_LIST_STORAGE_KEY = "concrete-photo-board-ui:day-slots";
const TEMPERATURE_SLOT_LIST_STORAGE_KEY = "concrete-photo-board-ui:temperature-slots";
const DAY_SLOT_EXTRA_HIDDEN_STORAGE_KEY = "concrete-photo-board-ui:day-slot-extra-hidden";
const DAY_SLOT_LABELS_STORAGE_KEY = "concrete-photo-board-ui:day-slot-labels";
const BOARD_SETTINGS_FALLBACK_PREFIX = "concrete-photo-board-ui:board-settings:";
const STORAGE_CLEANUP_QUEUE_KEY = "concrete-photo-board-ui:storage-cleanup-queue";
const PHOTO_TYPES = {
  CURING: "curing",
  TEMPERATURE: "temperature",
};
const PHOTO_MISSING_TEXT = "사진 미등록";
const PHOTO_UNAVAILABLE_TEXT = "사진 확인 필요";
const PHOTO_LOAD_ERROR_TEXT = "등록 사진을 불러오지 못했습니다";
const PHOTO_PASTE_SLOT_TITLE = "여기를 누른 뒤 Ctrl+V로 붙여넣기";
const PHOTO_PICK_SLOT_TITLE = "사진 선택";
const PHOTO_FILE_LABELS = { take: "촬영", choose: "첨부" };
const winterCuringMethods = new Map([["insulation", "보온양생"], ["steam", "증기양생"]]);
const PHOTO_BOARD_LIST_EMPTY_TEXT = "등록된 사진대지가 없습니다.";
const PHOTO_PREVIEW_EMPTY_TEXT = "사진대지를 선택하면 출력 미리보기를 볼 수 있습니다.";
const RAIN_HOLD_TEXT = "우천으로 인한 양생 대기";
const RAIN_HOLD_THUMBNAIL_TEXT = "우천\n양생 대기";
const WEATHER_HOLD_ICONS = {
  rain: "☔",
  warming: `<svg width="17" height="19" viewBox="0 0 20 22" focusable="false">
    <path d="M7 12.8V5a3 3 0 0 1 6 0v7.8a4.5 4.5 0 1 1-6 0Z" fill="#f8fbfd" stroke="#4d6476" stroke-width="1.8"/>
    <path d="M10 9v7.2" stroke="#d34757" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="10" cy="16.4" r="2.4" fill="#d34757"/>
  </svg>`,
};
const DEFAULT_PHOTO_TYPE = PHOTO_TYPES.CURING;
// 관리자 모드: 검색창에 "관리자" 입력 시 토글. 등록정보·삭제·타설일 변경을 제공합니다.
const ADMIN_MODE_STORAGE_KEY = "concrete-photo-board-ui:admin";
const ADMIN_TOGGLE_CODE = "관리자";
// 구 버전 "온도 표시/숨김"(표시·숨김) 개인 설정 키 — init에서 정리 후 관리자 모드로 흡수합니다.
const LEGACY_TEMPERATURE_VISIBILITY_STORAGE_KEY = "concrete-photo-board-ui:temperature-visible";
const PHOTO_TYPE_CONFIG = {
  [PHOTO_TYPES.CURING]: {
    label: "습윤양생",
    sectionTitle: "습윤양생 사진",
    contentText: "습윤양생",
    shortLabel: "양생",
    missingText: PHOTO_MISSING_TEXT,
    slotLabel: (slot) => `${slot}일차`,
    slotDateLabel: (slot) => formatDayDate(slot),
    slotCompactLabel: (slot) => formatCompactDayDate(slot),
  },
  [PHOTO_TYPES.TEMPERATURE]: {
    label: "온도측정",
    sectionTitle: "온도측정 사진",
    contentText: "온도측정",
    shortLabel: "측정",
    missingText: PHOTO_MISSING_TEXT,
    slotLabel: (slot) => `측정 ${slot}`,
    slotDateLabel: () => "필요 시",
    slotCompactLabel: () => "순번",
  },
};
const LOCAL_PREFIX = "curing-photo-board:";
const LOCAL_BOARD_WRITE_LOCK = `${LOCAL_PREFIX}write-lock`;
const LOCAL_BOARD_REVISIONS_DB = `${LOCAL_PREFIX}revisions`;
const LOCAL_BOARD_REVISIONS_STORE = "boards";
const META_DRAFT_PREFIX = `${LOCAL_PREFIX}meta-draft:`;
const META_DRAFT_SESSION_PREFIX = `${META_DRAFT_PREFIX}session:`;
const META_DRAFT_SESSION_STORAGE_KEY = `${META_DRAFT_PREFIX}previous-document`;
const SUPABASE_JS_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
const HEIC2ANY_URL = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js";
const JSPDF_URL = "./assets/jspdf.umd.min.js?v=2.5.2";
const SCRIPT_LOAD_TIMEOUT_MS = 10000;
const PRINT_PHOTO_LOAD_TIMEOUT_MS = 15000;
const BOARD_LIST_PAGE_SIZE = 200;
const WEATHER_FUNCTION_NAME = "kma-weather";
const WEATHER_STATION_ID = "494";
const WEATHER_STATION_NAME = "세종고운 AWS";
const WEATHER_STATION_ADDRESS = "세종특별자치시 고운동 산 25";
const WEATHER_REQUEST_TIMEOUT_MS = 12000;
const ESTIMATED_PHOTO_BYTES = 450 * 1024;
const STORAGE_DISPLAY_LIMIT_BYTES = 1024 ** 3;
const IMAGE_MAX_WIDTH = 1280;
const IMAGE_MAX_HEIGHT = 853;
const IMAGE_QUALITY = 0.7;
const PHOTO_CACHE_CONTROL_SECONDS = "31536000";
const REALTIME_REFRESH_DEBOUNCE_MS = 250;
const REALTIME_REFRESH_RETRY_MIN_MS = 1000;
const REALTIME_REFRESH_RETRY_MAX_MS = 30000;
const PRINT_PAGE_GROUP_SIZE = 2; // 사진대지 1페이지당 일차 수(2일차 = 사진 2장). 일차 수에 맞춰 페이지가 자동 증감합니다.
// 인쇄본(PDF)은 항상 6배 = 1260x1782px. 기존과 동일한 해상도입니다.
const PRINT_MM_SCALE_EXPORT = 6;
const PRINT_EXPORT_JPEG_QUALITY = 0.95;
const PRINT_POUR_DATE_KEY = "concrete-photo-board-ui:print-show-pour-date";
const CLOUD_BOARD_READ_PENDING = "선택한 공유 대지를 확인하는 중입니다.";
let printPourDateVisible = false;
try { printPourDateVisible = localStorage.getItem(PRINT_POUR_DATE_KEY) === "1"; } catch { /* Use the session default. */ }
// 화면 미리보기는 표시되는 크기에 맞춰서만 그립니다.
// 미리보기는 CSS에서 210mm(=794 CSS px) 폭으로 표시되므로, 화소 밀도 1배 화면이면
// 3.78배면 1:1입니다. 그보다 크게 그려봐야 화면에서 어차피 줄어들어 버려집니다.
const PRINT_PREVIEW_MIN_SCALE = 4;
const PRINT_PREVIEW_SCALE_PER_DPR = 3.8;
const PRINT_PREVIEW_JPEG_QUALITY = 0.86;
// 타설부위를 타이핑하는 동안 미리보기를 계속 다시 그리지 않도록 여유를 둡니다.
const PRINT_PREVIEW_EDIT_DELAY_MS = 180;
let printMmScale = PRINT_MM_SCALE_EXPORT;
let printTextMeasureContext = null;
const PRINT_PAGE_WIDTH_MM = 210;
const PRINT_PAGE_HEIGHT_MM = 297;
const PRINT_TABLE_WIDTH_MM = 152.02;
const PRINT_TABLE_HEIGHT_MM = 210.1;
const PRINT_TITLE_TOP_MARGIN_MM = 30;
const PRINT_LABEL_WIDTH_MM = 22.03;
const PRINT_MAIN_WIDTH_MM = 113.91;
const PRINT_DAY_WIDTH_MM = 16.08;
const PRINT_PHOTO_ROW_HEIGHT_MM = 84;
const PRINT_INFO_ROW_HEIGHT_MM = 10.525;
const DELETED_BOARD_PROJECT_NAME = "__deleted_photo_board__";
const HIDDEN_BOARD_CODES_STORAGE_KEY = "concrete-photo-board-ui:hidden-board-codes";
const PRINT_PHOTO_WIDTH_MM = 120;
const PRINT_PHOTO_HEIGHT_MM = 80;
const STANDARD_DOCUMENT_MIN_ZOOM = 0.75;
const STANDARD_DOCUMENT_MAX_ZOOM = 3;
const STANDARD_DOCUMENT_ZOOM_STEP = 0.25;
const STANDARD_DOCUMENT_SEARCH_DELAY_MS = 120;
const STANDARD_DOCUMENT_PAGE_WIDTH = 1488;
const STANDARD_DOCUMENT_PAGE_HEIGHT = 2103;
const STANDARD_DOCUMENTS = {
  kcs: {
    title: "KCS 14 20 41 : 2025 서중 콘크리트",
    pages: buildStandardDocumentPages("standards/kcs-14-20-41-2025/pages", 11),
  },
  excs: {
    title: "EXCS 14 20 41 : 2021 서중 콘크리트",
    pages: buildStandardDocumentPages("standards/excs-14-20-41-2021/pages", 8),
  },
  "winterStandard-kcs": createWinterStandardDocument("KCS 14 20 40 : 2024 한중 콘크리트", "kcs-14-20-40-2024", 16),
  "winterStandard-excs": createWinterStandardDocument("EXCS 14 20 40 : 2021 한중 콘크리트", "excs-14-20-40-2021", 9),
};
const STANDARD_DOCUMENT_SEARCH_INDEX_URL = "./standards/search-index.js?v=20260703-2";

function buildStandardDocumentPages(folder, pageCount, landscapePages = []) {
  return Array.from({ length: pageCount }, (_, index) => {
    const pageNumber = index + 1;
    const landscape = landscapePages.includes(pageNumber);
    return {
      pageNumber,
      src: `${folder}/page-${String(pageNumber).padStart(2, "0")}.webp`,
      width: landscape ? STANDARD_DOCUMENT_PAGE_HEIGHT : STANDARD_DOCUMENT_PAGE_WIDTH,
      height: landscape ? STANDARD_DOCUMENT_PAGE_WIDTH : STANDARD_DOCUMENT_PAGE_HEIGHT,
    };
  });
}

function createWinterStandardDocument(title, folder, pageCount, landscapePages) {
  return {
    title,
    indexKey: folder,
    indexUrl: `./standards/${folder}/search-index.js`,
    pages: buildStandardDocumentPages(`standards/${folder}/pages`, pageCount, landscapePages),
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function createDefaultBoardSettings() {
  return {
    daySlots: Array.from({ length: DEFAULT_DAY_SLOT_COUNT }, (_, index) => index + 1),
    temperatureSlots: Array.from({ length: DEFAULT_TEMPERATURE_SLOT_COUNT }, (_, index) => index + 1),
    extraDaySlotsHidden: false,
    dayLabels: {},
  };
}

const elements = {
  standardButton: document.getElementById("standardButton"),
  standardPanel: document.getElementById("standardPanel"),
  standardDocViewer: document.getElementById("standardDocViewer"),
  standardDocTitle: document.getElementById("standardDocTitle"),
  standardDocSearchToggle: document.getElementById("standardDocSearchToggle"),
  standardDocSearch: document.getElementById("standardDocSearch"),
  standardDocZoomOut: document.getElementById("standardDocZoomOut"),
  standardDocZoomIn: document.getElementById("standardDocZoomIn"),
  standardDocZoomLabel: document.getElementById("standardDocZoomLabel"),
  standardDocClose: document.getElementById("standardDocClose"),
  standardDocStage: document.getElementById("standardDocStage"),
  standardDocPages: document.getElementById("standardDocPages"),
  standardDocSearchInput: document.getElementById("standardDocSearchInput"),
  standardDocSearchCount: document.getElementById("standardDocSearchCount"),
  searchButton: document.getElementById("searchButton"),
  printButton: document.getElementById("printButton"),
  nativePrintButton: document.getElementById("nativePrintButton"),
  newBoardButton: document.getElementById("newBoardButton"),
  boardSearchBar: document.getElementById("boardSearchBar"),
  boardSearchInput: document.getElementById("boardSearchInput"),
  clearSearchButton: document.getElementById("clearSearchButton"),
  weatherAuditPanel: document.getElementById("weatherAuditPanel"),
  storageMeterText: document.getElementById("storageMeterText"),
  mainLayout: document.querySelector(".layout"),
  boardList: document.getElementById("boardList"),
  projectNameInput: document.getElementById("projectNameInput"),
  pourPartInput: document.getElementById("pourPartInput"),
  pourPartLineBreakButton: document.getElementById("pourPartLineBreakButton"),
  pourDateInput: document.getElementById("pourDateInput"),
  prevPourDateButton: document.getElementById("prevPourDateButton"),
  nextPourDateButton: document.getElementById("nextPourDateButton"),
  summaryList: document.getElementById("summaryList"),
  dayGrid: document.getElementById("dayGrid"),
  printArea: document.getElementById("printArea"),
  photoViewer: document.getElementById("photoViewer"),
  photoViewerImage: document.getElementById("photoViewerImage"),
  photoViewerClose: document.getElementById("photoViewerClose"),
  syncStatus: document.getElementById("syncStatus"),
  storageCleanupNotice: document.getElementById("storageCleanupNotice"),
  retryCleanupQueue: document.getElementById("retryCleanupQueue"),
  toast: document.getElementById("toast"),
};

const config = window.CONCRETE_PHOTO_CONFIG || {};
let dbClient = null;
let weatherLoadState = "idle";
let weatherLoadError = "";
let weatherDailyByDate = new Map();
let weatherFetchedAt = "";
let weatherLastCheckedAt = "";
let weatherHasSuccessfulLoad = false;
let weatherLoadSequence = 0;
let weatherRequestController = null;
let weatherRequestStartedAt = 0;
let lastMorningRainCheck = null;
let weatherPersistenceAvailable = false;
let weatherPersistenceMessage = "";
let weatherLiveWarning = "";
let weatherMismatchFilterActive = false;
let weatherAuditDetail = "";
let weatherAuditMarkup = "";
let realtimeChannel = null;
let realtimeNeedsReconcile = false;
let realtimeReconnectTimer = null;
let realtimeReconnectDelay = REALTIME_REFRESH_RETRY_MIN_MS;
let metaSaveTimer = null;
let isMetaSaveInProgress = false;
let metaSavePromise = null;
let pendingMetaSaveOptions = null;
let metaDraftSaveWarningShown = false;
let previousMetaDraftSessionId = "";
const metaDraftSessionId = createMetaDraftSessionId();
const declinedMetaDraftRecoveries = new Set();
const deferredMetaDraftNotices = new Set();
let atomicPhotoRpcAvailable = null;
let atomicDeleteMarkRpcAvailable = null;
let atomicDeletePurgeRpcAvailable = null;
let boardSettingsColumnAvailable = null;
let boardSettingsSaveChain = Promise.resolve();
let activeBoardSettingsWrite = null;
let boardSettingsRevision = 0;
let boardSettingsSaveCount = 0;
const pendingBoardSettingsContexts = new Set();
let deletedBoardCleanupPromise = null;
const deletedBoardCleanupRetryAt = new Map();
let lastSyncedMeta = { projectName: "", pourPart: "", pourDate: "", updatedAt: "" };
const localBoardBaseValues = new Map();
const unresolvedLocalBoardWrites = new Set();
let localBoardRevisionConnection = null;
let boardList = [];
let boardListUnavailable = false;
let initialCloudListLoading = false;
let cloudBoardListRequest = 0;
let appliedCloudBoardListRequest = 0;
let boardSearchQuery = "";
let boardListRenderFrame = 0;
let isBoardSearchComposing = false;
let isPourPartComposing = false;
let pendingPourPartLineBreak = false;
let suppressPourPartCommitSave = false;
let deferPourPartSaveFromLineBreakFocus = false;
let isFilePickerOpen = false;
let filePickerClearTimer = null;
let pendingRealtimeRefresh = false;
let pendingRealtimeCurrentBoardRefresh = false;
let pendingRealtimeListRefresh = false;
let realtimeRefreshTimer = null;
let realtimeRefreshRetryDelay = 0;
let isRealtimeRefreshInProgress = false;
let activePhotoMutationCount = 0;
let isSeasonNavigationPending = false;
let printLockedControlStates = [];
let nativePrintPages = null;
let boardLoadToken = 0;
let currentCloudRead = null;
let currentCloudBoardDateIssue = null;
let isCreatingBoard = false;
let pendingCloudBoardDraft = null;
let cloudBoardLoadSequence = 0;
let entryLoadSequence = 0;
let photoMutationSequence = 0;
let printPreviewRenderToken = 0;
let printPreviewTimer = null;
let scheduledPrintPreviewSignature = "";
const activePrintPreviewSignatures = new Map();
let isPrintPreviewNearViewport = false;
let activePhotoType = DEFAULT_PHOTO_TYPE;
let pasteTarget = null;
const summerDayWorkspace = createDayWorkspace(elements.summaryList, elements.dayGrid, clearPasteTarget);
let renderedSummerSummary = [];
let lastPhotoViewerTrigger = null;
let lastStandardDocumentTrigger = null;
let printImageCache = {
  signature: "",
  images: [],
};
const photoAvailability = new Map();
const unsavedStorageCleanupPaths = new Set();
let displayedPrintBoardKey = "";
let displayedPrintPhotoType = "";
let displayedPrintPourDate = "";
let displayedPrintSignature = "";
let displayedPrintImages = null;
let isAdminMode = loadAdminMode();
let activeStandardDocumentKey = "";
let activeStandardDocumentPage = 1;
let standardDocumentZoom = 1;
let standardDocumentSearchMatches = [];
const standardDocumentSearchLoads = new Map();
const unavailableStandardDocumentIndexes = new Set();
const normalizedStandardDocumentPages = new WeakMap();
const standardDocumentCovers = new Map();
let isInitializing = false;
let standardDocumentScrollFrame = 0;
let standardDocumentSearchJump = null;
let standardDocumentReadingPosition = null;
let standardDocumentSearchTimer = null;
let standardDocumentSearchRequest = 0;
let lastStandardZoomAt = -Infinity;

let state = {
  shareCode: "",
  boardId: null,
  projectName: DEFAULT_PROJECT_NAME,
  pourPart: "",
  pourDate: "",
  createdAt: "",
  updatedAt: "",
  entries: {},
  settings: createDefaultBoardSettings(),
};

if (document.documentElement.dataset.season !== "hanjung") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else void init();
}

async function init() {
  restoreWorkspaceListView("seojung");
  const initialInventory = prepareWorkspaceInventory("seojung");
  isInitializing = true;
  state.shareCode = ensureShareCode();
  elements.mainLayout?.setAttribute("inert", "");
  setOutputButtonsDisabled(true);
  cleanupLegacyPreferences();
  applyAdminModeUi();
  loadWeatherData().catch(console.error);

  const enableWorkspace = () => {
    if (!isInitializing) return;
    bindEvents(initialInventory);
    setupPrintPreviewVisibility();
    elements.mainLayout?.removeAttribute("inert");
    setOutputButtonsDisabled(false);
    if (!initialCloudListLoading) elements.boardList.removeAttribute("aria-busy");
    isInitializing = false;
    renderAll();
    if (takeWorkspaceNewBoardRequest("seojung")) elements.pourPartInput.focus();
  };
  try {
    if (canUseCloud()) {
      await setupCloudMode(enableWorkspace);
    } else {
      clearBoardUrlParam();
      await recoverLocalBoardWritesAtStartup();
      let missingLocalBoard = false;
      if (state.shareCode) missingLocalBoard = await loadLocalBoard() === false;
      else resetCurrentBoard();
      await loadBoardList();
      setSyncStatus(missingLocalBoard
        ? "이 브라우저에서 링크의 대지를 찾지 못했습니다. 기록이 저장된 브라우저나 공유 연결을 확인해 주세요."
        : "현재 브라우저에만 저장됩니다. 공유 저장소 연결을 확인해 주세요.");
    }
  } catch (error) {
    console.error(error);
    setSyncStatus("저장소를 읽지 못했습니다. 연결을 확인하고 새로고침해 주세요.");
  } finally {
    enableWorkspace();
  }

  // 초기 화면이 표시된 뒤 미리 받아 두면 약한 연결에서도 첫 PDF 출력의 대기를 줄일 수 있습니다.
  const preloadPdf = () => ensureJsPdf().catch(() => {});
  if (window.requestIdleCallback) window.requestIdleCallback(preloadPdf, { timeout: 2500 });
  else window.setTimeout(preloadPdf, 500);
}

function bindEvents(initialInventory) {
  bindPrintPourDateToggle(elements.printArea);
  bindWorkspaceLibrary("seojung", renderBoardList, () => {
    if (isNewBoardDraft() && !elements.pourPartInput.value.trim()) {
      elements.pourPartInput.focus();
      showToast("타설부위를 입력한 뒤 사진대지를 추가해 주세요.");
    } else void createNewBoard();
  }, handleSeasonNavigation, initialInventory);
  elements.retryCleanupQueue?.addEventListener("click", () => {
    const saved = savePendingStorageCleanupPaths();
    showToast(saved ? "이 브라우저에 서버 파일 정리 목록을 저장했습니다." : "정리 목록을 저장하지 못했습니다. 브라우저 저장공간을 확인해 주세요.");
  });
  window.addEventListener("beforeunload", (event) => {
    if (!unsavedStorageCleanupPaths.size) return;
    event.preventDefault();
    event.returnValue = true;
  });
  window.addEventListener("beforeprint", guardNativePrint);
  window.addEventListener("afterprint", () => document.body.classList.remove("print-blocked"));
  for (const eventName of ["load", "error"]) {
    const onPhotoResult = (event) => {
      const image = event.target;
      if (!image.isConnected || !image.matches?.(".photo-preview img, .day-thumbnail-img")) return;
      const available = eventName === "load" && image.naturalWidth > 0;
      const src = image.getAttribute("src");
      const wasUnavailable = photoAvailability.get(src) === false;
      const changed = recordPhotoAvailability(src, available);
      const card = image.closest(".day-card");
      if (card) syncPhotoCardAvailability(card);
      if (changed && (wasUnavailable || !available)) {
        refreshPhotoAvailabilityDisplay();
        renderPrintArea();
      }
    };
    elements.dayGrid.addEventListener(eventName, onPhotoResult, true);
    elements.summaryList.addEventListener(eventName, onPhotoResult, true);
  }
  elements.standardButton.addEventListener("click", toggleStandardPanel);
  elements.standardPanel.addEventListener("click", handleStandardPanelClick);
  elements.searchButton.addEventListener("click", toggleBoardSearch);
  elements.boardSearchInput.addEventListener("compositionstart", () => {
    isBoardSearchComposing = true;
  });
  elements.boardSearchInput.addEventListener("compositionend", () => {
    isBoardSearchComposing = false;
    handleBoardSearchInput();
  });
  elements.boardSearchInput.addEventListener("input", () => {
    if (isBoardSearchComposing) return;
    handleBoardSearchInput();
  });
  elements.boardSearchInput.addEventListener("keyup", () => {
    if (isBoardSearchComposing) return;
    handleBoardSearchInput();
  });
  elements.boardSearchInput.addEventListener("change", handleBoardSearchInput);
  elements.boardSearchInput.addEventListener("keydown", (event) => {
    if (isBoardSearchComposing || event.isComposing) return;
    if (event.key === "Escape") {
      clearBoardSearch();
      return;
    }
    if (event.key === "Enter" && applyAdminCode(elements.boardSearchInput.value)) {
      event.preventDefault();
    }
  });
  elements.boardSearchInput.addEventListener("paste", () => {
    window.setTimeout(handleBoardSearchInput, 0);
  });
  elements.clearSearchButton.addEventListener("click", clearBoardSearch);
  elements.weatherAuditPanel?.addEventListener("click", handleWeatherAuditClick);
  for (const button of [elements.printButton, elements.nativePrintButton]) {
    button?.addEventListener("pointerdown", (event) => {
      // 출력 요청에서 정보 저장과 확인을 한 번만 처리합니다.
      if (event.button === 0 && isMetaInputFocused()) event.preventDefault();
    });
  }
  elements.printButton.addEventListener("click", () => handlePrint());
  elements.nativePrintButton?.addEventListener("click", () => handlePrint("print"));
  bindPourDateControl({
    getDate: () => state.pourDate,
    commit: commitSummerPourDate,
    needsSave: date => Boolean(state.shareCode && date !== lastSyncedMeta.pourDate),
  });
  window.addEventListener("popstate", () => {
    syncUrlToCurrentBoard();
  });
  summerDayWorkspace.bind();
  elements.summaryList.addEventListener("click", event => {
    const button = event.target.closest("[data-remove-day]");
    if (button && isAdminMode) void removeDaySlot(Number(button.dataset.removeDay));
  });
  elements.boardList.addEventListener("click", (event) => {
    const deleteButton = event.target.closest("[data-delete-board-code]");
    if (deleteButton) {
      event.preventDefault();
      event.stopPropagation();
      deleteBoardByShareCode(deleteButton.dataset.deleteBoardCode).catch(console.error);
      return;
    }

    const button = event.target.closest("[data-board-code]");
    if (!button) return;
    openBoard(button.dataset.boardCode);
  });
  [elements.projectNameInput, elements.pourPartInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (input === elements.pourPartInput && (isPourPartComposing || suppressPourPartCommitSave)) return;
      handleMetaInputChange(input);
    });
    input.addEventListener("blur", (event) => {
      if (event.relatedTarget?.closest(".confirm-overlay")) return;
      if (input === elements.pourPartInput && suppressPourPartCommitSave) return;
      if (input === elements.pourPartInput && event.relatedTarget === elements.pourPartLineBreakButton) {
        deferPourPartSaveFromLineBreakFocus = true;
        return;
      }
      if (input === elements.pourPartInput) deferPourPartSaveFromLineBreakFocus = false;
      flushMetaSave();
    });
  });
  elements.pourPartInput.addEventListener("compositionstart", () => {
    isPourPartComposing = true;
  });
  elements.pourPartInput.addEventListener("compositionend", () => {
    isPourPartComposing = false;
    if (pendingPourPartLineBreak) {
      window.setTimeout(completePendingPourPartLineBreak, 0);
      return;
    }
    handleMetaInputChange(elements.pourPartInput);
  });
  elements.pourPartLineBreakButton?.addEventListener("pointerdown", (event) => {
    // 버튼을 눌러도 입력란의 커서 위치가 사라지지 않게 합니다.
    event.preventDefault();
  });
  elements.pourPartLineBreakButton?.addEventListener("click", insertPourPartLineBreak);
  elements.pourPartLineBreakButton?.addEventListener("blur", (event) => {
    if (!deferPourPartSaveFromLineBreakFocus) return;
    if (event.relatedTarget === elements.pourPartInput) return;
    deferPourPartSaveFromLineBreakFocus = false;
    flushMetaSave();
  });

  window.addEventListener("pagehide", () => {
    if (isFilePickerOpen) return;
    flushMetaSave({ silent: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (isFilePickerOpen) return;
    if (document.visibilityState === "hidden") {
      flushMetaSave({ silent: true });
    } else {
      resumeRealtimeSync();
    }
  });
  window.addEventListener("online", resumeRealtimeSync);
  window.addEventListener("pageshow", (event) => { if (event.persisted) resumeRealtimeSync(); });
  window.addEventListener("focus", endFilePickSoon);

  elements.dayGrid.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".file-control")) {
      beginFilePick();
    }
    if (event.target.closest("[data-paste-day]") && prefersPhotoPicker(event) && isMetaInputFocused()) {
      event.preventDefault();
    }
  });

  elements.dayGrid.addEventListener("click", (event) => {
    if (event.target.closest(".file-control")) {
      beginFilePick();
    }
  });

  elements.dayGrid.addEventListener("change", async (event) => {
    const target = event.target;
    if (!target.matches("input[type='file']")) return;

    const day = Number(target.dataset.day);
    const photoType = normalizePhotoType(target.dataset.photoType);
    const files = Array.from(target.files || []);
    target.value = "";
    window.clearTimeout(filePickerClearTimer);
    isFilePickerOpen = false;
    if (!day || !files.length) return;

    await handlePhotoSelection(photoType, day, files);
    await flushPendingRealtimeRefresh();
  });

  elements.dayGrid.addEventListener("cancel", (event) => {
    if (!event.target.matches("input[type='file']")) return;
    endFilePickNow();
    void flushPendingRealtimeRefresh();
  });

  elements.dayGrid.addEventListener("click", async (event) => {
    const rainButton = event.target.closest("[data-rain-day]");
    if (rainButton) {
      await toggleRainHold(Number(rainButton.dataset.rainDay));
      return;
    }

    const pasteSlot = event.target.closest("[data-paste-day]");
    if (pasteSlot) {
      if (prefersPhotoPicker(event)) {
        clearPasteTarget();
        if (showCloudReadBlock()) return;
        const input = document.getElementById(`gallery-${pasteSlot.dataset.pasteDay}`);
        input?.click();
      } else {
        setPasteTarget(Number(pasteSlot.dataset.pasteDay));
      }
      return;
    }

    const previewButton = event.target.closest("[data-preview-day]");
    if (previewButton) {
      openPhotoViewer(Number(previewButton.dataset.previewDay), previewButton.dataset.previewType);
      return;
    }

    const addSlotButton = event.target.closest("[data-add-slot]");
    if (addSlotButton) {
      await addPhotoSlot(addSlotButton.dataset.addSlot || activePhotoType);
      return;
    }

    const deleteButton = event.target.closest("[data-delete-day]");
    const removeSlot = event.target.closest(".upload-row [data-remove-day]");
    if (removeSlot && isAdminMode) {
      await removeDaySlot(Number(removeSlot.dataset.removeDay));
      return;
    }
    if (!deleteButton || !isAdminMode) return;

    const day = Number(deleteButton.dataset.deleteDay);
    await deletePhoto(normalizePhotoType(deleteButton.dataset.deleteType), day);
  });

  elements.photoViewerClose.addEventListener("click", closePhotoViewer);
  elements.photoViewer.addEventListener("pointerdown", closePhotoViewerOnBackdrop);
  elements.photoViewer.addEventListener("click", closePhotoViewerOnBackdrop);
  bindStandardDocumentViewer();
  document.addEventListener("keydown", handleGlobalKeydown);
  document.addEventListener("paste", handleClipboardPaste);
}

function bindStandardDocumentViewer() {
  elements.standardDocSearchToggle.addEventListener("click", () => setStandardDocumentSearchOpen(elements.standardDocSearch.hidden));
  elements.standardDocClose.addEventListener("click", closeStandardDocumentViewer);
  elements.standardDocZoomOut.addEventListener("click", () => adjustStandardDocumentZoom(-STANDARD_DOCUMENT_ZOOM_STEP));
  elements.standardDocZoomIn.addEventListener("click", () => adjustStandardDocumentZoom(STANDARD_DOCUMENT_ZOOM_STEP));
  elements.standardDocSearchInput.addEventListener("input", event => {
    if (!event.isComposing) queueStandardDocumentSearch();
  });
  elements.standardDocSearchInput.addEventListener("compositionstart", cancelStandardDocumentSearch);
  elements.standardDocSearchInput.addEventListener("compositionend", queueStandardDocumentSearch);
  elements.standardDocSearchInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    if (standardDocumentSearchTimer !== null) {
      cancelStandardDocumentSearch();
      void handleStandardDocumentSearchInput();
      return;
    }
    const indexUrl = getActiveStandardDocument()?.indexUrl || STANDARD_DOCUMENT_SEARCH_INDEX_URL;
    if (standardDocumentSearchLoads.has(indexUrl)) return;
    if (!getStandardDocumentIndex(activeStandardDocumentKey) &&
        normalizeStandardDocumentSearchText(elements.standardDocSearchInput.value)) {
      void handleStandardDocumentSearchInput();
      return;
    }
    moveToStandardDocumentSearchMatch(event.shiftKey ? -1 : 1);
  });
  elements.standardDocStage.addEventListener("scroll", handleStandardDocumentScroll, { passive: true });
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => {
      if (!elements.standardDocViewer.hidden) syncStandardDocumentPageFromScroll();
    }).observe(elements.standardDocStage);
  } else window.addEventListener("resize", handleStandardDocumentScroll, { passive: true });
  elements.standardDocStage.addEventListener("wheel", event => {
    if (!event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastStandardZoomAt < 70) return;
    lastStandardZoomAt = now;
    adjustStandardDocumentZoom(Math.sign(-event.deltaY) * STANDARD_DOCUMENT_ZOOM_STEP, event);
  }, { passive: false });
}

function setStandardDocumentSearchOpen(open) {
  elements.standardDocSearch.hidden = !open;
  elements.standardDocSearchToggle.setAttribute("aria-expanded", String(open));
  if (!open) {
    resetStandardDocumentSearch();
    return;
  }
  elements.standardDocSearchInput.focus({ preventScroll: true });
}

function isHandheldBrowser() {
  const { userAgent, maxTouchPoints } = navigator;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
}

function prefersPhotoPicker(event) {
  return event?.pointerType === "touch" || event?.pointerType === "pen" ||
    isHandheldBrowser() || Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
}

function setPasteTarget(day) {
  const slot = day && elements.dayGrid.querySelector(`[data-paste-day="${day}"]`);
  if (!slot || !state.shareCode || (dbClient && !state.boardId)) return;
  if (showCloudReadBlock()) return;
  clearPasteTarget();
  pasteTarget = { day, shareCode: state.shareCode, boardId: state.boardId, loadToken: boardLoadToken };
  slot.classList.add("paste-armed");
}

function clearPasteTarget() {
  pasteTarget = null;
  elements.dayGrid?.querySelectorAll?.(".empty-photo.paste-armed").forEach((el) => {
    el.classList.remove("paste-armed");
  });
}

function getCurrentPasteSlot() {
  if (!pasteTarget || pasteTarget.shareCode !== state.shareCode ||
      pasteTarget.boardId !== state.boardId || pasteTarget.loadToken !== boardLoadToken) return null;
  return elements.dayGrid.querySelector(`[data-paste-day="${pasteTarget.day}"]`);
}

function getCurrentBoardActionBlockReason() {
  const cloudReason = getCurrentCloudReadBlockReason();
  if (cloudReason || dbClient || !state.shareCode) return cloudReason;
  if (unresolvedLocalBoardWrites.has(state.shareCode)) {
    return "이전 저장과 현재 대지 기록이 달라 확인이 필요합니다. 대지를 다시 열어 확인해 주세요.";
  }
  try {
    return isLocalBoardUnchanged() ? "" : "다른 창에서 이 대지가 바뀌었습니다. 대지를 다시 열어 최신 기록을 확인해 주세요.";
  } catch {
    return "이 브라우저의 저장 기록을 확인하지 못했습니다. 대지를 다시 열어 주세요.";
  }
}

function showCurrentBoardActionBlock() {
  const reason = getCurrentBoardActionBlockReason();
  if (!reason) return false;
  if (reason !== CLOUD_BOARD_READ_PENDING) showToast(reason);
  return true;
}

function showCloudReadBlock() {
  const reason = getCurrentCloudReadBlockReason();
  if (!reason) return false;
  if (reason !== CLOUD_BOARD_READ_PENDING) showToast(reason);
  return true;
}

async function handleClipboardPaste(event) {
  if (isViewerOpen() || event.target?.closest?.("input, textarea, [contenteditable='true'], .confirm-overlay")) return;
  const items = event.clipboardData && event.clipboardData.items;
  if (!items) return;

  let file = null;
  for (const item of items) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      file = item.getAsFile();
      break;
    }
  }
  if (!file) return;

  event.preventDefault();
  if (showCloudReadBlock()) return;

  if (!getCurrentPasteSlot()) {
    clearPasteTarget();
    showToast("먼저 사진을 넣을 일차 칸을 한 번 눌러 선택해 주세요.");
    return;
  }
  if (!state.shareCode || (dbClient && !state.boardId)) {
    showToast("새 대지를 먼저 만들어 주세요.");
    return;
  }

  const target = pasteTarget;
  const day = target.day;
  const photoType = activePhotoType;
  const pastedFile = normalizePastedImageName(file, day, photoType);

  const ok = await handlePhotoUpload(photoType, day, pastedFile);
  if (ok) {
    if (pasteTarget === target) clearPasteTarget();
    await loadBoardList();
    renderAll();
    await flushPendingRealtimeRefresh();
  }
}

function normalizePastedImageName(file, day, photoType) {
  const hasName = file.name && file.name.trim() && file.name !== "image.png";
  if (hasName) return file;
  const ext = (file.type && file.type.split("/")[1]) || "png";
  const safeName = `paste-${normalizePhotoType(photoType)}-day-${day}-${Date.now()}.${ext}`;
  try {
    return new File([file], safeName, { type: file.type || "image/png" });
  } catch {
    return file;
  }
}

function toggleStandardPanel() {
  const willOpen = elements.standardPanel.hidden;
  elements.standardPanel.hidden = !willOpen;
  elements.standardButton.setAttribute("aria-expanded", String(willOpen));
  if (willOpen) syncStandardPanelSeason();
}

function syncStandardPanelSeason() {
  const season = workspaceFolder.season || document.documentElement.dataset.season;
  elements.standardPanel.setAttribute("aria-label", `${workspaceSeasonNames[season]} 콘크리트 시방서 요약`);
  for (const section of elements.standardPanel.querySelectorAll("[data-standard-season]")) {
    section.hidden = section.dataset.standardSeason !== season;
  }
  if (!elements.standardPanel.hidden) {
    const visibleDocuments = new Set([...elements.standardPanel
      .querySelectorAll("[data-standard-season]:not([hidden]) [data-standard-doc]")].map(button => button.dataset.standardDoc));
    for (const key of standardDocumentCovers.keys()) {
      if (!visibleDocuments.has(key)) standardDocumentCovers.delete(key);
    }
    for (const key of visibleDocuments) getStandardDocumentCover(key, "low");
  }
}

function getStandardDocumentCover(key, priority) {
  const cached = standardDocumentCovers.get(key);
  if (cached && !cached.hasAttribute("data-load-failed")) {
    if (priority === "high") cached.fetchPriority = priority;
    return cached;
  }
  const documentConfig = STANDARD_DOCUMENTS[key];
  const image = createStandardDocumentImage(documentConfig, documentConfig.pages[0], priority);
  standardDocumentCovers.set(key, image);
  return image;
}

function handleStandardPanelClick(event) {
  const shortcutGuideButton = event.target.closest("[data-shortcut-guide]");
  if (shortcutGuideButton) {
    openShortcutGuide();
    return;
  }

  const button = event.target.closest("[data-standard-doc]");
  if (!button) return;
  openStandardDocumentViewer(button.dataset.standardDoc);
}

function openShortcutGuide() {
  lastPhotoViewerTrigger = document.activeElement;
  elements.photoViewer.setAttribute("aria-label", "휴대폰 바탕화면 바로가기 생성 안내");
  elements.photoViewerImage.src = "./assets/mobile-home-shortcut-guide.jpg?v=20260728-1";
  elements.photoViewerImage.alt = "브라우저와 크롬에서 바탕화면 바로가기를 생성하는 방법";
  elements.photoViewer.hidden = false;
  document.body.classList.add("viewer-open");
  elements.photoViewerClose.focus();
}

function handleGlobalKeydown(event) {
  if (
    (event.ctrlKey || event.metaKey) &&
    String(event.key || "").toLowerCase() === "p"
  ) {
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (!event.repeat) handlePrint("print").catch(console.error);
    return;
  }

  if (!elements.photoViewer.hidden) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePhotoViewer();
    } else if (event.key === "Tab") {
      trapDialogFocus(elements.photoViewer, event);
    }
    return;
  }

  handleStandardDocumentKeydown(event);
}

function handleStandardDocumentKeydown(event) {
  if (elements.standardDocViewer.hidden) return;

  if (event.key === "Escape") {
    event.preventDefault();
    if (elements.standardDocSearch.contains(event.target)) {
      setStandardDocumentSearchOpen(false);
      elements.standardDocSearchToggle.focus({ preventScroll: true });
      return;
    }
    closeStandardDocumentViewer();
    return;
  }

  if (event.key === "Tab") {
    trapDialogFocus(elements.standardDocViewer, event);
    return;
  }
  const shortcut = event.ctrlKey || event.metaKey;
  if (shortcut && event.key.toLowerCase() === "f") {
    event.preventDefault();
    setStandardDocumentSearchOpen(true);
    return;
  }
  if (!shortcut && (/^(INPUT|TEXTAREA|SELECT)$/i.test(event.target?.tagName || "") || event.target?.isContentEditable)) return;

  if (shortcut && event.key === "0") {
    event.preventDefault();
    adjustStandardDocumentZoom(1 - standardDocumentZoom);
    return;
  }

  if (event.key === "+" || event.key === "=") {
    event.preventDefault();
    adjustStandardDocumentZoom(STANDARD_DOCUMENT_ZOOM_STEP);
    return;
  }

  if (event.key === "-") {
    event.preventDefault();
    adjustStandardDocumentZoom(-STANDARD_DOCUMENT_ZOOM_STEP);
  }
}

function isViewerOpen() {
  return elements.photoViewer?.hidden === false || elements.standardDocViewer?.hidden === false;
}

function trapDialogFocus(container, event) {
  const focusable = Array.from(
    container.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
  ).filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0 &&
    !element.closest('[inert], [aria-hidden="true"]'));
  if (!focusable.length) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  const outside = !focusable.includes(active);
  if (event.shiftKey && (active === first || outside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || outside)) {
    event.preventDefault();
    first.focus();
  }
}

function openStandardDocumentViewer(documentKey) {
  const documentConfig = STANDARD_DOCUMENTS[documentKey];
  if (!documentConfig) return;

  lastStandardDocumentTrigger = document.activeElement;
  activeStandardDocumentKey = documentKey;
  activeStandardDocumentPage = 1;
  standardDocumentReadingPosition = null;
  standardDocumentZoom = 1;
  lastStandardZoomAt = -Infinity;
  setStandardDocumentSearchOpen(false);
  elements.standardDocViewer.hidden = false;
  document.body.classList.add("viewer-open");
  elements.standardDocTitle.textContent = documentConfig.title;
  elements.standardDocTitle.title = documentConfig.title;
  renderStandardDocumentPages(documentConfig);
  renderStandardDocumentZoom();
  elements.standardDocStage.scrollTo(0, 0);
  syncStandardDocumentPageFromScroll();
  elements.standardDocClose.focus({ preventScroll: true });
}

function closeStandardDocumentViewer() {
  const wasOpen = !elements.standardDocViewer.hidden;
  elements.standardDocViewer.hidden = true;
  activeStandardDocumentKey = "";
  standardDocumentReadingPosition = null;
  resetStandardDocumentSearch();
  document.body.classList.remove("viewer-open");
  if (wasOpen && lastStandardDocumentTrigger?.isConnected) {
    lastStandardDocumentTrigger.focus?.({ preventScroll: true });
  }
  lastStandardDocumentTrigger = null;
}

function adjustStandardDocumentZoom(delta, event = null) {
  const nextZoom = clamp(
    Math.round((standardDocumentZoom + delta) / STANDARD_DOCUMENT_ZOOM_STEP) * STANDARD_DOCUMENT_ZOOM_STEP,
    STANDARD_DOCUMENT_MIN_ZOOM,
    STANDARD_DOCUMENT_MAX_ZOOM,
  );

  if (nextZoom === standardDocumentZoom) return;
  const stage = elements.standardDocStage;
  const bounds = stage.getBoundingClientRect();
  const x = event ? event.clientX : bounds.left + stage.clientWidth / 2;
  const y = event ? event.clientY : bounds.top + stage.clientHeight / 2;
  const page = Array.from(elements.standardDocPages.children).find(node => node.getBoundingClientRect().bottom >= y)
    || elements.standardDocPages.lastElementChild;
  const before = page?.getBoundingClientRect();
  standardDocumentZoom = nextZoom;
  renderStandardDocumentZoom();
  if (before?.width > 0 && before?.height > 0) {
    const after = page.getBoundingClientRect();
    stage.scrollLeft += after.left - x + after.width * (x - before.left) / before.width;
    stage.scrollTop += after.top - y + after.height * (y - before.top) / before.height;
  }
  standardDocumentReadingPosition = null;
  syncStandardDocumentPageFromScroll();
}

function renderStandardDocumentPages(documentConfig) {
  if (elements.standardDocPages.dataset.documentKey === activeStandardDocumentKey &&
      !elements.standardDocPages.querySelector("[data-load-failed]")) return;

  const fragment = document.createDocumentFragment();
  documentConfig.pages.forEach((page) => {
    const figure = document.createElement("figure");
    figure.className = "standard-doc-page";
    figure.dataset.standardPage = String(page.pageNumber);

    const image = page.pageNumber === 1
      ? getStandardDocumentCover(activeStandardDocumentKey, "high")
      : createStandardDocumentImage(documentConfig, page, "auto");

    figure.appendChild(image);
    const highlightLayer = document.createElement("div");
    highlightLayer.className = "standard-doc-highlight-layer";
    figure.appendChild(highlightLayer);
    fragment.appendChild(figure);
  });

  elements.standardDocPages.replaceChildren(fragment);
  elements.standardDocPages.dataset.documentKey = activeStandardDocumentKey;
  renderStandardDocumentSearchHighlights();
}

function createStandardDocumentImage(documentConfig, page, priority) {
  const image = document.createElement("img");
  image.className = "standard-doc-page-image";
  image.alt = `${documentConfig.title} ${page.pageNumber}쪽`;
  image.width = page.width;
  image.height = page.height;
  image.loading = page.pageNumber === 1 ? "eager" : "lazy";
  image.fetchPriority = priority;
  image.decoding = "async";
  image.draggable = false;
  image.addEventListener("error", () => {
    image.dataset.loadFailed = "";
    if (image.isConnected && !elements.standardDocViewer.hidden) {
      showToast("전문 이미지를 불러오지 못했습니다.");
    }
  });
  image.src = page.src;
  return image;
}

function renderStandardDocumentZoom() {
  elements.standardDocZoomLabel.textContent = `${Math.round(standardDocumentZoom * 100)}%`;
  elements.standardDocZoomOut.disabled = standardDocumentZoom <= STANDARD_DOCUMENT_MIN_ZOOM;
  elements.standardDocZoomIn.disabled = standardDocumentZoom >= STANDARD_DOCUMENT_MAX_ZOOM;
  const imageWidth = `min(${Math.round(100 * standardDocumentZoom)}%, ${Math.round(1040 * standardDocumentZoom)}px)`;
  elements.standardDocPages.style.setProperty("--standard-doc-image-width", imageWidth);
}

function getActiveStandardDocument() {
  return STANDARD_DOCUMENTS[activeStandardDocumentKey] || null;
}

function scrollStandardDocumentSearchMatchIntoView(pageNumber) {
  const pageElement = elements.standardDocPages.querySelector(`[data-standard-page="${pageNumber}"]`);
  if (!pageElement) return;

  const stage = elements.standardDocStage;
  const highlight = pageElement.querySelector(".standard-doc-search-highlight");
  if (!highlight) return;

  const viewport = stage.getBoundingClientRect();
  const match = highlight.getBoundingClientRect();
  const top = stage.scrollTop + (match.top + match.bottom) / 2 - standardDocumentReadingLine(stage, viewport);
  let left = stage.scrollLeft;
  if (match.left < viewport.left || match.right > viewport.left + stage.clientWidth) {
    left += (match.left + match.right - stage.clientWidth) / 2 - viewport.left;
  }
  stage.scrollTo({ left, top, behavior: "auto" });
  standardDocumentSearchJump = { top: stage.scrollTop, left: stage.scrollLeft, width: stage.clientWidth, height: stage.clientHeight };
  standardDocumentReadingPosition = getStandardDocumentReadingPosition(stage, viewport);
}

function standardDocumentReadingLine(stage, viewport) {
  return viewport.top + Math.min(180, stage.clientHeight * 0.32);
}

function handleStandardDocumentScroll() {
  if (elements.standardDocViewer.hidden || standardDocumentScrollFrame) return;

  standardDocumentScrollFrame = requestAnimationFrame(() => {
    standardDocumentScrollFrame = 0;
    syncStandardDocumentPageFromScroll();
  });
}

function getStandardDocumentReadingPosition(stage, viewport) {
  const referenceY = standardDocumentReadingLine(stage, viewport);
  let page;
  let bounds;
  let smallestDistance = Infinity;
  for (const candidate of elements.standardDocPages.children) {
    const rect = candidate.getBoundingClientRect();
    if (rect.top >= viewport.bottom - 12) break;
    if (rect.bottom <= viewport.top + 12) continue;
    const distance = Math.max(rect.top - referenceY, referenceY - rect.bottom, 0);
    if (distance < smallestDistance) {
      page = candidate;
      bounds = rect;
      smallestDistance = distance;
      if (distance === 0) break;
    }
  }
  if (!bounds?.height || !bounds.width) return null;
  return {
    page, width: stage.clientWidth, height: stage.clientHeight,
    y: stage.scrollTop > 0 ? clamp((referenceY - bounds.top) / bounds.height, 0, 1) : null,
    x: stage.scrollLeft > 0 ? clamp((viewport.left + stage.clientWidth / 2 - bounds.left) / bounds.width, 0, 1) : null,
  };
}

function syncStandardDocumentPageFromScroll() {
  const documentConfig = getActiveStandardDocument();
  if (!documentConfig) return;

  const stage = elements.standardDocStage;
  const jump = standardDocumentSearchJump;
  if (jump) {
    if (stage.clientWidth !== jump.width || stage.clientHeight !== jump.height) {
      scrollStandardDocumentSearchMatchIntoView(activeStandardDocumentPage);
      return;
    }
    // At the document edge, a search jump can stop before its target reaches the anchor.
    if (stage.scrollTop === jump.top && stage.scrollLeft === jump.left) return;
    standardDocumentSearchJump = null;
  }
  const stageRect = stage.getBoundingClientRect();
  const reading = standardDocumentReadingPosition;
  if (reading && (stage.clientWidth !== reading.width || stage.clientHeight !== reading.height)) {
    const page = reading.page.getBoundingClientRect();
    stage.scrollTo({
      top: reading.y === null ? 0 : stage.scrollTop + page.top + page.height * reading.y - standardDocumentReadingLine(stage, stageRect),
      left: reading.x === null ? 0 : stage.scrollLeft + page.left + page.width * reading.x - stageRect.left - stage.clientWidth / 2,
      behavior: "auto",
    });
  }
  const position = standardDocumentReadingPosition = getStandardDocumentReadingPosition(stage, stageRect);
  if (!position) return;
  const currentPage = Number(position.page.dataset.standardPage);
  if (currentPage === activeStandardDocumentPage) return;
  activeStandardDocumentPage = clamp(currentPage, 1, documentConfig.pages.length);
  renderStandardDocumentSearchState();
}

function resetStandardDocumentSearch() {
  cancelStandardDocumentSearch();
  standardDocumentSearchJump = null;
  standardDocumentSearchMatches = [];
  if (elements.standardDocSearchInput) {
    elements.standardDocSearchInput.value = "";
  }
  renderStandardDocumentSearchHighlights();
  renderStandardDocumentSearchState();
}

function cancelStandardDocumentSearch() {
  clearTimeout(standardDocumentSearchTimer);
  standardDocumentSearchTimer = null;
  standardDocumentSearchRequest += 1;
}

function queueStandardDocumentSearch() {
  cancelStandardDocumentSearch();
  if (!normalizeStandardDocumentSearchText(elements.standardDocSearchInput.value)) {
    void handleStandardDocumentSearchInput();
    return;
  }
  standardDocumentSearchTimer = setTimeout(() => {
    standardDocumentSearchTimer = null;
    void handleStandardDocumentSearchInput();
  }, STANDARD_DOCUMENT_SEARCH_DELAY_MS);
}

async function handleStandardDocumentSearchInput() {
  const request = ++standardDocumentSearchRequest;
  const query = elements.standardDocSearchInput.value;
  const documentKey = activeStandardDocumentKey;
  const config = getActiveStandardDocument();
  const indexUrl = config?.indexUrl || STANDARD_DOCUMENT_SEARCH_INDEX_URL;
  if (config && normalizeStandardDocumentSearchText(query) && !getStandardDocumentIndex(documentKey)) {
    if (!standardDocumentSearchLoads.has(indexUrl)) {
      unavailableStandardDocumentIndexes.delete(documentKey);
      const load = loadScript(indexUrl)
        .then(() => {
          if (!getStandardDocumentIndex(documentKey)) {
            document.querySelector(`script[src="${indexUrl}"]`)?.remove();
            throw new Error("Standard document search index unavailable.");
          }
        })
        .finally(() => { standardDocumentSearchLoads.delete(indexUrl); });
      standardDocumentSearchLoads.set(indexUrl, load);
    }
    renderStandardDocumentSearchState();
    try {
      await standardDocumentSearchLoads.get(indexUrl);
    } catch {
      unavailableStandardDocumentIndexes.add(documentKey);
    }
    if (request !== standardDocumentSearchRequest || elements.standardDocViewer.hidden ||
        elements.standardDocSearch.hidden || activeStandardDocumentKey !== documentKey ||
        elements.standardDocSearchInput.value !== query) return;
  }
  if (normalizeStandardDocumentSearchText(query)) syncStandardDocumentPageFromScroll();
  standardDocumentSearchMatches = findStandardDocumentSearchMatches(documentKey, query);
  renderStandardDocumentSearchHighlights();
  renderStandardDocumentSearchState();

  if (standardDocumentSearchMatches.length) {
    const nextMatch =
      standardDocumentSearchMatches.find((match) => match.page >= activeStandardDocumentPage) ||
      standardDocumentSearchMatches[0];
    activeStandardDocumentPage = nextMatch.page;
    renderStandardDocumentSearchState();
    scrollStandardDocumentSearchMatchIntoView(activeStandardDocumentPage);
  }
}

function getStandardDocumentIndex(documentKey) {
  const indexKey = STANDARD_DOCUMENTS[documentKey]?.indexKey;
  return indexKey ? window.WINTER_STANDARD_DOCUMENT_SEARCH_INDEX?.[indexKey] : window.STANDARD_DOCUMENT_SEARCH_INDEX?.[documentKey];
}

function findStandardDocumentSearchMatches(documentKey, query) {
  const normalizedQuery = normalizeStandardDocumentSearchText(query);
  if (!normalizedQuery) return [];

  const pages = getStandardDocumentIndex(documentKey) || [];
  return pages
    .map((page) => ({
      page: page.page,
      boxes: findStandardDocumentSearchBoxes(page, normalizedQuery),
    }))
    .filter((match) => match.boxes.length);
}

function findStandardDocumentSearchBoxes(page, normalizedQuery) {
  const items = page.items || [];
  let cached = normalizedStandardDocumentPages.get(page);
  if (!cached) {
    const normalizedText = [];
    const charMap = [];
    items.forEach((item, itemIndex) => {
      const text = normalizeStandardDocumentSearchText(item.text);
      normalizedText.push(text);
      for (let offset = 0; offset < text.length; offset += 1) {
        charMap.push({ itemIndex, offset, length: text.length });
      }
    });
    cached = { haystack: normalizedText.join(""), charMap };
    normalizedStandardDocumentPages.set(page, cached);
  }
  const { haystack, charMap } = cached;
  const boxes = [];
  let matchIndex = haystack.indexOf(normalizedQuery);

  while (matchIndex >= 0) {
    const touchedItems = new Map();
    const matchEnd = matchIndex + normalizedQuery.length;

    for (let index = matchIndex; index < matchEnd; index += 1) {
      const mapped = charMap[index];
      if (!mapped) continue;
      const itemRange = touchedItems.get(mapped.itemIndex) || {
        first: mapped.offset,
        last: mapped.offset,
        length: mapped.length,
      };
      itemRange.first = Math.min(itemRange.first, mapped.offset);
      itemRange.last = Math.max(itemRange.last, mapped.offset);
      touchedItems.set(mapped.itemIndex, itemRange);
    }

    touchedItems.forEach((range, itemIndex) => {
      const item = items[itemIndex];
      if (!item || !range.length) return;
      const characterWidth = item.w / range.length;
      boxes.push({
        x: item.x + characterWidth * range.first,
        y: item.y,
        w: Math.max(characterWidth * (range.last - range.first + 1), 0.3),
        h: item.h,
      });
    });

    matchIndex = haystack.indexOf(normalizedQuery, matchIndex + normalizedQuery.length);
  }

  return boxes;
}

function renderStandardDocumentSearchHighlights() {
  elements.standardDocPages.querySelectorAll(".standard-doc-highlight-layer").forEach((layer) => {
    layer.replaceChildren();
  });

  standardDocumentSearchMatches.forEach((match) => {
    const pageElement = elements.standardDocPages.querySelector(`[data-standard-page="${match.page}"]`);
    const layer = pageElement?.querySelector(".standard-doc-highlight-layer");
    if (!layer) return;

    const fragment = document.createDocumentFragment();
    match.boxes.forEach((box) => {
      const highlight = document.createElement("span");
      highlight.className = "standard-doc-search-highlight";
      highlight.style.left = `${box.x}%`;
      highlight.style.top = `${box.y}%`;
      highlight.style.width = `${box.w}%`;
      highlight.style.height = `${box.h}%`;
      fragment.appendChild(highlight);
    });
    layer.appendChild(fragment);
  });
}

function moveToStandardDocumentSearchMatch(direction) {
  const query = elements.standardDocSearchInput.value;
  if (!normalizeStandardDocumentSearchText(query)) return;

  if (!standardDocumentSearchMatches.length) {
    showToast("검색 결과가 없습니다.");
    return;
  }

  const orderedMatches = standardDocumentSearchMatches;
  const nextMatch =
    direction > 0
      ? orderedMatches.find((match) => match.page > activeStandardDocumentPage) || orderedMatches[0]
      : [...orderedMatches].reverse().find((match) => match.page < activeStandardDocumentPage) ||
        orderedMatches[orderedMatches.length - 1];

  activeStandardDocumentPage = nextMatch.page;
  renderStandardDocumentSearchState();
  scrollStandardDocumentSearchMatchIntoView(activeStandardDocumentPage);
}

function renderStandardDocumentSearchState() {
  if (!elements.standardDocSearchCount) return;

  const query = elements.standardDocSearchInput?.value || "";
  const hasQuery = Boolean(normalizeStandardDocumentSearchText(query));
  const currentMatchIndex = standardDocumentSearchMatches.findIndex((match) => match.page === activeStandardDocumentPage);

  const indexUrl = getActiveStandardDocument()?.indexUrl || STANDARD_DOCUMENT_SEARCH_INDEX_URL;
  if (!hasQuery) {
    elements.standardDocSearchCount.textContent = "";
  } else if (standardDocumentSearchLoads.has(indexUrl)) {
    elements.standardDocSearchCount.textContent = "불러오는 중";
  } else if (unavailableStandardDocumentIndexes.has(activeStandardDocumentKey)) {
    elements.standardDocSearchCount.textContent = "검색 실패 · 다시 입력";
  } else if (!standardDocumentSearchMatches.length) {
    elements.standardDocSearchCount.textContent = "0건";
  } else if (currentMatchIndex >= 0) {
    elements.standardDocSearchCount.textContent = `${currentMatchIndex + 1}/${standardDocumentSearchMatches.length}건`;
  } else {
    elements.standardDocSearchCount.textContent = `${standardDocumentSearchMatches.length}건`;
  }

}

function normalizeStandardDocumentSearchText(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLocaleLowerCase("ko-KR")
    .replace(/\s+/g, "");
}

function canUseCloud() {
  return Boolean(config.supabaseUrl && config.supabaseAnonKey && config.bucket);
}

async function setupCloudMode(enableWorkspace) {
  const linkedCode = state.shareCode;
  const startupBoardToken = boardLoadToken;
  try {
    await ensureSupabaseClient();
    dbClient = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
  } catch (error) {
    console.error(error);
    dbClient = null;
    resetCurrentBoard();
    await loadBoardList();
    setSyncStatus(linkedCode
      ? "공유 연결에 실패했습니다. 이 링크의 대지는 열지 못했습니다. 연결을 확인한 뒤 새로고침해 주세요."
      : "공유 연결에 실패했습니다. 현재 목록과 새 기록은 이 브라우저에만 저장됩니다.");
    return;
  }

  const issues = [];
  let linkedRead;
  let saveLinkedDraft = false;
  if (!linkedCode) resetCurrentBoard();
  initialCloudListLoading = true;
  const listReady = loadCloudBoardList().then(() => true, (error) => {
    console.error(error);
    if (!appliedCloudBoardListRequest) boardListUnavailable = true;
    return false;
  }).then((loaded) => {
    initialCloudListLoading = false;
    if (linkedRead?.status === "pending" || !isInitializing) {
      elements.boardList.removeAttribute("aria-busy");
      renderBoardList();
      renderStorageMeter();
    }
    return loaded;
  });
  flushStorageCleanupQueue().catch(console.warn);
  if (!linkedCode) {
    enableWorkspace();
  } else {
    const cachedState = { ...state };
    const cachedSyncedMeta = { ...lastSyncedMeta };
    linkedRead = beginCurrentCloudRead(linkedCode, boardLoadToken);
    try {
      const usedDraft = await loadCloudBoard({ preserveCurrentOnUnavailable: true, updateListSummary: false });
      if (!isCurrentCloudRead(linkedRead)) {
        await listReady;
        return;
      }
      if (usedDraft === null || !state.boardId) throw new Error("Linked shared board read was not confirmed.");
      settleCurrentCloudRead(linkedRead, "ready");
      clearBoardUrlParam();
      saveLinkedDraft = usedDraft;
      if (!saveLinkedDraft) {
        setSyncStatus("");
        enableWorkspace();
      }
    } catch (error) {
      if (!isCurrentCloudRead(linkedRead)) {
        await listReady;
        return;
      }
      console.error(error);
      state = cachedState;
      lastSyncedMeta = cachedSyncedMeta;
      const message = error?.code === "CLOUD_BOARD_DATE_RECONCILIATION"
        ? error.message
        : "공유 대지를 확인하지 못했습니다. 표시된 기록은 유지했습니다. 목록에서 대지를 다시 선택하거나 링크를 새로고침해 주세요.";
      settleCurrentCloudRead(linkedRead, "failed", message);
      syncInputsFromState();
      applyAdminModeUi();
      issues.push(message);
    }
  }
  const listLoaded = await listReady;
  // 초기 목록 응답이 나중에 도착해 저장한 초안의 요약을 덮지 않도록 합니다.
  if (saveLinkedDraft && isCurrentCloudRead(linkedRead)) await saveMeta();
  if (listLoaded && startupBoardToken === boardLoadToken && !activePhotoMutationCount && !metaSavePromise) {
    try {
      const initialMutation = photoMutationSequence;
      await reconcileCurrentBoardEntries({ shouldApply: () => photoMutationSequence === initialMutation });
      if (startupBoardToken === boardLoadToken && !isInitializing) renderAll();
    } catch (error) {
      console.error(error);
      issues.push("선택한 사진대지의 최신 사진 목록을 확인하지 못했습니다. 목록에서 다시 선택해 주세요.");
    }
  }
  if (state.boardId && !getCurrentCloudReadBlockReason()) {
    await subscribeToChanges().catch(console.warn);
  }
  if (startupBoardToken === boardLoadToken && (isInitializing || issues.length)) setSyncStatus(issues.join("\n"));
  renderBrowserLocalRecords();
}

// 공유 화면의 state/boardList/연결을 바꾸지 않는 브라우저 보관 기록 조회입니다.
function isBrowserLocalBoardKey(key) {
  return key.startsWith(LOCAL_PREFIX) && !key.startsWith(META_DRAFT_PREFIX);
}

function readBrowserLocalRecords() {
  const records = [];
  let restricted = false;
  try {
    const hidden = loadHiddenBoardCodes();
    const keys = Object.keys(localStorage).filter(isBrowserLocalBoardKey);
    for (const key of keys) {
      const shareCode = key.slice(LOCAL_PREFIX.length);
      if (hidden.has(shareCode)) continue;
      let rawValue;
      try { rawValue = localStorage.getItem(key); }
      catch { restricted = true; continue; }
      if (rawValue === null) continue;
      const record = { key, shareCode, rawValue, projectName: "현장명 미기록", pourPart: "타설부위 미기록",
        pourDate: "타설일 미기록", embeddedCount: 0, linkedCount: 0, otherCount: 0, malformed: false };
      try {
        const value = JSON.parse(rawValue);
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid board record");
        if (isDeletedBoardRecord(value)) continue;
        record.projectName = String(value.projectName || value.project_name || record.projectName);
        record.pourPart = String(value.pourPart || value.pour_part || record.pourPart);
        const date = value.pourDate || value.pour_date;
        record.pourDate = isValidDateKey(date) ? date : date ? "타설일 확인 필요" : record.pourDate;
        const urls = new Set();
        getEntryItems(value.entries || value.photo_entries || {}).forEach(({ entry }) => {
          Object.values(PHOTO_TYPES).forEach((type) => {
            const url = getTypedPhoto(entry, type).photoUrl;
            if (url) urls.add(String(url));
          });
        });
        urls.forEach((url) => {
          if (/^data:image\//i.test(url)) record.embeddedCount += 1;
          else if (/^https?:\/\//i.test(url)) record.linkedCount += 1;
          else record.otherCount += 1;
        });
      } catch {
        record.malformed = true;
      }
      records.push(record);
    }
  } catch {
    restricted = true;
  }
  return { records, restricted };
}

function setBrowserLocalRecordsStatus(message) {
  const status = document.getElementById("browserLocalRecordsStatus");
  if (status) { status.textContent = message; status.hidden = !message; }
}

function downloadBrowserLocalRecord(record, reportStatus = setBrowserLocalRecordsStatus) {
  try {
    const current = localStorage.getItem(record.key);
    if (current === null || current !== record.rawValue) {
      reportStatus("기록이 변경되었거나 삭제됐습니다. 다시 확인한 뒤 선택해 주세요.");
      return false;
    }
    const source = new URL(window.location.href);
    source.search = "";
    source.hash = "";
    const contents = JSON.stringify({ format: "seojung-browser-local-record", version: 1,
      storageKey: record.key, sourceUrl: source.href, rawValue: current });
    const url = URL.createObjectURL(new Blob([contents], { type: "application/json;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `서중-브라우저기록-${encodeURIComponent(record.shareCode)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    reportStatus("보관 기록의 원문 JSON 다운로드를 시작했습니다. 외부 사진 링크는 이미지 파일을 포함하지 않습니다.");
    return true;
  } catch (error) {
    console.warn("Browser local record export failed", error);
    reportStatus("브라우저 보관 기록을 읽거나 내려받지 못했습니다. 저장소와 다운로드 설정을 확인해 주세요.");
    return false;
  }
}

function renderBrowserLocalRecords() {
  const panel = document.getElementById("browserLocalRecordsPanel");
  const list = document.getElementById("browserLocalRecordsList");
  const count = document.getElementById("browserLocalRecordsCount");
  const refresh = document.getElementById("browserLocalRecordsRefresh");
  if (!panel || !list || !count || !refresh || typeof list.replaceChildren !== "function" || typeof document.createElement !== "function") return;
  if (!dbClient) { panel.hidden = true; return; }
  panel.ontoggle = renderBrowserLocalRecords;
  refresh.onclick = renderBrowserLocalRecords;
  if (!panel.open) {
    // 접힌 동안에는 큰 사진 JSON을 파싱하거나 행 이벤트에 원문을 보관하지 않습니다.
    list.replaceChildren();
    count.textContent = "";
    try {
      panel.hidden = !Object.keys(localStorage).some(isBrowserLocalBoardKey);
      setBrowserLocalRecordsStatus("");
    } catch {
      panel.hidden = false;
      setBrowserLocalRecordsStatus("브라우저 보관 기록을 확인하지 못했습니다. 펼친 뒤 저장소 설정을 확인해 주세요.");
    }
    return;
  }
  const { records, restricted } = readBrowserLocalRecords();
  list.replaceChildren();
  panel.hidden = !records.length && !restricted;
  count.textContent = records.length ? `${records.length}건` : "";
  setBrowserLocalRecordsStatus(restricted ? "브라우저 저장소의 일부 기록을 확인하지 못했습니다. 권한·저장소 설정을 확인한 뒤 다시 확인해 주세요." : "");
  records.forEach((record) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "browser-local-record-row";
    const title = document.createElement("strong");
    title.textContent = `${record.pourPart} · ${record.pourDate}`;
    const meta = document.createElement("span");
    meta.textContent = record.projectName;
    const photos = document.createElement("small");
    photos.textContent = record.malformed ? "형식 확인 필요 · 원문 JSON 보관" :
      `사진 참조: 내장 ${record.embeddedCount} · 외부 링크 ${record.linkedCount}${record.otherCount ? ` · 다른 참조 ${record.otherCount}` : ""} · JSON 보관`;
    button.append(title, meta, photos);
    button.addEventListener("click", () => downloadBrowserLocalRecord(record));
    list.append(button);
  });
}

async function handleSeasonNavigation(link, navigate) {
  if (isSeasonNavigationPending) return;
  const writing = () => activePhotoMutationCount > 0 || boardSettingsSaveCount > 0 || isCreatingBoard || printLockedControlStates.length > 0;
  if (writing()) {
    showToast("현재 저장·출력 작업이 끝난 뒤 이동해 주세요.");
    return;
  }
  if (unsavedStorageCleanupPaths.size) {
    showToast("서버 파일 정리 목록을 이 브라우저에 먼저 보관한 뒤 이동해 주세요.");
    return;
  }
  const selectedBoard = state;
  const selectedToken = boardLoadToken;
  isSeasonNavigationPending = true;
  link.setAttribute("aria-busy", "true");
  try {
    if (!getCurrentCloudReadBlockReason() && (metaSavePromise || metaSaveTimer || isMetaInputDirty()) &&
        await flushMetaSave() === "cancelled") return;
    await boardSettingsSaveChain;
    if (state !== selectedBoard || boardLoadToken !== selectedToken) return;
    if (writing() || isMetaInputDirty() || unsavedStorageCleanupPaths.size) {
      showToast("저장 상태를 확인한 뒤 이동해 주세요.");
      return;
    }
    navigate();
  } catch (error) {
    console.warn("Season navigation could not confirm saving", error);
    showToast("저장 상태를 확인하지 못해 이동을 중단했습니다. 현재 기록을 확인해 주세요.");
  } finally {
    isSeasonNavigationPending = false;
    link.removeAttribute("aria-busy");
  }
}

function ensureShareCode() {
  const url = new URL(window.location.href);
  return url.searchParams.get("board") || "";
}

function syncUrlToCurrentBoard() {
  clearBoardUrlParam();
}

function clearBoardUrlParam(sourceUrl = null) {
  clearPasteTarget();
  const url = sourceUrl || new URL(window.location.href);
  if (!url.searchParams.has("board")) return;
  url.searchParams.set("mode", "seojung");
  url.searchParams.delete("board");
  window.history.replaceState({}, "", url.toString());
}

function createShareCode() {
  return `board-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function resetCurrentBoard(options = {}) {
  clearPasteTarget();
  activePhotoType = DEFAULT_PHOTO_TYPE;
  const shareCode = options.keepShareCode ? state.shareCode : "";
  state = {
    shareCode,
    boardId: null,
    projectName: DEFAULT_PROJECT_NAME,
    pourPart: "",
    pourDate: getSeoulTodayDateKey(),
    createdAt: "",
    updatedAt: "",
    entries: {},
    settings: createDefaultBoardSettings(),
  };
  lastSyncedMeta = { projectName: state.projectName, pourPart: state.pourPart, pourDate: state.pourDate, updatedAt: "" };
  syncInputsFromState();
  applyAdminModeUi();
}

async function loadLocalBoard() {
  const shareCode = state.shareCode;
  const selectedBoard = state;
  const revision = await recoverLocalBoardOnOpen(shareCode);
  if (state !== selectedBoard || state.shareCode !== shareCode || dbClient) return false;
  if (loadHiddenBoardCodes().has(shareCode)) {
    // 삭제된 대지의 이전 창 초안은 보존하되, 오래된 링크로 대지를 다시 만들지 않습니다.
    resetCurrentBoard();
    return false;
  }
  let saved;
  let parsed;
  try {
    saved = localStorage.getItem(LOCAL_PREFIX + shareCode);
    if (saved === null) {
      localBoardBaseValues.delete(shareCode);
      resetCurrentBoard();
      return false;
    }
    parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid local board record.");
    if ((typeof revision === "string" || revision === null) && !matchesLocalBoardRevision(saved, revision)) {
      unresolvedLocalBoardWrites.add(shareCode);
    }
  } catch (error) {
    console.warn("Local board could not be read", error);
    localBoardBaseValues.delete(shareCode);
    resetCurrentBoard();
    showToast("이 브라우저의 대지 기록을 읽지 못했습니다. 원본 기록은 변경하지 않았습니다.");
    return false;
  }
  localBoardBaseValues.set(shareCode, saved);
  state = {
    shareCode,
    boardId: null,
    projectName: DEFAULT_PROJECT_NAME,
    pourPart: "",
    pourDate: getSeoulTodayDateKey(),
    createdAt: "",
    updatedAt: "",
    entries: {},
    settings: loadBoardSettingsFallback(shareCode) || getLegacyBoardSettings(),
  };

  if (saved) {
    try {
      state = {
        ...state,
        ...parsed,
        shareCode,
        boardId: null,
        entries: normalizeEntries(parsed.entries || {}),
        settings: normalizeBoardSettings(parsed.settings, {
          fallback: loadBoardSettingsFallback(shareCode) || getLegacyBoardSettings(),
        }),
      };
      state.projectName = normalizeProjectName(state.projectName);
      state.pourPart = normalizePourPartValue(state.pourPart);
    } catch (error) {
      console.warn("Local board parse failed", error);
    }
  }

  if (!state.pourDate) {
    state.pourDate = getSeoulTodayDateKey();
  }

  lastSyncedMeta = {
    projectName: state.projectName,
    pourPart: state.pourPart,
    pourDate: state.pourDate,
    updatedAt: state.updatedAt || "",
  };
  const usedDraft = applyMetaDraft(state.updatedAt || "");
  syncInputsFromState();
  if (usedDraft) {
    await saveLocalBoard({ projectName: state.projectName, pourPart: state.pourPart, pourDate: state.pourDate });
  }
  return true;
}

async function loadCloudBoard(options = {}) {
  const requestedShareCode = state.shareCode;
  const requestedLoadToken = boardLoadToken;
  const requestedLoadSequence = ++cloudBoardLoadSequence;
  const isCurrentLoad = () => state.shareCode === requestedShareCode &&
    boardLoadToken === requestedLoadToken && cloudBoardLoadSequence === requestedLoadSequence;
  const requestedEntrySequence = ++entryLoadSequence;
  const shouldSyncInputs = options.syncInputs !== false;
  const shouldApplyDraft = options.applyDraft !== false;
  const createIfMissing = options.createIfMissing === true;
  if (loadHiddenBoardCodes().has(requestedShareCode)) {
    if (options.preserveCurrentOnUnavailable) return null;
    resetCurrentBoard({ keepShareCode: true });
    clearMetaDraft();
    return null;
  }

  const { data: board, error } = await dbClient
    .from("photo_boards")
    .select("*, photo_entries(*)")
    .eq("share_code", requestedShareCode)
    .maybeSingle();

  if (!isCurrentLoad()) return null;
  if (error) throw error;

  if (board) {
    if (isDeletedBoardRecord(board)) {
      if (options.preserveCurrentOnUnavailable) return null;
      resetCurrentBoard({ keepShareCode: true });
      clearMetaDraft();
      return null;
    }

    if (!isValidDateKey(board.pour_date)) {
      throw blockCloudBoardForDateReconciliation(requestedShareCode);
    }
    if (currentCloudBoardDateIssue?.client === dbClient && currentCloudBoardDateIssue.shareCode === requestedShareCode) {
      currentCloudBoardDateIssue = null;
      applyAdminModeUi();
    }
    state.boardId = board.id;
    state.projectName = normalizeProjectName(board.project_name || DEFAULT_PROJECT_NAME);
    state.pourPart = normalizePourPartValue(board.pour_part);
    state.pourDate = board.pour_date;
    state.createdAt = board.created_at || "";
    state.updatedAt = board.updated_at || "";
    state.settings = getBoardSettingsForRecord(board, requestedShareCode);
    lastSyncedMeta = { projectName: state.projectName, pourPart: state.pourPart, pourDate: state.pourDate, updatedAt: state.updatedAt };
  } else if (createIfMissing) {
    const createPayload = {
      share_code: requestedShareCode,
      project_name: normalizeProjectName(state.projectName || DEFAULT_PROJECT_NAME),
      pour_part: normalizePourPartValue(state.pourPart),
      pour_date: state.pourDate || getSeoulTodayDateKey(),
    };
    if (boardSettingsColumnAvailable !== false) {
      createPayload.settings = normalizeBoardSettings(state.settings);
    }
    let { data: created, error: insertError } = await dbClient
      .from("photo_boards")
      .insert(createPayload)
      .select("*")
      .single();
    if (insertError && Object.prototype.hasOwnProperty.call(createPayload, "settings") && isMissingBackendFeature(insertError, "settings")) {
      boardSettingsColumnAvailable = false;
      delete createPayload.settings;
      ({ data: created, error: insertError } = await dbClient
        .from("photo_boards")
        .insert(createPayload)
        .select("*")
        .single());
    }

    if (!isCurrentLoad()) return null;
    if (insertError) throw insertError;

    state.boardId = created.id;
    state.projectName = normalizeProjectName(created.project_name || DEFAULT_PROJECT_NAME);
    state.pourPart = normalizePourPartValue(created.pour_part);
    state.pourDate = created.pour_date || getSeoulTodayDateKey();
    state.createdAt = created.created_at || "";
    state.updatedAt = created.updated_at || "";
    state.settings = getBoardSettingsForRecord(created, requestedShareCode);
    lastSyncedMeta = { projectName: state.projectName, pourPart: state.pourPart, pourDate: state.pourDate, updatedAt: state.updatedAt };
  } else {
    if (options.preserveCurrentOnUnavailable) return null;
    resetCurrentBoard({ keepShareCode: true });
  }

  const usedDraft = shouldSyncInputs && shouldApplyDraft && (board || createIfMissing)
    ? applyMetaDraft(state.updatedAt || "")
    : false;
  if (!board && !createIfMissing) {
    clearMetaDraft();
  }
  if (board?.photo_entries && requestedEntrySequence === entryLoadSequence) {
    applyCloudEntries(board.photo_entries, options);
  } else {
    await loadCloudEntries(options);
  }
  if (!isCurrentLoad()) return null;
  if (shouldSyncInputs) {
    syncInputsFromState();
  }

  return usedDraft;
}

async function loadCloudEntries(options = {}) {
  const requestedBoardId = state.boardId;
  const requestedSequence = ++entryLoadSequence;
  if (!requestedBoardId) {
    state.entries = {};
    return;
  }

  const { data, error } = await dbClient
    .from("photo_entries")
    .select("*")
    .eq("board_id", requestedBoardId)
    .order("day_no", { ascending: true });

  if (error) throw error;
  if (state.boardId !== requestedBoardId || requestedSequence !== entryLoadSequence ||
      options.shouldApply?.() === false) return;

  applyCloudEntries(data || [], options);
}

function applyCloudEntries(entries, { updateListSummary = true } = {}) {
  state.entries = cloudRowsToEntries(entries);
  if (updateListSummary) updateCurrentBoardSummaryFromState();
}

function cloudRowsToEntries(entries) {
  const normalizedEntries = {};
  getEntryItems(entries).forEach(({ entry, dayNo }) => {
    if (!dayNo) return;
    const isCloudRow = Object.prototype.hasOwnProperty.call(entry || {}, "day_no")
      || Object.prototype.hasOwnProperty.call(entry || {}, "photo_url")
      || Object.prototype.hasOwnProperty.call(entry || {}, "photo_path");
    normalizedEntries[dayNo] = isCloudRow
      ? cloudRowToEntry(entry)
      : normalizeEntryShape({
          ...(entry || {}),
          dayNo,
          photos: { ...(entry?.photos || {}) },
        });
  });
  return normalizedEntries;
}

function cloudRowToEntry(row) {
  const memo = parseEntryMemo(row?.memo);
  return {
    dayNo: Number(row?.day_no || 0),
    photoUrl: row?.photo_url || "",
    photoPath: row?.photo_path || "",
    uploadedAt: row?.uploaded_at || "",
    verifiedAt: memo.photos?.[PHOTO_TYPES.CURING]?.verifiedAt || "",
    verifiedAtSource: memo.photos?.[PHOTO_TYPES.CURING]?.verifiedAtSource || "",
    capturedAt: memo.photos?.[PHOTO_TYPES.CURING]?.capturedAt || "",
    capturedAtSource: memo.photos?.[PHOTO_TYPES.CURING]?.capturedAtSource || "",
    rainHold: memo.rainHold,
    photos: memo.photos || {},
  };
}

async function loadBoardList() {
  if (dbClient) {
    await loadCloudBoardList();
  } else {
    loadLocalBoardList();
  }
  await reconcileCurrentBoardEntries();
}

// 내 저장이 끝난 직후에는 전체 목록을 다시 받을 이유가 없습니다.
// (전체 재조회는 대지가 쌓일수록 선형으로 느려져 타이핑·사진 저장이 멈추던 원인입니다.)
// 목록에 아직 없는 새 대지일 때만 전체를 받습니다.
async function syncCurrentBoardIntoList({ resort = false } = {}) {
  if (!state.shareCode) return;

  if (!boardList.some((board) => board.shareCode === state.shareCode)) {
    try {
      await loadBoardList();
    } catch (error) {
      console.warn("Board list refresh failed", error);
      pendingRealtimeRefresh = Boolean(dbClient);
    }
    return;
  }

  updateCurrentBoardSummaryFromState();
  if (resort) sortBoardListInPlace();
}

function loadHiddenBoardCodes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HIDDEN_BOARD_CODES_STORAGE_KEY) || "[]");
    return new Set(Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : []);
  } catch {
    return new Set();
  }
}

function saveHiddenBoardCode(shareCode) {
  if (!shareCode) return;
  try {
    const hidden = loadHiddenBoardCodes();
    hidden.add(String(shareCode));
    localStorage.setItem(HIDDEN_BOARD_CODES_STORAGE_KEY, JSON.stringify(Array.from(hidden)));
  } catch {
    // 무시
  }
}

function isDeletedBoardRecord(board) {
  const projectName = board?.project_name ?? board?.projectName ?? "";
  const deletedAt = board?.deleted_at ?? board?.deletedAt ?? "";
  return Boolean(deletedAt) || projectName === DELETED_BOARD_PROJECT_NAME;
}

async function loadCloudBoardList() {
  const request = ++cloudBoardListRequest;
  let extendedColumns = boardSettingsColumnAvailable !== false;
  let { data, error } = await fetchCloudBoardListRows(extendedColumns);
  if (error && extendedColumns && (
    isMissingBackendFeature(error, "settings") || isMissingBackendFeature(error, "deleted_at")
  )) {
    extendedColumns = false;
    ({ data, error } = await fetchCloudBoardListRows(false));
  }
  // A list started before a save can arrive after the save's own list refresh.
  if (request < appliedCloudBoardListRequest) return;
  if (!extendedColumns) boardSettingsColumnAvailable = false;
  if (error) throw error;
  if (boardSettingsColumnAvailable !== false) boardSettingsColumnAvailable = true;

  const hiddenBoardCodes = loadHiddenBoardCodes();
  const deletedBoards = (data || []).filter(isDeletedBoardRecord);
  scheduleDeletedBoardCleanup(deletedBoards);

  boardList = (data || []).filter((board) => {
    return board.share_code && board.pour_date && !hiddenBoardCodes.has(board.share_code) && !isDeletedBoardRecord(board);
  }).map((board) => {
    const pourPart = normalizePourPartValue(board.pour_part);
    // 서버 원본 행을 그대로 두면 렌더할 때마다 memo를 다시 JSON.parse 하게 됩니다.
    // 목록을 받는 시점에 한 번만 정규화해 둡니다.
    const entries = cloudRowsToEntries(board.photo_entries || []);
    const settings = getBoardSettingsForRecord(board, board.share_code);
    return {
      boardId: board.id,
      shareCode: board.share_code,
      projectName: normalizeProjectName(board.project_name || DEFAULT_PROJECT_NAME),
      pourPart,
      searchText: normalizeSearchText(pourPart),
      pourDate: board.pour_date || "",
      createdAt: board.created_at || "",
      updatedAt: board.updated_at || "",
      entries,
      settings,
      completedCount: countCompletedEntries(entries, PHOTO_TYPES.CURING, null, { pourDate: board.pour_date || "" }),
      temperatureCount: countCompletedEntries(entries, PHOTO_TYPES.TEMPERATURE),
      photoCount: countPhotoEntries(entries),
    };
  });
  appliedCloudBoardListRequest = request;
  boardListUnavailable = false;
}

function updateCurrentBoardSummaryFromState() {
  if (!state.shareCode) return;
  const current = boardList.find((board) => board.shareCode === state.shareCode);
  if (!current) return;

  current.boardId = state.boardId || current.boardId;
  current.projectName = normalizeProjectName(state.projectName || DEFAULT_PROJECT_NAME);
  current.pourPart = normalizePourPartValue(state.pourPart);
  current.searchText = normalizeSearchText(current.pourPart);
  current.pourDate = state.pourDate || current.pourDate;
  current.createdAt = state.createdAt || current.createdAt;
  current.updatedAt = state.updatedAt || current.updatedAt;
  current.entries = state.entries;
  current.settings = normalizeBoardSettings(state.settings);
  current.completedCount = countCompletedEntries(state.entries, PHOTO_TYPES.CURING, null, { pourDate: state.pourDate });
  current.temperatureCount = countCompletedEntries(state.entries, PHOTO_TYPES.TEMPERATURE);
  current.photoCount = countPhotoEntries(state.entries);
}

async function fetchCloudBoardListRows(includeExtendedColumns, client = dbClient) {
  const columns = includeExtendedColumns
    ? "id, share_code, project_name, pour_part, pour_date, created_at, updated_at, settings, deleted_at, photo_entries(day_no, photo_url, photo_path, memo)"
    : "id, share_code, project_name, pour_part, pour_date, created_at, updated_at, photo_entries(day_no, photo_url, photo_path, memo)";
  const rows = [];
  while (true) {
    const result = await client
      .from("photo_boards")
      .select(columns, { count: "exact" })
      .order("pour_date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(rows.length, rows.length + BOARD_LIST_PAGE_SIZE - 1);
    if (result.error) return { data: null, error: result.error };
    const page = result.data || [];
    rows.push(...page);
    if (!page.length || (Number.isInteger(result.count)
      ? rows.length >= result.count
      : page.length < BOARD_LIST_PAGE_SIZE)) {
      return { data: rows, error: null };
    }
  }
}

function scheduleDeletedBoardCleanup(boards) {
  if (!dbClient || deletedBoardCleanupPromise || !boards?.length) return;
  const now = Date.now();
  const targets = boards
    .filter((board) => now >= Number(deletedBoardCleanupRetryAt.get(board.id) || 0))
    .map((board) => ({
      boardId: board.id,
      shareCode: board.share_code || "",
      entries: board.photo_entries || [],
    }));
  if (!targets.length) return;

  deletedBoardCleanupPromise = (async () => {
    for (const target of targets) {
      try {
        const result = await deleteCloudBoardTarget(target);
        if (!result.deleted || result.cleanupPending || result.status === "unknown") {
          throw new Error("Deleted board cleanup remains pending.");
        }
        deletedBoardCleanupRetryAt.delete(target.boardId);
      } catch (error) {
        deletedBoardCleanupRetryAt.set(target.boardId, Date.now() + 5 * 60 * 1000);
        console.warn("Deleted board cleanup will be retried later", error);
      }
    }
  })().finally(() => {
    deletedBoardCleanupPromise = null;
  });
}

function loadLocalBoardList() {
  boardList = readLocalBoardList();
}

function readLocalBoardList() {
  const hiddenBoardCodes = loadHiddenBoardCodes();
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(LOCAL_PREFIX) && !key.startsWith(META_DRAFT_PREFIX))
    .map((key) => {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || "{}");
        const entries = parsed.entries || {};
        const pourPart = normalizePourPartValue(parsed.pourPart);
        const shareCode = key.slice(LOCAL_PREFIX.length);
        const settings = normalizeBoardSettings(parsed.settings, {
          fallback: loadBoardSettingsFallback(shareCode) || getLegacyBoardSettings(),
        });
        return {
          shareCode,
          projectName: normalizeProjectName(parsed.projectName || DEFAULT_PROJECT_NAME),
          pourPart,
          searchText: normalizeSearchText(pourPart),
          pourDate: parsed.pourDate || "",
          createdAt: parsed.createdAt || parsed.updatedAt || "",
          updatedAt: parsed.updatedAt || "",
          entries,
          settings,
          completedCount: countCompletedEntries(entries, PHOTO_TYPES.CURING, null, { pourDate: parsed.pourDate || "" }),
          temperatureCount: countCompletedEntries(entries, PHOTO_TYPES.TEMPERATURE),
          photoCount: countPhotoEntries(entries),
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter((board) => Boolean(board.pourDate) && !hiddenBoardCodes.has(board.shareCode) && !isDeletedBoardRecord(board))
    .sort((a, b) => {
      const dateCompare = (b.pourDate || "").localeCompare(a.pourDate || "");
      if (dateCompare) return dateCompare;
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });
}

async function reconcileCurrentBoardEntries(options) {
  if (!state.shareCode) return;

  const current = boardList.find((board) => board.shareCode === state.shareCode);
  if (!current) return;

  const detailCount = countCompletedEntries(state.entries || {}, PHOTO_TYPES.CURING, null, { pourDate: state.pourDate });
  const detailPhotoCount = countPhotoEntries(state.entries || {});
  const listCount = Number(current.completedCount || 0);
  const listPhotoCount = Number(current.photoCount ?? current.completedCount ?? 0);
  if (detailCount === listCount && detailPhotoCount === listPhotoCount) return;

  if (dbClient && state.boardId) {
    await loadCloudEntries(options);
  } else if (!dbClient) {
    await loadLocalBoard();
  }
}

function countVisibleBoardPhotos() {
  return boardList.reduce((sum, board) => sum + Number(board.photoCount ?? board.completedCount ?? 0), 0);
}

async function commitSummerPourDate(date) {
  if (!canEditPourDate() || showCurrentBoardActionBlock()) {
    elements.pourDateInput.value = state.pourDate;
    return;
  }
  const board = state;
  elements.pourDateInput.value = date;
  if (board.shareCode) {
    await flushMetaSave();
    if (state !== board) return;
  } else {
    pullMetaFromInputs();
  }
  renderMetaPreview();
}

function bindPourDateControl({ getDate, commit, needsSave = () => false, commitDraftOnInput = () => false, reportInvalid = showToast }) {
  const { pourDateInput: input, prevPourDateButton, nextPourDateButton } = elements;
  const dialog = document.getElementById("pourDateCalendar");
  const monthLabel = document.getElementById("pourDateCalendarMonth");
  const days = document.getElementById("pourDateCalendarDays");
  const previousMonth = document.getElementById("pourDateCalendarPrev");
  const nextMonth = document.getElementById("pourDateCalendarNext");
  let selected, cursor;
  let committing = false;

  function editable() {
    return !input.disabled && !input.readOnly && !committing;
  }

  async function selectDate(date) {
    if (!editable()) return;
    if (!isValidDateKey(date)) {
      input.value = getDate() || "";
      reportInvalid("타설일을 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }
    if (date === getDate() && !needsSave(date)) return;
    committing = true;
    try {
      await commit(date);
    } finally {
      committing = false;
    }
  }

  function showMonth(focusDay) {
    const [year, month] = cursor.slice(0, 7).split("-");
    const date = new Date(`${year}-${month}-01T00:00:00Z`);
    const firstWeekday = date.getUTCDay();
    date.setUTCMonth(date.getUTCMonth() + 1, 0);
    const lastDay = date.getUTCDate();
    const today = getSeoulTodayDateKey();
    monthLabel.textContent = `${year}년 ${Number(month)}월`;
    const rows = [];
    for (let start = -firstWeekday + 1; start <= lastDay; start += 7) {
      const cells = Array.from({ length: 7 }, (_, index) => {
        const day = start + index;
        if (day < 1 || day > lastDay) return "<td></td>";
        const key = `${year}-${month}-${String(day).padStart(2, "0")}`;
        return `<td${key === selected ? ' class="winter-calendar-boundary"' : ""}>
          <button type="button" data-date="${key}" tabindex="${key === cursor ? 0 : -1}" aria-label="${year}년 ${Number(month)}월 ${day}일"${key === today ? ' aria-current="date"' : ""} aria-pressed="${key === selected}">${day}</button>
        </td>`;
      });
      rows.push(`<tr>${cells.join("")}</tr>`);
    }
    days.innerHTML = rows.join("");
    previousMonth.disabled = year === "0000" && month === "01";
    nextMonth.disabled = year === "9999" && month === "12";
    if (focusDay) days.querySelector('[tabindex="0"]')?.focus();
  }

  function moveTo(date, focusDay) {
    if (!isValidDateKey(date)) return;
    cursor = date;
    showMonth(focusDay);
  }

  function shiftMonth(amount, focusDay) {
    const date = new Date(`${cursor.slice(0, 7)}-01T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + amount + 1, 0);
    date.setUTCDate(Math.min(Number(cursor.slice(8)), date.getUTCDate()));
    moveTo(date.toISOString().split("T")[0], focusDay);
  }

  function shiftedDay(date, amount) {
    const day = new Date(`${date}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() + amount);
    return day.toISOString().split("T")[0];
  }

  function openCalendar() {
    if (!editable() || dialog.open) return;
    selected = getDate();
    cursor = isValidDateKey(selected) ? selected : getSeoulTodayDateKey();
    showMonth(false);
    dialog.showModal();
    days.querySelector('[tabindex="0"]')?.focus();
  }

  const stepDay = offset => {
    const current = isValidDateKey(getDate()) ? getDate() : getSeoulTodayDateKey();
    void selectDate(shiftedDay(current, offset));
  };
  prevPourDateButton.addEventListener("click", () => stepDay(-1));
  nextPourDateButton.addEventListener("click", () => stepDay(1));
  input.addEventListener("click", openCalendar);
  input.addEventListener("input", event => {
    if (!event.isComposing && commitDraftOnInput() && isValidDateKey(input.value)) void selectDate(input.value);
  });
  input.addEventListener("change", () => {
    if (input.readOnly || input.disabled) input.value = getDate() || "";
    else void selectDate(input.value);
  });
  input.addEventListener("keydown", event => {
    if (event.key !== "Enter" && !(event.altKey && event.key === "ArrowDown")) return;
    event.preventDefault();
    if (event.key === "Enter" && (input.value !== getDate() || needsSave(input.value))) void selectDate(input.value);
    else openCalendar();
  });
  previousMonth.addEventListener("click", () => shiftMonth(-1, false));
  nextMonth.addEventListener("click", () => shiftMonth(1, false));
  document.getElementById("pourDateCalendarClose").addEventListener("click", () => dialog.close());
  days.addEventListener("click", event => {
    const date = event.target.closest("[data-date]")?.dataset.date;
    if (!date) return;
    dialog.close();
    void selectDate(date);
  });
  const dayOffsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  days.addEventListener("keydown", event => {
    const day = event.target.closest("[data-date]");
    if (!day) return;
    if (Object.hasOwn(dayOffsets, event.key)) {
      event.preventDefault();
      moveTo(shiftedDay(day.dataset.date, dayOffsets[event.key]), true);
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      shiftMonth((event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1), true);
    }
  });
}

async function subscribeToChanges() {
  if (!dbClient || realtimeChannel) return;

  let channel;
  try {
    channel = dbClient.channel("curing-photo-boards");
    channel
      .on("postgres_changes", { event: "*", schema: "public", table: "photo_boards" }, (payload) => {
        if (realtimeChannel !== channel) return;
        const affectsCurrent = payload.new?.share_code === state.shareCode || payload.old?.share_code === state.shareCode;
        applyRealtimeBoardListChange(payload);
        if (affectsCurrent) {
          scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: false });
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "photo_entries" }, (payload) => {
        if (realtimeChannel !== channel) return;
        const affectsCurrent = payload.new?.board_id === state.boardId || payload.old?.board_id === state.boardId;
        if (affectsCurrent) {
          scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: false });
        } else {
          applyRealtimePhotoEntryListChange(payload);
        }
      });
    realtimeChannel = channel;
    channel.subscribe((status) => {
      if (realtimeChannel !== channel) return;
      if (status === "SUBSCRIBED") {
        window.clearTimeout(realtimeReconnectTimer);
        realtimeReconnectTimer = null;
        realtimeReconnectDelay = REALTIME_REFRESH_RETRY_MIN_MS;
        if (realtimeNeedsReconcile) {
          realtimeNeedsReconcile = false;
          scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: true });
        }
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        realtimeNeedsReconcile = true;
        if (status === "CLOSED") {
          realtimeChannel = null;
          scheduleRealtimeReconnect();
        }
      }
    });
  } catch (error) {
    if (realtimeChannel === channel) realtimeChannel = null;
    realtimeNeedsReconcile = true;
    scheduleRealtimeReconnect();
    throw error;
  }
}

function scheduleRealtimeReconnect() {
  if (realtimeReconnectTimer !== null || document.hidden || !navigator.onLine) return;
  realtimeReconnectTimer = window.setTimeout(() => {
    realtimeReconnectTimer = null;
    if (!document.hidden && navigator.onLine) void subscribeToChanges().catch(console.warn);
  }, realtimeReconnectDelay);
  realtimeReconnectDelay = Math.min(realtimeReconnectDelay * 2, REALTIME_REFRESH_RETRY_MAX_MS);
}

function resumeRealtimeSync() {
  if (!dbClient || !realtimeNeedsReconcile || document.hidden || !navigator.onLine) return;
  scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: true });
  void subscribeToChanges().catch(console.warn);
}

function applyRealtimeBoardListChange(payload) {
  const row = payload?.new && Object.keys(payload.new).length ? payload.new : payload?.old;
  if (!row) return;

  const existingIndex = boardList.findIndex((board) => board.boardId === row.id || board.shareCode === row.share_code);
  const existing = existingIndex >= 0 ? boardList[existingIndex] : null;
  const isRemoved = payload.eventType === "DELETE" || isDeletedBoardRecord(row) || !row.share_code || !row.pour_date;
  if (isRemoved) {
    if (existingIndex >= 0) {
      boardList.splice(existingIndex, 1);
      renderBoardList();
      renderStorageMeter();
    }
    return;
  }

  if (!existing) {
    const pourPart = normalizePourPartValue(row.pour_part);
    boardList.push({
      boardId: row.id,
      shareCode: row.share_code,
      projectName: normalizeProjectName(row.project_name || DEFAULT_PROJECT_NAME),
      pourPart,
      searchText: normalizeSearchText(pourPart),
      pourDate: row.pour_date || "",
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
      entries: {},
      settings: getBoardSettingsForRecord(row, row.share_code),
      completedCount: 0,
      temperatureCount: 0,
      photoCount: 0,
    });
    sortBoardListInPlace();
    renderBoardList();
    return;
  }

  const previousVisibleSignature = JSON.stringify([
    existing.shareCode,
    existing.projectName,
    existing.pourPart,
    existing.pourDate,
    existing.settings,
  ]);
  existing.shareCode = row.share_code || existing.shareCode;
  existing.projectName = normalizeProjectName(row.project_name || existing.projectName || DEFAULT_PROJECT_NAME);
  if (Object.prototype.hasOwnProperty.call(row, "pour_part")) {
    existing.pourPart = normalizePourPartValue(row.pour_part);
  }
  existing.searchText = normalizeSearchText(existing.pourPart);
  existing.pourDate = row.pour_date || existing.pourDate;
  existing.createdAt = row.created_at || existing.createdAt;
  existing.updatedAt = row.updated_at || existing.updatedAt;
  if (Object.prototype.hasOwnProperty.call(row, "settings")) {
    existing.settings = getBoardSettingsForRecord(row, existing.shareCode);
  }
  const nextVisibleSignature = JSON.stringify([
    existing.shareCode,
    existing.projectName,
    existing.pourPart,
    existing.pourDate,
    existing.settings,
  ]);
  if (previousVisibleSignature !== nextVisibleSignature) {
    sortBoardListInPlace();
    renderBoardList();
  }
}

function applyRealtimePhotoEntryListChange(payload) {
  const row = payload?.new && Object.keys(payload.new).length ? payload.new : payload?.old;
  const boardId = row?.board_id;
  const dayNo = Number(row?.day_no || 0);
  if (!boardId || !dayNo) {
    scheduleRealtimeRefresh({ refreshCurrentBoard: false, refreshList: true });
    return;
  }

  const board = boardList.find((item) => item.boardId === boardId);
  if (!board) {
    scheduleRealtimeRefresh({ refreshCurrentBoard: false, refreshList: true });
    return;
  }

  const entries = cloudRowsToEntries(board.entries || {});
  if (payload.eventType === "DELETE") {
    delete entries[dayNo];
  } else {
    entries[dayNo] = cloudRowToEntry(payload.new);
  }
  board.entries = entries;
  refreshBoardListSummaryCounts(board);
  renderBoardListItem(board);
  renderStorageMeter();
}

function refreshBoardListSummaryCounts(board) {
  board.completedCount = countCompletedEntries(board.entries || {}, PHOTO_TYPES.CURING, null, {
    pourDate: board.pourDate || "",
  });
  board.temperatureCount = countCompletedEntries(board.entries || {}, PHOTO_TYPES.TEMPERATURE);
  board.photoCount = countPhotoEntries(board.entries || {});
}

function sortBoardListInPlace() {
  boardList.sort((a, b) => {
    const dateCompare = (b.pourDate || "").localeCompare(a.pourDate || "");
    if (dateCompare) return dateCompare;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}

function syncInputsFromState() {
  state.projectName = normalizeProjectName(state.projectName);
  state.pourPart = normalizePourPartValue(state.pourPart);
  elements.projectNameInput.value = state.projectName || DEFAULT_PROJECT_NAME;
  renderHeaderSiteName(elements.projectNameInput.value);
  elements.pourPartInput.value = state.pourPart || "";
  elements.pourDateInput.value = state.pourDate || "";
}

function resolveProjectNameInput(value, syncedProjectName = lastSyncedMeta.projectName) {
  const text = String(value == null ? "" : value).trim();
  // 입력을 비운 것은 기존 대지의 현장명을 기본 현장명으로 바꾸라는 뜻이 아닙니다.
  return text || normalizeProjectName(syncedProjectName);
}

function pullMetaFromInputs({ restoreBlankProjectName = false } = {}) {
  const projectNameInput = elements.projectNameInput;
  state.projectName = resolveProjectNameInput(projectNameInput.value);
  if (restoreBlankProjectName && !String(projectNameInput.value || "").trim() && document.activeElement !== projectNameInput) {
    projectNameInput.value = state.projectName;
  }
  renderHeaderSiteName(projectNameInput.value);
  state.pourPart = normalizePourPartValue(elements.pourPartInput.value);
  state.pourDate = elements.pourDateInput.value || "";
}

function renderHeaderSiteName(value) {
  const heading = document.getElementById("workspaceSiteName");
  const input = elements.projectNameInput;
  const siteName = value.trim();
  if (input.title !== siteName) input.title = siteName;
  if (input.parentElement.dataset.projectName !== input.value) input.parentElement.dataset.projectName = input.value;
  if (heading.textContent !== siteName) {
    heading.textContent = siteName;
    heading.title = siteName;
  }
}

function handleMetaInputChange(input) {
  pullMetaFromInputs();
  saveMetaDraft();
  queueMetaSave();
  // 현장명·타설부위는 일차 카드에 영향이 없습니다.
  // 글자 하나마다 dayGrid를 통째로 다시 만들면 사진 <img>가 매번 재생성돼 입력이 끊깁니다.
  if (input === elements.pourPartInput) renderSummerBoardOverview();
  renderPrintArea({ typing: true });
}

function insertPourPartLineBreak() {
  const input = elements.pourPartInput;
  if (!input) return;
  deferPourPartSaveFromLineBreakFocus = false;
  if (isPourPartComposing) {
    pendingPourPartLineBreak = true;
    suppressPourPartCommitSave = true;
    // 모바일 한글 키보드의 마지막 조합 문자를 먼저 확정한 뒤 같은 커서 위치에 줄바꿈합니다.
    input.blur();
    window.setTimeout(() => {
      if (!pendingPourPartLineBreak) return;
      isPourPartComposing = false;
      completePendingPourPartLineBreak();
    }, 50);
    return;
  }

  const start = Number.isInteger(input.selectionStart) ? input.selectionStart : input.value.length;
  const end = Number.isInteger(input.selectionEnd) ? input.selectionEnd : start;
  input.setRangeText("\n", start, end, "end");
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
}

function completePendingPourPartLineBreak() {
  if (!pendingPourPartLineBreak) return;
  pendingPourPartLineBreak = false;
  suppressPourPartCommitSave = false;
  insertPourPartLineBreak();
}

function queueMetaSave() {
  window.clearTimeout(metaSaveTimer);
  metaSaveTimer = window.setTimeout(() => saveMeta({ allowConfirm: false }).catch(console.error), 300);
}

function flushMetaSave(options = {}) {
  pullMetaFromInputs();
  saveMetaDraft();
  window.clearTimeout(metaSaveTimer);
  metaSaveTimer = null;
  const promise = saveMeta({ ...options, allowConfirm: options.silent ? false : options.allowConfirm !== false });
  promise.catch(console.error);
  return promise;
}

function saveMeta(options = {}) {
  const incoming = normalizeMetaSaveOptions(options);
  pendingMetaSaveOptions = pendingMetaSaveOptions
    ? {
        silent: pendingMetaSaveOptions.silent && incoming.silent,
        allowConfirm: pendingMetaSaveOptions.allowConfirm || incoming.allowConfirm,
      }
    : incoming;

  if (metaSavePromise) return metaSavePromise;

  // 확인창으로 초점이 이동할 때의 blur도 같은 저장 큐에서 처리합니다.
  metaSavePromise = Promise.resolve().then(async () => {
    let cancelled = false;
    while (pendingMetaSaveOptions) {
      const nextOptions = pendingMetaSaveOptions;
      pendingMetaSaveOptions = null;
      try {
        if (await saveMetaOnce(nextOptions) === "cancelled") cancelled = true;
      } catch (error) {
        console.error(error);
        showToast("사진대지 정보 저장에 실패했습니다. 잠시 뒤 다시 시도해 주세요.");
      }
    }
    return cancelled ? "cancelled" : undefined;
  }).finally(async () => {
    metaSavePromise = null;
    isMetaSaveInProgress = false;
    await flushPendingRealtimeRefresh();
  });

  return metaSavePromise;
}

function normalizeMetaSaveOptions(options = {}) {
  const silent = options.silent === true;
  return {
    silent,
    allowConfirm: !silent && options.allowConfirm !== false,
  };
}

async function saveMetaOnce(options = {}) {
  const silent = options.silent === true;
  const allowConfirm = options.allowConfirm !== false && !silent;
  const readBlock = getCurrentCloudReadBlockReason();
  if (readBlock) {
    if (allowConfirm && readBlock !== CLOUD_BOARD_READ_PENDING) showToast(readBlock);
    return;
  }
  isMetaSaveInProgress = true;

  try {
  pullMetaFromInputs({ restoreBlankProjectName: allowConfirm });

  if (dbClient && state.boardId) {
    const waitingShareCode = state.shareCode;
    const waitingBoardId = state.boardId;
    await waitForActiveBoardSettingsWrite(waitingBoardId);
    if (state.shareCode !== waitingShareCode || state.boardId !== waitingBoardId) return;
    if (getCurrentCloudReadBlockReason()) return;
    pullMetaFromInputs({ restoreBlankProjectName: allowConfirm });
  }

  restoreLockedPourDate();
  if (!isValidDateKey(state.pourDate)) {
    if (!allowConfirm && document.activeElement === elements.pourDateInput) return;
    state.pourDate = lastSyncedMeta.pourDate || getSeoulTodayDateKey();
    elements.pourDateInput.value = state.pourDate;
    if (!silent) showToast("타설일은 비워둘 수 없어요.");
  }

  if (!state.shareCode) return;
  if (dbClient && !state.boardId) return;

  const boardAtStart = state;
  const saveContext = {
    shareCode: state.shareCode,
    boardId: state.boardId,
    projectName: state.projectName,
    pourPart: state.pourPart,
    pourDate: state.pourDate,
  };
  const syncedAtStart = { ...lastSyncedMeta };
  const dirtyFields = {
    projectName: saveContext.projectName !== syncedAtStart.projectName,
    pourPart: saveContext.pourPart !== syncedAtStart.pourPart,
    pourDate: saveContext.pourDate !== syncedAtStart.pourDate,
  };
  const isCurrentConfirmation = () => state === boardAtStart && isCurrentBoard(saveContext) &&
    (!dirtyFields.pourDate || canEditPourDate()) &&
    !getCurrentCloudReadBlockReason() && !isMetaDirty(readMetaInputs(), saveContext);
  const hasMetaChange = Object.values(dirtyFields).some(Boolean);
  if (!hasMetaChange) {
    clearMetaDraft(saveContext.shareCode);
    return;
  }

  const hasRecordedEvidence = countPhotoEntries(state.entries || {}) > 0 ||
    getEntryItems(state.entries || {}).some(({ entry }) => isBoardRainHoldEntry(entry));
  if (hasRecordedEvidence && metaChangedFromSynced(saveContext, syncedAtStart)) {
    if (!allowConfirm) return;
    const ok = await confirmDangerousAction({
      title: "사진대지 정보 변경",
      message: `사진 또는 우천 기록이 있는 대지입니다.\n\n${describeMetaChange(saveContext, syncedAtStart)}`,
      confirmLabel: "저장",
      dangerous: false,
    });
    if (!isCurrentConfirmation()) return "cancelled";
    if (!ok) {
      if (isCurrentBoard(saveContext)) {
        revertMetaInputsToSynced(syncedAtStart);
        clearMetaDraftIfMatches(saveContext.shareCode, saveContext);
        renderMetaPreview();
      }
      return "cancelled";
    }
  }

  if (dbClient && saveContext.boardId) {
    const updatePayload = {};
    if (dirtyFields.projectName) updatePayload.project_name = saveContext.projectName;
    if (dirtyFields.pourPart) updatePayload.pour_part = saveContext.pourPart;
    if (dirtyFields.pourDate) updatePayload.pour_date = saveContext.pourDate || null;
    updatePayload.updated_at = createClientRevisionTimestamp(syncedAtStart.updatedAt);

    const saveCloudMeta = async ({ expectedUpdatedAt = "", checkRevision = true } = {}) => {
      let query = dbClient
        .from("photo_boards")
        .update(updatePayload)
        .eq("id", saveContext.boardId);
      if (checkRevision) {
        query = expectedUpdatedAt
          ? query.eq("updated_at", expectedUpdatedAt)
          : query.is("updated_at", null);
      }
      const selectColumns = boardSettingsColumnAvailable === true
        ? "project_name, pour_part, pour_date, updated_at, settings"
        : "project_name, pour_part, pour_date, updated_at";
      return query
        .select(selectColumns)
        .maybeSingle();
    };

    let overwroteSaveConflict = false;
    let appliedRemoteSettings = false;
    let { data: savedBoard, error } = await saveCloudMeta({
      expectedUpdatedAt: syncedAtStart.updatedAt || "",
    });

    const hasSaveConflict = !error && !savedBoard;
    if (hasSaveConflict) {
      if (!allowConfirm) return;

      const overwriteRemote = await confirmDangerousAction({
        title: "사진대지 저장 충돌",
        message: "다른 기기에서 사진대지 정보가 변경되었습니다. 취소하면 서버의 최신 정보를 불러옵니다.",
        confirmLabel: "이 기기 내용으로 저장",
      });
      if (!isCurrentConfirmation()) return "cancelled";
      if (!overwriteRemote) {
        const cancelledSettingsCount = boardSettingsColumnAvailable === true
          ? cancelPendingBoardSettingsContexts(saveContext.boardId)
          : 0;
        if (isCurrentBoard(saveContext)) {
          await loadCloudBoard({ syncInputs: true, applyDraft: false });
          renderMetaPreview();
        }
        clearMetaDraftIfMatches(saveContext.shareCode, saveContext);
        if (cancelledSettingsCount > 0) {
          showToast("서버의 최신 정보와 일차 설정을 불러왔습니다. 저장 전 설정 변경은 다시 시도해 주세요.");
        }
        return "cancelled";
      }

      overwroteSaveConflict = true;
      ({ data: savedBoard, error } = await saveCloudMeta({ checkRevision: false }));
    }

    if (error || !savedBoard) {
      console.error(error);
      showToast("사진대지 정보 저장에 실패했습니다.");
      return;
    }

    const savedMeta = {
      projectName: normalizeProjectName(savedBoard.project_name || DEFAULT_PROJECT_NAME),
      pourPart: normalizePourPartValue(savedBoard.pour_part),
      pourDate: savedBoard.pour_date || saveContext.pourDate,
      updatedAt: savedBoard.updated_at || syncedAtStart.updatedAt || "",
    };
    clearMetaDraftIfMatches(saveContext.shareCode, saveContext);
    rebaseMetaDraftRevision(saveContext.shareCode, syncedAtStart.updatedAt, savedMeta.updatedAt);
    const cancelledSettingsCount = overwroteSaveConflict && boardSettingsColumnAvailable === true
      ? cancelPendingBoardSettingsContexts(saveContext.boardId)
      : 0;
    if (isCurrentBoard(saveContext)) {
      applySavedMetaResponse(saveContext, syncedAtStart, savedMeta, dirtyFields);
      state.updatedAt = savedMeta.updatedAt;
      lastSyncedMeta = savedMeta;
      if (overwroteSaveConflict && Object.prototype.hasOwnProperty.call(savedBoard, "settings")) {
        state.settings = getBoardSettingsForRecord(savedBoard, saveContext.shareCode);
        updateBoardListSettings(saveContext.shareCode, state.settings);
        appliedRemoteSettings = true;
      }
    }
    await syncCurrentBoardIntoList({ resort: dirtyFields.pourDate });
    if (appliedRemoteSettings) {
      renderAll();
    } else {
      renderBoardList();
      renderStorageMeter();
    }
    if (cancelledSettingsCount > 0) {
      showToast("서버의 최신 일차 설정을 반영했습니다. 저장 전 설정 변경은 다시 시도해 주세요.");
    }
  } else {
    const saved = await saveLocalBoard({
      projectName: saveContext.projectName,
      pourPart: saveContext.pourPart,
      pourDate: saveContext.pourDate,
    });
    if (!saved) return;
    if (!isCurrentBoard(saveContext)) return;
    await syncCurrentBoardIntoList({ resort: dirtyFields.pourDate });
    renderBoardList();
    renderStorageMeter();
  }
  } finally {
    // saveMeta()의 큐 루프가 후속 변경을 이어서 저장한 뒤 플래그를 해제합니다.
  }
}

function applySavedMetaResponse(saveContext, syncedAtStart, savedMeta, dirtyFields) {
  const fields = [
    ["projectName", elements.projectNameInput],
    ["pourPart", elements.pourPartInput],
    ["pourDate", elements.pourDateInput],
  ];
  fields.forEach(([field, input]) => {
    const blankProjectName = field === "projectName" && !String(input.value || "").trim();
    const expectedCurrent = dirtyFields[field] ? saveContext[field] : syncedAtStart[field];
    const currentValue = field === "projectName"
      ? resolveProjectNameInput(input.value, syncedAtStart.projectName)
      : String(input.value || "");
    if (!blankProjectName && currentValue !== String(expectedCurrent || "")) return;
    state[field] = savedMeta[field];
    if (blankProjectName && document.activeElement === input) return;
    input.value = savedMeta[field];
  });
}

function isCurrentBoard(context) {
  return state.shareCode === context.shareCode && state.boardId === context.boardId;
}

function metaChangedFromSynced(meta = state, synced = lastSyncedMeta) {
  return meta.pourPart !== synced.pourPart || meta.pourDate !== synced.pourDate;
}

function isMetaDirty(meta = state, synced = lastSyncedMeta) {
  return (
    normalizeProjectName(meta.projectName || DEFAULT_PROJECT_NAME) !==
      normalizeProjectName(synced.projectName || DEFAULT_PROJECT_NAME) ||
    normalizePourPartValue(meta.pourPart) !== normalizePourPartValue(synced.pourPart) ||
    String(meta.pourDate || "") !== String(synced.pourDate || "")
  );
}

function createClientRevisionTimestamp(previousUpdatedAt = "") {
  const previousTime = Date.parse(previousUpdatedAt || "");
  const nextTime = Math.max(Date.now(), Number.isFinite(previousTime) ? previousTime + 1 : 0);
  return new Date(nextTime).toISOString();
}

function beginActiveBoardSettingsWrite(boardId) {
  let release;
  const promise = new Promise((resolve) => {
    release = resolve;
  });
  const token = { boardId, promise, release };
  activeBoardSettingsWrite = token;
  return token;
}

function endActiveBoardSettingsWrite(token) {
  if (!token) return;
  token.release();
  if (activeBoardSettingsWrite === token) activeBoardSettingsWrite = null;
}

async function waitForActiveBoardSettingsWrite(boardId) {
  const activeWrite = activeBoardSettingsWrite;
  if (activeWrite && activeWrite.boardId === boardId) await activeWrite.promise;
}

function describeMetaChange(meta = state, synced = lastSyncedMeta) {
  const lines = [];
  if (meta.pourPart !== synced.pourPart) {
    lines.push(
      `타설부위\n[기존]\n${normalizePourPartValue(synced.pourPart) || "(미입력)"}` +
      `\n[변경]\n${normalizePourPartValue(meta.pourPart) || "(미입력)"}`
    );
  }
  if (meta.pourDate !== synced.pourDate) {
    lines.push(`타설일: ${synced.pourDate || "(미입력)"} → ${meta.pourDate || "(미입력)"}`);
  }
  return lines.join("\n");
}

function revertMetaInputsToSynced(synced = lastSyncedMeta) {
  state.pourPart = synced.pourPart;
  state.pourDate = synced.pourDate;
  elements.pourPartInput.value = state.pourPart;
  elements.pourDateInput.value = state.pourDate;
}

function createMetaDraftSessionId() {
  // 문서별 ID: 탭 복제나 새로고침도 다른 창의 기존 초안을 덮지 않습니다.
  const id = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    previousMetaDraftSessionId = sessionStorage.getItem(META_DRAFT_SESSION_STORAGE_KEY) || "";
    sessionStorage.setItem(META_DRAFT_SESSION_STORAGE_KEY, id);
  } catch { /* 저장소 제한 시에도 고유키와 명시적 복구는 유지합니다. */ }
  return id;
}

function getOwnMetaDraftKey(shareCode) {
  return `${META_DRAFT_SESSION_PREFIX}${encodeURIComponent(shareCode)}:${metaDraftSessionId}`;
}

function metaDraftMatchesMeta(draft, meta) {
  return normalizeProjectName(draft?.projectName) === normalizeProjectName(meta?.projectName) &&
    normalizePourPartValue(draft?.pourPart) === normalizePourPartValue(meta?.pourPart) &&
    String(draft?.pourDate || "") === String(meta?.pourDate || "");
}

function getMetaDraftCandidates(shareCode) {
  const legacyKey = META_DRAFT_PREFIX + shareCode;
  const prefix = `${META_DRAFT_SESSION_PREFIX}${encodeURIComponent(shareCode)}:`;
  const ownKey = getOwnMetaDraftKey(shareCode);
  const previousKey = previousMetaDraftSessionId ? prefix + previousMetaDraftSessionId : "";
  const keys = new Set([ownKey]);
  if (!isRealtimeRefreshInProgress) {
    keys.add(legacyKey);
    Object.keys(localStorage).forEach((key) => { if (key.startsWith(prefix)) keys.add(key); });
  }
  const candidates = [];
  keys.forEach((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw);
      if (!draft || typeof draft !== "object" || Array.isArray(draft) ||
        !["projectName", "pourPart", "pourDate"].some((field) => typeof draft[field] === "string")) return;
      candidates.push({ key, raw, draft, own: key === ownKey,
        priority: key === ownKey ? 0 : key === previousKey ? 1 : key === legacyKey ? 2 : 3 });
    } catch (error) { console.warn("Stored meta draft could not be read", error); }
  });
  return candidates.sort((a, b) => a.priority - b.priority ||
    (Date.parse(b.draft.updatedAt) || 0) - (Date.parse(a.draft.updatedAt) || 0));
}

function saveMetaDraft() {
  if (!state.shareCode) return false;
  if (!isMetaDirty(state, lastSyncedMeta)) {
    clearMetaDraftIfMatches(state.shareCode, state);
    return false;
  }
  try {
    const key = getOwnMetaDraftKey(state.shareCode);
    if (!canEditPourDate()) {
      const previous = localStorage.getItem(key);
      let draft;
      try { draft = previous && JSON.parse(previous); } catch { /* 기존 입력이 손상된 경우 새 입력을 보관합니다. */ }
      if (draftRequiresDateEdit(draft)) {
        // 일반 모드의 입력을 저장해도 관리자가 남긴 타설일 초안은 보관합니다.
        localStorage.setItem(`${key}:date:${draft.updatedAt}:${draft.pourDate}`, previous);
      }
    }
    localStorage.setItem(key, JSON.stringify({
      projectName: state.projectName, pourPart: state.pourPart, pourDate: state.pourDate,
      baseUpdatedAt: lastSyncedMeta.updatedAt || "", updatedAt: new Date().toISOString(),
    }));
    metaDraftSaveWarningShown = false;
    return true;
  } catch (error) {
    console.warn("Meta draft save failed", error);
    if (!metaDraftSaveWarningShown) {
      metaDraftSaveWarningShown = true;
      showToast("입력 임시 저장에 실패했습니다. 이 화면을 닫지 말고 저장을 다시 시도해 주세요.");
    }
    return false;
  }
}

function draftRequiresDateEdit(draft) {
  return Boolean(draft?.pourDate && draft.pourDate !== lastSyncedMeta.pourDate);
}

function preserveLocalMetaBeforeBoardChange() {
  if (dbClient || !state.shareCode) return true;
  pullMetaFromInputs();
  if (!isMetaDirty(state, lastSyncedMeta)) return true;
  try {
    const raw = localStorage.getItem(getOwnMetaDraftKey(state.shareCode));
    if (raw && metaDraftMatchesMeta(JSON.parse(raw), state)) return true;
  } catch {
    // 읽지 못한 임시 저장은 곧바로 쓰기를 다시 시도합니다.
  }
  if (saveMetaDraft()) return true;
  showToast("변경 내용을 저장하지 못해 현재 대지를 유지했습니다. 저장 공간을 확인한 뒤 다시 시도해 주세요.");
  return false;
}

function applyMetaDraft(remoteUpdatedAt) {
  try {
    const seen = new Set();
    const candidates = getMetaDraftCandidates(state.shareCode).filter(({ draft }) => {
      if (metaDraftMatchesMeta(draft, state)) return false;
      if (!canEditPourDate() && draftRequiresDateEdit(draft)) return false;
      const value = JSON.stringify([normalizeProjectName(draft.projectName), normalizePourPartValue(draft.pourPart), draft.pourDate || ""]);
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    });
    for (const [index, candidate] of candidates.entries()) {
      const { key, raw, draft, own } = candidate;
      const sameRevision = Object.prototype.hasOwnProperty.call(draft, "baseUpdatedAt")
        ? String(draft.baseUpdatedAt || "") === String(remoteUpdatedAt || "")
        : !remoteUpdatedAt || Date.parse(draft.updatedAt || "") > Date.parse(remoteUpdatedAt);
      const recoveryKey = JSON.stringify([key, raw, remoteUpdatedAt || ""]);
      if (!own || !sameRevision) {
        // 실시간 재조회는 외부 초안을 자동 적용하거나 복구 팝업을 열지 않습니다.
        if (isRealtimeRefreshInProgress) {
          if (own && !deferredMetaDraftNotices.has(raw)) {
            deferredMetaDraftNotices.add(raw);
            showToast("미저장 입력을 보관했습니다. 대지를 다시 열어 복구 여부를 확인해 주세요.");
          }
          continue;
        }
        if (declinedMetaDraftRecoveries.has(recoveryKey)) continue;
        const source = own ? "이 창의 미저장 입력" : "다른 창·이전 작업의 미저장 입력";
        if (!window.confirm(`${source}을 복구할까요? (${index + 1}/${candidates.length})\n\n` +
          `현장명: ${normalizeProjectName(draft.projectName)}\n타설부위: ${normalizePourPartValue(draft.pourPart) || "(미입력)"}\n` +
          `타설일: ${draft.pourDate || "(미입력)"}\n임시 저장: ${draft.updatedAt || "시각 미확인"}\n\n` +
          (sameRevision ? "" : "서버 정보가 바뀌었거나 초안의 기준 버전이 확인되지 않았습니다.\n") +
          "취소해도 초안은 삭제하지 않습니다. 다른 초안이 있으면 이어서 확인합니다.")) {
          declinedMetaDraftRecoveries.add(recoveryKey);
          continue;
        }
      }
      state.projectName = normalizeProjectName(draft.projectName || DEFAULT_PROJECT_NAME);
      state.pourPart = normalizePourPartValue(draft.pourPart);
      state.pourDate = draft.pourDate || state.pourDate || getSeoulTodayDateKey();
      if (!own) saveMetaDraft(); // 선택한 값의 사본만 자신의 새 키에 기록합니다.
      if (candidates.length > 1) showToast("다른 미저장 초안도 보관했습니다. 새로고침하면 다시 확인할 수 있습니다.");
      return true;
    }
    return false;
  } catch (error) {
    console.warn("Meta draft apply failed", error);
    return false;
  }
}

function clearMetaDraft(shareCode = state.shareCode) {
  // 무수정 탭은 다른 탭/레거시 초안뿐 아니라 자신의 다른 미저장 값도 지우지 않습니다.
  if (shareCode && state.shareCode === shareCode) clearMetaDraftIfMatches(shareCode, lastSyncedMeta);
}

function clearMetaDraftIfMatches(shareCode, meta) {
  if (!shareCode) return;
  try {
    const key = getOwnMetaDraftKey(shareCode);
    const saved = localStorage.getItem(key);
    if (saved && metaDraftMatchesMeta(JSON.parse(saved), meta)) localStorage.removeItem(key);
  } catch (error) { console.warn("Meta draft cleanup failed", error); }
}

function rebaseMetaDraftRevision(shareCode, previousUpdatedAt, nextUpdatedAt) {
  if (!shareCode || !nextUpdatedAt || String(previousUpdatedAt || "") === String(nextUpdatedAt)) return;
  try {
    const key = getOwnMetaDraftKey(shareCode);
    const saved = localStorage.getItem(key);
    if (!saved) return;
    const draft = JSON.parse(saved);
    if (String(draft.baseUpdatedAt || "") !== String(previousUpdatedAt || "")) return;
    draft.baseUpdatedAt = nextUpdatedAt;
    localStorage.setItem(key, JSON.stringify(draft));
  } catch (error) { console.warn("Meta draft revision rebase failed", error); }
}

async function saveEntry(day, photoType = activePhotoType, patch = null) {
  if (!state.shareCode || (dbClient && !state.boardId)) {
    showToast("새 대지를 먼저 만들어 주세요.");
    return false;
  }

  const saved = await persistEntry(day, photoType, patch);
  if (!saved) return false;

  await syncCurrentBoardIntoList();
  renderAll();
  return true;
}

async function persistEntry(day, photoType = activePhotoType, patch = null) {
  if (showCloudReadBlock()) return false;
  if (normalizePhotoType(photoType) !== PHOTO_TYPES.CURING || !isSupportedPhotoSlot(day)) return false;
  if (patch?.uploadContext) assertPhotoUploadContext(patch.uploadContext);
  const normalizedType = normalizePhotoType(photoType);
  const slotLabel = getPhotoSlotLabel(day, normalizedType);

  if (dbClient && state.boardId) {
    const entry = getEntry(day);
    const atomicResult = await persistEntryAtomically(day, normalizedType, entry, patch);
    if (atomicResult.supported) {
      if (patch) {
        patch.usedAtomic = true;
        patch.replacedPhotoPath = atomicResult.oldPhotoPath || "";
        patch.keepNewPathOnFailure = atomicResult.cleanupSafe === false;
      }
      if (!atomicResult.saved) {
        showToast(
          atomicResult.backendUpgradeRequired
            ? "서버 업데이트가 필요합니다. 관리자에게 데이터베이스 업데이트를 요청해 주세요."
            : `${slotLabel} 저장에 실패했습니다.`,
        );
      }
      return atomicResult.saved;
    }
    return false;
  }

  return withCurrentLocalBoardLock(async (context) => {
    const previousEntry = state.entries[day];
    const entry = { ...previousEntry, dayNo: day, photos: { ...previousEntry?.photos } };
    if (patch?.photo) setTypedPhoto(entry, normalizedType, patch.photo);
    if (typeof patch?.rainHold === "boolean") entry.rainHold = patch.rainHold;
    const entries = { ...state.entries, [day]: entry };
    const saved = await commitLocalBoard(context, { entries });
    if (saved) context.board.entries[day] = entry;
    return saved;
  });
}

async function persistEntryAtomically(day, photoType, entry, patch = null) {
  if (!dbClient || !state.boardId) {
    return { supported: false, saved: false };
  }
  if (atomicPhotoRpcAvailable === false) {
    return { supported: true, saved: false, backendUpgradeRequired: true, cleanupSafe: true };
  }

  const requestedBoardId = state.boardId;
  const photo = patch?.photo || getTypedPhoto(entry, photoType);
  const rainHold = typeof patch?.rainHold === "boolean" ? patch.rainHold : isRainHoldEntry(entry);
  let data = null;
  let error = null;
  try {
    ({ data, error } = await dbClient.rpc("save_photo_entry_atomic", {
      p_board_id: requestedBoardId,
      p_day_no: Number(day),
      p_photo_type: photoType,
      p_photo_url: photo.photoUrl || null,
      p_photo_path: photo.photoPath || null,
      p_size_bytes: Number(photo.sizeBytes || 0),
      p_captured_at: photo.capturedAt || null,
      p_captured_at_source: photo.capturedAtSource || null,
      p_rain_hold: rainHold,
      p_mutate_photo: Boolean(patch?.photo),
    }));
  } catch (requestError) {
    error = requestError;
  }

  if (error) {
    if (isMissingBackendFeature(error, "save_photo_entry_atomic")) {
      atomicPhotoRpcAvailable = false;
      console.warn("Atomic photo save RPC is unavailable; cloud writes are paused until the server is updated.");
      return { supported: true, saved: false, backendUpgradeRequired: true, cleanupSafe: true };
    }

    atomicPhotoRpcAvailable = true;
    console.error(error);
    if (isExplicitWriteDenied(error)) {
      return { supported: true, saved: false, oldPhotoPath: "", cleanupSafe: true };
    }
    const verification = await verifyCloudEntryWrite(day, requestedBoardId, photoType, patch);
    return {
      supported: true,
      saved: verification.confirmed,
      oldPhotoPath: "",
      cleanupSafe: verification.cleanupSafe,
    };
  }

  atomicPhotoRpcAvailable = true;
  const result = Array.isArray(data) ? data[0] : data;
  const row = result?.entry;
  if (!isCloudEntryForRequest(row, requestedBoardId, day) || !cloudEntryMatchesPatch(row, photoType, patch)) {
    const verification = await verifyCloudEntryWrite(day, requestedBoardId, photoType, patch);
    return { supported: true, saved: verification.confirmed, oldPhotoPath: "", cleanupSafe: verification.cleanupSafe };
  }
  if (state.boardId === requestedBoardId) {
    state.entries[Number(row.day_no || day)] = cloudRowToEntry(row);
  }
  return {
    supported: true,
    saved: true,
    oldPhotoPath: result?.old_photo_path || "",
    cleanupSafe: true,
  };
}

function isCloudEntryForRequest(row, boardId, day) {
  return Boolean(row && row.id && row.board_id === boardId && Number(row.day_no) === Number(day));
}

function cloudEntryMatchesPatch(row, photoType, patch) {
  if (!patch) return true;
  const entry = cloudRowToEntry(row);
  const photo = getTypedPhoto(entry, photoType);
  return (!patch.photo || (
    String(photo.photoPath || "") === String(patch.photo.photoPath || "") &&
    String(photo.photoUrl || "") === String(patch.photo.photoUrl || "")
  )) && (typeof patch.rainHold !== "boolean" || isRainHoldEntry(entry) === patch.rainHold);
}

async function verifyCloudEntryWrite(day, boardId, photoType, patch) {
  if (!dbClient || !boardId || !patch) return { confirmed: false, cleanupSafe: false };
  try {
    const { data: row, error } = await dbClient
      .from("photo_entries")
      .select("*")
      .eq("board_id", boardId)
      .eq("day_no", day)
      .maybeSingle();
    if (error) throw error;
    if (!row) {
      // 행 부재만으로는 삭제 완료와 조회 권한으로 숨겨진 행을 구분할 수 없습니다.
      return { confirmed: false, cleanupSafe: false };
    }
    if (!isCloudEntryForRequest(row, boardId, day)) throw new Error("Photo save readback identity does not match the request.");

    const savedEntry = cloudRowToEntry(row);
    const actualPhoto = getTypedPhoto(savedEntry, photoType);
    const photoMatches = !patch.photo || (
      String(actualPhoto.photoPath || "") === String(patch.photo.photoPath || "") &&
      String(actualPhoto.photoUrl || "") === String(patch.photo.photoUrl || "")
    );
    const rainMatches = typeof patch.rainHold !== "boolean" || isRainHoldEntry(savedEntry) === patch.rainHold;
    const confirmed = photoMatches && rainMatches;
    if (confirmed && state.boardId === boardId) {
      state.entries[Number(row.day_no || day)] = savedEntry;
    }
    const replacementReferenced = Boolean(patch.photo && (
      (patch.photo.photoPath && actualPhoto.photoPath === patch.photo.photoPath) ||
      (patch.photo.photoUrl && actualPhoto.photoUrl === patch.photo.photoUrl)
    ));
    return { confirmed, cleanupSafe: confirmed || !replacementReferenced };
  } catch (error) {
    console.warn("Photo save result could not be verified", error);
    return { confirmed: false, cleanupSafe: false };
  }
}

function isMissingBackendFeature(error, featureName = "") {
  const code = String(error?.code || "");
  const message = `${error?.message || ""} ${error?.details || ""} ${error?.hint || ""}`;
  return (
    code === "PGRST202" ||
    code === "PGRST204" ||
    code === "42883" ||
    (featureName && message.includes(featureName) && /not find|does not exist|schema cache/i.test(message))
  );
}

function isExplicitWriteDenied(error) {
  return String(error?.code || "") === "42501" || [401, 403].includes(Number(error?.status || error?.statusCode));
}

function isLocalBoardUnchanged(shareCode = state.shareCode, expectedRaw) {
  if (!shareCode) return false;
  const currentRaw = localStorage.getItem(LOCAL_PREFIX + shareCode);
  const baseline = arguments.length > 1 ? expectedRaw : localBoardBaseValues.get(shareCode);
  return baseline === undefined ? currentRaw === null : currentRaw === baseline;
}

function openLocalBoardRevisionStore() {
  if (!localBoardRevisionConnection) {
    localBoardRevisionConnection = new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(LOCAL_BOARD_REVISIONS_DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(LOCAL_BOARD_REVISIONS_STORE);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {
          database.close();
          localBoardRevisionConnection = null;
        };
        database.onclose = () => { localBoardRevisionConnection = null; };
        resolve(database);
      };
    }).catch((error) => {
      localBoardRevisionConnection = null;
      throw error;
    });
  }
  return localBoardRevisionConnection;
}

async function localBoardRevisionTransaction(mode, operation) {
  const database = await openLocalBoardRevisionStore();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(LOCAL_BOARD_REVISIONS_STORE, mode);
    transaction.onabort = () => reject(transaction.error || new Error("Local board revision transaction aborted."));
    const request = operation(transaction.objectStore(LOCAL_BOARD_REVISIONS_STORE));
    transaction.oncomplete = () => resolve(request.result);
  });
}

function readLocalBoardRevision(shareCode) {
  return localBoardRevisionTransaction("readonly", (store) => store.get(shareCode));
}

function writeLocalBoardRevision(shareCode, revision) {
  return localBoardRevisionTransaction("readwrite", (store) =>
    revision === undefined ? store.delete(shareCode) : store.put(revision, shareCode));
}

function matchesLocalBoardRevision(raw, revision) {
  if (revision === undefined) return true;
  if (revision === null || !raw) return false;
  return JSON.parse(raw)._localRevision === revision;
}

async function getLocalBoardRecoveryBaseline(raw) {
  if (raw === null || !globalThis.crypto?.subtle) return { raw };
  const bytes = new TextEncoder().encode(raw);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return { digest: Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("") };
}

function isPendingLocalBoardWrite(revision) {
  return revision?.kind === "pending-board-write";
}

function replaceLocalBoardRaw(shareCode, raw) {
  const key = LOCAL_PREFIX + shareCode;
  if (raw !== null) {
    localStorage.setItem(key, raw);
    return;
  }
  localStorage.removeItem(key);
  saveHiddenBoardCode(shareCode);
  clearLocalBoardDeletePreferences(shareCode);
}

async function finishLocalBoardWrite(shareCode, revision) {
  try {
    await writeLocalBoardRevision(shareCode, revision);
  } catch (error) {
    // 원문은 이미 반영됐습니다. 다음 열기에서 원문을 대조해 남은 기록을 정리할 수 있습니다.
    console.warn("Local board journal is still pending", error);
  }
}

async function resolvePendingLocalBoardWrite(shareCode, revision, { replay = true } = {}) {
  if (!isPendingLocalBoardWrite(revision)) return revision;
  const { baseline, nextRaw, nextRevision } = revision;
  const validBaseline = baseline && (typeof baseline.digest === "string" ||
    typeof baseline.raw === "string" || baseline.raw === null);
  const validTarget = nextRaw === null ? nextRevision === null :
    typeof nextRaw === "string" && typeof nextRevision === "string" &&
      matchesLocalBoardRevision(nextRaw, nextRevision);
  if (!validBaseline || !validTarget) return revision;

  const currentRaw = localStorage.getItem(LOCAL_PREFIX + shareCode);
  const alreadyApplied = currentRaw === nextRaw;
  if (!alreadyApplied && !replay) return revision;
  if (!alreadyApplied) {
    const matchesBaseline = "raw" in baseline
      ? currentRaw === baseline.raw
      : (await getLocalBoardRecoveryBaseline(currentRaw)).digest === baseline.digest;
    if (!matchesBaseline || !isLocalBoardUnchanged(shareCode, currentRaw)) return revision;
  }
  if (!alreadyApplied || nextRaw === null) replaceLocalBoardRaw(shareCode, nextRaw);
  await finishLocalBoardWrite(shareCode, nextRevision);
  return nextRevision;
}

async function recoverLocalBoardWritesAtStartup() {
  try {
    const database = await openLocalBoardRevisionStore();
    const pendingCodes = await new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_BOARD_REVISIONS_STORE, "readonly");
      const request = transaction.objectStore(LOCAL_BOARD_REVISIONS_STORE).openCursor();
      const codes = [];
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        if (isPendingLocalBoardWrite(cursor.value)) codes.push(cursor.key);
        cursor.continue();
      };
      transaction.onabort = () => reject(transaction.error);
      transaction.oncomplete = () => resolve(codes);
    });
    for (const shareCode of pendingCodes) await recoverLocalBoardOnOpen(shareCode);
  } catch (error) {
    console.warn("Interrupted local board writes could not be checked", error);
  }
}

async function recoverLocalBoardOnOpen(shareCode) {
  try {
    if (!shareCode) return;
    const marker = await readLocalBoardRevision(shareCode);
    if (!isPendingLocalBoardWrite(marker)) {
      unresolvedLocalBoardWrites.delete(shareCode);
      return marker;
    }
    unresolvedLocalBoardWrites.add(shareCode);
    return await withLocalBoardWriteLock(async () => {
      const current = await readLocalBoardRevision(shareCode);
      if (!isPendingLocalBoardWrite(current)) {
        unresolvedLocalBoardWrites.delete(shareCode);
        return current;
      }
      const result = await resolvePendingLocalBoardWrite(shareCode, current);
      if (result === current) {
        unresolvedLocalBoardWrites.add(shareCode);
        showToast("이전 저장과 현재 원문이 달라 자동 복원을 보류했습니다. 현재 기록을 보관할 수 있습니다.");
      } else {
        unresolvedLocalBoardWrites.delete(shareCode);
      }
      return result;
    });
  } catch (error) {
    // 저장을 확인할 수 없는 브라우저에서도 기존 원문 조회와 내보내기는 허용합니다.
    console.warn("Local board recovery could not be checked", error);
  }
}

async function advanceLocalBoardRevision(shareCode, previous, currentRaw, nextRevision, nextRaw, canWrite) {
  // 바꾸기 전 원문과 다음 원문을 기록해 창이 닫혀도 같은 변경만 이어갈 수 있습니다.
  const journal = { kind: "pending-board-write", baseline: await getLocalBoardRecoveryBaseline(currentRaw), nextRevision, nextRaw };
  if (!canWrite()) return false;
  await writeLocalBoardRevision(shareCode, journal);
  let applied = false;
  try {
    if (!canWrite()) return false;
    replaceLocalBoardRaw(shareCode, nextRaw);
    applied = true;
  } finally {
    if (!applied) {
      try {
        await writeLocalBoardRevision(shareCode, previous);
      } catch (cause) {
        throw Object.assign(new Error("Local board rollback could not be confirmed.", { cause }), {
          name: "LocalBoardRecoveryPending",
        });
      }
    }
  }
  await finishLocalBoardWrite(shareCode, nextRevision);
  return true;
}

async function withLocalBoardWriteLock(write) {
  try {
    const locks = globalThis.navigator?.locks;
    if (typeof locks?.request !== "function") {
      showToast("이 브라우저에서는 안전한 로컬 저장을 지원하지 않습니다. 기존 기록의 조회와 보관은 가능합니다.");
      return false;
    }
    // 원문과 삭제 표식을 함께 보호하도록 로컬 대지의 모든 쓰기가 동일한 잠금을 사용합니다.
    return await locks.request(LOCAL_BOARD_WRITE_LOCK, { mode: "exclusive" }, write);
  } catch (error) {
    console.warn("Local board write coordination failed", error);
    showToast("브라우저에서 최신 저장 상태를 확인하지 못했습니다. 기존 기록을 확인한 뒤 다시 시도해 주세요.");
    return false;
  }
}

async function withCurrentLocalBoardLock(write) {
  const board = state;
  const shareCode = board.shareCode;
  if (!shareCode || dbClient) return false;
  const canWrite = (raw) => {
    if (state !== board || state.shareCode !== shareCode || dbClient) {
      showToast("선택한 대지가 바뀌어 이전 대지의 저장을 중단했습니다.");
      return false;
    }
    if (loadHiddenBoardCodes().has(shareCode) || !isLocalBoardUnchanged(shareCode, raw)) {
      showToast("다른 창에서 이 대지를 변경했거나 삭제했습니다. 대지를 다시 열어 최신 기록을 확인한 뒤 저장해 주세요.");
      return false;
    }
    return true;
  };
  const saved = await withLocalBoardWriteLock(async () => {
    const marker = await readLocalBoardRevision(shareCode);
    const revision = await resolvePendingLocalBoardWrite(shareCode, marker, { replay: false });
    const raw = localBoardBaseValues.get(shareCode) ?? null;
    if (!canWrite(raw)) return false;
    if (!matchesLocalBoardRevision(raw, revision)) {
      showToast("다른 창의 최신 저장을 확인하지 못했습니다. 대지를 다시 열어 확인한 뒤 저장해 주세요.");
      return false;
    }
    return write({ board, shareCode, raw, revision, canWrite: () => canWrite(raw) });
  });
  if (saved) renderStorageMeter();
  return saved;
}

function saveLocalBoard(changes = null) {
  return withCurrentLocalBoardLock((context) => commitLocalBoard(context, changes));
}

async function commitLocalBoard(context, changes) {
  const { board, shareCode, raw, revision, canWrite } = context;
  try {
    const previousRecord = raw ? JSON.parse(raw) : {};
    const updatedAt = new Date().toISOString();
    const currentFields = {
      projectName: board.projectName,
      pourPart: board.pourPart,
      pourDate: board.pourDate,
      entries: board.entries,
      settings: board.settings,
    };
    // 사진이나 설정의 변경은 아직 확정하지 않은 입력값까지 저장하지 않습니다.
    const nextRecord = changes
      ? { ...currentFields, ...previousRecord, ...changes }
      : { ...previousRecord, ...currentFields };
    nextRecord.createdAt = previousRecord.createdAt || board.createdAt || updatedAt;
    nextRecord.updatedAt = updatedAt;
    nextRecord.pourDate ||= lastSyncedMeta.pourDate || getSeoulTodayDateKey();
    nextRecord.entries = normalizeEntries(nextRecord.entries || {});
    nextRecord.settings = normalizeBoardSettings(nextRecord.settings);
    nextRecord._localRevision = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const nextRaw = JSON.stringify(nextRecord);
    const written = await advanceLocalBoardRevision(shareCode, revision, raw, nextRecord._localRevision, nextRaw, canWrite);
    if (!written) return false;
    localBoardBaseValues.set(shareCode, nextRaw);
    board.updatedAt = updatedAt;
    const syncedMeta = {
      projectName: normalizeProjectName(nextRecord.projectName),
      pourPart: normalizePourPartValue(nextRecord.pourPart),
      pourDate: nextRecord.pourDate || "",
      updatedAt,
    };
    if (state === board) lastSyncedMeta = syncedMeta;
    clearMetaDraftIfMatches(shareCode, syncedMeta);
    return true;
  } catch (error) {
    console.error(error);
    showToast(error?.name === "LocalBoardRecoveryPending"
      ? "저장 결과를 확정하지 못했습니다. 해당 대지를 다시 열어 상태를 확인해 주세요."
      : "브라우저에 안전하게 저장하지 못했습니다. 저장공간과 브라우저 설정을 확인해 주세요.");
    return false;
  }
}

async function handlePhotoUpload(photoType, day, file) {
  if (showCurrentBoardActionBlock()) return false;
  const normalizedType = normalizePhotoType(photoType);
  if (normalizedType !== PHOTO_TYPES.CURING || !isSupportedPhotoSlot(day)) return false;
  const typeConfig = getPhotoTypeConfig(normalizedType);
  const slotLabel = getPhotoSlotLabel(day, normalizedType);
  if (!state.shareCode || (dbClient && !state.boardId)) {
    showToast("새 대지를 먼저 만들어 주세요.");
    return false;
  }

  if (!isImageFile(file)) {
    showToast("이미지 파일만 등록할 수 있습니다.");
    return false;
  }
  if (activePhotoMutationCount > 0) {
    showToast("현재 사진 작업이 끝난 뒤 다시 첨부해 주세요.");
    return false;
  }

  beginPhotoMutation();
  let image = null;
  let committed = false;
  let photoPatch = null;
  try {
    const replacement = describePhotoPlacementChange(state.entries[day], normalizedType);
    if (replacement) {
      const context = { client: dbClient, boardId: state.boardId, shareCode: state.shareCode };
      if (!await confirmPhotoPlacement(normalizedType, [{ day, file, replacement }])) return false;
      assertPhotoUploadContext(context);
    }
    showToast(`${slotLabel} ${typeConfig.label} 사진을 압축하는 중입니다.`);
    image = await preparePhotoEntry(normalizedType, day, file);
    assertPhotoUploadContext(image.uploadContext);
    const entry = getEntry(day);
    const patch = photoPatch = {
      uploadContext: image.uploadContext,
      photo: image.nextPhoto,
      rainHold: normalizedType === PHOTO_TYPES.CURING ? false : isRainHoldEntry(entry),
    };
    const saved = await saveEntry(day, normalizedType, patch);
    if (!saved) {
      if (!patch.keepNewPathOnFailure) await cleanupNewPhotoPath(image.newPath);
      return false;
    }
    committed = true;
    await cleanupOldPhotoPath(
      patch.usedAtomic ? patch.replacedPhotoPath : image.oldPath,
      image.newPath,
    );
    return true;
  } catch (error) {
    console.error(error);
    if (image?.newPath && !committed && !photoPatch?.keepNewPathOnFailure) {
      await cleanupNewPhotoPath(image.newPath);
    }
    showToast("사진 등록에 실패했습니다. 다른 사진이나 JPG 사진으로 다시 시도해 주세요.");
    return false;
  } finally {
    await endPhotoMutation();
  }
}

async function handlePhotoSelection(photoType, startDay, files) {
  const normalizedType = normalizePhotoType(photoType);
  if (normalizedType !== PHOTO_TYPES.CURING || !isSupportedPhotoSlot(startDay)) return;
  const typeConfig = getPhotoTypeConfig(normalizedType);
  if (files.length <= 1) {
    await handlePhotoUpload(normalizedType, startDay, files[0]);
    return;
  }
  if (showCurrentBoardActionBlock()) return;

  if (!state.shareCode || (dbClient && !state.boardId)) {
    showToast("새 대지를 먼저 만들어 주세요.");
    return;
  }
  if (activePhotoMutationCount > 0) {
    showToast("현재 사진 작업이 끝난 뒤 다시 첨부해 주세요.");
    return;
  }

  const imageFiles = files.filter(isImageFile);
  if (!imageFiles.length) {
    showToast("이미지 파일만 등록할 수 있습니다.");
    return;
  }

  const targetDays = days(normalizedType).filter((day) => day >= startDay && (!dbClient || day <= CLOUD_MAX_DAY_SLOT_COUNT));
  if (!targetDays.length) return;

  const placements = targetDays.slice(0, imageFiles.length).map((day, index) => ({
    day,
    file: imageFiles[index],
    replacement: describePhotoPlacementChange(state.entries[day], normalizedType),
  }));
  const overflowCount = imageFiles.length - placements.length;
  const overflowText = getOverflowPhotoText(overflowCount, normalizedType);
  const invalidCount = files.length - imageFiles.length;
  const invalidText = invalidCount > 0 ? ` 이미지가 아닌 파일 ${invalidCount}개는 제외했습니다.` : "";
  const excluded = [
    overflowCount > 0 ? `등록할 일차가 부족한 사진 ${overflowCount}장` : "",
    invalidCount > 0 ? `이미지가 아닌 파일 ${invalidCount}개` : "",
  ].filter(Boolean);
  const uploadContext = { client: dbClient, boardId: state.boardId, shareCode: state.shareCode };

  let completed = 0;
  let failed = 0;
  const failedSlots = [];
  const startLabel = getPhotoSlotLabel(placements[0].day, normalizedType);
  beginPhotoMutation();
  try {
    const excludedText = excluded.length ? `${excluded.join(", ")}는 배정하지 않습니다.` : "";
    if (!await confirmPhotoPlacement(normalizedType, placements, excludedText)) return;
    assertPhotoUploadContext(uploadContext);
    showToast(`${startLabel}부터 ${typeConfig.label} 사진 ${placements.length}장을 등록하는 중입니다.`);
    for (const { day, file } of placements) {
      let image = null;
      let committed = false;
      let photoPatch = null;

      try {
        assertPhotoUploadContext(uploadContext);
        image = await preparePhotoEntry(normalizedType, day, file);
        assertPhotoUploadContext(image.uploadContext);
        const entry = getEntry(day);
        const patch = photoPatch = {
          uploadContext: image.uploadContext,
          photo: image.nextPhoto,
          rainHold: normalizedType === PHOTO_TYPES.CURING ? false : isRainHoldEntry(entry),
        };
        const saved = await persistEntry(day, normalizedType, patch);
        if (!saved) {
          throw new Error(`${getPhotoSlotLabel(day, normalizedType)} 저장 실패`);
        }
        committed = true;
        await cleanupOldPhotoPath(
          patch.usedAtomic ? patch.replacedPhotoPath : image.oldPath,
          image.newPath,
        );
        completed += 1;
      } catch (error) {
        console.error(error);
        if (image?.newPath && !committed && !photoPatch?.keepNewPathOnFailure) {
          await cleanupNewPhotoPath(image.newPath);
        }
        failed += 1;
        failedSlots.push(getPhotoSlotLabel(day, normalizedType));
      }
    }

    await syncCurrentBoardIntoList();
    renderAll();

    const failedText = failed > 0 ? ` ${failedSlots.join(", ")} 등록 실패. 뒤 사진의 일차는 변경하지 않았습니다.` : "";
    const doneText = completed > 0
      ? `${typeConfig.label} 사진 ${completed}장을 등록했습니다.`
      : `${typeConfig.label} 사진을 등록하지 못했습니다.`;
    showToast(`${doneText}${overflowText}${invalidText}${failedText}`);
  } catch (error) {
    console.error(error);
    await loadBoardList();
    renderAll();
    showToast(`${completed}장 등록 후 중단됐습니다. 실패한 사진은 다시 시도해 주세요.`);
  } finally {
    await endPhotoMutation();
  }
}

function describePhotoPlacementChange(entry, photoType) {
  return [
    hasEntryPhoto(entry, photoType) ? "기존 사진 교체" : "",
    isRainHoldEntry(entry) ? "우천대기 해제" : "",
  ].filter(Boolean).join(" · ");
}

function confirmPhotoPlacement(photoType, placements, excludedText = "") {
  const rows = placements.map(({ day, file, replacement }) => {
    const slot = getPhotoSlotLabel(day, photoType);
    const dayLabel = slot === `${day}일차` ? slot : `${day}일차 · ${slot}`;
    const date = getDateKeyForPourDay(state.pourDate, day) || "날짜 확인 필요";
    return {
      label: [dayLabel, date, replacement].filter(Boolean).join(" · "),
      text: file.name || "선택한 사진",
    };
  });
  const boardLabel = `${state.projectName} · ${getPourPartInlineText(state.pourPart)}`;
  const message = [boardLabel, excludedText].filter(Boolean).join("\n");
  return confirmDangerousAction({
    title: "사진 배정 확인",
    message,
    rows,
    confirmLabel: `${placements.length}장 등록`,
    dangerous: placements.some(({ replacement }) => Boolean(replacement)),
  });
}

function assertPhotoUploadContext(context) {
  if (!context || dbClient !== context.client || state.boardId !== context.boardId || state.shareCode !== context.shareCode) {
    throw new Error("Photo board changed while preparing the upload.");
  }
}

function isExistingStorageObjectError(error) {
  return Number(error?.statusCode ?? error?.status) === 409 ||
    ["Duplicate", "ResourceAlreadyExists", "KeyAlreadyExists"].includes(String(error?.code || error?.error || ""));
}

async function preparePhotoEntry(photoType, day, file) {
  const readBlock = getCurrentCloudReadBlockReason();
  if (readBlock) throw new Error(readBlock);
  const normalizedType = normalizePhotoType(photoType);
  const uploadContext = {
    client: dbClient,
    boardId: state.boardId,
    shareCode: state.shareCode,
  };
  const image = await resizeImage(file);
  assertPhotoUploadContext(uploadContext);
  const entry = getEntry(day);
  const previousPhoto = getTypedPhoto(entry, normalizedType);
  const oldPath = previousPhoto.photoPath;
  const uploadedAt = new Date().toISOString();
  let newPath = "";
  const nextPhoto = {
    photoUrl: image.dataUrl,
    photoPath: "",
    uploadedAt,
    verifiedAt: dbClient ? "" : uploadedAt,
    verifiedAtSource: dbClient ? "" : "device",
    capturedAt: "",
    capturedAtSource: "",
    sizeBytes: image.blob.size,
  };

  if (uploadContext.client && uploadContext.boardId) {
    if (state.boardId !== uploadContext.boardId || state.shareCode !== uploadContext.shareCode) {
      throw new Error("Photo board changed while preparing the upload.");
    }
    const objectId = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const path = `${uploadContext.shareCode}/${normalizedType}/day-${day}-${objectId}.jpg`;
    let uploadError = null;
    try {
      ({ error: uploadError } = await uploadContext.client.storage
        .from(config.bucket)
        .upload(path, image.blob, {
          contentType: "image/jpeg",
          cacheControl: PHOTO_CACHE_CONTROL_SECONDS,
          upsert: false,
        }));
    } catch (requestError) {
      uploadError = requestError;
    }

    if (uploadError) {
      // upsert:false 충돌은 이 시도에서 만든 파일이 아닙니다. 기존 원본은 지우지 않습니다.
      if (!isExistingStorageObjectError(uploadError)) await cleanupNewPhotoPath(path, uploadContext.client);
      throw uploadError;
    }
    newPath = path;
    try {
      assertPhotoUploadContext(uploadContext);
      const { data } = uploadContext.client.storage.from(config.bucket).getPublicUrl(path);
      if (!data?.publicUrl) throw new Error("Uploaded photo URL is unavailable.");
      Object.assign(nextPhoto, {
        photoUrl: data.publicUrl,
        photoPath: path,
      });
    } catch (error) {
      await cleanupNewPhotoPath(path, uploadContext.client);
      throw error;
    }
  }

  return {
    ...image,
    uploadContext,
    oldPath,
    newPath,
    previousPhoto,
    nextPhoto,
  };
}

async function cleanupOldPhotoPath(oldPath, newPath) {
  if (!dbClient || !oldPath || oldPath === newPath) return;
  try {
    const { data, error } = await dbClient.storage.from(config.bucket).remove([oldPath]);
    if (error || !data?.some((item) => item.name === oldPath)) {
      queueStorageCleanupPath(oldPath);
      console.warn("Replaced photo storage cleanup failed", error);
    }
  } catch (error) {
    queueStorageCleanupPath(oldPath);
    console.warn("Replaced photo storage cleanup failed", error);
  }
}

async function cleanupNewPhotoPath(newPath, client = dbClient) {
  if (!client || !newPath) return;
  try {
    const { data, error } = await client.storage.from(config.bucket).remove([newPath]);
    if (error || !data?.some((item) => item.name === newPath)) {
      queueStorageCleanupPath(newPath);
      console.warn("Failed photo upload cleanup failed", error);
    }
  } catch (error) {
    queueStorageCleanupPath(newPath);
    console.warn("Failed photo upload cleanup failed", error);
  }
}

function queueStorageCleanupPath(path) {
  if (!path) return true;
  unsavedStorageCleanupPaths.add(String(path));
  return savePendingStorageCleanupPaths();
}

function savePendingStorageCleanupPaths() {
  if (!unsavedStorageCleanupPaths.size) return true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_CLEANUP_QUEUE_KEY) || "[]");
    if (!Array.isArray(saved)) throw new Error("Invalid storage cleanup queue");
    const paths = new Set([...saved.filter(Boolean).map(String), ...unsavedStorageCleanupPaths]);
    localStorage.setItem(STORAGE_CLEANUP_QUEUE_KEY, JSON.stringify(Array.from(paths)));
    unsavedStorageCleanupPaths.clear();
  } catch (error) {
    // 현재 탭에서는 경로를 보존하고 기존 저장 기록은 덮어쓰지 않습니다.
    console.warn("Could not save storage cleanup paths", error);
  }
  renderStorageCleanupNotice();
  return unsavedStorageCleanupPaths.size === 0;
}

function renderStorageCleanupNotice() {
  if (elements.storageCleanupNotice) elements.storageCleanupNotice.hidden = unsavedStorageCleanupPaths.size === 0;
}

async function flushStorageCleanupQueue() {
  if (!dbClient) return;
  let paths = [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_CLEANUP_QUEUE_KEY) || "[]");
    paths = Array.isArray(saved) ? Array.from(new Set(saved.filter(Boolean).map(String))) : [];
  } catch {
    return;
  }
  if (!paths.length) return;
  const { data, error } = await dbClient.storage.from(config.bucket).remove(paths);
  if (error) throw error;
  const removedPaths = new Set((data || []).map((item) => item.name));
  try {
    const latest = JSON.parse(localStorage.getItem(STORAGE_CLEANUP_QUEUE_KEY) || "[]");
    if (!Array.isArray(latest)) return;
    const remaining = latest.filter((path) => !removedPaths.has(path));
    if (remaining.length) {
      localStorage.setItem(STORAGE_CLEANUP_QUEUE_KEY, JSON.stringify(remaining));
    } else {
      localStorage.removeItem(STORAGE_CLEANUP_QUEUE_KEY);
    }
  } catch {
    // 이미 파일은 정리됐으므로 다음 재시도에서 같은 경로 삭제를 반복해도 안전합니다.
  }
}

async function deletePhoto(photoType, day, { skipConfirm = false } = {}) {
  if (!isAdminMode) {
    showToast("관리자 모드에서만 사진을 삭제할 수 있습니다.");
    return false;
  }
  const normalizedType = normalizePhotoType(photoType);
  const typeConfig = getPhotoTypeConfig(normalizedType);
  const slotLabel = getPhotoSlotLabel(day, normalizedType);
  const entry = getEntry(day);
  const previousPhoto = getTypedPhoto(entry, normalizedType);
  if (!previousPhoto.photoUrl) return true;
  if (!skipConfirm) {
    const ok = window.confirm(`${slotLabel} ${typeConfig.label} 사진을 삭제할까요?`);
    if (!ok) return false;
  }

  endFilePickNow();
  beginPhotoMutation();

  try {
    const patch = {
      photo: {
        photoUrl: "",
        photoPath: "",
        uploadedAt: "",
        verifiedAt: "",
        verifiedAtSource: "",
        capturedAt: "",
        capturedAtSource: "",
        sizeBytes: 0,
      },
      rainHold: isRainHoldEntry(entry),
    };
    const saved = await saveEntry(day, normalizedType, patch);
    if (!saved) {
      showToast(`${slotLabel} ${typeConfig.label} 사진 삭제 저장에 실패했습니다.`);
      return false;
    }

    const removedPath = patch.usedAtomic
      ? patch.replacedPhotoPath
      : previousPhoto.photoPath;
    await cleanupOldPhotoPath(removedPath, "");
    return true;
  } finally {
    await endPhotoMutation();
  }
}

async function toggleRainHold(day) {
  if (!day) return;
  if (!state.shareCode || (dbClient && !state.boardId)) {
    showToast("새 대지를 먼저 만들어 주세요.");
    return;
  }

  const entry = getEntry(day);
  const previousRainHold = isRainHoldEntry(entry);
  if (!previousRainHold && hasEntryPhoto(entry, PHOTO_TYPES.CURING)) {
    showToast("사진이 등록된 일차는 사진 삭제 후 우천대기로 변경해 주세요.");
    return;
  }

  beginPhotoMutation();
  try {
    const saved = await saveEntry(day, PHOTO_TYPES.CURING, { rainHold: !previousRainHold });
    if (!saved) {
      showToast(`${day}일차 우천 설정 저장에 실패했습니다.`);
    }
  } finally {
    await endPhotoMutation();
  }
}

function getEntry(day) {
  if (!state.entries[day]) {
    state.entries[day] = {
      dayNo: day,
      photoUrl: "",
      photoPath: "",
      uploadedAt: "",
      sizeBytes: 0,
      rainHold: false,
      photos: {},
    };
  }
  normalizeEntryShape(state.entries[day]);
  return state.entries[day];
}

function normalizePhotoType(photoType) {
  return Object.values(PHOTO_TYPES).includes(photoType) ? photoType : DEFAULT_PHOTO_TYPE;
}

function getPhotoTypeConfig(photoType = activePhotoType) {
  return PHOTO_TYPE_CONFIG[normalizePhotoType(photoType)] || PHOTO_TYPE_CONFIG[DEFAULT_PHOTO_TYPE];
}

function getPhotoSlotLabel(slot, photoType = activePhotoType, settings = state.settings) {
  const normalizedType = normalizePhotoType(photoType);
  // 기존 대지에 저장된 일차 이름을 유지합니다.
  if (normalizedType === PHOTO_TYPES.CURING) {
    const custom = getDaySlotCustomLabel(slot, settings);
    if (custom) return custom;
  }
  const config = getPhotoTypeConfig(normalizedType);
  return config.slotLabel ? config.slotLabel(slot) : `${slot}일차`;
}

function getPhotoSlotDateLabel(slot, photoType = activePhotoType) {
  const config = getPhotoTypeConfig(photoType);
  return config.slotDateLabel ? config.slotDateLabel(slot) : formatDayDate(slot);
}

function getPhotoSlotCompactLabel(slot, photoType = activePhotoType) {
  const config = getPhotoTypeConfig(photoType);
  return config.slotCompactLabel ? config.slotCompactLabel(slot) : formatCompactDayDate(slot);
}

function getOverflowPhotoText(count, photoType = activePhotoType) {
  if (count <= 0) return "";
  if (normalizePhotoType(photoType) === PHOTO_TYPES.TEMPERATURE) {
    return ` ${count}장은 등록 가능한 측정 칸을 넘어 제외했습니다.`;
  }
  return ` ${count}장은 등록 가능한 일차 칸을 넘어 제외했습니다.`;
}

// ===== 관리자 모드 =====
function loadAdminMode() {
  try {
    return localStorage.getItem(ADMIN_MODE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function setAdminMode(on) {
  isAdminMode = Boolean(on);
  if (!isAdminMode) weatherMismatchFilterActive = false;
  restoreLockedPourDate();
  saveAdminModePreference(isAdminMode);
  applyAdminModeUi();

  renderAll();
  if (isAdminMode) loadWeatherData().catch(() => {});
}

function applyAdminModeUi() {
  renderAdminModeStatus(isAdminMode);
  const dateReadOnly = Boolean(getCurrentCloudBoardDateIssueReason());
  if (elements.projectNameInput) elements.projectNameInput.readOnly = dateReadOnly;
  if (elements.pourPartInput) elements.pourPartInput.readOnly = dateReadOnly;
  const dateEditable = !dateReadOnly && canEditPourDate();
  // 일반 모드는 기존 대지의 타설일만 잠그고, 새 대지 입력 중에는 날짜 선택을 허용합니다.
  if (elements.pourDateInput) elements.pourDateInput.readOnly = !dateEditable;
  if (elements.prevPourDateButton) elements.prevPourDateButton.disabled = !dateEditable;
  if (elements.nextPourDateButton) elements.nextPourDateButton.disabled = !dateEditable;
}

function saveAdminModePreference(enabled) {
  try {
    localStorage.setItem(ADMIN_MODE_STORAGE_KEY, enabled ? "1" : "0");
  } catch { /* Storage restrictions do not prevent changing the current mode. */ }
}

function renderAdminModeStatus(enabled) {
  document.body.classList.toggle("admin-mode", enabled);
  document.getElementById("adminModeStatus").hidden = !enabled;
}

function isNewBoardDraft() {
  return !state.shareCode;
}

function canEditPourDate() {
  return isAdminMode || isNewBoardDraft();
}

function restoreLockedPourDate() {
  if (canEditPourDate() || !isValidDateKey(lastSyncedMeta.pourDate)) return;
  state.pourDate = lastSyncedMeta.pourDate;
  elements.pourDateInput.value = lastSyncedMeta.pourDate;
}

function getWeatherFunctionUrl() {
  if (config.weatherFunctionUrl) return String(config.weatherFunctionUrl);
  if (!config.supabaseUrl) return "";
  return `${String(config.supabaseUrl).replace(/\/$/, "")}/functions/v1/${WEATHER_FUNCTION_NAME}`;
}

async function loadWeatherData({ force = false, recheck = false } = {}) {
  if (!force && (weatherLoadState === "loading" || (weatherLoadState === "loaded" && !recheck))) return;

  const requestSequence = ++weatherLoadSequence;
  weatherRequestController?.abort();
  weatherRequestController = null;
  const functionUrl = getWeatherFunctionUrl();
  if (!functionUrl) {
    weatherLoadState = "error";
    weatherLoadError = "기상 조회 주소가 설정되지 않았습니다.";
    renderWeatherDataIfVisible();
    return;
  }

  const retrying = weatherLoadState === "error";
  weatherRequestStartedAt = Date.now();
  weatherLoadState = "loading";
  if (!isInitializing) {
    if (weatherHasSuccessfulLoad || retrying) renderWeatherDataIfVisible();
    else if (isAdminMode) renderWeatherAuditPanel();
  }

  const controller = new AbortController();
  weatherRequestController = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), WEATHER_REQUEST_TIMEOUT_MS);
  const headers = { Accept: "application/json" };
  if (config.supabaseAnonKey) {
    headers.apikey = config.supabaseAnonKey;
  }

  try {
    const url = new URL(functionUrl);
    url.searchParams.set("stationId", WEATHER_STATION_ID);
    if (force) url.searchParams.set("refresh", String(Date.now()));
    const response = await fetch(url, { headers, signal: controller.signal, cache: recheck ? "no-cache" : "default" });
    if (!response.ok) {
      let detail = "";
      try {
        const errorPayload = await response.json();
        detail = String(errorPayload?.error || "");
      } catch {
        // 응답 본문이 JSON이 아니면 상태 코드만 표시합니다.
      }
      throw new Error(detail || `기상 조회 실패 (${response.status})`);
    }

    const payload = await response.json();
    if (!Array.isArray(payload?.items)) throw new Error("기상 자료 형식을 확인하지 못했습니다.");
    if ([payload.station?.id, payload.stationId, payload.source?.stationId]
      .some((id) => id != null && String(id) !== WEATHER_STATION_ID)) {
      throw new Error("선택한 관측소와 다른 자료를 받았습니다.");
    }
    const items = payload.items;
    const nextMap = new Map();
    items.forEach((item) => {
      const date = String(item?.date || "");
      const rawRain = item?.rainMm;
      const rainMm = Number(item?.rainMm);
      if (!isValidDateKey(date) || !["number", "string"].includes(typeof rawRain)
        || String(rawRain).trim() === "" || !Number.isFinite(rainMm) || rainMm < 0) return;
      if (nextMap.get(date)?.isFinal && item.isFinal !== true) return;
      nextMap.set(date, {
        date,
        rainMm,
        isFinal: item?.isFinal === true,
        fetchedAt: String(item?.fetchedAt || payload?.fetchedAt || ""),
        source: String(item?.source || payload?.source?.name || "기상청"),
      });
    });
    if (items.length && !nextMap.size) throw new Error("유효한 강수 기록을 확인하지 못했습니다.");

    // 재조회가 겹쳐도 가장 나중에 시작한 요청만 화면과 출력 근거를 바꿉니다.
    if (requestSequence !== weatherLoadSequence) return;
    if (payload.persistence?.available === false) {
      const today = getSeoulTodayDateKey();
      for (const [date, record] of weatherDailyByDate) {
        if (date < today && record?.isFinal && !nextMap.get(date)?.isFinal) {
          nextMap.set(date, { ...record, retained: true });
        }
      }
    }
    weatherDailyByDate = nextMap;
    weatherFetchedAt = String(payload?.fetchedAt || "");
    weatherLastCheckedAt = new Date().toISOString();
    weatherHasSuccessfulLoad = true;
    weatherPersistenceAvailable = payload?.persistence?.available === true;
    weatherPersistenceMessage = String(payload?.persistence?.message || "");
    weatherLiveWarning = String(payload?.warning || "");
    weatherLoadError = "";
    weatherLoadState = "loaded";
  } catch (error) {
    if (requestSequence !== weatherLoadSequence) return;
    // 실패한 갱신은 마지막 성공 자료·수집 시각·출처를 지우지 않습니다.
    weatherLoadState = "error";
    weatherLoadError = error?.name === "AbortError"
      ? "기상 조회 시간이 초과됐습니다."
      : error?.message || "기상자료를 확인하지 못했습니다.";
  } finally {
    window.clearTimeout(timeoutId);
    if (requestSequence === weatherLoadSequence) {
      weatherRequestController = null;
      renderWeatherDataIfVisible();
      window.dispatchEvent(new Event("workspace-summer-weather-settled"));
    }
  }
}

function renderWeatherDataIfVisible() {
  if (isInitializing) return;
  if (document.documentElement.dataset.season === "hanjung") {
    window.dispatchEvent(new Event("workspace-summer-weather-change"));
    return;
  }
  if (isAdminMode) renderWeatherAuditPanel();
  if (boardList.some((board) => hasRainHoldEntries(board.entries))) scheduleBoardListRender();
  if (activePhotoType === PHOTO_TYPES.CURING && (isAdminMode || hasRainHoldEntries(state.entries))) {
    renderSummary();
    if (!isFilePickerOpen) renderDayGrid();
    renderPrintArea();
  }
}

function getDayDateKey(day) {
  if (!state.pourDate) return "";
  return getDateKeyForPourDay(state.pourDate, day);
}

function isValidDateKey(value) {
  const text = String(value || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

function getDateKeyForPourDay(pourDate, day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(pourDate || ""));
  const dayNo = Number(day);
  if (!match || !isValidDateKey(pourDate) || !Number.isInteger(dayNo) || dayNo < 1) return "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + dayNo - 1));
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

// Intl.DateTimeFormat 생성은 매우 비쌉니다(로케일 데이터 초기화).
// 이 함수는 목록을 그릴 때 대지·일차마다 호출되므로 포매터와 결과를 모두 캐시합니다.
let seoulDateFormatter = null;
let seoulTodayCache = { at: 0, value: "" };
const SEOUL_TODAY_CACHE_MS = 60 * 1000;

function getSeoulTodayDateKey() {
  const now = Date.now();
  const cacheAge = now - seoulTodayCache.at;
  // 자동 시각 교정 등으로 기기 시각이 뒤로 이동하면 기존 날짜를 재사용하지 않습니다.
  if (seoulTodayCache.value && cacheAge >= 0 && cacheAge < SEOUL_TODAY_CACHE_MS) {
    return seoulTodayCache.value;
  }

  if (!seoulDateFormatter) {
    seoulDateFormatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }

  const parts = seoulDateFormatter.formatToParts(new Date(now));
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const value = `${values.year}-${values.month}-${values.day}`;
  seoulTodayCache = { at: now, value };
  return value;
}

function getWeatherRecord(date) {
  const value = weatherDailyByDate.get(date);
  if (typeof value === "number") {
    return { date, rainMm: value, isFinal: date < getSeoulTodayDateKey(), fetchedAt: "", source: "기상청" };
  }
  return value || null;
}

function isPourDayDue(pourDate, dayNo, today = getSeoulTodayDateKey()) {
  const date = getDateKeyForPourDay(pourDate, dayNo);
  return Boolean(date) && date <= today;
}

function getRainAuditStatus(pourDate, dayNo) {
  return getDailyRainAuditStatus(getDateKeyForPourDay(pourDate, dayNo));
}

function getDailyRainAuditStatus(date, today = getSeoulTodayDateKey()) {
  if (!date) return "no-data";
  if (date > today) return "future";
  const weather = getWeatherRecord(date);
  if (date === today || weather?.isFinal === false) return "pending";
  if (!weather) return "no-data";
  return Number(weather.rainMm) > 0 ? "confirmed" : "mismatch";
}

function renderWeatherProof(day, rainHold) {
  if (!isAdminMode || activePhotoType !== PHOTO_TYPES.CURING) return "";

  const date = getDayDateKey(day);
  let className = "weather-proof admin-only";
  let text = "기상청 확인 중";
  let title = `${WEATHER_STATION_NAME} 일강수량을 확인하는 중입니다.`;

  if (!date) {
    className += " is-unavailable";
    text = "타설일 입력 필요";
    title = "타설일을 입력하면 날짜별 강수량을 확인합니다.";
  } else if (date > getSeoulTodayDateKey()) {
    className += " is-pending";
    text = "관측 예정";
    title = `${date} 관측 이후 강수량을 확인합니다.`;
  } else if (weatherLoadState === "error" && !getWeatherRecord(date)) {
    className += " is-unavailable";
    text = "기상자료 연결 필요";
    title = weatherLoadError || "기상자료를 확인하지 못했습니다.";
  } else if (weatherLoadState === "loaded" || weatherHasSuccessfulLoad) {
    if (!weatherDailyByDate.has(date)) {
      className += " is-unavailable";
      text = "기상자료 없음 · 확인 불가";
      title = `${date} ${WEATHER_STATION_NAME} 자료를 확인할 수 없습니다.`;
    } else {
      const record = getWeatherRecord(date);
      const rainMm = Number(record?.rainMm || 0);
      const rainText = formatRainMm(rainMm);
      const fetchedAt = record?.fetchedAt || (record?.retained ? "" : weatherFetchedAt);
      const fetchedText = fetchedAt ? ` · 수집 ${formatDateTime(fetchedAt)}` : "";
      if (date === getSeoulTodayDateKey() || record?.isFinal === false) {
        className += " is-pending";
        text = `기상청 집계 중 · ${rainText}`;
        title = `${date} ${WEATHER_STATION_NAME} 당일 누적강수량 ${rainText}이며 최종값은 다음 날 확정됩니다.${fetchedText}`;
      } else if (rainMm > 0) {
        className += " is-rain";
        text = `기상청 비 확인 · ${rainText}`;
        title = `${date} ${WEATHER_STATION_NAME} 일강수량 ${rainText}${fetchedText}`;
      } else if (rainHold) {
        className += " is-mismatch";
        text = "기상청 미관측·현장확인 · 0mm";
        title = `${date} ${WEATHER_STATION_NAME} 일강수량은 0mm입니다. 국지성 강수 가능성이 있어 현장 확인이 필요합니다.${fetchedText}`;
      } else {
        className += " is-dry";
        text = "기상청 비 미관측 · 0mm";
        title = `${date} ${WEATHER_STATION_NAME} 일강수량 0mm${fetchedText}`;
      }
      if (weatherLoadState !== "loaded" || weatherLiveWarning || record?.retained) {
        text += " · 이전 자료";
        title += weatherLoadState === "error"
          ? ` · 현재 갱신 실패: ${weatherLoadError || "연결 상태를 확인해 주세요."} 이전에 조회한 자료입니다.`
          : weatherLoadState === "loading"
            ? " · 다시 조회하는 중이며 이전에 조회한 자료입니다."
            : " · 저장된 이전 관측 자료입니다.";
      }
    }
  }

  return `<span class="${className}" title="${escapeAttribute(title)}">${escapeHtml(text)}</span>`;
}

function formatRainMm(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return "0mm";
  return `${Number.isInteger(number) ? number.toFixed(0) : number.toFixed(1)}mm`;
}

function isBoardRainHoldEntry(entry) {
  return isRainHoldEntry(entry) || parseEntryMemo(entry?.memo).rainHold;
}

function hasRainHoldEntries(entries) {
  return Object.values(entries || {}).some(isBoardRainHoldEntry);
}

function getBoardRainAuditRecords(board) {
  return getEntryItems(board?.entries || {})
    .filter(({ entry }) => isBoardRainHoldEntry(entry))
    .map(({ dayNo }) => {
      const date = getDateKeyForPourDay(board?.pourDate, dayNo);
      const weather = date ? getWeatherRecord(date) : null;
      const status = getRainAuditStatus(board?.pourDate, dayNo);
      return {
        board,
        dayNo,
        date,
        weather,
        status,
      };
    });
}

function getRainAuditStats(sourceBoards = boardList) {
  const records = (sourceBoards || []).flatMap(getBoardRainAuditRecords);
  return {
    records,
    registered: records.length,
    confirmed: records.filter((record) => record.status === "confirmed").length,
    mismatch: records.filter((record) => record.status === "mismatch").length,
    noData: records.filter((record) => record.status === "no-data").length,
    pending: records.filter((record) => record.status === "pending" || record.status === "future").length,
  };
}

function handleWeatherAuditClick(event) {
  if (!isAdminMode) return;
  const refreshButton = event.target.closest("[data-weather-refresh]");
  if (refreshButton) {
    if (weatherLoadState !== "loading") loadWeatherData({ force: true }).catch(console.error);
    return;
  }

  const detailButton = event.target.closest("[data-weather-detail]");
  if (detailButton) {
    const detail = detailButton.dataset.weatherDetail;
    weatherAuditDetail = weatherAuditDetail === detail ? "" : detail;
    renderWeatherAuditPanel();
    return;
  }

  const filterButton = event.target.closest("[data-weather-mismatch-filter]");
  if (filterButton) {
    weatherMismatchFilterActive = !weatherMismatchFilterActive;
    renderWeatherAuditPanel();
    renderBoardList();
    return;
  }

  const recordButton = event.target.closest("[data-weather-board-code]");
  if (recordButton) openBoard(recordButton.dataset.weatherBoardCode).catch(console.error);
}

function getWeatherConnectionLabel() {
  if (weatherLoadState === "idle" || weatherLoadState === "loading") {
    return { label: weatherHasSuccessfulLoad ? "갱신 중 · 이전 자료" : "조회 중", tone: "loading" };
  }
  if (weatherLoadState === "error") {
    return { label: weatherHasSuccessfulLoad ? "조회 실패 · 이전 자료" : "조회 실패", tone: "warning" };
  }
  if (weatherLiveWarning) return { label: "저장 자료", tone: "warning" };
  if (!weatherPersistenceAvailable) return { label: "저장 상태 미확인", tone: "warning" };
  return { label: "", tone: "" };
}

function renderWeatherAuditChecks(records, mismatchCount) {
  if (!records.length) return '<p class="weather-audit-empty">확인이 필요한 항목이 없습니다.</p>';
  const noDataCount = records.length - mismatchCount;
  const breakdown = [mismatchCount ? `0mm ${mismatchCount}건` : "", noDataCount ? `일자료 없음 ${noDataCount}건` : ""]
    .filter(Boolean).join(" · ");
  return `
    <div class="weather-audit-detail-header">
      <strong>${breakdown}</strong>
      ${mismatchCount || weatherMismatchFilterActive ? `
        <button class="small-button weather-audit-action" type="button" data-weather-mismatch-filter data-weather-focus="filter" aria-pressed="${weatherMismatchFilterActive}">
          ${weatherMismatchFilterActive ? "전체 목록" : "0mm 대지만 보기"}
        </button>` : ""}
    </div>
    <div class="weather-audit-checks">
      ${records.map((record) => `
        <button class="weather-audit-record" type="button" data-weather-board-code="${escapeAttribute(record.board.shareCode)}"
          data-weather-focus="${escapeAttribute(`${record.board.shareCode}:${record.dayNo}`)}">
          <span>${escapeHtml(record.date || "날짜 미확인")}</span>
          <strong>${escapeHtml(getPourPartInlineText(record.board.pourPart))}</strong>
          <small>${record.dayNo}일차 · ${record.status === "mismatch" ? "0mm · 현장 확인" : "일자료 없음"}</small>
        </button>
      `).join("")}
    </div>
    ${mismatchCount ? '<p class="weather-audit-note">0mm는 관측소 기준입니다. 현장 기록과 함께 확인하세요.</p>' : ""}
  `;
}

function weatherAuditIcon(path) {
  return `<svg class="control-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
}

function renderWeatherAuditPanel() {
  const panel = elements.weatherAuditPanel;
  if (!panel) return;
  if (!isAdminMode) {
    if (weatherAuditMarkup) panel.replaceChildren();
    weatherAuditMarkup = "";
    weatherAuditDetail = "";
    return;
  }

  const stats = getRainAuditStats();
  if (!stats.mismatch) weatherMismatchFilterActive = false;
  const awaitingFirstResult = !weatherHasSuccessfulLoad && (weatherLoadState === "idle" || weatherLoadState === "loading");
  const needsReview = stats.mismatch + (awaitingFirstResult ? 0 : stats.noData);
  const pending = stats.pending + (awaitingFirstResult ? stats.noData : 0);
  const busy = weatherLoadState === "loading";
  const connection = getWeatherConnectionLabel();
  const checkedAt = Date.parse(weatherLastCheckedAt);
  const checkedTime = Number.isFinite(checkedAt) ? getDateTimeFormatter("ko-KR", {
    timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(checkedAt)) : "";
  const issuesOpen = weatherAuditDetail === "checks";
  const sourceOpen = weatherAuditDetail === "source";
  const station = `기상청 · ${WEATHER_STATION_NAME} ${WEATHER_STATION_ID}`;
  const clockIcon = weatherAuditIcon("M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 7v5l3 2");
  const warningIcon = weatherAuditIcon("M12 3 2.5 20h19L12 3ZM12 9v4m0 3h.01");

  const markup = `
    <div class="weather-overview">
      <h3 class="weather-heading" title="${escapeAttribute(station)}">우천 검증</h3>
      <div class="weather-metrics">
        ${stats.registered ? `
          <span class="weather-total" role="group" title="강수 확인" aria-label="우천 등록 ${stats.registered}건 중 강수 확인 ${awaitingFirstResult ? "대기 중" : `${stats.confirmed}건`}">
            ${weatherAuditIcon("M12 3C9 7.5 5.5 10.5 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.5 15 7.5 12 3Z")}
            <strong>${awaitingFirstResult ? "–" : stats.confirmed}<small>/${stats.registered}</small></strong>
            <progress class="weather-progress" max="${stats.registered}" ${awaitingFirstResult ? "" : `value="${stats.confirmed}"`} aria-hidden="true"></progress>
          </span>` : '<span class="weather-no-records">우천 등록 없음</span>'}
        ${pending && (!awaitingFirstResult || pending !== stats.registered) ? `<span class="weather-pending" title="${pending}건 대기" role="img" aria-label="${pending}건 대기">${clockIcon}<strong>${pending}</strong></span>` : ""}
        ${needsReview || issuesOpen ? `
          <button class="small-button weather-review-button" type="button" data-weather-detail="checks" data-weather-focus="checks"
            title="확인 필요 ${needsReview}건" aria-label="확인 필요 ${needsReview}건" aria-expanded="${issuesOpen}" aria-controls="weatherAuditChecks">
            ${warningIcon}<strong>${needsReview}</strong></button>` : ""}
      </div>
      <div class="weather-status" role="status">
        ${connection.label ? `<span class="weather-status-label ${connection.tone}" role="img" aria-label="${escapeAttribute(connection.label)}" title="${escapeAttribute(connection.label)}">${connection.tone === "warning" ? warningIcon : clockIcon}</span>` : ""}
        ${checkedTime ? `<time datetime="${escapeAttribute(weatherLastCheckedAt)}" title="최근 조회 성공 시각 (한국시간)">${escapeHtml(checkedTime)}</time>` : ""}
      </div>
      <div class="weather-actions">
        <button class="small-button weather-audit-action weather-icon-button" type="button" data-weather-detail="source" data-weather-focus="source"
          title="관측 정보" aria-label="관측 정보" aria-expanded="${sourceOpen}" aria-controls="weatherAuditSource">
          ${weatherAuditIcon("M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10h.01")}</button>
        <button class="small-button weather-audit-action weather-icon-button weather-refresh-button" type="button" data-weather-refresh data-weather-focus="refresh"
          title="다시 조회" aria-label="다시 조회" aria-disabled="${busy}">
          ${weatherAuditIcon("M20 10a8 8 0 1 0-2 8m2-13v5h-5")}</button>
      </div>
    </div>
    <div id="weatherAuditChecks" class="weather-audit-detail" ${issuesOpen ? "" : "hidden"}>
      ${issuesOpen ? renderWeatherAuditChecks(stats.records.filter((record) =>
        record.status === "mismatch" || (!awaitingFirstResult && record.status === "no-data")), stats.mismatch) : ""}
    </div>
    <div id="weatherAuditSource" class="weather-audit-detail" ${sourceOpen ? "" : "hidden"}>
      ${sourceOpen ? `
        <dl class="weather-source">
          <div><dt>관측소</dt><dd>${escapeHtml(station)}</dd></div>
          <div><dt>위치</dt><dd>${WEATHER_STATION_ADDRESS}</dd></div>
          <div><dt>전날 일강수량</dt><dd>오전 10시 이후 확인</dd></div>
        </dl>
        ${weatherLoadError || weatherLiveWarning || (!weatherPersistenceAvailable && weatherPersistenceMessage)
          ? `<p class="weather-audit-note">${escapeHtml(weatherLoadError || weatherLiveWarning || weatherPersistenceMessage)}</p>` : ""}
        <a class="weather-source-link" data-weather-focus="station-link" href="https://data.kma.go.kr/tmeta/stn/selectStnDetail.do?pgmNo=82&amp;isSelectStn=Y&amp;stdStnNo=494" target="_blank" rel="noopener noreferrer">기상청 지점 정보 ↗</a>
      ` : ""}
    </div>
  `;
  if (markup === weatherAuditMarkup) return;
  const focused = panel.contains(document.activeElement) ? document.activeElement : null;
  const scrollTop = panel.querySelector(".weather-audit-checks")?.scrollTop || 0;
  const template = document.createElement("template");
  template.innerHTML = markup;
  if (!panel.firstElementChild) {
    panel.replaceChildren(template.content);
  } else {
    Array.from(template.content.children).forEach((section, index) => {
      const current = panel.children[index];
      if (!current.isEqualNode(section)) current.replaceWith(section);
    });
  }
  weatherAuditMarkup = markup;

  const checks = panel.querySelector(".weather-audit-checks");
  if (checks && checks.scrollTop !== scrollTop) checks.scrollTop = scrollTop;
  if (focused?.dataset.weatherFocus && !panel.contains(focused)) {
    const controls = Array.from(panel.querySelectorAll("[data-weather-focus]"));
    const target = controls.find((control) => control.dataset.weatherFocus === focused.dataset.weatherFocus) ||
      controls.find((control) => control.dataset.weatherFocus === (issuesOpen ? "checks" : "source"));
    target?.focus({ preventScroll: true });
  }
}

function cleanupLegacyPreferences() {
  // 구 버전 "온도 표시/숨김" 개인 설정을 정리하고 관리자 모드로 흡수합니다.
  try {
    localStorage.removeItem(LEGACY_TEMPERATURE_VISIBILITY_STORAGE_KEY);
  } catch {
    // 무시
  }
}

// ===== 일차 슬롯 구성(관리자 편집) =====
function cleanBoardSlotList(list, fallback, maxCount) {
  const cleaned = Array.from(
    new Set((Array.isArray(list) ? list : []).map(Number).filter((value) => Number.isInteger(value) && value >= 1))
  )
    .sort((a, b) => a - b)
    .slice(0, maxCount);
  return cleaned.length ? cleaned : [...fallback];
}

function cleanDaySlotLabels(labels) {
  if (!labels || typeof labels !== "object" || Array.isArray(labels)) return {};
  return Object.fromEntries(
    Object.entries(labels)
      .map(([day, label]) => [String(Number(day)), typeof label === "string" ? label.trim().slice(0, 80) : ""])
      .filter(([day, label]) => Number.isInteger(Number(day)) && Number(day) >= 1 && label)
  );
}

function readSettingsObject(value) {
  if (!value) return {};
  if (typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value !== "string") return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function normalizeBoardSettings(value, { fallback = null } = {}) {
  const defaults = createDefaultBoardSettings();
  const fallbackSource = readSettingsObject(fallback);
  const source = readSettingsObject(value);
  const base = {
    daySlots: cleanBoardSlotList(fallbackSource.daySlots, defaults.daySlots, MAX_DAY_SLOT_COUNT),
    temperatureSlots: cleanBoardSlotList(
      fallbackSource.temperatureSlots,
      defaults.temperatureSlots,
      MAX_TEMPERATURE_SLOT_COUNT
    ),
    extraDaySlotsHidden:
      typeof fallbackSource.extraDaySlotsHidden === "boolean" ? fallbackSource.extraDaySlotsHidden : false,
    dayLabels: cleanDaySlotLabels(fallbackSource.dayLabels),
  };

  return {
    daySlots: Array.isArray(source.daySlots)
      ? cleanBoardSlotList(source.daySlots, base.daySlots, MAX_DAY_SLOT_COUNT)
      : base.daySlots,
    temperatureSlots: Array.isArray(source.temperatureSlots)
      ? cleanBoardSlotList(source.temperatureSlots, base.temperatureSlots, MAX_TEMPERATURE_SLOT_COUNT)
      : base.temperatureSlots,
    extraDaySlotsHidden:
      typeof source.extraDaySlotsHidden === "boolean" ? source.extraDaySlotsHidden : base.extraDaySlotsHidden,
    dayLabels:
      source.dayLabels && typeof source.dayLabels === "object"
        ? cleanDaySlotLabels(source.dayLabels)
        : base.dayLabels,
  };
}

function readLegacySlotList(key, count, maxCount) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    return cleanBoardSlotList(raw, Array.from({ length: count }, (_, index) => index + 1), maxCount);
  } catch {
    return Array.from({ length: count }, (_, index) => index + 1);
  }
}

function getLegacyBoardSettings() {
  let extraDaySlotsHidden = false;
  let dayLabels = {};
  try {
    extraDaySlotsHidden = localStorage.getItem(DAY_SLOT_EXTRA_HIDDEN_STORAGE_KEY) === "1";
    dayLabels = JSON.parse(localStorage.getItem(DAY_SLOT_LABELS_STORAGE_KEY) || "{}");
  } catch {
    // 구 버전 개인 설정이 없으면 기본값을 사용합니다.
  }
  return normalizeBoardSettings({
    daySlots: readLegacySlotList(DAY_SLOT_LIST_STORAGE_KEY, DEFAULT_DAY_SLOT_COUNT, MAX_DAY_SLOT_COUNT),
    temperatureSlots: readLegacySlotList(
      TEMPERATURE_SLOT_LIST_STORAGE_KEY,
      DEFAULT_TEMPERATURE_SLOT_COUNT,
      MAX_TEMPERATURE_SLOT_COUNT
    ),
    extraDaySlotsHidden,
    dayLabels,
  });
}

function loadBoardSettingsFallback(shareCode) {
  if (!shareCode) return null;
  try {
    const saved = localStorage.getItem(BOARD_SETTINGS_FALLBACK_PREFIX + shareCode);
    return saved ? normalizeBoardSettings(JSON.parse(saved)) : null;
  } catch {
    return null;
  }
}

function saveBoardSettingsFallback(shareCode, settings) {
  if (!shareCode) return false;
  try {
    localStorage.setItem(BOARD_SETTINGS_FALLBACK_PREFIX + shareCode, JSON.stringify(normalizeBoardSettings(settings)));
    return true;
  } catch {
    return false;
  }
}

function clearBoardSettingsFallback(shareCode) {
  try {
    localStorage.removeItem(BOARD_SETTINGS_FALLBACK_PREFIX + shareCode);
  } catch {
    // 정리 실패는 서버 저장 결과에 영향을 주지 않습니다.
  }
}

function hasBoardSettingsFields(value) {
  const source = readSettingsObject(value);
  return ["daySlots", "temperatureSlots", "extraDaySlotsHidden", "dayLabels"].some((key) =>
    Object.prototype.hasOwnProperty.call(source, key)
  );
}

function getBoardSettingsForRecord(board, shareCode, { trackAvailability = true } = {}) {
  const hasSettingsColumn = Boolean(board && Object.prototype.hasOwnProperty.call(board, "settings"));
  if (trackAvailability && hasSettingsColumn) boardSettingsColumnAvailable = true;
  const localFallback = loadBoardSettingsFallback(shareCode);
  const migrationFallback = localFallback || getLegacyBoardSettings();
  return normalizeBoardSettings(board?.settings, {
    fallback: hasBoardSettingsFields(board?.settings) ? null : migrationFallback,
  });
}

function updateBoardListSettings(shareCode, settings) {
  const board = boardList.find((item) => item.shareCode === shareCode);
  if (board) board.settings = normalizeBoardSettings(settings);
}

function updateBoardSettings(mutator) {
  if (!state.shareCode) return Promise.resolve(false);
  if (showCurrentBoardActionBlock()) return Promise.resolve(false);
  const previous = normalizeBoardSettings(state.settings);
  const draft = normalizeBoardSettings(previous);
  const mutated = typeof mutator === "function" ? mutator(draft) || draft : mutator;
  const next = normalizeBoardSettings(mutated, { fallback: previous });
  if (JSON.stringify(previous) === JSON.stringify(next)) return Promise.resolve(true);

  const context = {
    client: dbClient,
    shareCode: state.shareCode,
    boardId: state.boardId,
    updatedAt: state.updatedAt || lastSyncedMeta.updatedAt || "",
    revision: ++boardSettingsRevision,
    previous,
    next,
  };
  state.settings = next;
  updateBoardListSettings(context.shareCode, next);
  printImageCache = { signature: "", images: [] };
  renderAll();

  const persist = () => persistBoardSettingsChange(context);
  boardSettingsSaveCount += 1;
  pendingBoardSettingsContexts.add(context);
  const promise = boardSettingsSaveChain
    .then(persist, persist)
    .finally(() => pendingBoardSettingsContexts.delete(context));
  boardSettingsSaveChain = promise
    .catch(() => {})
    .finally(async () => {
      boardSettingsSaveCount = Math.max(0, boardSettingsSaveCount - 1);
      await flushPendingRealtimeRefresh();
    });
  return promise;
}

async function persistBoardSettingsChange(context) {
  let saved = false;
  let error = null;
  let saveConflict = false;

  if (context.cancelled || context.client !== dbClient) return false;

  if (dbClient && context.boardId && metaSavePromise) {
    await metaSavePromise;
    if (context.cancelled || context.client !== dbClient) return false;
    if (state.shareCode === context.shareCode && state.boardId === context.boardId) {
      context.updatedAt = state.updatedAt || lastSyncedMeta.updatedAt || context.updatedAt;
    }
  }

  if (!dbClient || !context.boardId) {
    if (state.shareCode === context.shareCode) saved = await saveLocalBoard({ settings: context.next });
  } else if (boardSettingsColumnAvailable !== false) {
    const activeWriteToken = beginActiveBoardSettingsWrite(context.boardId);
    try {
      const requestedUpdatedAt = createClientRevisionTimestamp(context.updatedAt);
      let query = dbClient
        .from("photo_boards")
        .update({ settings: context.next, updated_at: requestedUpdatedAt })
        .eq("id", context.boardId);
      query = context.updatedAt
        ? query.eq("updated_at", context.updatedAt)
        : query.is("updated_at", null);
      const result = await query.select("id, settings, updated_at").maybeSingle();
      if (context.cancelled) {
        const affectsCurrentBoard = state.shareCode === context.shareCode && state.boardId === context.boardId;
        scheduleRealtimeRefresh({ refreshCurrentBoard: affectsCurrentBoard, refreshList: !affectsCurrentBoard });
        return false;
      }
      error = result.error;
      if (error && isMissingBackendFeature(error, "settings")) {
        boardSettingsColumnAvailable = false;
        error = null;
      } else if (!error) {
        boardSettingsColumnAvailable = true;
        saved = Boolean(result.data);
        saveConflict = !saved;
        if (saved) {
          clearBoardSettingsFallback(context.shareCode);
          const savedUpdatedAt = result.data.updated_at || requestedUpdatedAt;
          rebasePendingBoardSettingsContexts(context.boardId, context.updatedAt, savedUpdatedAt);
          const board = boardList.find((item) => item.shareCode === context.shareCode);
          if (board) board.updatedAt = savedUpdatedAt;
          if (state.shareCode === context.shareCode && state.boardId === context.boardId) {
            rebaseMetaDraftRevision(context.shareCode, context.updatedAt, savedUpdatedAt);
            state.updatedAt = savedUpdatedAt;
            lastSyncedMeta = { ...lastSyncedMeta, updatedAt: savedUpdatedAt };
          }
        }
      }
    } catch (requestError) {
      error = requestError;
    } finally {
      endActiveBoardSettingsWrite(activeWriteToken);
    }
  }

  if (!saved && !error && dbClient && context.boardId && boardSettingsColumnAvailable === false) {
    saved = saveBoardSettingsFallback(context.shareCode, context.next);
  }

  if (saved) return true;

  if (saveConflict) {
    cancelPendingBoardSettingsContexts(context.boardId);
    await refreshBoardSettingsAfterConflict(context);
    const affectsCurrentBoard = state.shareCode === context.shareCode && state.boardId === context.boardId;
    scheduleRealtimeRefresh({ refreshCurrentBoard: affectsCurrentBoard, refreshList: !affectsCurrentBoard });
    showToast("다른 기기에서 일차 설정이 변경되어 최신 설정을 다시 불러왔습니다. 필요한 변경을 다시 시도해 주세요.");
    return false;
  }

  if (error) console.error(error);
  // 후속 설정은 실패한 변경을 포함하므로 같은 대지의 연속 저장을 함께 취소합니다.
  pendingBoardSettingsContexts.forEach((pending) => {
    if (pending.shareCode === context.shareCode && pending.boardId === context.boardId && pending.revision >= context.revision) {
      pending.cancelled = true;
    }
  });
  updateBoardListSettings(context.shareCode, context.previous);
  if (
    state.shareCode === context.shareCode &&
    state.boardId === context.boardId
  ) {
    state.settings = context.previous;
    printImageCache = { signature: "", images: [] };
    renderAll();
  }
  showToast("일차 설정을 저장하지 못했습니다. 다시 시도해 주세요.");
  return false;
}

function rebasePendingBoardSettingsContexts(boardId, previousUpdatedAt, nextUpdatedAt) {
  if (!boardId || !nextUpdatedAt || String(previousUpdatedAt || "") === String(nextUpdatedAt)) return;
  pendingBoardSettingsContexts.forEach((context) => {
    if (context.boardId !== boardId) return;
    if (String(context.updatedAt || "") !== String(previousUpdatedAt || "")) return;
    context.updatedAt = nextUpdatedAt;
  });
}

function cancelPendingBoardSettingsContexts(boardId) {
  if (!boardId) return 0;
  let cancelledCount = 0;
  pendingBoardSettingsContexts.forEach((context) => {
    if (context.boardId !== boardId || context.cancelled) return;
    context.cancelled = true;
    cancelledCount += 1;
  });
  return cancelledCount;
}

async function refreshBoardSettingsAfterConflict(context) {
  if (!dbClient || !context?.boardId || boardSettingsColumnAvailable === false) return false;
  try {
    const { data, error } = await dbClient
      .from("photo_boards")
      .select("settings")
      .eq("id", context.boardId)
      .maybeSingle();
    if (error) throw error;
    if (!data || !Object.prototype.hasOwnProperty.call(data, "settings")) return false;

    const settings = getBoardSettingsForRecord(data, context.shareCode);
    updateBoardListSettings(context.shareCode, settings);
    if (state.shareCode === context.shareCode && state.boardId === context.boardId) {
      state.settings = settings;
      printImageCache = { signature: "", images: [] };
      renderAll();
    } else {
      renderBoardList();
    }
    return true;
  } catch (refreshError) {
    console.warn("Latest board settings refresh failed", refreshError);
    return false;
  }
}

// 읽기 전용 경로 전용 캐시입니다. normalizeBoardSettings는 호출마다 배열·객체를
// 새로 만들어 목록 렌더 1회에 수백 번씩 할당이 발생하던 자리입니다.
// 설정 객체는 변경 시 항상 새 객체로 교체되므로 WeakMap 키로 안전합니다.
// 주의: 반환값을 변형하지 마세요. 변형이 필요하면 호출부에서 복사하세요.
const normalizedBoardSettingsCache = new WeakMap();

function getNormalizedBoardSettings(settings) {
  if (!settings || typeof settings !== "object") return normalizeBoardSettings(settings);

  const cached = normalizedBoardSettingsCache.get(settings);
  if (cached) return cached;

  const normalized = normalizeBoardSettings(settings);
  normalizedBoardSettingsCache.set(settings, normalized);
  return normalized;
}

function getStoredDaySlotList(settings = state.settings) {
  return getNormalizedBoardSettings(settings).daySlots;
}

function saveDaySlotList(list) {
  return updateBoardSettings((settings) => {
    settings.daySlots = cleanBoardSlotList(list, [1], MAX_DAY_SLOT_COUNT);
    return settings;
  });
}

function getStoredTemperatureSlotList(settings = state.settings) {
  return getNormalizedBoardSettings(settings).temperatureSlots;
}

function saveTemperatureSlotList(list) {
  return updateBoardSettings((settings) => {
    settings.temperatureSlots = cleanBoardSlotList(list, [1], MAX_TEMPERATURE_SLOT_COUNT);
    return settings;
  });
}

function loadExtraDaySlotHiddenMode(settings = state.settings) {
  return getNormalizedBoardSettings(settings).extraDaySlotsHidden;
}

function saveExtraDaySlotHiddenMode(enabled) {
  return updateBoardSettings((settings) => {
    settings.extraDaySlotsHidden = Boolean(enabled);
    return settings;
  });
}

async function setAllBoardsToTwoDaySlots() {
  if (!isAdminMode) return;

  const ok = window.confirm(
    "현재 사진대지를 1·2일차만 보이도록 변경합니다.\n\n3일차 이후 사진은 삭제하지 않고 블라인드 처리합니다."
  );
  if (!ok) return;

  const saved = await updateBoardSettings((settings) => {
    settings.daySlots = Array.from({ length: TWO_DAY_SLOT_COUNT }, (_, index) => index + 1);
    settings.extraDaySlotsHidden = true;
    return settings;
  });
  if (!saved) return;
  clearPasteTarget();
  renderAll();
  showToast("현재 사진대지를 2일차 기준으로 표시합니다.");
}

function getEntryItems(entries) {
  if (Array.isArray(entries)) {
    return entries.map((entry, index) => ({
      entry,
      dayNo: getEntryDayNo(entry, index + 1),
    }));
  }

  return Object.entries(entries || {}).map(([key, entry]) => ({
    entry,
    dayNo: getEntryDayNo(entry, key),
  }));
}

function getEntryDayNo(entry, fallback) {
  const dayNo = Number(entry?.dayNo ?? entry?.day_no ?? fallback);
  return Number.isInteger(dayNo) && dayNo >= 1 ? dayNo : 0;
}

function hasDaySlotData(entry) {
  return (
    hasEntryPhoto(entry, PHOTO_TYPES.CURING) ||
    isBoardRainHoldEntry(entry)
  );
}

function hasTemperatureSlotData(entry) {
  return hasEntryPhoto(entry, PHOTO_TYPES.TEMPERATURE);
}

// 실제 표시 일차 = 설정된 슬롯 ∪ 이미 사진/데이터가 있는 일차(블라인드가 꺼져 있을 때만 하위 호환 표시).
function getDaySlotList(entries = state.entries, settings = state.settings) {
  const set = new Set(getStoredDaySlotList(settings));
  if (!loadExtraDaySlotHiddenMode(settings)) {
    getEntryItems(entries).forEach(({ entry, dayNo }) => {
      if (!dayNo || !entry || !hasDaySlotData(entry)) return;
      set.add(dayNo);
    });
  }
  return Array.from(set).sort((a, b) => a - b);
}

function getTemperatureSlotList(entries = state.entries, settings = state.settings) {
  const set = new Set(getStoredTemperatureSlotList(settings));
  getEntryItems(entries).forEach(({ entry, dayNo }) => {
    if (!dayNo || !entry || !hasTemperatureSlotData(entry)) return;
    set.add(dayNo);
  });
  return Array.from(set).sort((a, b) => a - b);
}

function getPhotoSlotList(photoType = activePhotoType, entries = state.entries, settings = state.settings) {
  const normalizedType = normalizePhotoType(photoType);
  return normalizedType === PHOTO_TYPES.TEMPERATURE
    ? getTemperatureSlotList(entries, settings)
    : getDaySlotList(entries, settings);
}

function getDaySlotCount(entries = state.entries, settings = state.settings) {
  return getDaySlotList(entries, settings).length;
}

async function addDaySlot() {
  // 아래에서 push로 변형하므로 반드시 복사본을 씁니다. (설정 캐시 오염 방지)
  const list = [...getStoredDaySlotList()];
  const displayed = getDaySlotList();
  const maxDay = dbClient ? CLOUD_MAX_DAY_SLOT_COUNT : MAX_DAY_SLOT_COUNT;
  const nextDay = (displayed[displayed.length - 1] || 0) + 1;
  if (displayed.length >= maxDay || nextDay > maxDay) {
    showToast(dbClient ? `현재 공유 저장소는 ${maxDay}일차까지만 저장할 수 있습니다. 기존 자료는 유지됩니다.` : `일차는 최대 ${maxDay}개까지 추가할 수 있습니다.`);
    return;
  }
  const shareCode = state.shareCode;
  const loadToken = boardLoadToken;
  list.push(nextDay);
  const saved = await saveDaySlotList(list);
  if (!saved) return;
  if (state.shareCode === shareCode && boardLoadToken === loadToken && activePhotoType === PHOTO_TYPES.CURING) {
    summerDayWorkspace.select(nextDay, true);
  }
  showToast(`${getPhotoSlotLabel(nextDay, PHOTO_TYPES.CURING)}을(를) 추가했습니다.`);
}

async function addPhotoSlot(photoType = activePhotoType) {
  if (normalizePhotoType(photoType) !== PHOTO_TYPES.CURING) return;
  await addDaySlot();
}

function isSupportedPhotoSlot(day) {
  const dayNo = Number(day);
  if (!Number.isInteger(dayNo) || dayNo < 1 || dayNo > MAX_DAY_SLOT_COUNT) return false;
  if (dbClient && dayNo > CLOUD_MAX_DAY_SLOT_COUNT) {
    showToast(`현재 공유 저장소는 ${CLOUD_MAX_DAY_SLOT_COUNT}일차까지만 저장할 수 있습니다. 기존 자료는 유지됩니다.`);
    return false;
  }
  return true;
}

async function removeDaySlot(day) {
  const dayNo = Number(day);
  const board = state;
  const slots = getDaySlotList();
  if (!isAdminMode || !board.shareCode || !slots.includes(dayNo) || activePhotoMutationCount > 0 || boardSettingsSaveCount > 0) return;
  if (slots.length <= 1) {
    showToast("최소 1개의 일차는 남겨야 합니다.");
    return;
  }

  const entry = state.entries[dayNo];
  const photoCount = entry && hasEntryPhoto(entry, PHOTO_TYPES.CURING) ? 1 : 0;
  const hadRainHold = entry && isRainHoldEntry(entry);
  const label = getPhotoSlotLabel(dayNo, PHOTO_TYPES.CURING);

  const confirmed = await confirmDangerousAction({
    title: `${label} 삭제`,
    message:
      photoCount > 0
        ? `${label}에 등록된 습윤양생 사진 ${photoCount}장이 함께 삭제됩니다. 되돌릴 수 없습니다.`
        : `${label} 칸을 삭제합니다.`,
    confirmLabel: "삭제",
    countdownSeconds: photoCount > 0 ? 3 : 0,
  });
  if (!confirmed || state !== board || !isAdminMode || state.entries[dayNo] !== entry ||
      activePhotoMutationCount > 0 || boardSettingsSaveCount > 0) return;

  beginPhotoMutation();
  try {
    // 사진이 있으면 먼저 저장소에서 삭제
    if (entry) {
      if (hasEntryPhoto(entry, PHOTO_TYPES.CURING)) {
        const deleted = await deletePhoto(PHOTO_TYPES.CURING, dayNo, { skipConfirm: true });
        if (!deleted) return;
      }
      if (hadRainHold && !hasEntryPhoto(entry, PHOTO_TYPES.CURING)) {
        const cleared = await persistEntry(dayNo, PHOTO_TYPES.CURING, { rainHold: false });
        if (!cleared) {
          showToast(`${label} 우천 설정을 지우지 못해 일차 삭제를 중단했습니다.`);
          return;
        }
      }
    }

    const remaining = getStoredDaySlotList().filter((value) => value !== dayNo);
    const saved = await saveDaySlotList(remaining);
    if (!saved) return;
    showToast(`${label}을(를) 삭제했습니다.`);
  } finally {
    await endPhotoMutation();
  }
}

function getDaySlotCustomLabel(day, settings = state.settings) {
  const value = getNormalizedBoardSettings(settings).dayLabels[Number(day)];
  return typeof value === "string" ? value.trim() : "";
}

// ===== 위험 작업 확인 다이얼로그(사진 개수 표시 + 카운트다운) =====
function confirmDangerousAction({ title, message, rows = [], confirmLabel = "삭제", countdownSeconds = 0, dangerous = true } = {}) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const dialogId = `confirm-dialog-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";
    overlay.innerHTML = `
      <div class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="${dialogId}-title" aria-describedby="${dialogId}-message">
        <h3 id="${dialogId}-title" class="confirm-title"></h3>
        <div class="confirm-body"${rows.length ? ' role="region" aria-label="사진 배정 목록" tabindex="0"' : ""}>
          <p id="${dialogId}-message" class="confirm-message"></p>
          <ul class="confirm-photo-list" hidden></ul>
        </div>
        <div class="confirm-actions">
          <button type="button" class="small-button confirm-cancel">취소</button>
          <button type="button" class="${dangerous ? "small-button danger-button" : "primary-button"} confirm-ok"></button>
        </div>
      </div>
    `;
    overlay.querySelector(".confirm-title").textContent = title || "확인";
    overlay.querySelector(".confirm-message").textContent = message || "";
    if (rows.length) {
      const list = overlay.querySelector(".confirm-photo-list");
      list.hidden = false;
      rows.forEach(({ label, text }) => {
        const item = document.createElement("li");
        const heading = document.createElement("strong");
        heading.textContent = label;
        const filename = document.createElement("span");
        filename.textContent = text;
        item.append(heading, filename);
        list.appendChild(item);
      });
    }
    const okButton = overlay.querySelector(".confirm-ok");
    const cancelButton = overlay.querySelector(".confirm-cancel");

    let remaining = Math.max(0, Math.round(countdownSeconds));
    let timer = 0;

    const updateOkLabel = () => {
      if (remaining > 0) {
        okButton.disabled = true;
        okButton.textContent = `${confirmLabel} (${remaining})`;
      } else {
        okButton.disabled = false;
        okButton.textContent = confirmLabel;
      }
    };

    const cleanup = (result) => {
      if (timer) window.clearInterval(timer);
      document.removeEventListener("keydown", onKeydown, true);
      overlay.remove();
      const focusTarget = previousFocus?.isConnected ? previousFocus
        : previousFocus?.id ? document.getElementById(previousFocus.id) : null;
      focusTarget?.focus?.();
      resolve(result);
    };

    const onKeydown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cleanup(false);
      } else if (event.key === "Tab") {
        trapDialogFocus(overlay, event);
      }
    };

    okButton.addEventListener("click", () => cleanup(true));
    cancelButton.addEventListener("click", () => cleanup(false));
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) cleanup(false);
    });
    document.addEventListener("keydown", onKeydown, true);

    updateOkLabel();
    if (remaining > 0) {
      timer = window.setInterval(() => {
        remaining -= 1;
        updateOkLabel();
        if (remaining <= 0) window.clearInterval(timer);
      }, 1000);
    }

    document.body.appendChild(overlay);
    cancelButton.focus();
  });
}

// 이미 정규화가 끝난 객체를 기억해 memo JSON 재파싱을 막습니다.
// (정규화는 memo -> 필드 이관이라 객체당 한 번만 하면 충분합니다.)
const normalizedEntryShapes = new WeakSet();

function normalizeEntryShape(entry) {
  if (!entry || typeof entry !== "object") return entry;
  if (normalizedEntryShapes.has(entry)) return entry;

  if (!entry.photos || typeof entry.photos !== "object") {
    entry.photos = {};
  }

  if (!entry.dayNo && entry.day_no) {
    entry.dayNo = entry.day_no;
  }

  const memo = parseEntryMemo(entry.memo);
  if (memo.rainHold && entry.rainHold === undefined) {
    entry.rainHold = true;
  }

  const memoCuringPhoto = memo.photos?.[PHOTO_TYPES.CURING];
  if (memoCuringPhoto) {
    if (!entry.verifiedAt) {
      entry.verifiedAt = memoCuringPhoto.verifiedAt || memoCuringPhoto.verified_at || "";
    }
    if (!entry.capturedAt) {
      entry.capturedAt = memoCuringPhoto.capturedAt || memoCuringPhoto.captured_at || "";
    }
    if (!entry.capturedAtSource) {
      entry.capturedAtSource = memoCuringPhoto.capturedAtSource || memoCuringPhoto.captured_at_source || "";
    }
    if (!entry.verifiedAtSource) {
      entry.verifiedAtSource = memoCuringPhoto.verifiedAtSource || memoCuringPhoto.verified_at_source || "";
    }
    if (!entry.sizeBytes && memoCuringPhoto.sizeBytes) {
      entry.sizeBytes = Number(memoCuringPhoto.sizeBytes || 0);
    }
  }

  if (memo.photos?.[PHOTO_TYPES.TEMPERATURE] && !entry.photos[PHOTO_TYPES.TEMPERATURE]) {
    entry.photos[PHOTO_TYPES.TEMPERATURE] = memo.photos[PHOTO_TYPES.TEMPERATURE];
  }

  normalizedEntryShapes.add(entry);
  return entry;
}

function normalizeEntries(entries) {
  Object.values(entries || {}).forEach(normalizeEntryShape);
  return entries || {};
}

function isRainHoldEntry(entry) {
  return entry?.rainHold === true || entry?.rainHold === "true";
}

function getTypedPhoto(entry, photoType = activePhotoType) {
  const normalizedType = normalizePhotoType(photoType);
  const source = normalizeEntryShape(entry || {});

  if (normalizedType === PHOTO_TYPES.CURING) {
    return {
      photoUrl: source.photoUrl || source.photo_url || "",
      photoPath: source.photoPath || source.photo_path || "",
      uploadedAt: source.uploadedAt || source.uploaded_at || "",
      verifiedAt: source.verifiedAt || source.verified_at || "",
      verifiedAtSource: source.verifiedAtSource || source.verified_at_source || "",
      capturedAt: source.capturedAt || source.captured_at || "",
      capturedAtSource: source.capturedAtSource || source.captured_at_source || "",
      sizeBytes: Number(source.sizeBytes || 0),
    };
  }

  const typed = source.photos?.[normalizedType] || {};
  return {
    photoUrl: typed.photoUrl || typed.photo_url || "",
    photoPath: typed.photoPath || typed.photo_path || "",
    uploadedAt: typed.uploadedAt || typed.uploaded_at || "",
    verifiedAt: typed.verifiedAt || typed.verified_at || "",
    verifiedAtSource: typed.verifiedAtSource || typed.verified_at_source || "",
    capturedAt: typed.capturedAt || typed.captured_at || "",
    capturedAtSource: typed.capturedAtSource || typed.captured_at_source || "",
    sizeBytes: Number(typed.sizeBytes || 0),
  };
}

function setTypedPhoto(entry, photoType, photo) {
  const normalizedType = normalizePhotoType(photoType);
  normalizeEntryShape(entry);

  if (normalizedType === PHOTO_TYPES.CURING) {
    entry.photoUrl = photo.photoUrl || "";
    entry.photoPath = photo.photoPath || "";
    entry.uploadedAt = photo.uploadedAt || "";
    entry.verifiedAt = photo.verifiedAt || "";
    entry.verifiedAtSource = photo.verifiedAtSource || "";
    entry.capturedAt = photo.capturedAt || "";
    entry.capturedAtSource = photo.capturedAtSource || "";
    entry.sizeBytes = Number(photo.sizeBytes || 0);
    delete entry.photos[PHOTO_TYPES.CURING];
    return;
  }

  entry.photos[normalizedType] = {
    photoUrl: photo.photoUrl || "",
    photoPath: photo.photoPath || "",
    uploadedAt: photo.uploadedAt || "",
    verifiedAt: photo.verifiedAt || "",
    verifiedAtSource: photo.verifiedAtSource || "",
    capturedAt: photo.capturedAt || "",
    capturedAtSource: photo.capturedAtSource || "",
    sizeBytes: Number(photo.sizeBytes || 0),
  };
}

function clearTypedPhoto(entry, photoType) {
  setTypedPhoto(entry, photoType, {
    photoUrl: "",
    photoPath: "",
    uploadedAt: "",
    verifiedAt: "",
    verifiedAtSource: "",
    capturedAt: "",
    capturedAtSource: "",
    sizeBytes: 0,
  });
}

function hasEntryPhoto(entry, photoType = PHOTO_TYPES.CURING) {
  return Boolean(getTypedPhoto(entry, photoType).photoUrl);
}

function isCompletedEntry(entry, photoType = PHOTO_TYPES.CURING, context = {}) {
  const normalizedType = normalizePhotoType(photoType);
  const photo = getTypedPhoto(entry, normalizedType);
  if (photo.photoUrl && photoAvailability.get(photo.photoUrl) === false) return false;
  if (normalizedType !== PHOTO_TYPES.CURING) return hasEntryPhoto(entry, normalizedType);
  if (!isPourDayDue(context.pourDate, context.dayNo)) return false;
  if (hasEntryPhoto(entry, PHOTO_TYPES.CURING)) return true;
  if (!isBoardRainHoldEntry(entry)) return false;
  return getRainAuditStatus(context.pourDate, context.dayNo) === "confirmed";
}

function countCompletedEntries(entries, photoType = PHOTO_TYPES.CURING, visibleDaySet = null, context = {}) {
  return getEntryItems(entries).filter(({ entry, dayNo }) => {
    if (visibleDaySet && !visibleDaySet.has(dayNo)) return false;
    return isCompletedEntry(entry, photoType, { ...context, dayNo });
  }).length;
}

function getEntryCompletionDisplay(entry, photoType, dayNo, pourDate = state.pourDate) {
  const normalizedType = normalizePhotoType(photoType);
  const photo = getTypedPhoto(entry, normalizedType);
  if (photo.photoUrl && photoAvailability.get(photo.photoUrl) === false) {
    return { complete: false, statusText: "사진 확인 필요" };
  }
  const hasPhoto = hasEntryPhoto(entry, normalizedType);
  if (normalizedType !== PHOTO_TYPES.CURING) {
    return { complete: hasPhoto, statusText: hasPhoto ? "등록" : "미등록" };
  }

  const due = isPourDayDue(pourDate, dayNo);
  if (hasPhoto) {
    return {
      complete: due,
      statusText: due ? "등록" : "사전등록·미집계",
    };
  }

  if (!isBoardRainHoldEntry(entry)) return { complete: false, statusText: "미등록" };
  const rainStatus = getRainAuditStatus(pourDate, dayNo);
  if (rainStatus === "confirmed") return { complete: true, statusText: "우천확인" };
  if (rainStatus === "future") return { complete: false, statusText: "우천예정·미집계" };
  if (rainStatus === "mismatch") return { complete: false, statusText: "우천 현장확인" };
  if (rainStatus === "no-data") return { complete: false, statusText: "우천 자료없음" };
  return { complete: false, statusText: "우천 확인중" };
}

function countPhotoEntries(entries, visibleDaySet = null) {
  return getEntryItems(entries).reduce((count, { entry, dayNo }) => {
    if (visibleDaySet && !visibleDaySet.has(dayNo)) return count;
    return count + Object.values(PHOTO_TYPES).filter((photoType) => hasEntryPhoto(entry, photoType)).length;
  }, 0);
}

// 이번 세션에서 실제 관측한 로드 결과만 기록합니다. 원본 URL과 업무 기록은 바꾸지 않습니다.
function recordPhotoAvailability(src, available) {
  if (!src || photoAvailability.get(src) === available) return false;
  photoAvailability.set(src, Boolean(available));
  return true;
}

function syncPhotoCardAvailability(card) {
  const day = Number(card.dataset.dayCard);
  const completion = getEntryCompletionDisplay(state.entries[day] || {}, activePhotoType, day, state.pourDate);
  const missing = completion.statusText === "사진 확인 필요";
  card.classList.toggle("photo-unavailable", missing);
  card.classList.toggle("complete", completion.complete);
  card.classList.toggle("pre-registered", completion.statusText === "사전등록·미집계");
  const message = card.querySelector?.(".photo-load-message");
  if (message) message.hidden = !missing;
}

function refreshPhotoAvailabilityDisplay() {
  elements.dayGrid.querySelectorAll("[data-day-card]").forEach(syncPhotoCardAvailability);
  renderSummary();
  scheduleBoardListRender();
}

function getEmptyPhotoText(day, photoType = activePhotoType) {
  if (normalizePhotoType(photoType) === PHOTO_TYPES.CURING && isRainHoldEntry(getEntry(day))) {
    return RAIN_HOLD_TEXT;
  }

  return getPhotoTypeConfig(photoType).missingText;
}

function getPrintMissingPhotoText(day, photoType = activePhotoType, entry = undefined, hasEntryOverride = false) {
  if (!hasEntryOverride) return getEmptyPhotoText(day, photoType);
  if (normalizePhotoType(photoType) === PHOTO_TYPES.CURING && isRainHoldEntry(entry)) {
    return RAIN_HOLD_TEXT;
  }
  return getPhotoTypeConfig(photoType).missingText;
}

// 같은 memo 문자열을 반복해서 JSON.parse 하지 않도록 결과를 캐시합니다.
// (목록 렌더 1회에 항목당 7~8번씩 호출되던 구간입니다.)
const entryMemoCache = new Map();
const ENTRY_MEMO_CACHE_LIMIT = 800;

function parseEntryMemo(memo) {
  if (!memo) return { rainHold: false, photos: {} };
  if (typeof memo === "object") {
    return normalizeEntryMemo(memo);
  }

  const key = String(memo);
  const cached = entryMemoCache.get(key);
  if (cached) return cloneEntryMemo(cached);

  let result;
  try {
    result = normalizeEntryMemo(JSON.parse(key));
  } catch {
    result = { rainHold: false, photos: {} };
  }

  if (entryMemoCache.size >= ENTRY_MEMO_CACHE_LIMIT) entryMemoCache.clear();
  entryMemoCache.set(key, result);
  return cloneEntryMemo(result);
}

// 캐시된 결과가 호출부에서 변형돼도 서로 오염되지 않도록 복사해서 돌려줍니다.
function cloneEntryMemo(value) {
  const photos = {};
  Object.entries(value?.photos || {}).forEach(([type, photo]) => {
    photos[type] = { ...photo };
  });
  return { rainHold: value?.rainHold === true, photos };
}

function serializeEntryMemo(entry) {
  const photos = {
    ...(entry?.photos || {}),
  };
  const curingMeta = {
    verifiedAt: entry?.verifiedAt || entry?.verified_at || "",
    verifiedAtSource: entry?.verifiedAtSource || entry?.verified_at_source || "",
    capturedAt: entry?.capturedAt || entry?.captured_at || "",
    capturedAtSource: entry?.capturedAtSource || entry?.captured_at_source || "",
    sizeBytes: Number(entry?.sizeBytes || 0),
  };
  if (curingMeta.verifiedAt || curingMeta.verifiedAtSource || curingMeta.capturedAt || curingMeta.capturedAtSource || curingMeta.sizeBytes) {
    photos[PHOTO_TYPES.CURING] = {
      ...(photos[PHOTO_TYPES.CURING] || {}),
      ...curingMeta,
    };
  }

  const memo = normalizeEntryMemo({
    rainHold: isRainHoldEntry(entry),
    photos,
  });
  const hasPhotos = Object.values(memo.photos || {}).some(hasPhotoMemoData);
  if (!memo.rainHold && !hasPhotos) return "";
  return JSON.stringify(memo);
}

function normalizeEntryMemo(memo) {
  const normalized = {
    rainHold: memo?.rainHold === true || memo?.rainHold === "true",
    photos: {},
  };

  const curing = normalizePhotoMemo(
    memo?.photos?.[PHOTO_TYPES.CURING] || memo?.curing || memo?.curingPhoto || {},
    {
      photoUrl: memo?.photoUrl || memo?.photo_url || "",
      photoPath: memo?.photoPath || memo?.photo_path || "",
      uploadedAt: memo?.uploadedAt || memo?.uploaded_at || "",
      verifiedAt: memo?.verifiedAt || memo?.verified_at || "",
      verifiedAtSource: memo?.verifiedAtSource || memo?.verified_at_source || "",
      capturedAt: memo?.capturedAt || memo?.captured_at || memo?.takenAt || memo?.taken_at || "",
      capturedAtSource: memo?.capturedAtSource || memo?.captured_at_source || "",
      sizeBytes: memo?.sizeBytes || memo?.size_bytes || 0,
    }
  );
  if (hasPhotoMemoData(curing)) {
    normalized.photos[PHOTO_TYPES.CURING] = curing;
  }

  const temperature = memo?.photos?.[PHOTO_TYPES.TEMPERATURE] || memo?.temperature || memo?.temperaturePhoto || {};
  const normalizedTemperature = normalizePhotoMemo(temperature, {
    photoUrl: memo?.temperaturePhotoUrl || "",
    photoPath: memo?.temperaturePhotoPath || "",
    uploadedAt: memo?.temperatureUploadedAt || "",
    verifiedAt: memo?.temperatureVerifiedAt || "",
    verifiedAtSource: memo?.temperatureVerifiedAtSource || "",
    capturedAt: memo?.temperatureCapturedAt || memo?.temperatureTakenAt || "",
    capturedAtSource: memo?.temperatureCapturedAtSource || "",
    sizeBytes: memo?.temperatureSizeBytes || 0,
  });

  if (hasPhotoMemoData(normalizedTemperature)) {
    normalized.photos[PHOTO_TYPES.TEMPERATURE] = normalizedTemperature;
  }

  return normalized;
}

function normalizePhotoMemo(photo, fallback = {}) {
  const source = photo || {};
  return {
    photoUrl: source.photoUrl || source.photo_url || fallback.photoUrl || "",
    photoPath: source.photoPath || source.photo_path || fallback.photoPath || "",
    uploadedAt: source.uploadedAt || source.uploaded_at || fallback.uploadedAt || "",
    verifiedAt: source.verifiedAt || source.verified_at || fallback.verifiedAt || "",
    verifiedAtSource: source.verifiedAtSource || source.verified_at_source || fallback.verifiedAtSource || "",
    capturedAt: source.capturedAt || source.captured_at || source.takenAt || source.taken_at || fallback.capturedAt || "",
    capturedAtSource: source.capturedAtSource || source.captured_at_source || fallback.capturedAtSource || "",
    sizeBytes: Number(source.sizeBytes || source.size_bytes || fallback.sizeBytes || 0),
  };
}

function hasPhotoMemoData(photo) {
  return Boolean(
    photo?.photoUrl ||
    photo?.photoPath ||
    photo?.uploadedAt ||
    photo?.verifiedAt ||
    photo?.verifiedAtSource ||
    photo?.capturedAt ||
    photo?.capturedAtSource ||
    Number(photo?.sizeBytes || 0)
  );
}

function renderAll() {
  renderNewBoardButton();
  renderWeatherAuditPanel();
  renderBoardList();
  renderSummary();
  if (!isFilePickerOpen) {
    renderDayGrid();
  }
  renderPrintArea();
  renderStorageMeter();
}

function renderNewBoardButton() {
  const add = elements.newBoardButton;
  if (!add) return;
  const season = workspaceFolder.season || document.documentElement.dataset.season;
  add.title = `${workspaceSeasonNames[season]} 사진대지 만들기`;
  add.setAttribute("aria-label", add.title);
}

function renderMetaPreview() {
  renderWeatherAuditPanel();
  renderSummary();
  if (!isFilePickerOpen) {
    renderDayGrid();
  }
  renderPrintArea();
}

function beginFilePick() {
  window.clearTimeout(filePickerClearTimer);
  isFilePickerOpen = true;
  filePickerClearTimer = window.setTimeout(() => {
    isFilePickerOpen = false;
    flushPendingRealtimeRefresh();
  }, 120000);
}

function endFilePickSoon() {
  window.clearTimeout(filePickerClearTimer);
  filePickerClearTimer = window.setTimeout(() => {
    isFilePickerOpen = false;
    flushPendingRealtimeRefresh();
  }, 800);
}

function endFilePickNow() {
  window.clearTimeout(filePickerClearTimer);
  isFilePickerOpen = false;
}

function beginPhotoMutation() {
  photoMutationSequence += 1;
  activePhotoMutationCount += 1;
}

async function endPhotoMutation() {
  activePhotoMutationCount = Math.max(0, activePhotoMutationCount - 1);
  await flushPendingRealtimeRefresh();
}

function shouldDeferRealtimeRefresh() {
  return (
    Boolean(getCurrentCloudReadBlockReason()) ||
    isFilePickerOpen ||
    activePhotoMutationCount > 0 ||
    isMetaSaveInProgress ||
    boardSettingsSaveCount > 0 ||
    (isMetaInputFocused() && isMetaInputDirty())
  );
}

async function flushPendingRealtimeRefresh() {
  if (!pendingRealtimeRefresh || shouldDeferRealtimeRefresh() || !dbClient || isRealtimeRefreshInProgress) return;
  if (realtimeRefreshRetryDelay && realtimeRefreshTimer !== null) return;

  window.clearTimeout(realtimeRefreshTimer);
  realtimeRefreshTimer = null;
  const hasScopedRequest = pendingRealtimeCurrentBoardRefresh || pendingRealtimeListRefresh;
  const refreshCurrentBoard = pendingRealtimeCurrentBoardRefresh || !hasScopedRequest;
  const refreshList = pendingRealtimeListRefresh || !hasScopedRequest;
  pendingRealtimeRefresh = false;
  pendingRealtimeCurrentBoardRefresh = false;
  pendingRealtimeListRefresh = false;
  isRealtimeRefreshInProgress = true;

  try {
    const inputFocused = isMetaInputFocused();
    if (refreshCurrentBoard && state.shareCode) {
      // 실제 편집 중이면 shouldDeferRealtimeRefresh()에서 이 경로에 들어오지 않습니다.
      // 포커스만 있고 수정하지 않은 경우에는 원격값을 입력란까지 동기화해
      // 오래된 화면값이 blur 때 다시 저장되는 일을 막습니다.
      await loadCloudBoard({ syncInputs: true });
    }
    if (refreshList) {
      await loadBoardList();
    }
    if (inputFocused) {
      if (refreshList) renderBoardList();
      renderMetaPreview();
    } else if (!refreshList) {
      renderMetaPreview();
      const currentBoard = boardList.find((board) => board.shareCode === state.shareCode);
      if (currentBoard) renderBoardListItem(currentBoard);
    } else {
      renderAll();
    }
    renderStorageMeter();
    realtimeRefreshRetryDelay = 0;
  } catch (error) {
    console.error(error);
    realtimeRefreshRetryDelay = realtimeRefreshRetryDelay
      ? Math.min(realtimeRefreshRetryDelay * 2, REALTIME_REFRESH_RETRY_MAX_MS)
      : REALTIME_REFRESH_RETRY_MIN_MS;
    pendingRealtimeRefresh = true;
    pendingRealtimeCurrentBoardRefresh ||= refreshCurrentBoard;
    pendingRealtimeListRefresh ||= refreshList;
  } finally {
    isRealtimeRefreshInProgress = false;
    if (pendingRealtimeRefresh && !shouldDeferRealtimeRefresh()) {
      scheduleRealtimeRefresh({
        refreshCurrentBoard: pendingRealtimeCurrentBoardRefresh,
        refreshList: pendingRealtimeListRefresh,
      });
    }
  }
}

function scheduleRealtimeRefresh({ refreshCurrentBoard = false, refreshList = true } = {}) {
  pendingRealtimeRefresh = true;
  pendingRealtimeCurrentBoardRefresh ||= refreshCurrentBoard;
  pendingRealtimeListRefresh ||= refreshList;
  if (shouldDeferRealtimeRefresh() || isRealtimeRefreshInProgress) return;
  if (realtimeRefreshRetryDelay && realtimeRefreshTimer !== null) return;

  window.clearTimeout(realtimeRefreshTimer);
  realtimeRefreshTimer = window.setTimeout(() => {
    realtimeRefreshTimer = null;
    flushPendingRealtimeRefresh().catch(console.error);
  }, realtimeRefreshRetryDelay || REALTIME_REFRESH_DEBOUNCE_MS);
}

function getBoardCuringProgress(board) {
  return resolveBoardCuringProgress(getBoardCuringRecords(board));
}

function getBoardCuringRecords(board) {
  const entries = board?.entries || {};
  const daySlots = getDaySlotList(entries, board?.settings);
  const visibleDaySet = new Set(daySlots);
  const today = getSeoulTodayDateKey();
  const rainHoldDates = [];
  let photoCompleted = 0;
  for (const { entry, dayNo } of getEntryItems(entries)) {
    if (!visibleDaySet.has(dayNo)) continue;
    const date = getDateKeyForPourDay(board?.pourDate, dayNo);
    if (!date) continue;
    const { photoUrl } = getTypedPhoto(entry, PHOTO_TYPES.CURING);
    if (photoUrl) {
      if (date <= today && photoAvailability.get(photoUrl) !== false) photoCompleted += 1;
    } else if (isBoardRainHoldEntry(entry)) {
      rainHoldDates.push(date);
    }
  }
  return { total: Math.max(daySlots.length, 1), photoCompleted, rainHoldDates };
}

function resolveBoardCuringProgress({ total, photoCompleted, rainHoldDates }) {
  let completed = photoCompleted;
  let uncertain = false;
  const today = getSeoulTodayDateKey();
  for (const date of rainHoldDates) {
    const status = getDailyRainAuditStatus(date, today);
    if (status === "confirmed") completed += 1;
    else if (status === "pending" || status === "no-data") uncertain = true;
  }
  const checking = weatherLoadState === "idle" || weatherLoadState === "loading";
  const weatherPending = uncertain ? (checking ? "우천 확인 중" : "우천 미확인") : "";
  return { completed, total, complete: completed >= total, weatherPending };
}

function renderBoardList() {
  cancelScheduledBoardListRender();
  const inventory = boardListUnavailable ? [] : boardList;
  const includeCurrent = !workspaceFolder.season || workspaceFolder.season === "seojung";
  const visible = includeCurrent && !boardListUnavailable ? getVisibleBoardList() : [];
  renderWorkspaceFolders(inventory);
  const rows = visible.map(board => renderBoardListItemHtml(board));
  renderWorkspaceBoardRows(rows, "seojung", boardSearchQuery, {
    emptyText: getEmptyBoardListText(),
    activeBoard: inventory.find(board => board.shareCode === state.shareCode),
    currentUnavailable: boardListUnavailable,
    currentLoading: initialCloudListLoading,
    showOther: !weatherMismatchFilterActive,
  });
}

function renderBoardListItemHtml(board, progress = getBoardCuringProgress(board)) {
  const boardTemperatureSlots = getTemperatureSlotList(board.entries || {}, board.settings);
  const visibleTemperatureSet = new Set(boardTemperatureSlots);
  const temperatureCount = countCompletedEntries(board.entries || {}, PHOTO_TYPES.TEMPERATURE, visibleTemperatureSet);
  const weatherMismatch = isAdminMode ? getRainAuditStats([board]).mismatch : 0;
  const badges = [];
  if (temperatureCount) badges.push(["temperature", `${temperatureCount}장 측정`]);
  if (weatherMismatch) badges.push(["weather-mismatch", `우천 ${weatherMismatch}건 확인`]);
  return renderWorkspaceBoardRow({
    id: board.shareCode, season: "seojung", pourDate: board.pourDate,
    title: getPourPartInlineText(board.pourPart), details: board.projectName,
    ...progress, badges, active: board.shareCode === state.shareCode, canDelete: isAdminMode,
    showWeatherStatus: isAdminMode,
  });
}

function findBoardListButton(shareCode) {
  return Array.from(elements.boardList.querySelectorAll("[data-board-code]")).find(
    (item) => item.dataset.boardCode === shareCode,
  );
}

function renderBoardListItem(board) {
  if (!board?.shareCode) return;
  const visible = (!workspaceFolder.season || workspaceFolder.season === "seojung") &&
    getVisibleBoardList().some((item) => item.shareCode === board.shareCode);
  const button = findBoardListButton(board.shareCode);
  const wasFocused = document.activeElement === button;
  const container = button?.closest(".board-list-item");
  if (!visible) {
    container?.remove();
    return;
  }
  if (!container) {
    renderBoardList();
    return;
  }
  container.outerHTML = renderBoardListItemHtml(board);
  if (wasFocused) findBoardListButton(board.shareCode)?.focus({ preventScroll: true });
}

async function loadOtherSeasonBoardSummaries(season) {
  if (season === "seojung") return readInactiveWinterBoardSummaries();
  if (season !== "hanjung") throw new Error("Invalid curing season.");

  let boards;
  if (canUseCloud()) {
    await ensureSupabaseClient();
    const client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    let { data, error } = await fetchCloudBoardListRows(true, client);
    if (error && (isMissingBackendFeature(error, "settings") || isMissingBackendFeature(error, "deleted_at"))) {
      ({ data, error } = await fetchCloudBoardListRows(false, client));
    }
    if (error) throw error;
    const hiddenCodes = loadHiddenBoardCodes();
    boards = (data || [])
      .filter((board) => board.share_code && board.pour_date && !hiddenCodes.has(board.share_code) && !isDeletedBoardRecord(board))
      .map((board) => ({
        shareCode: board.share_code,
        pourDate: board.pour_date,
        pourPart: normalizePourPartValue(board.pour_part),
        projectName: normalizeProjectName(board.project_name || DEFAULT_PROJECT_NAME),
        entries: cloudRowsToEntries(board.photo_entries || []),
        settings: getBoardSettingsForRecord(board, board.share_code, { trackAvailability: false }),
      }));
  } else {
    boards = readLocalBoardList();
  }
  return { boards: summarizeSummerBoards(boards), bytes: boards.reduce((sum, board) => sum + countPhotoEntries(board.entries), 0) * ESTIMATED_PHOTO_BYTES };
}

function summarizeSummerBoards(boards) {
  return boards.map((board) => {
    const records = getBoardCuringRecords(board);
    const title = getPourPartInlineText(board.pourPart);
    return {
      id: board.shareCode,
      pourDate: board.pourDate,
      title,
      searchText: normalizeSearchText([title, board.projectName].join(" ")),
      ...records,
      ...resolveBoardCuringProgress(records),
    };
  });
}

function getInactiveWinterBoardAccess() {
  const winterConfig = window.HANJUNG_CONFIG;
  if (!winterConfig?.supabaseUrl || !winterConfig.supabasePublishableKey) return null;
  try {
    const session = JSON.parse(sessionStorage.getItem("hanjung-cloud-session") || "null");
    if (typeof session?.access_token !== "string" || !session.access_token || !session.user?.id ||
        !Number.isFinite(session.expires_at) || session.expires_at <= Date.now() / 1000) return null;
    const workspace = session.user.app_metadata?.hanjung_workspace;
    const scope = typeof workspace === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(workspace)
      ? `team:${workspace}`
      : `user:${session.user.id}`;
    return { scope, token: session.access_token, url: winterConfig.supabaseUrl, key: winterConfig.supabasePublishableKey };
  } catch {
    return null;
  }
}

async function readInactiveWinterBoardSummaries() {
  const access = getInactiveWinterBoardAccess();
  const [cached, shared] = await Promise.allSettled([
    readCachedInactiveWinterBoardSummaries(access?.scope || ""),
    access ? readSharedInactiveWinterBoardSummaries(access) : Promise.resolve([]),
  ]);
  const currentAccess = getInactiveWinterBoardAccess();
  const sameAccess = access?.token === currentAccess?.token && access?.scope === currentAccess?.scope;
  const sharedAvailable = Boolean(access && sameAccess && shared.status === "fulfilled");
  const credentialsDenied = shared.status === "rejected" && [401, 403].includes(shared.reason?.status);
  if (cached.status === "rejected" && !sharedAvailable) throw cached.reason;

  const rows = new Map();
  if (sharedAvailable) {
    for (const row of shared.value) rows.set(row.id, row);
  }
  if (cached.status === "fulfilled") {
    for (const { cloudScoped, ...row } of cached.value.boards) {
      if (!cloudScoped || (sameAccess && !credentialsDenied)) rows.set(row.id, row);
    }
  }
  const allowScopedCache = sameAccess && !credentialsDenied;
  const bytes = cached.status !== "fulfilled" ? null : cached.value.localBytes + (allowScopedCache ? cached.value.scopedBytes : 0);
  return {
    boards: Array.from(rows.values()).sort((a, b) => b.pourDate.localeCompare(a.pourDate)),
    bytes,
    incomplete: cached.status === "rejected" || !sameAccess || Boolean(access && !sharedAvailable),
  };
}

async function readSharedInactiveWinterBoardSummaries(access) {
  const url = new URL(`${access.url.replace(/\/$/, "")}/rest/v1/hanjung_boards`);
  url.searchParams.set("select", [
    "id", "payload_schema:payload->schema", "board_id:payload->board->>id",
    "pour_date:payload->board->>pourDate", "part:payload->board->>part",
    "site_name:payload->board->site->>name", "site_area:payload->board->site->>area",
    "concrete_spec:payload->board->>concreteSpec", "curing_method:payload->board->>curingMethod",
  ].join(","));
  url.searchParams.set("order", "id.asc");
  url.searchParams.set("limit", String(BOARD_LIST_PAGE_SIZE));
  const summaries = [];
  let after = "";
  while (true) {
    if (after) url.searchParams.set("id", `gt.${after}`);
    const response = await fetch(url, {
      method: "GET",
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      headers: { apikey: access.key, Authorization: `Bearer ${access.token}` },
      signal: AbortSignal.timeout(SCRIPT_LOAD_TIMEOUT_MS),
    });
    if (!response.ok) {
      const error = new Error("Could not read shared winter board summaries.");
      error.status = response.status;
      throw error;
    }
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Invalid winter board summary response.");
    if (!rows.length) return summaries;
    const next = rows.at(-1)?.id;
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(next) || next <= after) {
      throw new Error("Winter board summary pagination did not advance.");
    }
    after = next;
    for (const row of rows) {
      if (!row?.id || row.board_id !== row.id || row.payload_schema !== 1) continue;
      const pourDate = typeof row.pour_date === "string" ? row.pour_date : "";
      const title = getPourPartInlineText(row.part, "작성 중인 대지");
      summaries.push({
        id: row.id,
        pourDate,
        title,
        searchText: normalizeSearchText([title, row.site_name, row.site_area, row.concrete_spec].join(" ")),
        method: winterCuringMethods.get(row.curing_method),
        completed: null,
        total: null,
        source: "shared",
      });
    }
  }
}

function readCachedInactiveWinterBoardSummaries(scope) {
  return new Promise((resolve, reject) => {
    const result = { boards: [], localBytes: 0, scopedBytes: 0 };
    const request = indexedDB.open("hanjung-field-boards");
    let missingDatabase = false;
    // A list visit must not create the other season's database on a new browser.
    request.onupgradeneeded = () => {
      missingDatabase = true;
      request.transaction.abort();
    };
    request.onerror = () => {
      if (missingDatabase && request.error?.name === "AbortError") resolve(result);
      else reject(request.error);
    };
    request.onblocked = () => reject(new Error("The winter board database is blocked."));
    request.onsuccess = () => {
      const database = request.result;
      try {
        const transaction = database.transaction(["boards", "captures"], "readonly");
        transaction.oncomplete = () => resolve(result);
        transaction.onabort = () => reject(transaction.error);
        const rows = transaction.objectStore("boards").openCursor();
        rows.onsuccess = () => {
          const cursor = rows.result;
          if (!cursor) return;
          const board = cursor.value;
          if (typeof board?.id === "string" && board.id && (!board.cloudScope || board.cloudScope === scope)) {
            const photos = Array.isArray(board.photos) ? board.photos : [];
            const total = getWinterPhotoDayCount(photos);
            const completed = photos.slice(0, total).filter((photo) =>
              (photo?.blob instanceof Blob && photo.blob.size > 0) ||
              (!photo?.blob && !photo?.asset && (photo?.warmHold === true || photo?.snow === true))
            ).length;
            const pourDate = typeof board.pourDate === "string" ? board.pourDate : "";
            const title = getPourPartInlineText(board.part, "작성 중인 대지");
            result[board.cloudScope ? "scopedBytes" : "localBytes"] += winterBoardPhotoBytes(board);
            result.boards.push({
              id: board.id,
              pourDate,
              title,
              searchText: normalizeSearchText([title, board.site?.name, board.site?.area, board.concreteSpec].join(" ")),
              method: winterCuringMethods.get(board.curingMethod),
              completed,
              total,
              source: "device",
              cloudScoped: Boolean(board.cloudScope),
            });
          }
          cursor.continue();
        };
        const captures = transaction.objectStore("captures").openCursor();
        captures.onsuccess = () => {
          const cursor = captures.result;
          if (!cursor) return;
          const capture = cursor.value;
          if (!capture.cloudScope || capture.cloudScope === scope) {
            result[capture.cloudScope ? "scopedBytes" : "localBytes"] += capturePhotoBytes(capture);
          }
          cursor.continue();
        };
      } catch (error) {
        reject(error);
      } finally {
        database.close();
      }
    };
  });
}

function capturePhotoBytes(capture) {
  return (capture?.blob?.size || 0) + (capture?.detailBlob?.size || 0);
}

function winterBoardPhotoBytes(board) {
  return capturePhotoBytes(board.pendingCapture) + (board.photos || []).reduce((sum, photo) => sum + (photo?.blob?.size || 0), 0);
}

const winterBoardChangeKey = "hanjung-field-boards:committed-change";
let winterBoardChangeChannel;

function getWinterBoardChangeChannel() {
  if (winterBoardChangeChannel === undefined) {
    try { winterBoardChangeChannel = new BroadcastChannel(winterBoardChangeKey); }
    catch { winterBoardChangeChannel = null; }
  }
  return winterBoardChangeChannel;
}

function publishWinterBoardChange(id, revision) {
  const channel = getWinterBoardChangeChannel();
  if (channel) {
    try {
      channel.postMessage(id);
      return;
    } catch { /* Focus refresh and the storage event remain available. */ }
  }
  try { localStorage.setItem(winterBoardChangeKey, JSON.stringify({ id, revision })); }
  catch { /* IndexedDB remains the source of truth when storage events are unavailable. */ }
}

function bindWinterBoardChanges(onChange) {
  const notify = id => {
    if (typeof id === "string" && id.length > 0 && id.length <= 128) onChange(id);
  };
  getWinterBoardChangeChannel()?.addEventListener("message", event => notify(event.data));
  window.addEventListener("storage", event => {
    if (event.key !== winterBoardChangeKey || !event.newValue) return;
    try { notify(JSON.parse(event.newValue)?.id); }
    catch { /* A notification is only a signal to read IndexedDB. */ }
  });
}

function getWinterPhotoDayCount(photos) {
  // Older records have five default placeholders. Keep additional configured days.
  if (photos.length > 5) return photos.length;
  return Math.max(HANJUNG_DEFAULT_DAY_COUNT, photos.findLastIndex(hasWinterPhotoSlotRecord) + 1);
}

function hasWinterPhotoSlotRecord(photo) {
  return Object.entries(photo || {}).some(([key, value]) =>
    key !== "id" && value !== undefined && value !== null && value !== false && value !== "");
}

function getBoardYear(board) {
  return isValidDateKey(board?.pourDate) ? board.pourDate.slice(0, 4) : "";
}

const workspaceSeasonNames = { seojung: "서중", hanjung: "한중" };
const workspaceLocation = new URL(location.href);
const workspaceFolder = {
  year: /^\d{4}$/.test(workspaceLocation.searchParams.get("listYear") || "") ? workspaceLocation.searchParams.get("listYear") : "",
  season: ["seojung", "hanjung"].find(value => workspaceLocation.searchParams.get("listSeason") === value) || "",
};
if (!workspaceFolder.year) workspaceFolder.season = "";
const workspaceNewBoardKey = "concrete-photo-board-ui:new-board-request";
const workspaceListViewKey = "concrete-photo-board-ui:next-list-view";
let pendingWorkspaceListScroll = null;
let otherSeasonBoards = [];
let otherSeasonListStatus = "loading";
const workspaceStorageBytes = { seojung: undefined, hanjung: undefined };
const carriedStorageBytes = { seojung: undefined, hanjung: undefined };
let renderedWorkspaceFolders = "";
let renderedWorkspaceRows = new Map();
const workspaceListSkeleton = elements.boardList.querySelector(".workspace-list-skeleton");

function setWorkspaceFolderParams(url) {
  for (const [key, value] of [["listYear", workspaceFolder.year], ["listSeason", workspaceFolder.season]]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
}

function getWorkspaceBoardUrl(season, id) {
  const url = new URL(location.href);
  for (const key of ["mode", "board", "winterBoard", "newBoardRequest"]) url.searchParams.delete(key);
  if (url.hash === "#cloud-panel") url.hash = "";
  url.searchParams.set("mode", season);
  if (id) url.searchParams.set(season === "hanjung" ? "winterBoard" : "board", id);
  setWorkspaceFolderParams(url);
  return url;
}

function takeWorkspaceNewBoardRequest(season) {
  const url = new URL(location.href);
  const token = url.searchParams.get("newBoardRequest");
  if (!token) return false;
  try {
    url.searchParams.delete("newBoardRequest");
    history.replaceState(history.state, "", url);
    if (sessionStorage.getItem(workspaceNewBoardKey) !== `${season}:${token}`) return false;
    sessionStorage.removeItem(workspaceNewBoardKey);
    return true;
  } catch {
    return false;
  }
}

function rememberWorkspaceListView(destination, keepListView = true) {
  try {
    const toWinter = new URL(destination).searchParams.get("mode") === "hanjung";
    const summerRows = keepListView && toWinter && document.documentElement.dataset.season !== "hanjung" &&
      !boardListUnavailable && !initialCloudListLoading && boardList.length <= 400 ? summarizeSummerBoards(boardList) : undefined;
    const winterConfig = window.HANJUNG_CONFIG;
    sessionStorage.setItem(workspaceListViewKey, JSON.stringify({
      destination,
      search: keepListView && !elements.boardSearchBar.hidden ? elements.boardSearchInput.value : null,
      scrollTop: keepListView ? elements.boardList.scrollTop : 0,
      summerBytes: workspaceStorageBytes.seojung ?? carriedStorageBytes.seojung,
      winterBytes: winterConfig?.supabaseUrl && winterConfig.supabasePublishableKey
        ? undefined : workspaceStorageBytes.hanjung ?? carriedStorageBytes.hanjung,
      summerRows,
    }));
  } catch { /* Navigation remains available when tab storage is blocked. */ }
}

function restoreWorkspaceListView(season) {
  let view;
  try {
    const record = sessionStorage.getItem(workspaceListViewKey);
    sessionStorage.removeItem(workspaceListViewKey);
    view = JSON.parse(record);
  } catch { return; }
  if (view?.destination !== workspaceLocation.href) return;
  if (season === "hanjung" && Array.isArray(view.summerRows) && view.summerRows.length <= 400) {
    otherSeasonBoards = view.summerRows.filter(row => typeof row?.id === "string" && isValidDateKey(row.pourDate) &&
      typeof row.title === "string" && typeof row.searchText === "string" && Number.isInteger(row.completed) && Number.isInteger(row.total));
  }
  for (const [key, bytes] of [["seojung", view.summerBytes], ["hanjung", view.winterBytes]]) {
    if (Number.isFinite(bytes) && bytes >= 0 && workspaceStorageBytes[key] === undefined) carriedStorageBytes[key] = bytes;
  }
  renderWorkspaceStorage();
  if (typeof view.search === "string") {
    elements.boardSearchBar.hidden = false;
    elements.searchButton.setAttribute("aria-expanded", "true");
    elements.boardSearchInput.value = view.search;
    if (season === "seojung") boardSearchQuery = view.search;
  }
  if (Number.isFinite(view.scrollTop) && view.scrollTop > 0) pendingWorkspaceListScroll = view.scrollTop;
}

function prepareWorkspaceInventory(season) {
  return loadOtherSeasonBoardSummaries(season).then(result => ({ result }), error => ({ error }));
}

function bindWorkspaceLibrary(season, render, createBoard, guardNavigation, initialInventory) {
  const overviewToggle = document.getElementById("boardOverviewToggle");
  overviewToggle.addEventListener("click", () => {
    const open = overviewToggle.getAttribute("aria-expanded") !== "true";
    overviewToggle.setAttribute("aria-expanded", String(open));
    document.getElementById("boardOverview").hidden = !open;
  });
  const folders = document.getElementById("boardYearFilters");
  const openBoardFolder = document.getElementById("boardFolderLocationOpen");
  const add = elements.newBoardButton;
  syncStandardPanelSeason();
  renderNewBoardButton();
  const selectFolder = (year, leaf) => {
    if (leaf && year === workspaceFolder.year && leaf === workspaceFolder.season) return;
    if (!leaf && year === workspaceFolder.year && !workspaceFolder.season) workspaceFolder.year = "";
    else workspaceFolder.year = year;
    workspaceFolder.season = leaf;
    syncStandardPanelSeason();
    renderNewBoardButton();
    elements.boardSearchInput.value = "";
    if (season === "seojung") boardSearchQuery = "";
    const url = new URL(location.href);
    setWorkspaceFolderParams(url);
    try { history.replaceState(history.state, "", url); } catch { /* File navigation keeps its current in-memory folder. */ }
    pendingWorkspaceListScroll = null;
    elements.boardList.scrollTop = 0;
    render();
  };
  folders.addEventListener("click", event => {
    const button = event.target.closest("button[data-board-year]");
    if (button) selectFolder(button.dataset.boardYear, button.dataset.boardSeason || "");
  });
  openBoardFolder.addEventListener("click", () => {
    const year = openBoardFolder.dataset.boardYear;
    if (!year) return;
    selectFolder(year, season);
    const active = elements.boardList.querySelector('[aria-current="true"]');
    if (active) active.focus();
    else folders.querySelector(`[data-folder-key="${year}-${season}"]`)?.focus({ preventScroll: true });
  });
  add.addEventListener("click", () => {
    const targetSeason = workspaceFolder.season || season;
    if (targetSeason === season) return createBoard();
    void guardNavigation(add, () => {
      const url = getWorkspaceBoardUrl(targetSeason);
      const token = createShareCode();
      try {
        sessionStorage.setItem(workspaceNewBoardKey, `${targetSeason}:${token}`);
        url.searchParams.set("newBoardRequest", token);
      } catch { /* The target workspace can still open and create a board on demand. */ }
      rememberWorkspaceListView(url.href, false);
      location.assign(url);
    });
  });
  elements.boardList.addEventListener("click", event => {
    const link = event.target.closest("a[data-workspace-board]");
    if (!link || event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void guardNavigation(link, () => {
      rememberWorkspaceListView(link.href);
      location.assign(link.href);
    });
  });
  const releaseListScroll = () => { pendingWorkspaceListScroll = null; };
  elements.boardList.addEventListener("wheel", releaseListScroll, { passive: true });
  elements.boardList.addEventListener("pointerdown", releaseListScroll);
  elements.searchButton.addEventListener("click", releaseListScroll, { capture: true });
  elements.boardSearchInput.addEventListener("input", releaseListScroll, { capture: true });
  elements.clearSearchButton.addEventListener("click", releaseListScroll, { capture: true });
  let refreshSequence = 0;
  const refresh = async (inventoryRequest = prepareWorkspaceInventory(season)) => {
    const sequence = ++refreshSequence;
    const { result, error } = await inventoryRequest;
    if (sequence !== refreshSequence) return;
    const opposite = season === "seojung" ? "hanjung" : "seojung";
    if (result) {
      otherSeasonBoards = result.boards;
      otherSeasonListStatus = result.incomplete ? "partial" : "ready";
      updateWorkspaceStorage(opposite, result.bytes);
    } else {
      otherSeasonBoards = [];
      otherSeasonListStatus = "unavailable";
      updateWorkspaceStorage(opposite, null);
      console.warn("Could not read other photo boards", error);
    }
    render();
  };
  void refresh(initialInventory);
  if (season === "hanjung") window.addEventListener("workspace-summer-weather-change", render);
  if (season === "seojung") {
    let winterInventoryTimer;
    bindWinterBoardChanges(() => {
      window.clearTimeout(winterInventoryTimer);
      winterInventoryTimer = window.setTimeout(() => void refresh(), 150);
    });
  }
  window.addEventListener("online", () => {
    if (weatherLoadState === "error" && getWeatherFunctionUrl()) void loadWeatherData();
  });
  window.addEventListener("pageshow", event => { if (event.persisted) void refresh(); });
  const recheckRainHolds = (fromDate) => {
    if (weatherLoadState === "idle" || weatherLoadState === "loading" || !getWeatherFunctionUrl()) return;
    const today = getSeoulTodayDateKey();
    const isUnsettledHold = date => date >= fromDate && date < today && !getWeatherRecord(date)?.isFinal;
    const needsRecheck = season === "seojung"
      ? [state, ...boardList].some(board => getBoardCuringRecords(board).rainHoldDates.some(isUnsettledHold))
      : otherSeasonBoards.some(board => board.rainHoldDates?.some(isUnsettledHold));
    if (needsRecheck) void loadWeatherData({ recheck: true });
  };
  window.addEventListener("workspace-date-change", ({ detail: previousDate }) => {
    render();
    if (season === "seojung") renderSummerBoardOverview();
    recheckRainHolds(previousDate);
  });
  let pendingMorningRainCheck = null;
  const checkMorningRain = ({ previousDate, checkAfter }) => {
    if (weatherRequestStartedAt >= checkAfter) return;
    if (weatherLoadState === "loading") pendingMorningRainCheck = { previousDate, checkAfter };
    else recheckRainHolds(previousDate);
  };
  window.addEventListener("workspace-morning-rain-check", ({ detail }) => checkMorningRain(detail));
  window.addEventListener("workspace-summer-weather-settled", () => {
    if (!pendingMorningRainCheck) return;
    const check = pendingMorningRainCheck;
    pendingMorningRainCheck = null;
    checkMorningRain(check);
  });
  if (lastMorningRainCheck) checkMorningRain(lastMorningRainCheck);
}

function renderWorkspaceFolders(inventory) {
  const nav = document.getElementById("boardYearFilters");
  const year = workspaceFolder.year;
  renderSummerSeasonPeriod(year || getSeoulTodayDateKey().slice(0, 4));
  const years = [...new Set([
    year, getSeoulTodayDateKey().slice(0, 4), ...inventory.map(getBoardYear), ...otherSeasonBoards.map(getBoardYear),
  ].filter(Boolean))].sort().reverse();
  const icon = `<svg class="control-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v11H3z"/></svg>`;
  const markup = `<button type="button" class="workspace-folder" data-folder-key="all" data-board-year="" aria-pressed="${!year}">${icon}전체</button>` + years.map(value => {
    const expanded = value === year;
    const children = expanded ? `<div class="workspace-folder-children" id="board-folder-${value}">${Object.entries(workspaceSeasonNames).map(([season, name]) =>
      `<button type="button" class="workspace-folder" data-folder-key="${value}-${season}" data-board-year="${value}" data-board-season="${season}" aria-pressed="${workspaceFolder.season === season}">${icon}${name}</button>`).join("")}</div>` : "";
    return `<button type="button" class="workspace-folder" data-folder-key="${value}" data-board-year="${value}" aria-expanded="${expanded}"${expanded ? ` aria-controls="board-folder-${value}"` : ""}>${icon}${value}년</button>${children}`;
  }).join("");
  if (markup === renderedWorkspaceFolders) return;
  const focused = nav.contains(document.activeElement) && document.activeElement.dataset.folderKey;
  nav.innerHTML = markup;
  renderedWorkspaceFolders = markup;
  if (focused) nav.querySelector(`[data-folder-key="${focused}"]`)?.focus({ preventScroll: true });
}

function renderWorkspaceBoardRow({ id, season, pourDate, title, details = "", completed, total, method, weatherPending, showWeatherStatus = false,
  badges = [], active = false, canDelete = false, href = "" }) {
  const date = formatListDate(pourDate);
  const weatherStatus = showWeatherStatus ? weatherPending : "";
  const count = weatherPending && !completed ? "–" : completed;
  const progress = total == null ? "열어서 사진 확인"
    : weatherStatus ? (completed ? `${completed}/${total} · ${weatherStatus}` : weatherStatus)
      : `${count}/${total} 양생`;
  const complete = total > 0 && completed >= total;
  const label = [`${date} ${title} 사진대지 열기`, workspaceSeasonNames[season], progress, method, ...badges.map(badge => badge[1])].filter(Boolean).join(", ");
  const tag = href ? "a" : "button";
  const attributes = href
    ? `href="${escapeAttribute(href)}" data-workspace-board="${escapeAttribute(id)}"`
    : `type="button" data-board-code="${escapeAttribute(id)}" aria-current="${active}"`;
  return `<div class="board-list-item${active ? " active" : ""}" data-list-key="${escapeAttribute(`${season}:${id}`)}" data-pour-date="${escapeAttribute(pourDate || "")}">
    <${tag} class="board-open-button" ${attributes} aria-label="${escapeAttribute(label)}" title="${escapeAttribute([title, details].filter(Boolean).join("\n"))}">
      <span class="board-date">${escapeHtml(date)}</span>
      <span class="board-part">${escapeHtml(title)}</span>
      <span class="board-counts">
        <span class="board-primary-count">
          <span class="board-season-tag">${workspaceSeasonNames[season]}</span>
          <span class="board-count${complete ? " complete" : weatherStatus ? " is-pending" : ""}">${escapeHtml(progress)}</span>
        </span>
        ${badges.map(([className, text]) => `<span class="board-count ${className}">${escapeHtml(text)}</span>`).join("")}
        ${method ? `<span class="board-curing-method">${escapeHtml(method)}</span>` : ""}
      </span>
    </${tag}>
    ${canDelete ? `<button class="board-list-delete-button admin-only" type="button" data-delete-board-code="${escapeAttribute(id)}" title="사진대지 삭제" aria-label="${escapeAttribute(title)} 사진대지 삭제">×</button>` : ""}
  </div>`;
}

function renderWorkspaceBoardRows(currentRows, season, search, {
  emptyText, activeBoard, currentUnavailable = false, currentLoading = false, showOther = true, showWeatherStatus = false,
}) {
  const activeYear = getBoardYear(activeBoard);
  const folderNotice = document.getElementById("boardFolderLocation");
  folderNotice.hidden = !activeYear || !workspaceFolder.year || activeYear === workspaceFolder.year ||
    Boolean(workspaceFolder.season && workspaceFolder.season !== season);
  if (!folderNotice.hidden) {
    const text = document.getElementById("boardFolderLocationText");
    const message = `열린 대지는 ${activeYear}년 ${workspaceSeasonNames[season]} 폴더에 있습니다.`;
    if (text.textContent !== message) text.textContent = message;
    document.getElementById("boardFolderLocationOpen").dataset.boardYear = activeYear;
  }
  const target = elements.boardList;
  const scrollTop = pendingWorkspaceListScroll ?? target.scrollTop;
  const focused = target.contains(document.activeElement) ? document.activeElement : null;
  const opposite = season === "seojung" ? "hanjung" : "seojung";
  const waitingForCurrent = currentLoading && (!workspaceFolder.season || workspaceFolder.season === season);
  const includeOther = showOther && (!workspaceFolder.season || workspaceFolder.season === opposite);
  const waitingForOther = includeOther && otherSeasonListStatus === "loading";
  const markup = [...currentRows];
  if (includeOther) {
    const query = createBoardSearch(search);
    const matches = otherSeasonBoards.filter(board => (!workspaceFolder.year || getBoardYear(board) === workspaceFolder.year) &&
      matchesBoardSearch(query, board.pourDate, board.searchText || normalizeSearchText(board.title)));
    if (opposite === "seojung" && weatherLoadState === "idle") {
      const today = getSeoulTodayDateKey();
      if (matches.some(board => board.rainHoldDates?.some(date => date <= today))) {
        queueMicrotask(() => {
          if (weatherLoadState === "idle") void loadWeatherData();
        });
      }
    }
    for (const board of matches) {
      const progress = opposite === "seojung" && Array.isArray(board.rainHoldDates) && Number.isInteger(board.photoCompleted)
        ? resolveBoardCuringProgress(board) : {};
      markup.push(renderWorkspaceBoardRow({
        ...board, ...progress, season: opposite, href: getWorkspaceBoardUrl(opposite, board.id).href, showWeatherStatus,
        details: board.source === "device" ? "이 기기에 보관된 사진대지" : "",
      }));
    }
  }
  const newMarkup = markup.filter(html => !renderedWorkspaceRows.has(html));
  const template = document.createElement("template");
  if (newMarkup.length) template.innerHTML = newMarkup.join("");
  const parsedRows = new Map(newMarkup.map((html, index) => [html, template.content.children[index]]));
  const rowMarkup = new Map();
  const rows = markup.map(html => {
    const row = renderedWorkspaceRows.get(html) || parsedRows.get(html);
    rowMarkup.set(row, html);
    return row;
  });
  rows.sort((a, b) => b.dataset.pourDate.localeCompare(a.dataset.pourDate));
  const messages = [];
  if (currentUnavailable && (!workspaceFolder.season || workspaceFolder.season === season)) {
    messages.push(`${workspaceSeasonNames[season]} 목록을 읽지 못했습니다. 연결을 확인해 주세요.`);
  }
  if (includeOther && otherSeasonListStatus === "unavailable") messages.push(`${workspaceSeasonNames[opposite]} 목록을 확인하지 못했습니다.`);
  if (includeOther && otherSeasonListStatus === "partial") messages.push(`${workspaceSeasonNames[opposite]} 공유 목록을 모두 확인하지 못했습니다.`);
  if (!rows.length && (waitingForCurrent || waitingForOther)) {
    rows.push(workspaceListSkeleton.cloneNode(true));
  }
  if (!rows.length && !messages.length) messages.push(emptyText);
  for (const [index, message] of messages.entries()) {
    const notice = document.createElement("p");
    notice.className = "empty-list";
    notice.dataset.listKey = `status:${index}`;
    notice.setAttribute("role", "status");
    notice.textContent = message;
    rows.push(notice);
  }
  if (opposite === "hanjung" && workspaceFolder.season === opposite && window.HANJUNG_CONFIG?.supabaseUrl &&
      otherSeasonListStatus !== "loading") {
    const connection = document.createElement("a");
    const url = getWorkspaceBoardUrl(opposite);
    url.hash = "cloud-panel";
    connection.href = url.href;
    connection.dataset.workspaceBoard = "cloud-panel";
    connection.dataset.listKey = "connection:hanjung";
    connection.className = "workspace-board-connection";
    connection.textContent = "한중 공유 저장소 열기";
    rows.push(connection);
  }
  const previousRows = new Map(Array.from(target.children, row => [row.dataset.listKey, row]));
  const updatedCache = new Map();
  const nextRows = rows.map(row => {
    const previous = previousRows.get(row.dataset.listKey);
    const nextLink = row.firstElementChild;
    const priorLink = previous?.firstElementChild;
    if (nextLink?.matches("a[data-workspace-board]") && priorLink?.matches("a[data-workspace-board]") &&
        priorLink.href !== nextLink.href) priorLink.href = nextLink.href;
    const html = rowMarkup.get(row);
    if (previous === row || previous?.isEqualNode(row)) {
      if (html) updatedCache.set(html, previous);
      return previous;
    }
    if (previous) previous.replaceWith(row);
    if (html) updatedCache.set(html, row);
    return row;
  });
  renderedWorkspaceRows = updatedCache;
  const retainedRows = new Set(nextRows);
  for (const row of Array.from(target.children)) {
    if (!retainedRows.has(row)) row.remove();
  }
  let cursor = target.firstElementChild;
  for (const row of nextRows) {
    if (row === cursor) cursor = cursor.nextElementSibling;
    else target.insertBefore(row, cursor);
  }
  target.scrollTop = scrollTop;
  if (target.scrollTop >= scrollTop - 1 ||
      (!elements.mainLayout.inert && !waitingForCurrent && (!includeOther || otherSeasonListStatus !== "loading"))) {
    pendingWorkspaceListScroll = null;
  }
  if (focused && document.activeElement !== focused) Array.from(target.querySelectorAll("[data-board-code], [data-workspace-board]")).find(node =>
    (focused.dataset.boardCode && node.dataset.boardCode === focused.dataset.boardCode) ||
    (focused.dataset.workspaceBoard && node.dataset.workspaceBoard === focused.dataset.workspaceBoard))?.focus({ preventScroll: true });
}

function renderSelectedBoardOverview(season, board, progress, showWeatherStatus = false) {
  const overview = document.getElementById("boardOverview");
  const toggle = document.getElementById("boardOverviewToggle");
  const boardKey = board ? `${season}:${board.id || board.shareCode}` : "";
  if (overview.dataset.boardKey !== boardKey) {
    overview.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    overview.dataset.boardKey = boardKey;
  }
  toggle.hidden = !board;
  if (!board) return;
  const date = isValidDateKey(board.pourDate) ? board.pourDate : "";
  const dateNode = document.getElementById("boardOverviewDate");
  if (dateNode.dateTime !== date) dateNode.dateTime = date;
  const weatherStatus = showWeatherStatus ? progress.weatherPending : "";
  const count = progress.weatherPending && !progress.completed ? "–" : progress.completed;
  const hideProgressCount = Boolean(weatherStatus && !progress.completed);
  const progressCount = document.getElementById("boardOverviewProgress");
  progressCount.hidden = hideProgressCount;
  progressCount.title = progress.dayRange || "";
  for (const [id, value] of [
    ["boardOverviewSeasonLabel", `[${season}]`],
    ["boardOverviewTitle", normalizePourPartValue(board.pourPart ?? board.part).trim() || "작성 중인 대지"],
    ["boardOverviewDate", date ? formatBoardOverviewDate(date) : "미입력"],
    ["boardOverviewProgress", hideProgressCount ? "" : `${count}/${progress.total}`],
    ["boardOverviewProgressLabel", weatherStatus || "양생 진행"],
  ]) {
    const node = document.getElementById(id);
    if (node.textContent !== value) node.textContent = value;
  }
}

function normalizeBoardPeriodRange(from = "", to = "", { fromInvalid = false, toInvalid = false } = {}) {
  const range = { from: String(from ?? "").trim(), to: String(to ?? "").trim(), valid: true, message: "" };
  if (fromInvalid || (range.from && !isValidDateKey(range.from))) {
    return { ...range, valid: false, message: "시작일을 실제 날짜로 끝까지 입력해 주세요.", invalidFields: ["from"] };
  }
  if (toInvalid || (range.to && !isValidDateKey(range.to))) {
    return { ...range, valid: false, message: "종료일을 실제 날짜로 끝까지 입력해 주세요.", invalidFields: ["to"] };
  }
  if (range.from && range.to && range.from > range.to) {
    return { ...range, valid: false, message: "종료일은 시작일과 같거나 그 이후여야 합니다.", invalidFields: ["from", "to"] };
  }
  return range;
}

function getVisibleBoardList() {
  const source = workspaceFolder.year ? boardList.filter(board => getBoardYear(board) === workspaceFolder.year) : boardList;
  const searched = getBoardSearchFilteredList(source);
  if (!isAdminMode || !weatherMismatchFilterActive) return searched;
  return searched.filter((board) => getRainAuditStats([board]).mismatch > 0);
}

function getBoardSearchFilteredList(sourceBoards = boardList) {
  const query = createBoardSearch(boardSearchQuery);
  return query.text ? sourceBoards.filter(board => matchesBoardSearch(query, board.pourDate,
    board.searchText || normalizeSearchText(board.pourPart), normalizeSearchText(board.projectName))) : sourceBoards;
}

function getEmptyBoardListText() {
  if (isAdminMode && weatherMismatchFilterActive) return "기상청 0mm 불일치 대지가 없습니다.";
  if (normalizeSearchText(boardSearchQuery)) return "검색 결과가 없습니다.";
  if (workspaceFolder.year) return "이 폴더에 사진대지가 없습니다.";
  return PHOTO_BOARD_LIST_EMPTY_TEXT;
}

function scheduleBoardListRender() {
  cancelScheduledBoardListRender();
  const schedule = window.requestAnimationFrame
    ? window.requestAnimationFrame.bind(window)
    : (callback) => window.setTimeout(callback, 16);
  boardListRenderFrame = schedule(() => {
    boardListRenderFrame = 0;
    renderBoardList();
  });
}

function cancelScheduledBoardListRender() {
  if (!boardListRenderFrame) return;
  if (window.cancelAnimationFrame) {
    window.cancelAnimationFrame(boardListRenderFrame);
  } else {
    window.clearTimeout(boardListRenderFrame);
  }
  boardListRenderFrame = 0;
}

function toggleBoardSearch() {
  const willOpen = elements.boardSearchBar.hidden;
  elements.boardSearchBar.hidden = !willOpen;
  elements.searchButton.setAttribute("aria-expanded", String(willOpen));

  if (willOpen) {
    elements.boardSearchInput.focus();
    elements.boardSearchInput.select();
    return;
  }

  if (boardSearchQuery) {
    boardSearchQuery = "";
    elements.boardSearchInput.value = "";
    renderBoardList();
  }
  elements.boardSearchInput.blur();
}

function clearBoardSearch() {
  boardSearchQuery = "";
  elements.boardSearchInput.value = "";
  renderBoardList();
  elements.boardSearchInput.focus();
}

function handleBoardSearchInput() {
  const value = elements.boardSearchInput.value;
  if (applyAdminCode(value)) return;

  boardSearchQuery = value;
  scheduleBoardListRender();
}

function applyAdminCode(value) {
  // 검색창에 "관리자" 입력 시 관리자 모드 온/오프 토글.
  if (!isAdminCode(value)) return false;

  setAdminMode(!isAdminMode);
  boardSearchQuery = "";
  elements.boardSearchInput.value = "";
  renderBoardList();
  showToast(isAdminMode ? "관리자 모드를 켰습니다." : "관리자 모드를 껐습니다.");
  return true;
}

function isAdminCode(value) {
  const normalized = normalizeSearchText(value).replace(/["'`“”‘’]/g, "");
  return normalized === ADMIN_TOGGLE_CODE;
}

function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase("ko-KR")
    .replace(/\s+/g, "");
}

function createBoardSearch(value) {
  const text = normalizeSearchText(value);
  const raw = String(value || "").normalize("NFKC").trim();
  const digits = raw
    .replace(/\s*\([일월화수목금토](?:요일)?\)\s*$/, "")
    .replace(/(?:년|월)\s*/g, "-").replace(/일\s*$/, "").replace(/[.\/\s-]+$/g, "");
  const separated = digits.match(/^(\d{1,4})(?:[.\/\s-]+(\d{1,2}))?(?:[.\/\s-]+(\d{1,2}))?$/);
  let year, month, day;
  if (/^[12]\d{7}$/.test(digits)) {
    [year, month, day] = [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)];
  } else if (/^\d{6}$/.test(digits)) {
    if (/^\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/.test(digits)) {
      [year, month, day] = [`20${digits.slice(0, 2)}`, digits.slice(2, 4), digits.slice(4)];
    } else if (/^[12]\d{3}(?:0[1-9]|1[0-2])$/.test(digits)) {
      [year, month] = [digits.slice(0, 4), digits.slice(4)];
    }
  } else if (separated) {
    const [, first, second, third] = separated;
    if (/^[12]\d{3}$/.test(first)) [year, month, day] = [first, second, third];
    else if (third && first.length === 2) [year, month, day] = [`20${first}`, second, third];
    else if (!third && second && first.length < 3) [month, day] = [first, second];
    else if (!second && first.length === 4) [month, day] = [first.slice(0, 2), first.slice(2)];
    else if (/^\d{1,2}\s*월$/.test(raw)) month = first;
  }
  const validDate = (year || month) && (!month || (+month >= 1 && +month <= 12)) &&
    (!day || (+day >= 1 && +day <= 31));
  return { text, date: validDate ? [year, month?.padStart(2, "0"), day?.padStart(2, "0")] : null };
}

function matchesBoardSearch(query, date, ...fields) {
  if (!query.text || fields.some(field => field.includes(query.text))) return true;
  if (!query.date || !isValidDateKey(date)) return false;
  const parts = date.split("-");
  return query.date.every((part, index) => !part || part === parts[index]);
}

function createDayWorkspace(summary, grid, clearPaste) {
  let scope;
  let activeDay;
  let revealActive = false;
  const buttons = () => Array.from(summary.querySelectorAll("[data-summary-day]"));

  function prepare(nextScope, days, preferredDay) {
    const sameScope = scope === nextScope;
    if (!sameScope) {
      scope = nextScope;
      activeDay = preferredDay ?? days[0];
      revealActive = true;
    } else if (!days.includes(activeDay)) {
      activeDay = days.filter(day => day < activeDay).at(-1) ?? days[0];
      revealActive = true;
    }
    return sameScope;
  }

  function focusSelected() {
    buttons().find(button => Number(button.dataset.summaryDay) === activeDay)?.focus({ preventScroll: true });
  }

  function revealButton(button) {
    if (!button || !summary.clientWidth) return;
    const rail = summary.getBoundingClientRect();
    const edge = button.getBoundingClientRect();
    if (edge.left < rail.left) summary.scrollLeft += edge.left - rail.left;
    else if (edge.right > rail.right) summary.scrollLeft += edge.right - rail.right;
  }

  function sync() {
    const days = buttons();
    const activeIndex = days.findIndex(button => Number(button.dataset.summaryDay) === activeDay);
    const activeButton = days[activeIndex];
    for (const button of days) {
      const selected = Number(button.dataset.summaryDay) === activeDay;
      button.setAttribute("aria-pressed", String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    if (revealActive && activeButton) {
      revealButton(activeButton);
      revealActive = false;
    }
    for (const card of grid.querySelectorAll("[data-day-card]")) {
      const selected = Number(card.dataset.dayCard) === activeDay;
      card.hidden = !selected;
      card.classList.toggle("is-day-active", selected);
    }
  }

  function select(day, focus = false) {
    const button = buttons().find(item => Number(item.dataset.summaryDay) === day);
    if (!button) return;
    if (day !== activeDay) {
      clearPaste();
      activeDay = day;
      revealActive = true;
      sync();
    }
    if (focus) button.focus();
  }

  function step(direction, keyboard = false) {
    const days = buttons();
    const index = days.findIndex(button => Number(button.dataset.summaryDay) === activeDay);
    const next = index < 0 ? null : days[index + direction];
    if (!next) return false;
    select(Number(next.dataset.summaryDay));
    if (keyboard) {
      const card = grid.querySelector(".is-day-active");
      (card?.querySelector(".photo-preview button:not(:disabled)") ?? card?.querySelector("h3"))?.focus({ preventScroll: true });
    }
    return true;
  }

  function bind() {
    if (typeof ResizeObserver === "function") {
      let railWidth;
      new ResizeObserver(([entry]) => {
        const width = entry.contentRect.width;
        if (railWidth !== undefined && width !== railWidth) {
          revealButton(buttons().find(button => Number(button.dataset.summaryDay) === activeDay));
        }
        railWidth = width;
      }).observe(summary);
    }
    summary.addEventListener("click", event => {
      const button = event.target.closest("[data-summary-day]");
      if (button) select(Number(button.dataset.summaryDay));
    });
    summary.addEventListener("keydown", event => {
      const button = event.target.closest("[data-summary-day]");
      if (!button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const items = buttons();
      const index = items.indexOf(button);
      const offsets = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : index + offsets[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      const target = items[Math.min(items.length - 1, Math.max(0, next))];
      select(Number(target.dataset.summaryDay), true);
    });
    grid.addEventListener("keydown", event => {
      if (!event.target.closest(".photo-preview") || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1, true);
    });
    let pointer;
    let suppressClickUntil = 0;
    grid.addEventListener("pointerdown", event => {
      suppressClickUntil = 0;
      const surface = event.target.closest(".photo-preview");
      pointer = event.isPrimary && event.button === 0 && surface
        ? { id: event.pointerId, x: event.clientX, y: event.clientY, scope, day: activeDay } : null;
    });
    grid.addEventListener("pointercancel", event => {
      if (pointer?.id === event.pointerId) pointer = null;
    });
    grid.addEventListener("pointerleave", event => {
      if (event.pointerType === "mouse" && pointer?.id === event.pointerId) pointer = null;
    });
    grid.addEventListener("dragstart", event => {
      if (event.target.closest(".photo-preview")) event.preventDefault();
    });
    grid.addEventListener("pointerup", event => {
      if (pointer?.id !== event.pointerId) return;
      const start = pointer;
      pointer = null;
      if (start.scope !== scope || start.day !== activeDay) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      suppressClickUntil = performance.now() + 450;
      step(dx < 0 ? 1 : -1);
    });
    grid.addEventListener("click", event => {
      if (event.detail === 0 || performance.now() >= suppressClickUntil || !event.target.closest(".photo-preview")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    let wheel;
    grid.addEventListener("wheel", event => {
      const surface = event.target.closest(".photo-preview");
      if (!surface || event.ctrlKey || event.metaKey) return;
      const delta = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))) return;
      const units = event.deltaMode === 2 ? surface.clientWidth : event.deltaMode === 1 ? 16 : 1;
      const distance = delta * units;
      const direction = Math.sign(distance);
      const now = performance.now();
      if (!wheel || wheel.scope !== scope || now - wheel.time > 180 ||
          (wheel.direction !== direction && Math.abs(distance) >= 8)) {
        wheel = { scope, direction, delta: 0, stepped: false, time: now };
      }
      wheel.time = now;
      if (event.cancelable) event.preventDefault();
      if (wheel.stepped || wheel.direction !== direction) return;
      wheel.delta += Math.abs(distance);
      if (wheel.delta < 48) return;
      wheel.stepped = true;
      step(direction);
    }, { passive: false });
  }

  return { prepare, sync, select, bind, focusSelected };
}

function renderDayThumbnailContent(label, date, mediaStatus, image = "", photoStatus = "") {
  return `<span class="day-thumbnail-media">${image}<span class="day-thumbnail-status">${escapeHtml(mediaStatus)}</span></span>
    <span class="day-thumbnail-meta">
      <strong>${escapeHtml(label)}</strong>
      <small>${escapeHtml(date)}</small>
      ${photoStatus ? `<span class="summary-status">${escapeHtml(photoStatus)}</span>` : ""}
    </span>`;
}

function dayThumbnailRemoveButton(label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "day-thumbnail-remove";
  button.setAttribute("aria-label", `${label} 일차칸 삭제`);
  button.title = `${label} 일차칸 삭제`;
  button.textContent = "×";
  return button;
}

function renderDayCardHeader({ label, date, headingId = "", weatherButtons = "", extra = "" }) {
  return `<div class="day-card-header">
    <h3${headingId ? ` id="${escapeAttribute(headingId)}"` : ""} tabindex="-1">${escapeHtml(label)}</h3>
    ${weatherButtons ? `<div class="photo-day-toggles" role="group" aria-label="${escapeAttribute(label)} 양생 대기">${weatherButtons}</div>` : ""}
    <span class="date-pill">${escapeHtml(date)}</span>${extra}
  </div>`;
}

function renderPhotoFileLabel(action, inputId = "") {
  const path = action === "take"
    ? "M3 7h4l2-2h6l2 2h4v13H3zM12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
    : "M12 5v14M5 12h14";
  const tag = inputId ? "label" : "span";
  const target = inputId ? ` for="${escapeAttribute(inputId)}"` : "";
  return `<${tag} class="file-control-title"${target}>
    <svg class="control-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${PHOTO_FILE_LABELS[action]}</span>
  </${tag}>`;
}

function renderSummary() {
  renderSummerBoardOverview();
  const photoType = activePhotoType;
  const slots = days(photoType);
  const thumbFocus = elements.summaryList.contains(document.activeElement);
  const preferred = slots.filter(day => {
    const url = getTypedPhoto(getEntry(day), photoType).photoUrl;
    return url && photoAvailability.get(url) !== false;
  }).at(-1);
  const sameScope = summerDayWorkspace.prepare(`${state.shareCode}:${photoType}`, slots, preferred);
  const canRemove = Boolean(isAdminMode && state.shareCode && photoType === PHOTO_TYPES.CURING && slots.length > 1);
  const markup = slots
    .map((day) => {
      const entry = getEntry(day);
      const rainHold = photoType === PHOTO_TYPES.CURING && isRainHoldEntry(entry);
      const slotLabel = getPhotoSlotLabel(day, photoType);
      const completion = getEntryCompletionDisplay(entry, photoType, day, state.pourDate);
      const photo = getTypedPhoto(entry, photoType);
      const url = completion.statusText === PHOTO_UNAVAILABLE_TEXT ? "" : photo.photoUrl;
      const image = url ? `<img class="day-thumbnail-img" src="${escapeAttribute(url)}" alt="" crossorigin="anonymous" loading="lazy" decoding="async">` : "";
      const status = url ? "" : photo.photoUrl ? PHOTO_UNAVAILABLE_TEXT : rainHold ? RAIN_HOLD_THUMBNAIL_TEXT : PHOTO_MISSING_TEXT;
      const photoStatus = url && completion.statusText === "사전등록·미집계" ? completion.statusText : "";
      const remove = canRemove ? dayThumbnailRemoveButton(slotLabel) : null;
      if (remove) remove.dataset.removeDay = String(day);
      return `<div class="day-thumbnail-slot">
        <button class="summary-item day-thumbnail ${completion.complete ? "done" : ""} ${rainHold ? "rain-hold" : ""}" type="button" data-summary-day="${day}" aria-controls="dayCard-${day}">
          ${renderDayThumbnailContent(slotLabel, getPhotoSlotCompactLabel(day, photoType), status, image, photoStatus)}
        </button>${remove?.outerHTML || ""}
      </div>
      `;
    });
  if (!sameScope || renderedSummerSummary.length !== markup.length) {
    elements.summaryList.innerHTML = markup.join("");
  } else {
    markup.forEach((html, index) => {
      if (renderedSummerSummary[index] !== html) elements.summaryList.children[index].outerHTML = html;
    });
  }
  renderedSummerSummary = markup;
  summerDayWorkspace.sync();
  if (sameScope && thumbFocus) summerDayWorkspace.focusSelected();
}

function renderSummerBoardOverview() {
  const board = state.shareCode && !getCurrentCloudReadBlockReason() ? state : null;
  renderSelectedBoardOverview("서중", board, board && getBoardCuringProgress(board), isAdminMode);
}

function updateWorkspaceStorage(season, bytes) {
  if (workspaceStorageBytes[season] === bytes) return;
  workspaceStorageBytes[season] = bytes;
  carriedStorageBytes[season] = undefined;
  renderWorkspaceStorage();
}

function renderWorkspaceStorage() {
  const summer = workspaceStorageBytes.seojung === undefined ? carriedStorageBytes.seojung : workspaceStorageBytes.seojung;
  const winter = workspaceStorageBytes.hanjung === undefined ? carriedStorageBytes.hanjung : workspaceStorageBytes.hanjung;
  const values = [summer, winter];
  const available = values.filter(Number.isFinite);
  const pending = values.includes(undefined);
  const partial = available.length < values.length;
  const shownBytes = available.reduce((sum, value) => sum + value, 0);
  const hasEstimate = !pending && available.length > 0;
  const amount = `${summer > 0 ? "약 " : ""}${formatBytes(shownBytes)}`;
  const text = hasEstimate ? amount : pending ? "" : "확인 불가";
  if (elements.storageMeterText.textContent !== text) elements.storageMeterText.textContent = text;
  const gauge = document.getElementById("storageMeterGauge");
  const configuredMb = Number(config.storageLimitMb);
  const limit = Number.isFinite(configuredMb) && configuredMb > 0 ? configuredMb * 1024 ** 2 : STORAGE_DISPLAY_LIMIT_BYTES;
  if (gauge.max !== limit) gauge.max = limit;
  const fill = hasEstimate ? Math.min(shownBytes, limit) : 0;
  if (gauge.value !== fill) gauge.value = fill;
  const prefix = partial ? "확인된 일부 용량 · " : "";
  const description = hasEstimate ? `${prefix}표시 기준 ${formatBytes(limit)} 대비 ${Math.round(shownBytes / limit * 100)}%`
    : pending ? "용량 확인 중" : "전체 용량 확인 불가";
  gauge.title = description;
  gauge.setAttribute("aria-hidden", String(!hasEstimate));
  gauge.setAttribute("aria-valuetext", description);
}

function renderStorageMeter() {
  updateWorkspaceStorage("seojung", initialCloudListLoading ? undefined : boardListUnavailable ? null : getKnownPhotoBytes());
}

function renderWeatherHoldIcon(kind) {
  return `<span class="weather-hold-icon" data-weather-icon="${kind}" aria-hidden="true">${WEATHER_HOLD_ICONS[kind]}</span>`;
}

let renderedDayGrid = null;

function updateDayGridCards(gridHtml, sameBoardAndType) {
  const grid = elements.dayGrid;
  if (!sameBoardAndType) {
    grid.innerHTML = gridHtml;
    return;
  }

  const template = document.createElement("template");
  template.innerHTML = gridHtml;
  const currentCards = Array.from(grid.children);
  const nextCards = Array.from(template.content.children);
  if (currentCards.length !== nextCards.length || currentCards.some((card, index) =>
    card.dataset.dayCard !== nextCards[index].dataset.dayCard)) {
    grid.replaceChildren(template.content);
    return;
  }

  currentCards.forEach((card, index) => {
    const nextCard = nextCards[index];
    if (!card.dataset.dayCard || card.children.length !== nextCard.children.length) {
      if (!card.isEqualNode(nextCard)) card.replaceWith(nextCard);
      return;
    }
    if (card.className !== nextCard.className) card.className = nextCard.className;
    const retryUnavailable = card.classList.contains("photo-unavailable");
    const nextSections = Array.from(nextCard.children);
    // 기상 표시나 날짜가 바뀌어도 같은 사진과 파일 입력은 화면에 유지합니다.
    Array.from(card.children).forEach((section, sectionIndex) => {
      const nextSection = nextSections[sectionIndex];
      const retryPhoto = retryUnavailable && section.matches(".photo-preview") && section.querySelector("img");
      if (retryPhoto || !section.isEqualNode(nextSection)) section.replaceWith(nextSection);
    });
  });
}

function renderDayGrid() {
  const focusedId = document.activeElement?.id;
  const restoreFocus = focusedId && elements.dayGrid.contains(document.activeElement);
  const photoType = activePhotoType;
  const typeConfig = getPhotoTypeConfig(photoType);
  const canEditSlots = isAdminMode && photoType === PHOTO_TYPES.CURING;
  const maxSlotCount = dbClient ? CLOUD_MAX_DAY_SLOT_COUNT : MAX_DAY_SLOT_COUNT;
  const usePicker = prefersPhotoPicker();
  const emptySlotTitle = usePicker ? PHOTO_PICK_SLOT_TITLE : PHOTO_PASTE_SLOT_TITLE;
  const emptySlotAction = usePicker ? PHOTO_PICK_SLOT_TITLE : "사진 붙여넣기 대상 선택";
  let gridHtml = days(photoType)
    .map(day => {
      const entry = getEntry(day);
      const photo = getTypedPhoto(entry, photoType);
      const hasPhoto = Boolean(photo.photoUrl);
      const rainHold = photoType === PHOTO_TYPES.CURING && isRainHoldEntry(entry);
      const emptyPhotoText = getEmptyPhotoText(day, photoType);
      const slotLabel = getPhotoSlotLabel(day, photoType);
      const slotDateLabel = getPhotoSlotDateLabel(day, photoType);
      const completion = getEntryCompletionDisplay(entry, photoType, day, state.pourDate);
      const unavailable = completion.statusText === "사진 확인 필요";
      const unsupportedSlot = dbClient && day > CLOUD_MAX_DAY_SLOT_COUNT;
      const weatherButtons = photoType === PHOTO_TYPES.CURING
        ? `<button class="rain-toggle" type="button" data-rain-day="${day}" ${unsupportedSlot ? "disabled" : ""} aria-pressed="${rainHold}" title="${escapeAttribute(slotLabel)} 우천 대기 표시" aria-label="${escapeAttribute(slotLabel)} 우천 대기 표시">${renderWeatherHoldIcon("rain")}</button>`
        : "";
      return `
        <article class="day-card ${completion.complete ? "complete" : ""} ${completion.statusText === "사전등록·미집계" ? "pre-registered" : ""} ${unavailable ? "photo-unavailable" : ""} ${rainHold ? "rain-hold" : ""}" id="dayCard-${day}" data-day-card="${day}">
          ${renderDayCardHeader({ label: slotLabel, date: slotDateLabel, headingId: `dayHeading-${day}`,
            weatherButtons, extra: renderWeatherProof(day, rainHold) })}
          <div class="photo-preview" data-photo-slot="${day}">
            ${
              hasPhoto
                ? `<button class="photo-preview-button" type="button" data-preview-day="${day}" data-preview-type="${escapeAttribute(photoType)}" title="${escapeAttribute(slotLabel)} 사진 크게 보기">
                    <img src="${escapeAttribute(photo.photoUrl)}" alt="${escapeAttribute(slotLabel)} ${escapeAttribute(typeConfig.label)} 사진" crossorigin="anonymous" loading="lazy" decoding="async">
                  </button><span class="photo-load-message" ${unavailable ? "" : "hidden"}>${PHOTO_LOAD_ERROR_TEXT}</span>`
                : `<button class="empty-photo ${rainHold ? "rain-hold" : ""}" type="button" data-paste-day="${day}" title="${emptySlotTitle}" aria-label="${escapeAttribute(`${slotLabel} ${typeConfig.label} ${emptySlotAction}`)}" ${unsupportedSlot ? "disabled" : ""}><span>${escapeHtml(emptyPhotoText)}</span></button>`
            }
          </div>
          <div class="day-card-body">
            <div class="upload-row">
              <div class="file-control">
                ${renderPhotoFileLabel("take", `camera-${day}`)}
                <input id="camera-${day}" class="file-input" data-day="${day}" data-photo-type="${escapeAttribute(photoType)}" type="file" accept="image/*" capture="environment" ${unsupportedSlot ? "disabled" : ""} aria-label="${escapeAttribute(slotLabel)} ${escapeAttribute(typeConfig.label)} 사진 촬영">
              </div>
              <div class="file-control">
                ${renderPhotoFileLabel("choose", `gallery-${day}`)}
                <input id="gallery-${day}" class="file-input" data-day="${day}" data-photo-type="${escapeAttribute(photoType)}" type="file" accept="image/*" multiple ${unsupportedSlot ? "disabled" : ""} aria-label="${escapeAttribute(slotLabel)} ${escapeAttribute(typeConfig.label)} 사진 첨부">
              </div>
              ${
                hasPhoto && isAdminMode
                  ? `<button class="small-button danger-button" type="button" data-delete-day="${day}" data-delete-type="${escapeAttribute(photoType)}" aria-label="${escapeAttribute(`${slotLabel} ${typeConfig.label} 사진 삭제`)}">
                      <span class="button-icon" aria-hidden="true">×</span>
                      <span>삭제</span>
                    </button>`
                  : canEditSlots && state.shareCode && getDaySlotList().length > 1
                    ? `<button class="small-button danger-button" type="button" data-remove-day="${day}" aria-label="${escapeAttribute(slotLabel)} 일차칸 삭제">× 삭제</button>`
                    : ""
              }
            </div>
            ${unsupportedSlot ? `<p role="status">현재 공유 저장소는 5일차까지만 등록할 수 있습니다. 기존 자료는 유지됩니다.</p>` : ""}
            ${hasPhoto && isAdminMode ? `<div class="uploaded-meta admin-only">${renderUploadedMeta(photo)}</div>` : ""}
          </div>
        </article>
      `;
    })
    .join("");

  if (canEditSlots && getPhotoSlotList(photoType).length < maxSlotCount) {
    const addLabel = photoType === PHOTO_TYPES.TEMPERATURE ? "측정 추가" : "일차 추가";
    gridHtml += `
      <article class="day-card add-slot-card admin-only">
        <button type="button" class="add-slot-button" data-add-slot="${escapeAttribute(photoType)}" title="${escapeAttribute(addLabel)}">
          <span class="add-slot-plus" aria-hidden="true">＋</span>
          <span>${escapeHtml(addLabel)}</span>
        </button>
      </article>
    `;
  }

  const sameBoardAndType = renderedDayGrid?.shareCode === state.shareCode && renderedDayGrid.photoType === photoType;
  if (sameBoardAndType && renderedDayGrid.html === gridHtml && !elements.dayGrid.querySelector(".photo-unavailable img")) return;
  updateDayGridCards(gridHtml, sameBoardAndType);
  summerDayWorkspace.sync();
  renderedDayGrid = { shareCode: state.shareCode, photoType, html: gridHtml };
  if (restoreFocus && document.activeElement?.id !== focusedId) {
    const target = document.getElementById(focusedId);
    if (target && !target.closest("[hidden]")) target.focus({ preventScroll: true });
    else summerDayWorkspace.focusSelected();
  }

  if (pasteTarget) {
    const armed = getCurrentPasteSlot();
    if (armed) armed.classList.add("paste-armed");
    else clearPasteTarget();
  }
}

const PRINT_PREVIEW_VIEWPORT_MARGIN_PX = 200;

function observeWorkspacePreview(section, onVisibility, margin = 0) {
  const refresh = () => {
    const rect = section.getBoundingClientRect();
    onVisibility(rect.top < window.innerHeight + margin && rect.bottom > -margin);
  };

  if (typeof window.IntersectionObserver === "function") {
    const observer = new IntersectionObserver(([entry]) => onVisibility(entry.isIntersecting), { rootMargin: `${margin}px 0px` });
    observer.observe(section);
  } else {
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(() => {
        frame = 0;
        refresh();
      });
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  }
  refresh();
}

function setupPrintPreviewVisibility() {
  if (!elements.printArea) return;
  const previewSection = elements.printArea.closest(".preview-section") || elements.printArea;

  let previewScale = getPrintPreviewScale();
  const refreshAfterScaleChange = () => {
    const nextScale = getPrintPreviewScale();
    if (nextScale === previewScale) return;
    previewScale = nextScale;
    if (isPrintPreviewNearViewport) renderPrintArea();
  };
  const watchPixelDensity = () => {
    const query = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    query?.addEventListener?.("change", () => {
      refreshAfterScaleChange();
      watchPixelDensity();
    }, { once: true });
  };
  window.addEventListener("resize", refreshAfterScaleChange, { passive: true });
  watchPixelDensity();

  observeWorkspacePreview(previewSection, (near) => {
    if (isPrintPreviewNearViewport === near) return;
    isPrintPreviewNearViewport = near;
    if (near) renderPrintArea();
    else cancelScheduledPrintPreview();
  }, PRINT_PREVIEW_VIEWPORT_MARGIN_PX);
}

function cancelScheduledPrintPreview() {
  window.clearTimeout(printPreviewTimer);
  printPreviewTimer = null;
  scheduledPrintPreviewSignature = "";
}

function setPrintPreviewUpdating(updating) {
  if (updating) elements.printArea.setAttribute("aria-busy", "true");
  else elements.printArea.removeAttribute("aria-busy");
}

function renderPrintArea({ typing = false } = {}) {
  const dateIssue = getCurrentCloudBoardDateIssueReason();
  if (dateIssue || !state.shareCode || (dbClient && !state.boardId)) {
    cancelScheduledPrintPreview();
    printPreviewRenderToken += 1;
    showPrintPreviewMessage(dateIssue || PHOTO_PREVIEW_EMPTY_TEXT);
    return;
  }
  const hasCurrentPreview = displayedPrintImages && displayedPrintBoardKey === state.shareCode &&
    displayedPrintPhotoType === activePhotoType && displayedPrintPourDate === state.pourDate;
  const countUnavailable = countObservedPrintPhotoFailures();

  // 화면 밖에 남아 있는 미리보기만 확인해, 다시 보일 때 오래된 출력이 최신처럼 보이지 않게 합니다.
  if (!isPrintPreviewNearViewport) {
    cancelScheduledPrintPreview();
    if (countUnavailable) {
      renderPrintPreviewImages([], countUnavailable);
    } else if (!hasCurrentPreview) {
      showPrintPreviewMessage("아래로 이동하면 출력 미리보기를 준비합니다.");
    } else if (displayedPrintSignature !== getPrintImageSignature()) {
      setPrintPreviewUpdating(true);
    } else {
      setPrintPreviewUpdating(false);
    }
    return;
  }

  const signature = getPrintImageSignature();
  if (printImageCache.signature === signature && Array.isArray(printImageCache.images) && !printImageCache.failedCount && !countUnavailable) {
    cancelScheduledPrintPreview();
    renderPrintPreviewImages(printImageCache.images);
    return;
  }

  if (countUnavailable) renderPrintPreviewImages([], countUnavailable);
  else if (hasCurrentPreview) setPrintPreviewUpdating(true);
  else showPrintPreviewMessage("출력 미리보기 준비 중");
  if (scheduledPrintPreviewSignature === signature) return;
  cancelScheduledPrintPreview();
  const token = printPreviewRenderToken;
  if (activePrintPreviewSignatures.get(signature) === token) return;
  scheduledPrintPreviewSignature = signature;
  printPreviewTimer = window.setTimeout(async () => {
    cancelScheduledPrintPreview();
    if (token !== printPreviewRenderToken || !isPrintPreviewNearViewport || signature !== getPrintImageSignature()) return;
    activePrintPreviewSignatures.set(signature, token);
    try {
      const { images, failedCount, signature: builtSignature } = await getPrintPageImages(token);
      if (token !== printPreviewRenderToken || !isPrintPreviewNearViewport || !builtSignature || builtSignature !== getPrintImageSignature()) return;
      renderPrintPreviewImages(images, failedCount);
    } catch (error) {
      console.error(error);
      if (token !== printPreviewRenderToken || signature !== getPrintImageSignature()) return;
      showPrintPreviewMessage("출력 미리보기를 만들지 못했습니다.");
    } finally {
      if (activePrintPreviewSignatures.get(signature) === token) activePrintPreviewSignatures.delete(signature);
    }
  }, typing ? PRINT_PREVIEW_EDIT_DELAY_MS : 0);
}

function setWorkspacePreviewMessage(area, message) {
  previewHeaders.delete(area);
  updateWorkspacePreviewTextDetails(null);
  const current = area.firstElementChild;
  if (area.childElementCount === 1 && current.classList.contains("print-render-loading") &&
      current.textContent === message) return;
  const notice = document.createElement("div");
  notice.className = "print-render-loading";
  notice.setAttribute("role", "status");
  notice.textContent = message;
  area.replaceChildren(notice);
}

function createWorkspacePreviewImage(src, position, evidence = false) {
  const image = document.createElement("img");
  image.className = "print-raster-page";
  image.width = Math.round(PRINT_PAGE_WIDTH_MM * PRINT_MM_SCALE_EXPORT);
  image.height = Math.round(PRINT_PAGE_HEIGHT_MM * PRINT_MM_SCALE_EXPORT);
  image.loading = position === 1 ? "eager" : "lazy";
  image.decoding = "async";
  image.alt = evidence ? "기상청 예보 증빙" : `사진대지 ${position}쪽`;
  image.src = src;
  return image;
}

const previewHeaders = new WeakMap();

function renderWorkspacePreviewPages(area, pages, printContext, hasEvidence = false) {
  const frames = pages.map((src, index) => {
    const evidence = hasEvidence && index === pages.length - 1;
    const frame = document.createElement("div");
    frame.className = "print-preview-page";
    if (!evidence) frame.dataset.photoPage = "";
    frame.append(createWorkspacePreviewImage(src, index + 1, evidence));
    return frame;
  });
  previewHeaders.set(area, { projectName: printContext.projectName, pourPart: printContext.pourPart, date: printContext.pourDate });
  area.replaceChildren(...frames);
  updateWorkspacePreviewPourDate(area);
}

function updateWorkspacePreviewPourDate(area) {
  const header = previewHeaders.get(area);
  updateWorkspacePreviewTextDetails(header);
  if (!header || !isValidDateKey(header.date)) return;
  for (const frame of area.querySelectorAll("[data-photo-page]")) {
    let layer = frame.querySelector(".print-preview-pour-date");
    if (!layer && printPourDateVisible) {
      if (!header.layer) {
        const previousScale = printMmScale;
        printMmScale = PRINT_MM_SCALE_EXPORT;
        try {
          const rowY = getPrintProjectNameY();
          const top = Math.floor(rowY) - 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(printMm(PRINT_PAGE_WIDTH_MM));
          canvas.height = Math.ceil(printMm(5)) + 1;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.translate(0, -top);
          drawPrintProjectName(ctx, { projectName: header.projectName, pourDate: header.date, showPourDate: true });
          header.layer = document.createElement("img");
          header.layer.className = "print-preview-pour-date";
          header.layer.alt = `타설일 ${header.date}`;
          header.layer.style.top = `${100 * top / Math.round(printMm(PRINT_PAGE_HEIGHT_MM))}%`;
          header.layer.src = canvas.toDataURL();
        } finally {
          printMmScale = previousScale;
        }
      }
      layer = header.layer.cloneNode();
      frame.append(layer);
    }
    if (layer) layer.hidden = !printPourDateVisible;
  }
}

function updateWorkspacePreviewTextDetails(header) {
  const details = document.getElementById("previewTextDetails");
  const lines = [];
  if (header) {
    if (isPrintProjectNameOverflowing(header.projectName, header.date, printPourDateVisible)) {
      lines.push(`전체 현장명 · ${normalizeProjectName(header.projectName)}`);
    }
    if (isPrintMainTextOverflowing(header.pourPart)) {
      lines.push(`전체 타설부위 · ${normalizePourPartValue(header.pourPart)}`);
    }
    if (lines.length && printPourDateVisible && isValidDateKey(header.date)) {
      lines.push(`타설일 · ${header.date}`);
    }
  }
  details.textContent = lines.join("\n");
  details.hidden = !lines.length;
}

function showPrintPreviewMessage(message) {
  setPrintPreviewUpdating(false);
  displayedPrintBoardKey = "";
  displayedPrintPhotoType = "";
  displayedPrintPourDate = "";
  displayedPrintSignature = "";
  displayedPrintImages = null;
  setWorkspacePreviewMessage(elements.printArea, message);
}

function renderPrintPreviewImages(images, failedCount = 0) {
  const dateIssue = getCurrentCloudBoardDateIssueReason();
  if (dateIssue) {
    showPrintPreviewMessage(dateIssue);
    return;
  }
  if (failedCount > 0) {
    showPrintPreviewMessage(`등록 사진 ${failedCount}장을 불러오지 못했습니다. 사진과 연결 상태를 확인한 뒤 다시 시도해 주세요.`);
    return;
  }
  if (!images.length) {
    showPrintPreviewMessage(`${getPhotoTypeConfig(activePhotoType).sectionTitle} 미등록`);
    return;
  }

  setPrintPreviewUpdating(false);
  if (displayedPrintImages === images && displayedPrintBoardKey === state.shareCode &&
      displayedPrintPhotoType === activePhotoType) return;
  displayedPrintBoardKey = state.shareCode;
  displayedPrintPhotoType = activePhotoType;
  displayedPrintPourDate = state.pourDate;
  displayedPrintSignature = printImageCache.signature;
  displayedPrintImages = images;
  renderWorkspacePreviewPages(elements.printArea, images, state);
}

function getPrintTextLengthScore(text) {
  return Array.from(String(text)).reduce((score, char) => {
    return score + (char.charCodeAt(0) <= 0x7f ? 0.55 : 1);
  }, 0);
}

function renderUploadedMeta(photo) {
  if (!photo.photoUrl) return "";
  const verifiedTime = photo.verifiedAt ? formatDateTime(photo.verifiedAt) : "";
  const uploadedTime = photo.uploadedAt ? formatDateTime(photo.uploadedAt) : "";
  if (photo.verifiedAtSource === "server" && verifiedTime) {
    return `서버 검증 ${escapeHtml(verifiedTime)} · 자동 압축`;
  }
  if (photo.verifiedAtSource === "device" && verifiedTime) {
    return `기기 등록 ${escapeHtml(verifiedTime)} · 서버 검증 아님 · 자동 압축`;
  }
  if (verifiedTime) {
    return `기존 등록 ${escapeHtml(verifiedTime)} · 검증 출처 미확인 · 자동 압축`;
  }
  if (uploadedTime) {
    return `등록 ${escapeHtml(uploadedTime)} · 서버 검증 전 · 자동 압축`;
  }
  return "등록일시 없음 · 서버 검증 전 · 자동 압축";
}

function openPhotoViewer(day, photoType = activePhotoType) {
  const normalizedType = normalizePhotoType(photoType);
  const typeConfig = getPhotoTypeConfig(normalizedType);
  const photo = getTypedPhoto(getEntry(day), normalizedType);
  if (!photo.photoUrl) return;

  lastPhotoViewerTrigger = document.activeElement;
  elements.photoViewer.setAttribute("aria-label", "사진 크게 보기");
  // 그리드·인쇄 로더와 같은 CORS 캐시 항목을 쓰도록 맞춥니다. (같은 사진 중복 다운로드 방지)
  elements.photoViewerImage.crossOrigin = "anonymous";
  elements.photoViewerImage.src = photo.photoUrl;
  elements.photoViewerImage.alt = `${getPhotoSlotLabel(day, normalizedType)} ${typeConfig.label} 사진`;
  elements.photoViewer.hidden = false;
  document.body.classList.add("viewer-open");
  elements.photoViewerClose.focus();
}

function closePhotoViewerOnBackdrop(event) {
  if (event.target === elements.photoViewer) {
    closePhotoViewer();
  }
}

function closePhotoViewer() {
  const wasOpen = !elements.photoViewer.hidden;
  elements.photoViewer.hidden = true;
  elements.photoViewerImage.removeAttribute("src");
  elements.photoViewerImage.alt = "";
  document.body.classList.remove("viewer-open");
  if (wasOpen && lastPhotoViewerTrigger?.isConnected && typeof lastPhotoViewerTrigger.focus === "function") {
    lastPhotoViewerTrigger.focus();
  }
  lastPhotoViewerTrigger = null;
}

function createPrintRenderContext(photoType = activePhotoType) {
  const normalizedType = normalizePhotoType(photoType);
  const entries = createPrintEntriesSnapshot(state.entries);
  const settings = normalizeBoardSettings(state.settings);
  const slots = getPhotoSlotList(normalizedType, entries, settings);
  const pourDate = state.pourDate || "";
  return {
    shareCode: state.shareCode || "",
    boardId: state.boardId || null,
    projectName: normalizeProjectName(state.projectName || DEFAULT_PROJECT_NAME),
    pourPart: normalizePourPartValue(state.pourPart),
    pourDate,
    showPourDate: printPourDateVisible,
    photoType: normalizedType,
    entries,
    settings,
    slots,
    rainAuditStatuses: getPrintRainAuditStatuses(entries, slots, pourDate, normalizedType),
    rainEvidenceNotices: getPrintRainEvidenceNotices(entries, slots, pourDate, normalizedType),
  };
}

function createPrintEntriesSnapshot(entries) {
  const snapshot = {};
  getEntryItems(entries).forEach(({ entry, dayNo }) => {
    if (!dayNo || !entry) return;
    const curingPhoto = getTypedPhoto(entry, PHOTO_TYPES.CURING);
    const photos = {};
    Object.values(PHOTO_TYPES).forEach((photoType) => {
      if (photoType === PHOTO_TYPES.CURING) return;
      photos[photoType] = { ...getTypedPhoto(entry, photoType) };
    });
    snapshot[dayNo] = {
      dayNo,
      ...curingPhoto,
      rainHold: isRainHoldEntry(entry),
      photos,
    };
  });
  return snapshot;
}

function getPrintRainAuditStatuses(entries, slots, pourDate, photoType = activePhotoType, capturedStatuses = null) {
  const statuses = {};
  if (normalizePhotoType(photoType) !== PHOTO_TYPES.CURING) return statuses;
  slots.forEach((day) => {
    if (!isRainHoldEntry(entries?.[day])) return;
    statuses[day] = capturedStatuses && Object.prototype.hasOwnProperty.call(capturedStatuses, day)
      ? capturedStatuses[day]
      : getRainAuditStatus(pourDate, day);
  });
  return statuses;
}

function getPrintRainEvidenceNotices(entries, slots, pourDate, photoType = activePhotoType) {
  const notices = {};
  if (!weatherHasSuccessfulLoad || normalizePhotoType(photoType) !== PHOTO_TYPES.CURING) return notices;
  const previousSnapshot = weatherLoadState !== "loaded" || Boolean(weatherLiveWarning);
  slots.forEach((day) => {
    if (!isRainHoldEntry(entries?.[day])) return;
    const previous = getWeatherRecord(getDateKeyForPourDay(pourDate, day));
    if (!previous || (!previousSnapshot && !previous.retained)) return;
    const fetchedAt = previous.fetchedAt || (previous.retained ? "" : weatherFetchedAt);
    notices[day] = Number.isFinite(Date.parse(fetchedAt))
      ? `이전 기상자료 · ${formatDateTime(fetchedAt)} 조회`
      : "이전 기상자료 · 조회 시각 미확인";
  });
  return notices;
}

function getPrintImageSignature(printContext = null, exportSignature = false) {
  const photoType = printContext?.photoType || activePhotoType;
  const printSlots = getPrintSlots(photoType, printContext);
  const entriesSource = printContext?.entries || state.entries;
  const entries = printSlots.map((day) => {
    const entry = entriesSource?.[day] || {};
    const photo = getTypedPhoto(entry, photoType);
    return [
      day,
      photo.photoUrl || "",
      photo.uploadedAt || "",
      photo.verifiedAt || "",
      photo.verifiedAtSource || "",
      photo.capturedAt || "",
      photoType === PHOTO_TYPES.CURING && isRainHoldEntry(entry),
    ];
  });

  return JSON.stringify({
    shareCode: printContext?.shareCode ?? state.shareCode,
    photoType,
    projectName: printContext?.projectName ?? state.projectName ?? "",
    pourPart: printContext?.pourPart ?? state.pourPart ?? "",
    pourDate: printContext?.pourDate ?? state.pourDate ?? "",
    showPourDate: exportSignature && (printContext?.showPourDate ?? printPourDateVisible),
    printSlots,
    entries,
    rainAuditStatuses: getPrintRainAuditStatuses(
      entriesSource,
      printSlots,
      printContext?.pourDate ?? state.pourDate,
      photoType,
      printContext?.rainAuditStatuses,
    ),
    rainEvidenceNotices: printContext?.rainEvidenceNotices ??
      getPrintRainEvidenceNotices(entriesSource, printSlots, printContext?.pourDate ?? state.pourDate, photoType),
    dayLabels: getNormalizedBoardSettings(printContext?.settings || state.settings).dayLabels,
    // 브라우저 확대/모니터 이동으로 화소 밀도가 바뀌면 미리보기를 다시 그립니다.
    previewScale: getPrintPreviewScale(),
  });
}

function getPrintSlots(photoType = activePhotoType, printContext = null) {
  const normalizedType = normalizePhotoType(photoType);
  const entries = printContext?.entries || state.entries;
  const settings = printContext?.settings || state.settings;
  const slots = printContext?.slots || getPhotoSlotList(normalizedType, entries, settings);
  if (normalizedType === PHOTO_TYPES.CURING) return [...slots];

  return slots.filter((day) => hasEntryPhoto(entries?.[day] || {}, normalizedType));
}

function getPrintPageGroups(photoType = activePhotoType, printContext = null) {
  const normalizedType = normalizePhotoType(photoType);
  // 일차 수에 맞춰 페이지 그룹을 동적으로 구성(페이지당 PRINT_PAGE_GROUP_SIZE일차).
  const slots = getPrintSlots(normalizedType, printContext);
  const groups = [];
  for (let index = 0; index < slots.length; index += PRINT_PAGE_GROUP_SIZE) {
    const group = slots.slice(index, index + PRINT_PAGE_GROUP_SIZE);
    while (group.length < PRINT_PAGE_GROUP_SIZE) group.push(null);
    groups.push(group);
  }
  return groups;
}

// 미리보기 배율 = 화면에 실제로 표시되는 화소수에 맞춤(고해상도 화면은 인쇄본과 동일한 6배).
// 이보다 크게 그리면 화면에서 축소돼 버려지는 화소를 인코딩하느라 시간만 씁니다.
function getPrintPreviewScale() {
  const dpr = window.devicePixelRatio || 1;
  return clamp(Math.ceil(PRINT_PREVIEW_SCALE_PER_DPR * dpr), PRINT_PREVIEW_MIN_SCALE, PRINT_MM_SCALE_EXPORT);
}

// 화면 미리보기용(캐시함)
async function getPrintPageImages(token) {
  const printContext = createPrintRenderContext();
  printContext.showPourDate = false;
  const signature = getPrintImageSignature(printContext);
  if (printImageCache.signature === signature && Array.isArray(printImageCache.images) && !printImageCache.failedCount && !countObservedPrintPhotoFailures()) {
    return { images: printImageCache.images, failedCount: printImageCache.failedCount || 0, signature };
  }

  const isCurrent = () => token === printPreviewRenderToken && !getCurrentCloudBoardDateIssueReason() &&
    getPrintImageSignature() === signature;
  const result = await buildPrintPageImages({
    scale: getPrintPreviewScale(),
    quality: PRINT_PREVIEW_JPEG_QUALITY,
    printContext,
    // 중단 기준은 "내용이 바뀌었는가"입니다.
    // 렌더 토큰으로 판단하면 다른 렌더가 잠깐 끼어들기만 해도 다 만든 결과를 버리고
    // 캐시도 못 채워서, 렌더가 잦을 때 미리보기가 "준비 중"에서 안 넘어갑니다.
    shouldAbort: () => !isCurrent(),
  });
  if (result.aborted || !isCurrent()) return { images: [], failedCount: 0, signature: "" };
  if (!result.failedCount && printImageCache.signature === signature && !printImageCache.failedCount) {
    return { images: printImageCache.images, failedCount: 0, signature };
  }

  printImageCache = { signature, images: result.images, failedCount: result.failedCount };
  return { images: result.images, failedCount: result.failedCount, signature };
}

// PDF/인쇄용(고해상도). 사용자가 버튼을 누른 순간에만 만들고 캐시하지 않습니다.
async function getPrintExportImages(printContext = createPrintRenderContext()) {
  const result = await buildPrintPageImages({
    scale: PRINT_MM_SCALE_EXPORT,
    quality: PRINT_EXPORT_JPEG_QUALITY,
    printContext,
  });
  return { images: result.images, failedCount: result.failedCount };
}

async function buildPrintPageImages({ scale, quality, shouldAbort = null, printContext = createPrintRenderContext() } = {}) {
  const photoType = printContext.photoType;
  const groups = getPrintPageGroups(photoType, printContext);
  const photos = await loadPrintPhotos(photoType, printContext);
  if (shouldAbort && shouldAbort()) return { images: [], failedCount: 0, aborted: true };

  const failedCount = countPrintPhotoFailures(photos);
  if (failedCount > 0) return { images: [], failedCount, aborted: false };
  const images = [];
  for (const group of groups) {
    // 페이지를 하나씩 순차 처리해 한 번에 여러 캔버스가 메모리에 남지 않게 합니다.
    images.push(await createPrintPageImage(group, photos, photoType, { scale, quality, printContext }));
    if (shouldAbort && shouldAbort()) return { images: [], failedCount: 0, aborted: true };
  }

  return { images, failedCount, aborted: false };
}

async function loadPrintPhotos(photoType = activePhotoType, printContext = null) {
  const normalizedType = normalizePhotoType(photoType);
  const entries = printContext?.entries || state.entries;
  const slots = getPrintSlots(normalizedType, printContext);
  let changed = false;
  const photoPairs = await Promise.all(
    slots.map(async (day) => {
      const photoUrl = getTypedPhoto(entries?.[day] || {}, normalizedType).photoUrl;
      if (!photoUrl) return [day, { image: null, failed: false }];
      const image = await loadPrintPhoto(photoUrl);
      if (!printContext || printContext.shareCode === state.shareCode) {
        const wasUnavailable = photoAvailability.get(photoUrl) === false;
        recordPhotoAvailability(photoUrl, Boolean(image));
        changed ||= wasUnavailable !== !image;
      }
      return [day, { image, failed: !image }];
    })
  );
  if (changed) refreshPhotoAvailabilityDisplay();

  return Object.fromEntries(photoPairs);
}

function countObservedPrintPhotoFailures() {
  return getPrintSlots().filter((day) =>
    photoAvailability.get(getTypedPhoto(state.entries[day] || {}, activePhotoType).photoUrl) === false).length;
}

function countPrintPhotoFailures(photos) {
  return Object.values(photos || {}).filter((info) => info && info.failed).length;
}

function loadPrintPhoto(src) {
  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      image.onload = null;
      image.onerror = null;
      resolve(result);
    };
    const timeoutId = window.setTimeout(() => {
      finish(null);
      image.removeAttribute?.("src");
    }, PRINT_PHOTO_LOAD_TIMEOUT_MS);
    if (!String(src).startsWith("data:")) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = src;
  });
}

// PNG + 동기 toDataURL은 페이지당 수백 ms~수 초 동안 화면을 통째로 멈춥니다.
// 비동기 toBlob + JPEG으로 바꿔 메인스레드를 놓아주고, 용량도 3~8배 줄입니다.
async function createPrintPageImage(group, photos, photoType = activePhotoType, options = {}) {
  const scale = options.scale || PRINT_MM_SCALE_EXPORT;
  const quality = options.quality || PRINT_EXPORT_JPEG_QUALITY;

  const canvas = drawPrintPage(group, photos, true, photoType, scale, options.printContext || null);
  return await canvasToJpegDataUrl(canvas, quality);
}

async function canvasToJpegDataUrl(canvas, quality) {
  try {
    let dataUrl = "";
    try {
      dataUrl = await blobToDataUrl(await canvasToJpegBlob(canvas, quality));
    } catch (error) {
      // 일부 모바일 브라우저에서 toBlob이 null을 주는 경우가 있어 동기 방식으로 한 번 더 시도합니다.
      console.warn("toBlob JPEG 변환 실패. toDataURL로 대체합니다.", error);
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    if (typeof dataUrl !== "string" || !/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]/.test(dataUrl)) {
      throw new Error("출력 페이지의 이미지 변환 결과를 확인하지 못했습니다.");
    }
    return dataUrl;
  } finally {
    // 실패한 페이지도 큰 픽셀 버퍼를 놓아 반복 시도의 메모리 압박을 줄입니다.
    canvas.width = 1;
    canvas.height = 1;
  }
}

function printMm(value) {
  return value * printMmScale;
}

function printPt(value) {
  return printPtAtScale(value, printMmScale);
}

function printPtAtScale(value, scale) {
  return value * (25.4 / 72) * scale;
}

function drawPrintPage(
  group,
  photos,
  allowPhotos,
  photoType = activePhotoType,
  scale = PRINT_MM_SCALE_EXPORT,
  printContext = null
) {
  // 그리는 동안만 배율을 바꿉니다. 아래 그리기 호출은 전부 동기라 중간에 섞이지 않습니다.
  const previousScale = printMmScale;
  printMmScale = scale;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(printMm(PRINT_PAGE_WIDTH_MM));
    canvas.height = Math.round(printMm(PRINT_PAGE_HEIGHT_MM));

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawPrintTitle(ctx);
    drawPrintProjectName(ctx, printContext);
    drawPrintTable(ctx, group, photos, allowPhotos, photoType, printContext);
    return canvas;
  } finally {
    printMmScale = previousScale;
  }
}

function drawPrintTitle(ctx) {
  const pageWidth = printMm(PRINT_PAGE_WIDTH_MM);
  const titleY = printMm(PRINT_TITLE_TOP_MARGIN_MM);
  const fontPx = printPt(22);

  ctx.save();
  ctx.fillStyle = "#000000";
  ctx.font = `900 ${fontPx}px "HYHeadLine-M", "Malgun Gothic", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("사 진 대 지", pageWidth / 2, titleY);

  const metrics = ctx.measureText("사 진 대 지");
  const underlineY = titleY + fontPx + printMm(1);
  ctx.lineWidth = printMm(0.45);
  ctx.strokeStyle = "#000000";
  ctx.beginPath();
  ctx.moveTo(pageWidth / 2 - metrics.width / 2, underlineY);
  ctx.lineTo(pageWidth / 2 + metrics.width / 2, underlineY);
  ctx.stroke();
  ctx.restore();
}

function getPrintProjectNameY() {
  return printMm(PRINT_TITLE_TOP_MARGIN_MM + 22 * 25.4 / 72 + 16.9 - 5.8);
}

function drawPrintProjectName(ctx, printContext = null) {
  const tableX = printMm((PRINT_PAGE_WIDTH_MM - PRINT_TABLE_WIDTH_MM) / 2);
  const fontPx = printPt(11);
  const textY = getPrintProjectNameY();

  ctx.save();
  ctx.fillStyle = "#000000";
  ctx.font = `${fontPx}px "Batang", "HCR Batang", serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const { text, date, maxWidth, siteWidth } = getPrintProjectNameLine(
    ctx, printContext?.projectName ?? state.projectName ?? DEFAULT_PROJECT_NAME,
    printContext?.pourDate ?? state.pourDate, printContext?.showPourDate ?? printPourDateVisible, printMmScale,
  );
  const truncated = ctx.measureText(text).width > siteWidth;
  ctx.fillText(fitPrintCanvasText(ctx, text, siteWidth, truncated ? "…" : ""), tableX, textY);
  if (date) {
    ctx.textAlign = "right";
    ctx.fillText(date, tableX + maxWidth, textY);
  }
  ctx.restore();
}

function getPrintProjectNameLine(ctx, projectName, pourDate, showPourDate, scale) {
  const text = `□ ${normalizeProjectName(projectName)}`;
  const date = showPourDate && isValidDateKey(pourDate) ? `타설일 ${pourDate}` : "";
  const maxWidth = PRINT_TABLE_WIDTH_MM * scale;
  const siteWidth = date ? maxWidth - ctx.measureText(date).width - 4 * scale : maxWidth;
  return { text, date, maxWidth, siteWidth };
}

function bindPrintPourDateToggle(area) {
  const button = document.getElementById("printPourDateButton");
  button.setAttribute("aria-pressed", String(printPourDateVisible));
  button.addEventListener("click", () => {
    printPourDateVisible = !printPourDateVisible;
    button.setAttribute("aria-pressed", String(printPourDateVisible));
    try { localStorage.setItem(PRINT_POUR_DATE_KEY, printPourDateVisible ? "1" : "0"); } catch { /* The toggle still applies in this session. */ }
    updateWorkspacePreviewPourDate(area);
  });
}

function drawPrintTable(ctx, group, photos, allowPhotos, photoType = activePhotoType, printContext = null) {
  const tableX = printMm((PRINT_PAGE_WIDTH_MM - PRINT_TABLE_WIDTH_MM) / 2);
  const titleHeightMm = 22 * 25.4 / 72;
  const tableY = printMm(PRINT_TITLE_TOP_MARGIN_MM + titleHeightMm + 16.9);
  const blockHeight = printMm(PRINT_TABLE_HEIGHT_MM / 2);

  group.forEach((day, index) => {
    drawPrintBlockCanvas(ctx, day, tableX, tableY + blockHeight * index, photos, allowPhotos, photoType, printContext);
  });
}

function drawPrintBlockCanvas(ctx, day, x, y, photos, allowPhotos, photoType = activePhotoType, printContext = null) {
  const tableW = printMm(PRINT_TABLE_WIDTH_MM);
  const labelW = printMm(PRINT_LABEL_WIDTH_MM);
  const mainW = printMm(PRINT_MAIN_WIDTH_MM);
  const dayW = printMm(PRINT_DAY_WIDTH_MM);
  const photoH = printMm(PRINT_PHOTO_ROW_HEIGHT_MM);
  const infoH = printMm(PRINT_INFO_ROW_HEIGHT_MM);
  const contentH = printMm(PRINT_INFO_ROW_HEIGHT_MM);
  const infoY = y + photoH;
  const contentY = infoY + infoH;

  drawPrintCell(ctx, x, y, tableW, photoH);
  drawPrintCell(ctx, x, infoY, labelW, infoH);
  drawPrintCell(ctx, x + labelW, infoY, mainW, infoH);
  drawPrintCell(ctx, x + labelW + mainW, infoY, dayW, infoH);
  drawPrintCell(ctx, x, contentY, labelW, contentH);
  drawPrintCell(ctx, x + labelW, contentY, mainW + dayW, contentH);

  if (!day) return;

  const photoInfo = photos[day] || { image: null, failed: false };
  drawPrintPhoto(ctx, day, x, y, tableW, photoH, photoInfo, allowPhotos, photoType, printContext);
  drawCenteredPrintText(ctx, "위  치", x, infoY, labelW, infoH, 13, "Batang, serif");
  drawPrintMainTextCanvas(ctx, printContext?.pourPart ?? state.pourPart ?? "", x + labelW, infoY, mainW, infoH);
  drawCenteredPrintText(
    ctx,
    getPhotoSlotLabel(day, photoType, printContext?.settings || state.settings),
    x + labelW + mainW,
    infoY,
    dayW,
    infoH,
    13,
    "Batang, serif"
  );
  drawCenteredPrintText(ctx, "내  용", x, contentY, labelW, contentH, 13, "Batang, serif");
  const content = printContext?.dayContent?.[day] ?? getPhotoTypeConfig(photoType).contentText;
  drawPrintMainTextCanvas(ctx, content, x + labelW, contentY, mainW + dayW, contentH);
}

function drawPrintCell(ctx, x, y, width, height) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = Math.max(1, printMm(0.12));
  ctx.fillRect(x, y, width, height);
  ctx.strokeRect(x, y, width, height);
  ctx.restore();
}

function drawPrintPhoto(
  ctx,
  day,
  x,
  y,
  width,
  height,
  photoInfo,
  allowPhotos,
  photoType = activePhotoType,
  printContext = null
) {
  const info = photoInfo || { image: null, failed: false };
  const photoW = printMm(PRINT_PHOTO_WIDTH_MM);
  const photoH = printMm(PRINT_PHOTO_HEIGHT_MM);
  const photoX = x + (width - photoW) / 2;
  const photoY = y + (height - photoH) / 2;

  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(photoX, photoY, photoW, photoH);

  if (allowPhotos && info.image) {
    drawCuringPrintPhoto(ctx, info.image, photoX, photoY, photoW, photoH);
  } else if (info.failed) {
    drawCenteredPrintText(ctx, "사진 불러오기 실패", photoX, photoY, photoW, photoH, 13, "Batang, serif");
  } else {
    const entry = printContext ? printContext.entries?.[day] : undefined;
    const sourceEntry = printContext ? entry : getEntry(day);
    if (normalizePhotoType(photoType) === PHOTO_TYPES.CURING && isRainHoldEntry(sourceEntry)) {
      const statuses = getPrintRainAuditStatuses(
        { [day]: sourceEntry },
        [day],
        printContext?.pourDate ?? state.pourDate,
        photoType,
        printContext?.rainAuditStatuses,
      );
      const statusLabels = {
        confirmed: "",
        mismatch: "우천 현장확인",
        "no-data": "우천 자료없음",
        future: "우천예정·미집계",
        pending: "우천 확인중",
      };
      const evidenceNotice = (printContext?.rainEvidenceNotices ??
        getPrintRainEvidenceNotices({ [day]: sourceEntry }, [day], printContext?.pourDate ?? state.pourDate, photoType))[day];
      const statusLabel = statusLabels[statuses[day]] ?? statusLabels.pending;
      const lines = [
        [RAIN_HOLD_TEXT, 13],
        [statusLabel, 11],
        [evidenceNotice, 10],
      ].filter(([text]) => Boolean(text));
      const lineHeight = printMm(7);
      const textY = photoY + (photoH - lineHeight * lines.length) / 2;
      lines.forEach(([text, size], index) => {
        drawCenteredPrintText(ctx, text, photoX, textY + lineHeight * index, photoW, lineHeight, size, "Batang, serif");
      });
    } else {
      drawCenteredPrintText(
        ctx,
        printContext?.dayPlaceholder?.[day] ?? getPrintMissingPhotoText(day, photoType, entry, Boolean(printContext)),
        photoX,
        photoY,
        photoW,
        photoH,
        13,
        "Batang, serif"
      );
    }
  }

  ctx.restore();
}

function drawCuringPrintPhoto(ctx, image, x, y, width, height) {
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  if (!(sourceWidth > 0 && sourceHeight > 0)) throw new Error("출력 사진 크기를 확인하지 못했습니다.");
  const targetRatio = width / height;
  const cropWidth = Math.min(sourceWidth, sourceHeight * targetRatio);
  const cropHeight = Math.min(sourceHeight, sourceWidth / targetRatio);
  ctx.drawImage(image, (sourceWidth - cropWidth) / 2, (sourceHeight - cropHeight) / 2,
    cropWidth, cropHeight, x, y, width, height);
}

function drawContainedPrintImage(ctx, image, x, y, width, height) {
  const sourceWidth = Number(image.naturalWidth);
  const sourceHeight = Number(image.naturalHeight);
  if (!(sourceWidth > 0 && sourceHeight > 0)) throw new Error("출력 사진 크기를 확인하지 못했습니다.");
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const targetWidth = sourceWidth * scale;
  const targetHeight = sourceHeight * scale;
  ctx.drawImage(image, x + (width - targetWidth) / 2, y + (height - targetHeight) / 2, targetWidth, targetHeight);
}

function drawCenteredPrintText(ctx, text, x, y, width, height, fontPt, fontFamily) {
  const horizontalInset = printMm(0.6);
  const verticalInset = printMm(0.2);
  const measureCtx = getPrintTextMeasureContext(fontPt, fontFamily);
  const measureWidth = ((width - horizontalInset * 2) / printMmScale) * PRINT_MM_SCALE_EXPORT;
  const isTooWide = measureCtx.measureText(String(text || "")).width > measureWidth;
  const fittedText = fitPrintCanvasText(measureCtx, text, measureWidth, isTooWide ? "…" : "");

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + horizontalInset, y + verticalInset, width - horizontalInset * 2, height - verticalInset * 2);
  ctx.clip();
  ctx.fillStyle = "#000000";
  ctx.font = `${printPt(fontPt)}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(fittedText, x + width / 2, y + height / 2);
  ctx.restore();
}

function drawPrintMainTextCanvas(ctx, text, x, y, width, height) {
  const paddingX = printMm(1.8);
  const explicitLineCount = getExplicitPrintCanvasSegments(text).length;
  const maxLines = explicitLineCount >= 3 ? 3 : 2;
  const textX = x + paddingX;
  const textWidth = width - paddingX * 2;
  const measureWidth = (textWidth / printMmScale) * PRINT_MM_SCALE_EXPORT;
  const fontPt = getPrintCanvasFontPt(text, measureWidth);
  const fontPx = printPt(fontPt);
  const lineHeight = fontPx * (maxLines >= 3 ? 1 : 1.12);
  const measureCtx = getPrintTextMeasureContext(fontPt);

  ctx.save();
  const clipInsetX = printMm(0.15);
  const clipInsetY = printMm(0.2);
  ctx.beginPath();
  ctx.rect(x + clipInsetX, y + clipInsetY, width - clipInsetX * 2, height - clipInsetY * 2);
  ctx.clip();
  ctx.fillStyle = "#000000";
  ctx.font = `${fontPx}px "Batang", "HCR Batang", serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const lines = getPrintCanvasLines(measureCtx, text, measureWidth, maxLines);
  const startY = y + height / 2 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, textX, startY + index * lineHeight);
  });

  ctx.restore();
}

function getPrintTextMeasureContext(fontPt, fontFamily = '"Batang", "HCR Batang", serif') {
  if (!printTextMeasureContext) {
    printTextMeasureContext = document.createElement("canvas").getContext("2d");
  }
  printTextMeasureContext.font = `${printPtAtScale(fontPt, PRINT_MM_SCALE_EXPORT)}px ${fontFamily}`;
  printTextMeasureContext.textAlign = "left";
  printTextMeasureContext.textBaseline = "middle";
  return printTextMeasureContext;
}

function getPrintCanvasFontPt(text, maxWidth = Infinity) {
  const segments = getExplicitPrintCanvasSegments(text);
  if (segments.length >= 3) return 9;
  if (segments.length === 2 && Number.isFinite(maxWidth)) {
    const candidates = [13, 11.5, 10, 9];
    return candidates.find((fontPt) => {
      const measureCtx = getPrintTextMeasureContext(fontPt);
      return segments.every((segment) => measureCtx.measureText(segment).width <= maxWidth);
    }) || 9;
  }
  const lengthScore = getPrintTextLengthScore(text);
  if (lengthScore > 70) return 10;
  if (lengthScore > 52) return 11.5;
  return 13;
}

function getExplicitPrintCanvasSegments(value) {
  const segments = String(value || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((segment) => segment.replace(/[\t ]+/g, " ").trim());
  while (segments.length && !segments[0]) segments.shift();
  while (segments.length && !segments[segments.length - 1]) segments.pop();
  return segments;
}

function getPrintCanvasLines(ctx, value, maxWidth, maxLines) {
  const segments = getExplicitPrintCanvasSegments(value);
  if (!segments.length) return [""];

  // 사용자가 줄바꿈 위치를 지정했으면 각 입력 줄을 출력 한 줄에 그대로 대응시킵니다.
  // 한 부위가 길더라도 다음 부위의 줄을 밀어내지 않고 해당 줄 안에서만 말줄임합니다.
  if (segments.length > 1) {
    const hasHiddenSegments = segments.length > maxLines;
    return segments.slice(0, maxLines).map((segment, index, visibleSegments) => {
      const isLastVisibleLine = index === visibleSegments.length - 1;
      const isTooWide = ctx.measureText(segment).width > maxWidth;
      const suffix = isTooWide || (hasHiddenSegments && isLastVisibleLine) ? "…" : "";
      return fitPrintCanvasText(ctx, segment, maxWidth, suffix);
    });
  }

  const wrappedLines = wrapPrintCanvasSegment(ctx, segments[0], maxWidth);
  const lines = wrappedLines.slice(0, maxLines);
  if (wrappedLines.length > maxLines && lines.length) {
    lines[lines.length - 1] = fitPrintCanvasText(ctx, lines[lines.length - 1], maxWidth, "…");
  }
  return lines.length ? lines : [""];
}

function wrapPrintCanvasSegment(ctx, segment, maxWidth) {
  if (ctx.measureText(segment).width <= maxWidth) return [segment];

  let remainingChars = Array.from(String(segment || "").trim());
  const lines = [];

  while (remainingChars.length) {
    let fitCount = 0;
    while (
      fitCount < remainingChars.length &&
      ctx.measureText(remainingChars.slice(0, fitCount + 1).join("")).width <= maxWidth
    ) {
      fitCount += 1;
    }

    if (fitCount >= remainingChars.length) {
      lines.push(remainingChars.join("").trim());
      break;
    }

    fitCount = Math.max(1, fitCount);
    let breakCount = fitCount;
    for (let index = fitCount - 1; index > 0; index -= 1) {
      if (/\s/.test(remainingChars[index])) {
        breakCount = index;
        break;
      }
    }

    const line = remainingChars.slice(0, breakCount).join("").trim();
    if (line) lines.push(line);
    remainingChars = remainingChars.slice(breakCount);
    while (remainingChars.length && /\s/.test(remainingChars[0])) remainingChars.shift();
  }

  return lines;
}

function fitPrintCanvasText(ctx, text, maxWidth, suffix = "") {
  let chars = Array.from(String(text || ""));
  while (chars.length && ctx.measureText(`${chars.join("")}${suffix}`).width > maxWidth) {
    chars.pop();
  }
  return `${chars.join("")}${suffix}`;
}

function setOutputButtonsDisabled(disabled) {
  elements.printButton.disabled = disabled;
  if (elements.nativePrintButton) elements.nativePrintButton.disabled = disabled;
}

function showPrintDialogBlock() {
  if (isViewerOpen()) {
    showToast("사진 또는 기준 문서 창을 닫은 뒤 사진대지를 출력해 주세요.");
    return true;
  }
  if (document.querySelector(".confirm-overlay, dialog[open]")) {
    showToast("열린 확인 창을 마친 뒤 사진대지를 출력해 주세요.");
    return true;
  }
  return false;
}

function confirmPreparedOutput(signature) {
  if (showPrintDialogBlock() || showCurrentBoardActionBlock()) return false;
  if (signature === getPrintImageSignature(null, true) && !isMetaInputDirty()) return true;
  showToast("출력 준비 중 정보가 갱신되었습니다. 최신 미리보기를 확인한 뒤 다시 시도해 주세요.");
  renderPrintArea();
  return false;
}

async function handlePrint(action = "save") {
  if (showPrintDialogBlock()) return;
  const dateIssue = getCurrentCloudBoardDateIssueReason();
  if (dateIssue) {
    showToast(dateIssue);
    return;
  }
  if (!state.shareCode || (dbClient && !state.boardId)) {
    showToast("먼저 사진대지를 선택하거나 만들어 주세요.");
    return;
  }
  if (activePhotoMutationCount > 0) {
    showToast("현재 저장 작업이 끝난 뒤 다시 시도해 주세요.");
    return;
  }
  if (showCurrentBoardActionBlock()) return;
  const handheld = isHandheldBrowser();
  const nativePrint = action === "print" && supportsNativePhotoPrint();
  if (nativePrint && nativePrintPages) return;
  setOutputButtonsDisabled(true);
  beginPhotoMutation();
  setPrintInteractionLocked(true);
  if (!handheld) showToast("출력 파일을 준비하는 중입니다.");
  try {
    if (await flushMetaSave() === "cancelled") {
      showToast("정보 변경을 취소해 출력을 중단했습니다.");
      return;
    }
    await boardSettingsSaveChain;
    if (showCloudReadBlock()) return;
    if (isMetaInputDirty()) {
      showToast("사진대지 정보 저장을 확인하지 못해 출력을 중단했습니다. 저장 후 다시 시도해 주세요.");
      return;
    }
    const printContext = createPrintRenderContext();
    // 미리보기 캐시(저해상도)가 아니라 인쇄 해상도로 새로 만듭니다.
    const { images, failedCount } = await getPrintExportImages(printContext);
    if (!images.length && !failedCount) {
      showToast(`${getPhotoTypeConfig(activePhotoType).sectionTitle}이 없습니다.`);
      return;
    }

    // 현재 입력까지 저장·인쇄와 같은 이미지로 미리보기에 반영합니다.
    const printSignature = getPrintImageSignature(printContext, true);
    if (!confirmPreparedOutput(printSignature)) return;
    if (!printContext.showPourDate || failedCount) {
      printImageCache = { signature: getPrintImageSignature(printContext), images, failedCount };
      renderPrintPreviewImages(images, failedCount);
    }
    if (failedCount > 0) {
      showToast(`등록 사진 ${failedCount}장을 불러오지 못해 출력을 중단했습니다. 사진과 연결 상태를 확인해 주세요.`);
      return;
    }
    if (showCurrentBoardActionBlock()) return;

    const textConfirmation = confirmPrintText(printContext, action);
    if (textConfirmation && !await textConfirmation) return;

    if (!confirmPreparedOutput(printSignature)) return;
    if (nativePrint) {
      const result = await printPhotoPages(images, () => confirmPreparedOutput(printSignature));
      if (result === "unavailable") showToast("브라우저에서 인쇄 창을 열지 못했습니다. PDF로 저장해 인쇄해 주세요.");
      return;
    }

    const saved = await savePrintPdf(images, buildPdfFilename(printContext), printContext, printSignature);
    if (saved === null) return;
    if (saved) {
      if (!handheld) showToast(action === "print" ? "저장한 PDF를 열어 인쇄해 주세요." : "PDF 다운로드를 시작합니다.");
      return;
    }

    showToast("PDF를 저장하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.");
  } catch (error) {
    console.error(error);
    printImageCache = { signature: "", images: [], failedCount: 0 };
    showPrintPreviewMessage("출력 파일을 만들지 못했습니다. 사진과 연결 상태를 확인한 뒤 다시 시도해 주세요.");
    showToast("출력 파일을 만들지 못했습니다.");
  } finally {
    try {
      await endPhotoMutation();
    } finally {
      setPrintInteractionLocked(false);
      setOutputButtonsDisabled(false);
    }
  }
}

function guardNativePrint() {
  if (nativePrintPages && document.body.classList.contains("native-printing")) {
    document.body.classList.remove("print-blocked");
    return;
  }
  const previewImages = Array.from(elements.printArea.querySelectorAll(".print-raster-page"));
  const ready = Boolean(!isViewerOpen() && !document.querySelector(".confirm-overlay, dialog[open]") &&
    state.shareCode && !getCurrentBoardActionBlockReason() &&
    !activePhotoMutationCount && !boardSettingsSaveCount &&
    !isMetaSaveInProgress && !metaSavePromise &&
    !countObservedPrintPhotoFailures() &&
    !isMetaInputDirty() && printImageCache.signature === getPrintImageSignature() &&
    !printImageCache.failedCount && printImageCache.images.length &&
    displayedPrintImages === printImageCache.images && !elements.printArea.hasAttribute("aria-busy") &&
    previewImages.length === printImageCache.images.length &&
    previewImages.every((image) => image.complete && image.naturalWidth > 0));
  document.body.classList.toggle("print-blocked", !ready);
}

function isPrintMainTextOverflowing(text) {
  const segments = getExplicitPrintCanvasSegments(text);
  if (!segments.length) return false;

  const maxLines = segments.length >= 3 ? 3 : 2;
  const maxWidth = (PRINT_MAIN_WIDTH_MM - 1.8 * 2) * PRINT_MM_SCALE_EXPORT;
  const fontPt = getPrintCanvasFontPt(text, maxWidth);
  const measureCtx = getPrintTextMeasureContext(fontPt);

  if (segments.length > 1) {
    return segments.length > maxLines || segments.some((segment) => measureCtx.measureText(segment).width > maxWidth);
  }
  return wrapPrintCanvasSegment(measureCtx, segments[0], maxWidth).length > maxLines;
}

function isPrintProjectNameOverflowing(projectName, pourDate, showPourDate) {
  const measureCtx = getPrintTextMeasureContext(11);
  const { text, siteWidth } = getPrintProjectNameLine(
    measureCtx, projectName, pourDate, showPourDate, PRINT_MM_SCALE_EXPORT,
  );
  return measureCtx.measureText(text).width > siteWidth;
}

function confirmPrintText({ projectName, pourPart, pourDate, showPourDate }, action) {
  const overflowFields = [
    isPrintProjectNameOverflowing(projectName, pourDate, showPourDate) ? "현장명" : "",
    isPrintMainTextOverflowing(pourPart) ? "타설부위" : "",
  ].filter(Boolean);
  if (!overflowFields.length) return null;
  return confirmDangerousAction({
    title: "출력 내용 확인",
    message: `${overflowFields.join("·")} 일부가 출력 칸을 넘어 ‘…’로 표시됩니다. 미리보기 내용대로 출력할까요?`,
    confirmLabel: action === "save" ? "PDF 저장" : "인쇄",
    dangerous: false,
  });
}

function setPrintInteractionLocked(locked) {
  const controls = [
    elements.projectNameInput,
    elements.pourPartInput,
    elements.pourPartLineBreakButton,
    elements.pourDateInput,
    elements.prevPourDateButton,
    elements.nextPourDateButton,
    elements.newBoardButton,
    document.getElementById("printPourDateButton"),
  ].filter(Boolean);

  if (locked) {
    printLockedControlStates = controls.map((control) => ({ control, disabled: control.disabled }));
    controls.forEach((control) => {
      control.disabled = true;
    });
    elements.mainLayout?.setAttribute("inert", "");
    elements.mainLayout?.setAttribute("aria-busy", "true");
    return;
  }

  printLockedControlStates.forEach(({ control, disabled }) => {
    if (control?.isConnected) control.disabled = disabled;
  });
  printLockedControlStates = [];
  elements.mainLayout?.removeAttribute("inert");
  elements.mainLayout?.removeAttribute("aria-busy");
}

async function savePrintPdf(images, filename, printContext = null, signature = "") {
  let jsPdfCtor = null;
  try {
    jsPdfCtor = await ensureJsPdf();
  } catch (error) {
    console.error("jsPDF 로드 실패", error);
    return false;
  }
  if (!jsPdfCtor) return false;
  // 라이브러리를 기다리는 사이에 바뀐 자료가 포함된 이전 출력은 내려받지 않습니다.
  if (signature && !confirmPreparedOutput(signature)) return null;

  try {
    const pdf = new jsPdfCtor({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = 210;
    const pageH = 297;
    images.forEach((src, index) => {
      if (index > 0) pdf.addPage();
      // JPEG로 넣습니다. PNG는 jsPDF가 순수 JS로 재압축해 느리고 용량도 3~8배 큽니다.
      pdf.addImage(src, "JPEG", 0, 0, pageW, pageH, undefined, "FAST");
    });

    pdf.save(filename ?? buildPdfFilename(printContext));
    return true;
  } catch (error) {
    console.error("PDF 생성 실패", error);
    return false;
  }
}

function buildPdfFilename(printContext = null) {
  const pourPart = printContext?.pourPart ?? state.pourPart;
  const photoType = printContext?.photoType || activePhotoType;
  const pourDate = printContext?.pourDate ?? state.pourDate;
  const inlinePart = getExplicitPrintCanvasSegments(pourPart).join("_") || "사진대지";
  const safePart = inlinePart
    .replace(/[\u0000-\u001f\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim() || "사진대지";
  const part = Array.from(safePart).slice(0, 120).join("") || "사진대지";
  const typeLabel = getPhotoTypeConfig(photoType).label || "";
  const date = pourDate ? `_${pourDate}` : "";
  return `${part}_${typeLabel}${date}.pdf`;
}

function supportsNativePhotoPrint() {
  return typeof window.print === "function" && !isHandheldBrowser();
}

async function printPhotoPages(images, canPrint) {
  if (nativePrintPages || !images.length) return "canceled";
  const pages = document.createElement("section");
  pages.id = "nativePrintPages";
  const imagesToPrint = images.map((src, index) => {
    const image = document.createElement("img");
    image.className = "print-raster-page";
    image.alt = `사진대지 ${index + 1}쪽`;
    image.src = src;
    return image;
  });
  pages.append(...imagesToPrint);
  document.body.append(pages);
  nativePrintPages = pages;
  let started = false;
  const startedPrinting = () => { started = true; };
  const clear = () => {
    if (nativePrintPages !== pages) return;
    nativePrintPages = null;
    pages.remove();
    document.body.classList.remove("native-printing");
    window.removeEventListener("beforeprint", startedPrinting);
    window.removeEventListener("afterprint", clear);
    window.removeEventListener("pagehide", clear);
  };
  window.addEventListener("pagehide", clear, { once: true });
  try {
    await Promise.all(imagesToPrint.map(image => image.decode()));
    if (nativePrintPages !== pages || !canPrint()) return "canceled";
    document.body.classList.add("native-printing");
    window.addEventListener("beforeprint", startedPrinting, { once: true });
    window.addEventListener("afterprint", clear, { once: true });
    window.print();
    return started ? "started" : "unavailable";
  } catch (error) {
    clear();
    throw error;
  } finally {
    if (!started) clear();
  }
}

async function createNewBoard() {
  if (isCreatingBoard) return;
  if (activePhotoMutationCount > 0) {
    showToast("현재 저장 작업이 끝난 뒤 새 사진대지를 만들어 주세요.");
    return;
  }

  endFilePickNow();
  window.clearTimeout(metaSaveTimer);
  metaSaveTimer = null;
  const hasCurrentBoard = Boolean(state.shareCode);
  const token = ++boardLoadToken;
  if (hasCurrentBoard) {
    await saveMeta();
    if (token !== boardLoadToken) return;
  }
  await boardSettingsSaveChain;
  if (token !== boardLoadToken) return;
  if (activePhotoMutationCount > 0) {
    showToast("현재 저장 작업이 끝난 뒤 새 사진대지를 만들어 주세요.");
    return;
  }
  if (hasCurrentBoard && !preserveLocalMetaBeforeBoardChange()) return;
  activePhotoType = DEFAULT_PHOTO_TYPE;

  if (hasCurrentBoard) {
    clearBoardUrlParam();
    resetCurrentBoard();
    closePhotoViewer();
    renderAll();
    elements.pourPartInput.focus();
    showToast("날짜와 타설부위를 선택한 뒤 대지를 만들어 주세요.");
    return;
  }

  pullMetaFromInputs();
  const newBoardMeta = {
    projectName: normalizeProjectName(state.projectName || DEFAULT_PROJECT_NAME),
    pourPart: normalizePourPartValue(state.pourPart),
    pourDate: state.pourDate || getSeoulTodayDateKey(),
  };

  const draftState = state;
  const draftSyncedMeta = lastSyncedMeta;
  const shareCode = dbClient && pendingCloudBoardDraft?.state === draftState
    ? pendingCloudBoardDraft.shareCode
    : createShareCode();
  const restoreDraft = (message) => {
    state = draftState;
    lastSyncedMeta = draftSyncedMeta;
    pullMetaFromInputs();
    syncInputsFromState();
    applyAdminModeUi();
    renderAll();
    setSyncStatus(message);
  };
  clearBoardUrlParam();

  state = {
    shareCode,
    boardId: null,
    ...newBoardMeta,
    createdAt: "",
    updatedAt: "",
    entries: {},
    settings: getLegacyBoardSettings(),
  };
  lastSyncedMeta = { projectName: state.projectName, pourPart: state.pourPart, pourDate: state.pourDate, updatedAt: "" };
  applyAdminModeUi();

  isCreatingBoard = true;
  elements.newBoardButton.setAttribute("aria-busy", "true");
  try {
    const warnings = [];
    if (dbClient) {
      // 응답이 끊겨도 같은 초안을 재시도하면 동일 코드를 먼저 조회합니다.
      pendingCloudBoardDraft = { state: draftState, shareCode };
      try {
        await loadCloudBoard({ createIfMissing: true });
        if (token !== boardLoadToken) return;
        if (!state.boardId) throw new Error("New board creation was not confirmed.");
      } catch (error) {
        console.warn(error);
        if (token !== boardLoadToken) return;
        if (!state.boardId) {
          restoreDraft("공유 저장을 확인하지 못했습니다. 입력을 유지했습니다. 새 대지를 다시 누르면 같은 대지를 먼저 확인합니다.");
          return;
        }
        syncInputsFromState();
        warnings.push("새 대지를 만들었습니다. 등록 사진을 읽지 못했습니다.");
      }
      pendingCloudBoardDraft = null;
      await subscribeToChanges().catch(console.warn);
    } else {
      syncInputsFromState();
      const saved = await saveLocalBoard();
      if (token !== boardLoadToken) return;
      if (!saved) {
        restoreDraft("새 사진대지를 저장하지 못했습니다. 입력 내용을 유지했습니다.");
        return;
      }
    }

    if (token !== boardLoadToken) return;
    try {
      await loadBoardList();
    } catch (error) {
      console.warn(error);
      warnings.push("새 대지는 저장됐습니다. 목록을 갱신하지 못했습니다. 연결을 확인해 주세요.");
    }
    if (token !== boardLoadToken) return;
    renderAll();
    if (warnings.length) setSyncStatus(warnings.join("\n"));
    else if (dbClient) setSyncStatus("");
    showToast(`${formatListDate(state.pourDate)} 새 사진대지를 만들었습니다.`);
  } finally {
    isCreatingBoard = false;
    elements.newBoardButton.removeAttribute("aria-busy");
  }
}

async function deleteCurrentBoard() {
  await deleteBoardByShareCode(state.shareCode);
}

async function deleteBoardByShareCode(shareCode) {
  if (!isAdminMode) {
    showToast("관리자 모드에서만 사진대지를 삭제할 수 있습니다.");
    return;
  }
  if (!shareCode) {
    showToast("삭제할 사진대지가 없습니다.");
    return;
  }
  const dateIssue = shareCode === state.shareCode ? getCurrentCloudBoardDateIssueReason() : "";
  if (dateIssue) {
    showToast(dateIssue);
    return;
  }
  if (activePhotoMutationCount > 0) {
    showToast("현재 저장 작업이 끝난 뒤 사진대지를 삭제해 주세요.");
    return;
  }

  const requestedClient = dbClient;
  let target = null;
  try {
    target = await loadBoardDeleteTarget(shareCode);
  } catch (error) {
    console.error(error);
    showToast("삭제할 사진대지를 확인하지 못했습니다.");
    return;
  }
  if (!target) {
    showToast("삭제할 사진대지를 찾지 못했습니다.");
    await loadBoardList();
    renderBoardList();
    return;
  }

  const photoCount = countPhotoEntries(target.entries || {});
  const pourPart = getPourPartInlineText(target.pourPart);
  const confirmed = await confirmDangerousAction({
    title: "사진대지 삭제",
    message:
      photoCount > 0
        ? `${pourPart} 사진대지와 등록된 사진 ${photoCount}장이 함께 삭제됩니다. 되돌릴 수 없습니다.`
        : `${pourPart} 사진대지를 삭제합니다.`,
    confirmLabel: "삭제",
    countdownSeconds: photoCount > 0 ? 3 : 0,
  });
  if (!confirmed) return;
  const latestDateIssue = shareCode === state.shareCode ? getCurrentCloudBoardDateIssueReason() : "";
  if (latestDateIssue) {
    showToast(latestDateIssue);
    return;
  }

  endFilePickNow();
  window.clearTimeout(metaSaveTimer);
  metaSaveTimer = null;
  if (metaSavePromise) await metaSavePromise;
  await boardSettingsSaveChain;
  if (requestedClient !== dbClient || !isAdminMode) {
    showToast("저장소 연결이나 관리자 상태가 바뀌었습니다. 삭제할 대지를 다시 확인해 주세요.");
    return;
  }

  const deletedShareCode = shareCode;
  const isDeletingCurrent = () => state.shareCode === deletedShareCode;
  const nextShareCode = boardList.find((board) => board.shareCode !== deletedShareCode)?.shareCode || "";
  let deleteResult = { deleted: false, cleanupPending: false, status: "active" };

  try {
    if (requestedClient && target.boardId) {
      deleteResult = await deleteCloudBoardTarget(target);
    } else if (!requestedClient) {
      const deleted = await withLocalBoardWriteLock(async () => {
        const marker = await readLocalBoardRevision(deletedShareCode);
        const revision = await resolvePendingLocalBoardWrite(deletedShareCode, marker, { replay: false });
        const canDelete = () => {
          const allowed = !dbClient && isAdminMode && isLocalBoardUnchanged(deletedShareCode, target.rawValue);
          if (!allowed) showToast("삭제 확인 중 대지나 연결 상태가 바뀌었습니다. 다시 확인해 주세요.");
          return allowed;
        };
        if (!canDelete()) return false;
        if (!matchesLocalBoardRevision(target.rawValue, revision)) {
          showToast("삭제 확인 중 다른 창의 최신 저장을 확인하지 못했습니다. 대지를 다시 열어 확인해 주세요.");
          return false;
        }
        return advanceLocalBoardRevision(deletedShareCode, revision, target.rawValue, null, null, canDelete);
      });
      if (!deleted) return;
      deleteResult = { deleted: true, cleanupPending: false, status: "deleted" };
    }

    if (deleteResult.status === "unknown") {
      if (isDeletingCurrent() && dbClient && state.boardId && !realtimeChannel) {
        await subscribeToChanges().catch(console.error);
      }
      showToast("삭제 결과를 확인하지 못했습니다. 연결이 복구되면 대지 목록에서 상태를 다시 확인해 주세요.");
      return;
    }
    if (!deleteResult.deleted) {
      throw new Error("Board deletion was not confirmed.");
    }
    if (requestedClient) clearLocalBoardDeletePreferences(deletedShareCode);
  } catch (error) {
    console.error(error);
    if (isDeletingCurrent() && dbClient && state.boardId && !realtimeChannel) {
      await subscribeToChanges().catch(console.error);
    }
    showToast(
      isBackendUpgradeRequiredError(error)
        ? "서버 업데이트가 필요해 사진대지를 삭제하지 않았습니다. 데이터베이스 업데이트 후 다시 시도해 주세요."
        : "사진대지 삭제에 실패했습니다.",
    );
    return;
  }

  if (requestedClient) saveHiddenBoardCode(deletedShareCode);
  boardList = boardList.filter((board) => board.shareCode !== deletedShareCode);
  try {
    await loadBoardList();
  } catch (error) {
    console.warn("Deleted board list refresh failed", error);
    pendingRealtimeRefresh = Boolean(dbClient);
  }

  if (isDeletingCurrent()) {
    state.shareCode = "";
    state.boardId = null;

    if (nextShareCode && boardList.some((board) => board.shareCode === nextShareCode)) {
      await openBoard(nextShareCode);
    } else {
      resetCurrentBoard();
      syncUrlToCurrentBoard();
      try {
        await loadBoardList();
      } catch (error) {
        console.warn("Empty board list refresh failed", error);
      }
      renderAll();
    }
  } else {
    renderAll();
  }

  showToast(
    deleteResult.cleanupPending
      ? "사진대지는 삭제 처리했습니다. 남은 서버 파일은 다음 정리 때 다시 처리됩니다."
      : "사진대지를 삭제했습니다."
  );
}

function clearLocalBoardDeletePreferences(shareCode) {
  try {
    localStorage.removeItem(META_DRAFT_PREFIX + shareCode);
    localStorage.removeItem(BOARD_SETTINGS_FALLBACK_PREFIX + shareCode);
  } catch (error) {
    console.warn("Deleted board preferences could not be cleared", error);
  }
}

async function loadBoardDeleteTarget(shareCode) {
  if (!shareCode) return null;

  if (!dbClient) {
    const saved = localStorage.getItem(LOCAL_PREFIX + shareCode);
    if (!saved) return null;

    try {
      const parsed = JSON.parse(saved);
      return {
        shareCode,
        boardId: null,
        rawValue: saved,
        pourPart: parsed.pourPart || "",
        entries: normalizeEntries(parsed.entries || {}),
      };
    } catch (error) {
      console.warn("Local board delete target parse failed", error);
      return null;
    }
  }

  const { data, error } = await dbClient
    .from("photo_boards")
    .select("*")
    .eq("share_code", shareCode)
    .maybeSingle();
  if (error) throw error;
  const board = data;
  if (!board || isDeletedBoardRecord(board)) return null;

  const entries = {};
  const { data: entryRows, error: entryError } = await dbClient
    .from("photo_entries")
    .select("*")
    .eq("board_id", board.id);
  if (entryError) throw entryError;

  (entryRows || []).forEach((row) => {
    const memo = parseEntryMemo(row.memo);
    entries[row.day_no] = {
      dayNo: row.day_no,
      photoUrl: row.photo_url || "",
      photoPath: row.photo_path || "",
      uploadedAt: row.uploaded_at || "",
      verifiedAt: memo.photos?.[PHOTO_TYPES.CURING]?.verifiedAt || "",
      verifiedAtSource: memo.photos?.[PHOTO_TYPES.CURING]?.verifiedAtSource || "",
      capturedAt: memo.photos?.[PHOTO_TYPES.CURING]?.capturedAt || "",
      capturedAtSource: memo.photos?.[PHOTO_TYPES.CURING]?.capturedAtSource || "",
      rainHold: memo.rainHold,
      photos: memo.photos || {},
    };
  });

  return {
    shareCode,
    boardId: board.id,
    pourPart: board.pour_part || "",
    entries: normalizeEntries(entries),
  };
}

async function deleteCloudBoardTarget(target) {
  if (!dbClient || !target?.boardId) {
    return { deleted: false, cleanupPending: false, status: "active" };
  }

  const markStatus = await markCloudBoardDeletedAtomically(target.boardId);
  if (markStatus === "unknown") {
    return { deleted: false, cleanupPending: false, status: "unknown" };
  }
  if (markStatus === "missing") {
    return { deleted: true, cleanupPending: false, status: "deleted" };
  }

  let latestEntries = null;
  try {
    latestEntries = await loadCloudBoardEntriesForDeletion(target.boardId);
  } catch (error) {
    console.warn("Deleted board entry cleanup deferred", error);
    return { deleted: true, cleanupPending: true, status: "deleted" };
  }
  const photoPaths = collectBoardPhotoPaths(latestEntries, target.shareCode);

  let storageCleanupPending = false;
  try {
    const cleanupResult = await removeBoardStoragePaths(photoPaths);
    storageCleanupPending = cleanupResult.cleanupPending;
  } catch (error) {
    console.warn("Board storage cleanup deferred", error);
    return { deleted: true, cleanupPending: true, status: "deleted" };
  }

  if (atomicDeletePurgeRpcAvailable === false) {
    return { deleted: true, cleanupPending: true, status: "deleted" };
  }

  let data = null;
  let error = null;
  try {
    ({ data, error } = await dbClient.rpc("purge_photo_board", { p_board_id: target.boardId }));
  } catch (requestError) {
    error = requestError;
  }
  if (error && isMissingBackendFeature(error, "purge_photo_board")) {
    atomicDeletePurgeRpcAvailable = false;
    console.warn("Atomic board purge RPC is unavailable; cleanup is paused until the server is updated.");
  } else if (error) {
    atomicDeletePurgeRpcAvailable = true;
    console.warn("Atomic board purge deferred", error);
  } else {
    atomicDeletePurgeRpcAvailable = true;
  }

  // RPC의 true 응답만으로 실제 행 삭제를 확정하지 않습니다.
  try {
    const remaining = await fetchCloudBoardDeleteRecord(target.boardId);
    const deleted = !remaining || isDeletedBoardRecord(remaining);
    return {
      deleted,
      cleanupPending: storageCleanupPending || Boolean(remaining),
      status: deleted ? "deleted" : "active",
    };
  } catch (verificationError) {
    console.warn("Board purge result could not be verified", verificationError);
    return { deleted: false, cleanupPending: true, status: "unknown" };
  }
}

async function markCloudBoardDeletedAtomically(boardId) {
  if (atomicDeleteMarkRpcAvailable === false) {
    throw createBackendUpgradeRequiredError("mark_photo_board_deleted");
  }

  let error = null;
  try {
    ({ error } = await dbClient.rpc("mark_photo_board_deleted", { p_board_id: boardId }));
  } catch (requestError) {
    error = requestError;
  }

  if (error && isMissingBackendFeature(error, "mark_photo_board_deleted")) {
    atomicDeleteMarkRpcAvailable = false;
    throw createBackendUpgradeRequiredError("mark_photo_board_deleted");
  }
  atomicDeleteMarkRpcAvailable = true;
  if (error && isExplicitWriteDenied(error)) throw error;
  try {
    const verified = await fetchCloudBoardDeleteRecord(boardId);
    if (!verified) return "missing";
    if (isDeletedBoardRecord(verified)) return "marked";
  } catch (verificationError) {
    console.warn("Board tombstone result could not be verified", verificationError);
    return "unknown";
  }
  throw error || new Error("삭제 표식을 확인하지 못해 사진 정리를 중단했습니다.");
}

function createBackendUpgradeRequiredError(featureName) {
  const error = new Error(`Backend update required: ${featureName}`);
  error.code = "BACKEND_UPGRADE_REQUIRED";
  return error;
}

function isBackendUpgradeRequiredError(error) {
  return error?.code === "BACKEND_UPGRADE_REQUIRED";
}

async function loadCloudBoardEntriesForDeletion(boardId) {
  const { data, error } = await dbClient
    .from("photo_entries")
    .select("*")
    .eq("board_id", boardId);
  if (error) throw error;
  return data || [];
}

async function fetchCloudBoardDeleteRecord(boardId) {
  const { data, error } = await dbClient
    .from("photo_boards")
    .select("*")
    .eq("id", boardId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

function collectBoardPhotoPaths(entries, shareCode = "") {
  const paths = new Set();
  getEntryItems(entries).forEach(({ entry }) => {
    Object.values(PHOTO_TYPES).forEach((photoType) => {
      const photo = getTypedPhoto(entry, photoType);
      if (photo.photoPath) paths.add(photo.photoPath);
    });
  });
  if (shareCode) {
    paths.add(`${shareCode}/pdf/${PHOTO_TYPES.CURING}.pdf`);
    paths.add(`${shareCode}/pdf/${PHOTO_TYPES.TEMPERATURE}.pdf`);
  }
  return Array.from(paths);
}

async function removeBoardStoragePaths(paths) {
  const requestedPaths = Array.from(new Set((paths || []).filter(Boolean).map(String)));
  if (!requestedPaths.length) return { cleanupPending: false };
  if (!dbClient) throw new Error("Storage client is unavailable.");

  let removedPaths = new Set();
  try {
    const { data, error } = await dbClient.storage.from(config.bucket).remove(requestedPaths);
    if (error) {
      console.warn("Board storage removal was not confirmed", error);
    } else {
      const requested = new Set(requestedPaths);
      removedPaths = new Set((Array.isArray(data) ? data : [])
        .map((item) => item.name).filter((path) => requested.has(path)));
    }
  } catch (error) {
    console.warn("Board storage removal response was unavailable", error);
  }

  const pendingPaths = requestedPaths.filter((path) => !removedPaths.has(path));
  // 존재하지 않는 선택 PDF와 삭제 미확인은 응답만으로 구분할 수 없습니다.
  // 미확인 경로를 보존한 뒤 DB 정리를 허용하되 파일 정리 완료로 표시하지 않습니다.
  try {
    const latest = JSON.parse(localStorage.getItem(STORAGE_CLEANUP_QUEUE_KEY) || "[]");
    if (!Array.isArray(latest)) throw new Error("Storage cleanup queue is not an array.");
    const retained = new Set(latest.filter(Boolean).map(String).filter((path) => !removedPaths.has(path)));
    pendingPaths.forEach((path) => retained.add(path));
    if (retained.size) {
      localStorage.setItem(STORAGE_CLEANUP_QUEUE_KEY, JSON.stringify(Array.from(retained)));
    } else {
      localStorage.removeItem(STORAGE_CLEANUP_QUEUE_KEY);
    }
    if (pendingPaths.length) {
      const verified = JSON.parse(localStorage.getItem(STORAGE_CLEANUP_QUEUE_KEY) || "[]");
      if (!Array.isArray(verified) || pendingPaths.some((path) => !verified.includes(path))) {
        throw new Error("Unconfirmed board paths were not preserved in the cleanup queue.");
      }
    }
  } catch (error) {
    if (pendingPaths.length) throw error;
    console.warn("Confirmed board cleanup queue update failed", error);
  }
  return { cleanupPending: pendingPaths.length > 0 };
}

function getCurrentCloudBoardDateIssueReason() {
  return dbClient && currentCloudBoardDateIssue?.client === dbClient && currentCloudBoardDateIssue.shareCode === state.shareCode
    ? currentCloudBoardDateIssue.message
    : "";
}

function blockCloudBoardForDateReconciliation(shareCode) {
  const message = "공유 대지의 타설일이 없거나 올바르지 않습니다. 원본·표시 기록을 유지했습니다. 실제 타설일을 원본 자료와 대조한 뒤 다시 열어 주세요. 확인 전에는 저장과 PDF 출력을 할 수 없습니다.";
  currentCloudBoardDateIssue = { client: dbClient, shareCode, message };
  setSyncStatus(message);
  applyAdminModeUi();
  cancelScheduledPrintPreview();
  printPreviewRenderToken += 1;
  printImageCache = { signature: "", images: [], failedCount: 0 };
  showPrintPreviewMessage(message);
  return Object.assign(new Error(message), { code: "CLOUD_BOARD_DATE_RECONCILIATION" });
}

function getCurrentCloudReadBlockReason() {
  const dateIssue = getCurrentCloudBoardDateIssueReason();
  if (dateIssue) return dateIssue;
  if (!dbClient || !currentCloudRead || currentCloudRead.client !== dbClient || currentCloudRead.shareCode !== state.shareCode) return "";
  return currentCloudRead.status === "pending" || currentCloudRead.status === "failed"
    ? currentCloudRead.message
    : "";
}

function beginCurrentCloudRead(shareCode, token) {
  const read = {
    client: dbClient,
    shareCode,
    token,
    status: "pending",
    message: CLOUD_BOARD_READ_PENDING,
  };
  currentCloudRead = read;
  setSyncStatus("");
  return read;
}

function isCurrentCloudRead(read) {
  return currentCloudRead === read && read.client === dbClient && read.shareCode === state.shareCode && read.token === boardLoadToken;
}

function settleCurrentCloudRead(read, status, message = "") {
  if (!isCurrentCloudRead(read)) return false;
  read.status = status;
  read.message = message;
  return true;
}

async function openBoard(shareCode) {
  if (!shareCode) return;
  if (shareCode === state.shareCode && !getCurrentCloudReadBlockReason()) return;
  if (activePhotoMutationCount > 0) {
    showToast("현재 저장 작업이 끝난 뒤 다른 타설부위를 열어 주세요.");
    return;
  }

  const token = ++boardLoadToken;
  endFilePickNow();
  window.clearTimeout(metaSaveTimer);
  metaSaveTimer = null;
  if (state.shareCode && shareCode !== state.shareCode) {
    // 아직 조회를 확정하지 못한 캐시를 다른 대지로 이동하면서 저장하지 않습니다.
    if (!getCurrentCloudReadBlockReason() && (metaSavePromise || isMetaInputDirty())) await saveMeta();
    if (token !== boardLoadToken) return;
  }
  await boardSettingsSaveChain;
  if (token !== boardLoadToken) return;
  if (activePhotoMutationCount > 0) {
    showToast("현재 저장 작업이 끝난 뒤 다른 타설부위를 열어 주세요.");
    return;
  }
  if (state.shareCode && shareCode !== state.shareCode && !preserveLocalMetaBeforeBoardChange()) return;
  activePhotoType = DEFAULT_PHOTO_TYPE;

  const selectedBoard = boardList.find((board) => board.shareCode === shareCode);
  const cachedEntries = dbClient && selectedBoard?.entries ? structuredClone(selectedBoard.entries) : {};
  clearBoardUrlParam();
  state = {
    shareCode,
    boardId: selectedBoard?.boardId || null,
    projectName: selectedBoard?.projectName || DEFAULT_PROJECT_NAME,
    pourPart: normalizePourPartValue(selectedBoard?.pourPart),
    pourDate: selectedBoard?.pourDate || (dbClient ? "" : getSeoulTodayDateKey()),
    createdAt: selectedBoard?.createdAt || "",
    updatedAt: selectedBoard?.updatedAt || "",
    entries: cachedEntries,
    settings: normalizeBoardSettings(selectedBoard?.settings, {
      fallback: loadBoardSettingsFallback(shareCode) || getLegacyBoardSettings(),
    }),
  };
  lastSyncedMeta = {
    projectName: state.projectName,
    pourPart: state.pourPart,
    pourDate: state.pourDate,
    updatedAt: state.updatedAt || "",
  };
  syncInputsFromState();
  applyAdminModeUi();
  closePhotoViewer();

  if (dbClient) {
    const read = beginCurrentCloudRead(shareCode, token);
    renderAll();
    const cachedState = { ...state };
    const cachedSyncedMeta = { ...lastSyncedMeta };
    try {
      const loaded = await loadCloudBoard({ preserveCurrentOnUnavailable: true });
      if (!isCurrentCloudRead(read)) return;
      if (loaded === null || !state.boardId) throw new Error("Shared board read was not confirmed.");
      settleCurrentCloudRead(read, "ready");
      setSyncStatus("");
    } catch (error) {
      if (!isCurrentCloudRead(read)) return;
      console.warn("Selected shared board read failed", error);
      state = cachedState;
      lastSyncedMeta = cachedSyncedMeta;
      const message = error?.code === "CLOUD_BOARD_DATE_RECONCILIATION"
        ? error.message
        : "선택한 공유 대지를 확인하지 못했습니다. 표시된 기록은 유지했습니다. 목록에서 이 대지를 다시 선택해 확인한 뒤 다시 시도해 주세요.";
      settleCurrentCloudRead(read, "failed", message);
      syncInputsFromState();
      applyAdminModeUi();
      renderAll();
      setSyncStatus(message);
      return;
    }
    await subscribeToChanges().catch(console.warn);
  } else {
    const loaded = await loadLocalBoard();
    if (token !== boardLoadToken) return;
    if (loaded === false) {
      showToast("이 브라우저에서 선택한 대지를 불러오지 못했습니다.");
      await loadBoardList();
      if (token === boardLoadToken) renderAll();
      return;
    }
  }

  if (token !== boardLoadToken || state.shareCode !== shareCode) return;
  updateCurrentBoardSummaryFromState();
  renderAll();
  await flushPendingRealtimeRefresh();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2600);
}

function setSyncStatus(message) {
  if (elements.syncStatus) {
    elements.syncStatus.textContent = message;
  }
}

function isMetaInputFocused() {
  return [elements.projectNameInput, elements.pourPartInput, elements.pourDateInput].includes(document.activeElement);
}

function readMetaInputs() {
  return {
    projectName: resolveProjectNameInput(elements.projectNameInput?.value),
    pourPart: normalizePourPartValue(elements.pourPartInput?.value),
    pourDate: elements.pourDateInput?.value || "",
  };
}

function isMetaInputDirty() {
  return isMetaDirty(readMetaInputs());
}

function getKnownPhotoBytes() {
  const listPhotoCount = countVisibleBoardPhotos();
  const currentPhotoCount = countPhotoEntries(state.entries || {});
  return Math.max(listPhotoCount, currentPhotoCount) * ESTIMATED_PHOTO_BYTES;
}

async function loadAttachedPhotoImage(file, quality) {
  try {
    return await loadPhotoImage(file);
  } catch (error) {
    if (!isHeicFile(file)) throw error;
  }

  showToast("휴대폰 사진 형식을 변환하는 중입니다.");
  try {
    await ensureHeicConverter();
  } catch {
    throw new Error("HEIC 변환을 열 수 없습니다. JPG로 저장해 첨부하세요.");
  }
  const converted = await window.heic2any({ blob: file, toType: "image/jpeg", quality });
  return loadPhotoImage(Array.isArray(converted) ? converted[0] : converted);
}

async function ensureHeicConverter() {
  if (window.heic2any) return;
  await loadScript(HEIC2ANY_URL);
  if (!window.heic2any) {
    throw new Error("HEIC converter unavailable");
  }
}

function loadPhotoImage(blob) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(blob);
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("이 사진 형식을 열 수 없습니다.")); };
    image.src = url;
  });
}

async function resizeImage(file, maxWidth = IMAGE_MAX_WIDTH, maxHeight = IMAGE_MAX_HEIGHT) {
  const image = await loadAttachedPhotoImage(file, IMAGE_QUALITY);
  const ratio = Math.min(1, maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await canvasToJpegBlob(canvas, IMAGE_QUALITY);
  return { blob, dataUrl: await blobToDataUrl(blob) };
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Image conversion failed"));
          return;
        }

        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Image read failed"));
    reader.readAsDataURL(blob);
  });
}

function isImageFile(file) {
  if (file.type && file.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || "");
}

function isHeicFile(file) {
  return /hei(c|f)/i.test(file.type || "") || /\.(heic|heif)$/i.test(file.name || "");
}

function days(photoType = activePhotoType, entries = state.entries) {
  return getPhotoSlotList(photoType, entries);
}

function formatDayDate(day) {
  return formatCuringDayLabel(getDayDateKey(day), state.pourDate);
}

function formatCompactDayDate(day) {
  return formatCuringDayLabel(getDayDateKey(day), state.pourDate, true);
}

function formatCuringDayLabel(date, pourDate, compact = false) {
  if (!pourDate) return compact ? "-" : "타설일 미입력";
  if (!date) return "날짜 확인 필요";
  return compact ? date.slice(5).replace("-", ".") : formatListDate(date);
}

function addDays(dateValue, offset) {
  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + offset);
  return date;
}

// toLocaleDateString/toLocaleString은 호출할 때마다 내부에서 포매터를 새로 만듭니다.
// 목록·일차 카드에서 수백 번씩 불리는 자리라 포매터를 재사용합니다. (출력 문자열은 동일)
const dateTimeFormatterCache = new Map();

function getDateTimeFormatter(locale, options) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = dateTimeFormatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    dateTimeFormatterCache.set(key, formatter);
  }
  return formatter;
}

const KO_WEEKDAY_SHORT_OPTIONS = { weekday: "short" };

function formatKoreanWeekday(date) {
  if (!date || !Number.isFinite(date.getTime())) return "날짜 확인 필요";
  return getDateTimeFormatter("ko-KR", KO_WEEKDAY_SHORT_OPTIONS).format(date);
}

function formatListDate(value) {
  if (!value) return "날짜 없음";
  if (!isValidDateKey(value)) return "날짜 확인 필요";
  const date = new Date(`${value}T00:00:00`);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const weekday = formatKoreanWeekday(date);
  return `${month}.${day}.(${weekday})`;
}

function formatDateTime(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return "일시 확인 필요";
  return getDateTimeFormatter("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const [divisor, unit] = bytes < 1024 ** 2 ? [1024, "KB"]
    : bytes < 1024 ** 3 ? [1024 ** 2, "MB"] : [1024 ** 3, "GB"];
  return `${Math.round(bytes / divisor * 10) / 10} ${unit}`;
}

function ensureSupabaseClient() {
  if (window.supabase) return Promise.resolve();
  return loadScript(SUPABASE_JS_URL);
}

async function ensureJsPdf() {
  const getCtor = () => {
    if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
    if (window.jsPDF) return window.jsPDF;
    return null;
  };
  if (getCtor()) return getCtor();
  await loadScript(JSPDF_URL);
  return getCtor();
}

function loadScript(src, timeoutMs = SCRIPT_LOAD_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    let timeoutId = 0;
    let targetScript = existing;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      if (!targetScript) return;
      targetScript.removeEventListener("load", onLoad);
      targetScript.removeEventListener("error", onError);
    };

    const onLoad = () => {
      if (targetScript) targetScript.dataset.loaded = "true";
      cleanup();
      resolve();
    };

    const onError = (error) => {
      cleanup();
      if (targetScript && targetScript.dataset.loaded !== "true") targetScript.remove();
      reject(error);
    };

    const onTimeout = () => {
      cleanup();
      if (targetScript && targetScript.dataset.loaded !== "true") {
        targetScript.remove();
      }
      reject(new Error(`Script load timeout: ${src}`));
    };

    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", onLoad, { once: true });
      existing.addEventListener("error", onError, { once: true });
      timeoutId = window.setTimeout(onTimeout, timeoutMs);
      return;
    }

    const script = document.createElement("script");
    targetScript = script;
    script.src = src;
    script.async = true;
    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
    timeoutId = window.setTimeout(onTimeout, timeoutMs);
    document.head.appendChild(script);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

function normalizeProjectName(value) {
  const text = String(value == null ? "" : value).trim();
  return text || DEFAULT_PROJECT_NAME;
}

function normalizePourPartValue(value) {
  const text = String(value == null ? "" : value).replace(/\r\n?/g, "\n");
  return /\S/u.test(text) ? text : "";
}

function getPourPartInlineText(value, fallback = "미입력") {
  const text = normalizePourPartValue(value).replace(/\s+/gu, " ").trim();
  return text || fallback;
}

const kstDateWeekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short", timeZone: "Asia/Seoul" });

function formatBoardOverviewDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  const weekday = kstDateWeekday.format(new Date(key + "T12:00:00+09:00"));
  return `${year}년 ${month}월 ${day}일(${weekday})`;
}

function formatKstDateLabel(key) {
  return `${key.replaceAll("-", ".")}.(${kstDateWeekday.format(new Date(key + "T12:00:00+09:00"))})`;
}

function renderSummerSeasonPeriod(year) {
  if (document.documentElement.dataset.season !== "seojung") return;
  for (const [limit, day] of [["start", "07-01"], ["end", "09-04"]]) {
    const time = document.getElementById(`summer-season-${limit}`);
    const date = `${year}-${day}`;
    if (time.dateTime === date) continue;
    time.dateTime = date;
    time.textContent = formatKstDateLabel(date);
  }
}

(function labelToday() {
  const node = document.getElementById("appToday");
  if (!node) return;
  const format = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", month: "numeric", day: "numeric", year: "numeric",
  });
  let timer;
  function update() {
    const now = Date.now();
    const parts = Object.fromEntries(format.formatToParts(new Date(now)).map(({ type, value }) => [type, value]));
    const previousDate = node.dateTime;
    const today = `${parts.year}-${parts.month.padStart(2, "0")}-${parts.day.padStart(2, "0")}`;
    if (previousDate !== today) {
      node.dateTime = today;
      node.textContent = formatKstDateLabel(today);
      seoulTodayCache = { at: now, value: today };
      if (previousDate) window.dispatchEvent(new CustomEvent("workspace-date-change", { detail: previousDate }));
    }
    const midnight = Date.parse(today + "T00:00:00+09:00");
    const morningCheck = Date.parse(today + "T10:00:00+09:00");
    if (now >= morningCheck && (!lastMorningRainCheck || lastMorningRainCheck.checkAfter < morningCheck)) {
      const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86_400_000).toISOString().slice(0, 10);
      lastMorningRainCheck = { previousDate: yesterday, checkAfter: morningCheck };
      window.dispatchEvent(new CustomEvent("workspace-morning-rain-check", { detail: lastMorningRainCheck }));
    }
    window.clearTimeout(timer);
    const nextUpdate = now < morningCheck ? morningCheck : midnight + 86_400_000;
    timer = window.setTimeout(update, nextUpdate - now + 100);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
  update();
})();

if (document.documentElement.dataset.season === "hanjung") {
  /* 한중 화면 초기화 */
  document.getElementById("standardButton").title = "한중 콘크리트 기준 보기";
  document.getElementById("standardPanel").setAttribute("aria-label", "한중 콘크리트 시방서 요약");
  const failedOutputPhotos = new WeakMap();

  function curingHoldLabel(photo) {
    if (photo?.warmHold === true) return "기온 상승으로 양생 대기";
    return photo?.snow === true ? "강설·현장 대기" : "";
  }

  /* 한중 기상 계산 */
  (function (root) {
    "use strict";

    const HOUR = 3_600_000;
    const KST = 9 * HOUR;
    const STANDARD = "KCS 14 20 40:2024-12-30";
    const FORECAST_URL = "https://www.weather.go.kr/w/weather/forecast/short-term.do";
    const OBSERVATION_URL = "https://data.kma.go.kr/data/grnd/selectAwsRltmList.do";

    function dateKey(value = Date.now()) {
      const date = new Date(value);
      return Number.isFinite(+date) ? new Date(+date + KST).toISOString().slice(0, 10) : "";
    }

    function parseLocal(value) {
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?$/.test(value)) return null;
      const millis = Date.parse(value + (value.length === 16 ? ":00+09:00" : "+09:00"));
      const local = Number.isFinite(millis) ? new Date(millis + KST).toISOString().slice(0, value.length) : "";
      return local === value ? millis : null;
    }

    function addDate(day, amount) {
      const midnight = parseLocal(day + "T00:00");
      return midnight === null ? "" : dateKey(midnight + amount * 24 * HOUR);
    }

    function localTime(value, precise = false) {
      if (value === null || value === undefined || value === "") return "";
      const millis = new Date(value).getTime();
      return Number.isFinite(millis) ? new Date(millis + KST).toISOString().slice(0, precise ? 23 : 16) : "";
    }

    function labelTime(value) {
      const time = localTime(value);
      return time ? time.replace("T", " ") : "—";
    }

    function temperature(value) {
      if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim())) value = Number(value);
      return typeof value === "number" && Number.isFinite(value) && value >= -90 && value <= 65 ? value : null;
    }

    function asSeries(raw) {
      const series = new Map();
      const conflicted = new Set();
      for (const point of Array.isArray(raw) ? raw : []) {
        const time = point?.time ?? point?.validAt ?? point?.at;
        const value = temperature(point?.temp ?? point?.temperature ?? point?.celsius);
        if (!time || value === null || point.quality === "invalid" || conflicted.has(+new Date(time))) continue;
        const instant = typeof time === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time)
          ? parseLocal(time)
          : +new Date(time);
        if (instant === null || !Number.isFinite(instant) || instant % HOUR || conflicted.has(instant)) continue;
        if (series.has(instant) && series.get(instant) !== value) {
          series.delete(instant);
          conflicted.add(instant);
          continue;
        }
        series.set(instant, value);
      }
      return series;
    }

    function readHours(series, times) {
      const values = times.filter(time => series.has(time)).map(time => series.get(time));
      return { values, complete: times.length > 0 && values.length === times.length };
    }

    function meanHours(day) {
      const midnight = parseLocal(day + "T00:00");
      return midnight === null ? [] : [3, 6, 9, 12, 15, 18, 21, 24].map(hour => midnight + hour * HOUR);
    }

    function windowHours(start) {
      if (start === null) return [];
      const times = [];
      for (let time = Math.ceil(start / HOUR) * HOUR; time <= start + 24 * HOUR; time += HOUR) times.push(time);
      return times;
    }

    function summarizeDay(day, series) {
      if (!day) return null;
      const mean = readHours(series, meanHours(day));
      const midnight = parseLocal(day + "T00:00");
      const hourly = Array.from({ length: 24 }, (_, index) => midnight + index * HOUR);
      const samples = readHours(series, hourly);
      return {
        date: day,
        kind: "forecast",
        avgTemp: mean.complete ? mean.values.reduce((sum, value) => sum + value, 0) / mean.values.length : null,
        minTemp: samples.complete ? Math.min(...samples.values) : null,
        maxTemp: samples.complete ? Math.max(...samples.values) : null,
      };
    }

    function evaluate(pourDate, completion, forecast, observation) {
      const forecastSeries = asSeries(forecast?.points);
      const observedSeries = asSeries(observation?.points);
      const start = parseLocal(completion);
      const hours = windowHours(start);
      const forecastHours = readHours(forecastSeries, hours);
      const observedHours = readHours(observedSeries, hours);
      const daily = summarizeDay(pourDate, forecastSeries);
      const observedDaily = summarizeDay(pourDate, observedSeries);
      const average = daily?.avgTemp ?? null;
      const availableMinimum = forecastHours.values.length ? Math.min(...forecastHours.values) : null;
      const minimum = forecastHours.complete ? availableMinimum : null;
      const status = (average !== null && average <= 4) || (availableMinimum !== null && availableMinimum <= 0)
        ? "applies"
        : average === null || minimum === null ? "insufficient" : "review";
      return {
        status, average, minimum, availableMinimum,
        observedAverage: observedDaily?.avgTemp ?? null,
        observedMinimum: observedHours.complete ? Math.min(...observedHours.values) : null,
        complete: average !== null && forecastHours.complete,
        observedComplete: observedDaily?.avgTemp != null && observedHours.complete,
        startAt: start === null ? null : new Date(start).toISOString(),
        endAt: start === null ? null : new Date(start + 24 * HOUR).toISOString(),
        days: [daily, summarizeDay(addDate(pourDate, 1), forecastSeries), summarizeDay(addDate(pourDate, 2), forecastSeries)].filter(Boolean),
        rows: hours.map(time => ({
          time: new Date(time).toISOString(),
          forecast: forecastSeries.get(time) ?? null,
          observation: observedSeries.get(time) ?? null,
        })),
      };
    }

    function assessmentText(status) {
      return ({
        applies: "한중 기온 조건 해당",
        review: "두 기온 조건 미해당 · 현장 확인 필요",
        insufficient: "기상자료 부족 · 판정 보류",
      })[status] || "기상자료 부족 · 판정 보류";
    }

    function gridKey(site) {
      return site?.gridX && site?.gridY ? `${site.gridX},${site.gridY}` : "";
    }

    function forecastMatches(snapshot, site) {
      return Boolean(snapshot?.id && snapshot.issuedAt && snapshot.fetchedAt &&
        Number.isFinite(Date.parse(snapshot.issuedAt)) && Number.isFinite(Date.parse(snapshot.fetchedAt)) &&
        gridKey(site) && snapshot.gridKey === gridKey(site) && Array.isArray(snapshot.points));
    }

    function observationMatches(snapshot, site) {
      return Boolean(snapshot?.id && snapshot.fetchedAt && Number.isFinite(Date.parse(snapshot.fetchedAt)) &&
        site?.station && String(snapshot.station) === String(site.station) && Array.isArray(snapshot.points));
    }

    root.HanjungWeather = {
      STANDARD, FORECAST_URL, OBSERVATION_URL, HOUR, dateKey, parseLocal, addDate, localTime, labelTime,
      temperature, evaluate, assessmentText, gridKey, forecastMatches, observationMatches,
    };
  })(globalThis);

  /* 한중 PDF 출력 */
  /* 한중 출력: 외부 라이브러리 없이 같은 스냅샷을 A4 PDF와 시스템 인쇄에 사용한다. */
  (function (global) {
    "use strict";

    const WIDTH = Math.round(PRINT_PAGE_WIDTH_MM * PRINT_MM_SCALE_EXPORT);
    const HEIGHT = Math.round(PRINT_PAGE_HEIGHT_MM * PRINT_MM_SCALE_EXPORT);
    const buildCache = new Map();
    const imageIds = new WeakMap();
    let nextImageId = 0;
    let downloadGeneration = 0;
    const downloadUrls = new Set();
    function text(value) {
      return value == null ? "" : String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
    }

    function freeze(value) {
      if (value && typeof value === "object" && !(value instanceof Blob)) {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
      }
      return value;
    }

    function imageSource(value) {
      return value instanceof Blob ? value : text(value);
    }

    function normalizeSnapshot(input) {
      if (!input || typeof input !== "object") throw new Error("출력할 대지 자료가 없습니다.");
      const review = input.review || {};
      return freeze({
        projectName: text(input.projectName), pourPart: text(input.pourPart), pourDate: text(input.pourDate),
        showPourDate: input.showPourDate === true,
        curingMethod: text(input.curingMethod),
        photos: Array.from(input.photos || [], photo => ({
          src: imageSource(photo && (photo.src || photo.dataUrl || photo.url)),
          snow: photo?.snow === true, warmHold: photo?.warmHold === true,
        })),
        forecastImages: Array.from(input.forecastImages || [], image => ({
          src: imageSource(image?.src), label: text(image?.label).trim() || "기상청 예보 이미지",
          ...(image?.section === undefined ? {} : { section: text(image.section) }),
          ...(image?.rangeEnd === undefined ? {} : { rangeEnd: text(image.rangeEnd) }),
        })),
        review: { status: review.status === "ready" ? "ready" : "review", reasons: Array.from(review.reasons || [], text) },
      });
    }

    function safeImageSource(value) {
      const url = new URL(value, document.baseURI);
      if (url.protocol === "data:") {
        if (!/^data:image\/(?:png|jpe?g|webp|gif|avif|bmp);/i.test(value)) throw new Error("지원하지 않는 사진 형식입니다.");
      } else if (!["blob:", "https:", "http:", "file:"].includes(url.protocol)) {
        throw new Error("지원하지 않는 사진 주소입니다.");
      }
      return url;
    }

    function loadImage(src, label, trackPhoto = false) {
      return new Promise((resolve, reject) => {
        let url, objectUrl;
        try {
          if (src instanceof Blob) {
            if (!src.size) throw new Error("유효한 사진 파일이 아닙니다.");
            objectUrl = URL.createObjectURL(src);
            url = new URL(objectUrl);
          } else url = safeImageSource(src);
        } catch (error) {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          reject(new Error(`${label}: ${error.message}`));
          return;
        }
        const image = new Image();
        let finished = false;
        const finish = (error, unreadable = false) => {
          if (finished) return;
          finished = true; clearTimeout(timer); image.onload = null; image.onerror = null;
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          if (error) {
            const failure = new Error(`${label}을 불러오지 못했습니다. 원본 사진을 확인한 후 다시 시도해 주세요.`);
            if (unreadable && trackPhoto && src instanceof Blob) failedOutputPhotos.set(failure, src);
            reject(failure);
          }
          else resolve(image);
        };
        const timer = setTimeout(() => finish(true), 20000);
        image.decoding = "async";
        if (url.protocol === "https:" || url.protocol === "http:") image.crossOrigin = "anonymous";
        image.onerror = () => finish(true, true);
        image.onload = () => {
          if (!image.naturalWidth || !image.naturalHeight) { finish(true, true); return; }
          if (typeof image.decode === "function") image.decode().then(() => finish(false), () => finish(true, true));
          else finish(false);
        };
        image.src = url.href;
      });
    }

    async function renderForecastPage(snapshot) {
      const unavailable = snapshot.forecastImages.find(({ src }) => !src);
      if (unavailable) throw new Error(unavailable.label + "의 원본 이미지를 확인해 주세요.");
      const images = await Promise.all(snapshot.forecastImages.map(({ src, label }) => loadImage(src, label)));
      const canvas = document.createElement("canvas");
      canvas.width = WIDTH;
      canvas.height = HEIGHT;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#222";
      ctx.textBaseline = "top";

      if (snapshot.forecastImages.some(({ section }) => section !== undefined)) {
        const rangeIndex = snapshot.forecastImages.findIndex(({ section }) => section === "range");
        const dayIndex = snapshot.forecastImages.findIndex(({ section }) => section === "day");
        const { pourDate } = snapshot;
        const rangeEnd = snapshot.forecastImages[rangeIndex]?.rangeEnd;
        if (images.length !== 2 || rangeIndex < 0 || dayIndex < 0 || !isValidDateKey(pourDate) ||
            !isValidDateKey(rangeEnd) || rangeEnd < pourDate) {
          throw new Error("기상청 증빙의 기간 화면과 타설일 화면을 확인해 주세요.");
        }

        const scale = PRINT_MM_SCALE_EXPORT;
        const left = 22.2 * scale;
        const width = 169 * scale;
        const inset = 3 * scale;
        const end = rangeEnd.slice(0, 4) === pourDate.slice(0, 4) ? rangeEnd.slice(5) : rangeEnd;
        const sections = [
          { image: images[rangeIndex], date: `${pourDate.replaceAll("-", ".")} ~ ${end.replaceAll("-", ".")}`,
            titleY: 14, frameY: 23, frameHeight: 105.5, horizontalInset: 3 },
          { image: images[dayIndex], date: pourDate.replaceAll("-", ". "),
            titleY: 139, frameY: 148, frameHeight: 111, horizontalInset: 11 },
        ];
        ctx.font = `700 ${5.6 * scale}px Batang, "Noto Serif KR", serif`;
        sections.forEach(({ image, date, titleY, frameY, frameHeight, horizontalInset }) => {
          ctx.strokeStyle = "#222";
          ctx.lineWidth = 0.34 * scale;
          ctx.strokeRect(21.8 * scale, (titleY + 1) * scale, 4.4 * scale, 4.4 * scale);
          ctx.fillText(`기상청 자료(${date})`, 29.5 * scale, titleY * scale);

          const top = frameY * scale;
          const height = frameHeight * scale;
          ctx.strokeStyle = "#555";
          ctx.lineWidth = 0.22 * scale;
          ctx.strokeRect(left, top, width, height);
          const imageInset = horizontalInset * scale;
          drawContainedPrintImage(ctx, image, left + imageInset, top + inset, width - 2 * imageInset, height - 2 * inset);
        });
        return canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY);
      }

      const margin = 60, gap = 26, captionHeight = 40;
      const contentWidth = WIDTH - margin * 2;
      const board = [snapshot.projectName, snapshot.pourPart].filter(Boolean).join(" · ").replace(/\s+/g, " ");
      const top = margin + (board ? captionHeight + gap : 0);
      const contentHeight = HEIGHT - top - margin;
      const rowHeight = (contentHeight - gap * (images.length - 1)) / images.length;
      const columnWidth = (contentWidth - gap) / 2;
      const beside = images.length === 2 && images.every(image =>
        Math.min(columnWidth / image.naturalWidth, (contentHeight - captionHeight) / image.naturalHeight) >
        Math.min(contentWidth / image.naturalWidth, (rowHeight - captionHeight) / image.naturalHeight));

      const fitCaption = (label, width) => fitPrintCanvasText(ctx, label, width, ctx.measureText(label).width > width ? "…" : "");
      ctx.font = '600 24px "Malgun Gothic", sans-serif';
      if (board) ctx.fillText(fitCaption(board, contentWidth), margin, margin);
      ctx.font = '22px "Malgun Gothic", sans-serif';
      images.forEach((image, index) => {
        const x = margin + (beside ? index * (columnWidth + gap) : 0);
        const y = top + (beside ? 0 : index * (rowHeight + gap));
        const width = beside ? columnWidth : contentWidth;
        const height = (beside ? contentHeight : rowHeight) - captionHeight;
        ctx.fillText(fitCaption(snapshot.forecastImages[index].label, width), x, y);
        drawContainedPrintImage(ctx, image, x, y + captionHeight, width, height);
      });
      return canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY);
    }

    async function renderPages(snapshot) {
      if (document.fonts?.ready) await document.fonts.ready;
      const slots = snapshot.photos.map((_, index) => index + 1);
      if (!slots.length) throw new Error("출력할 양생사진 일차가 없습니다.");
      const content = snapshot.curingMethod || "양생";
      const dayContent = {}, dayPlaceholder = {};
      for (const [index, photo] of snapshot.photos.entries()) {
        const day = index + 1;
        const hold = curingHoldLabel(photo);
        dayContent[day] = photo.src && hold ? content + " · " + hold : content;
        if (hold) dayPlaceholder[day] = hold;
      }
      const photoType = PHOTO_TYPES.CURING;
      const printContext = freeze({
        projectName: snapshot.projectName, pourPart: snapshot.pourPart, pourDate: snapshot.pourDate, showPourDate: snapshot.showPourDate,
        photoType, slots, entries: {}, settings: createDefaultBoardSettings(),
        dayContent, dayPlaceholder,
      });
      const pages = [];
      for (const group of getPrintPageGroups(photoType, printContext)) {
        const photos = Object.fromEntries(await Promise.all(group.filter(Boolean).map(async day => {
          const { src } = snapshot.photos[day - 1];
          return [day, { image: src ? await loadImage(src, day + "일차 사진", true) : null }];
        })));
        pages.push(await createPrintPageImage(group, photos, photoType, { printContext }));
      }
      if (snapshot.forecastImages.length) pages.push(await renderForecastPage(snapshot));
      return pages;
    }

    function ascii(value) { return Uint8Array.from(value, (character) => character.charCodeAt(0) & 255); }
    function jpegBytes(dataUrl) {
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      let bytes;
      if (typeof Uint8Array.fromBase64 === "function") bytes = Uint8Array.fromBase64(base64);
      else {
        const binary = global.atob(base64);
        bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      }
      if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216) throw new Error("출력 이미지가 올바르지 않습니다.");
      return bytes;
    }

    function pdfBlob(pages, attachments) {
      if (!pages.length) throw new Error("출력할 페이지가 없습니다.");
      const chunks = [], offsets = [0];
      let position = 0;
      const add = (data) => {
        const bytes = typeof data === "string" ? ascii(data) : data;
        chunks.push(bytes);
        position += bytes instanceof Blob ? bytes.size : bytes.length;
      };
      const object = (id, content, stream) => {
        offsets[id] = position; add(`${id} 0 obj\n${content}`);
        if (stream) { add("\nstream\n"); add(stream); add("\nendstream"); }
        add("\nendobj\n");
      };
      add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
      const attachmentStart = 3 + pages.length * 3;
      const embeddedNames = attachments.map(({ name }, index) => `(${name}) ${attachmentStart + index * 2} 0 R`);
      const embeddedFiles = embeddedNames.length ? ` /Names << /EmbeddedFiles << /Names [${embeddedNames.join(" ")}] >> >>` : "";
      object(1, `<< /Type /Catalog /Pages 2 0 R${embeddedFiles} >>`);
      object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${3 + index * 3} 0 R`).join(" ")}] >>`);
      pages.forEach((page, index) => {
        const id = 3 + index * 3, image = jpegBytes(page);
        object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.2756 841.8898] /Resources << /XObject << /Im0 ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`);
        object(id + 1, `<< /Type /XObject /Subtype /Image /Width ${WIDTH} /Height ${HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>`, image);
        const content = ascii("q\n595.2756 0 0 841.8898 0 0 cm\n/Im0 Do\nQ\n");
        object(id + 2, `<< /Length ${content.length} >>`, content);
      });
      attachments.forEach(({ name, source }, index) => {
        const id = attachmentStart + index * 2;
        object(id, `<< /Type /Filespec /F (${name}) /EF << /F ${id + 1} 0 R >> >>`);
        object(id + 1, `<< /Type /EmbeddedFile /Subtype /image#2Fpng /Length ${source.size} /Params << /Size ${source.size} >> >>`, source);
      });
      const xref = position, count = attachmentStart + attachments.length * 2;
      add(`xref\n0 ${count}\n0000000000 65535 f \n`);
      for (let index = 1; index < count; index += 1) add(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
      add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
      return new Blob(chunks, { type: "application/pdf" });
    }

    function filename(snapshot) {
      const name = [snapshot.projectName || "한중", snapshot.pourPart, "한중콘크리트",
        snapshot.review.status === "ready" ? "제출용" : "검토용"].filter(Boolean);
      return `${name.join("_").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").replace(/[. ]+$/, "")}.pdf`;
    }

    function build(input) {
      let snapshot;
      try { snapshot = normalizeSnapshot(input); } catch (error) { return Promise.reject(error); }
      const signature = JSON.stringify(snapshot, (_key, value) => {
        if (!(value instanceof Blob)) return value;
        if (!imageIds.has(value)) imageIds.set(value, ++nextImageId);
        return { imageId: imageIds.get(value) };
      });
      let result = buildCache.get(signature);
      buildCache.delete(signature);
      if (!result) {
        result = renderPages(snapshot).then(pages => printPackage(pages, filename(snapshot), snapshot))
          .catch(error => { if (buildCache.get(signature) === result) buildCache.delete(signature); throw error; });
      }
      buildCache.set(signature, result);
      if (buildCache.size > 3) buildCache.delete(buildCache.keys().next().value);
      return result;
    }

    function printPackage(pages, name, snapshot) {
      let pdf;
      const attachments = ["day", "range"].flatMap(section => {
        const source = snapshot.forecastImages.find(image => image.section === section)?.src;
        return source instanceof Blob && source.type === "image/png"
          ? [{ name: `weather-nuri-${snapshot.pourDate}-${section}.png`, source }]
          : [];
      });
      return Object.freeze({
        snapshot, pages: Object.freeze(pages), filename: name, pageCount: pages.length,
        get blob() {
          if (!pdf) pdf = pdfBlob(pages, attachments);
          return pdf;
        },
      });
    }

    function cancelPendingDownload() {
      downloadGeneration += 1;
    }

    async function save(snapshot, canDownload = () => true) {
      const generation = ++downloadGeneration;
      let result;
      try { result = await build(snapshot); }
      catch (error) {
        if (generation === downloadGeneration) throw error;
      }
      if (generation !== downloadGeneration || !canDownload()) return { mode: "canceled", pageCount: 0 };
      const downloadUrl = URL.createObjectURL(result.blob);
      downloadUrls.add(downloadUrl);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = result.filename;
      anchor.hidden = true;
      document.body.append(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
        // 브라우저가 비동기로 파일을 읽을 시간이 필요합니다.
        window.setTimeout(() => {
          if (downloadUrls.delete(downloadUrl)) URL.revokeObjectURL(downloadUrl);
        }, 60_000);
      }
      return { mode: "download-started", pageCount: result.pageCount, filename: result.filename };
    }

    async function print(snapshot, canPrint = () => true) {
      if (!supportsNativePhotoPrint()) return save(snapshot, canPrint);
      if (nativePrintPages) return { mode: "canceled", pageCount: 0 };
      const result = await build(snapshot);
      const mode = await printPhotoPages(result.pages, canPrint);
      return { mode, pageCount: result.pageCount };
    }

    global.addEventListener("pagehide", (event) => {
      if (event.persisted) return;
      cancelPendingDownload();
      downloadUrls.forEach(url => URL.revokeObjectURL(url));
      downloadUrls.clear();
    });
    global.HanjungPrint = Object.freeze({ save, print, build, cancelPendingDownload, normalizeSnapshot });
  })(window);

  /* 한중 사진대지 업무 */
  (() => {
    "use strict";

    const weather = window.HanjungWeather;
    const sharedIds = {
      status: "syncStatus", "new-board": "newBoardButton", "board-filter": "boardSearchInput", "board-list": "boardList",
      "journal-slots": "dayGrid", "print-preview": "printArea",
      "print-record": "printButton", "native-print-record": "nativePrintButton",
      "standard-open": "standardButton", "standard-panel": "standardPanel",
    };
    const byId = id => document.getElementById(sharedIds[id] || id);
    const field = (form, name) => form.elements.namedItem(name);
    const config = window.HANJUNG_CONFIG || {};
    const cloud = config.supabaseUrl && config.supabasePublishableKey
      ? { url: config.supabaseUrl.replace(/\/$/, ""), key: config.supabasePublishableKey }
      : null;
    const weatherCaptureAreas = Array.isArray(config.weatherCaptureAreas)
      ? [...new Set(config.weatherCaptureAreas.map(normalizeWeatherCaptureArea).filter(Boolean))] : [];
    const automaticForecastEvidence = weatherCaptureAreas.length > 0;
    const forecastEvidenceArchiveUrl = String(config.forecastEvidenceArchiveUrl || "").trim();
    const localForecastEvidence = config.forecastEvidenceLocalOnHosted !== false ||
      location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    const endpoint = config.weatherUrl || (cloud && `${cloud.url}/functions/v1/hanjung-weather`) || "";
    const configuredForecastEvidenceFrom = String(config.forecastEvidenceFrom || "").trim();
    const forecastEvidenceFrom = weather.parseLocal(configuredForecastEvidenceFrom + "T00:00") !== null
      ? configuredForecastEvidenceFrom : "";
    const forecastEvidenceCache = new Map();
    const weatherCloudPath = cloud && typeof endpoint === "string" && endpoint.startsWith(cloud.url + "/")
      ? endpoint.slice(cloud.url.length) : "";
    const curingEquipmentNames = new Map([
      ["solid-fuel", "고체연료"], ["hot-air", "열풍기"], ["floodlight", "투광등"], ["heating-wire", "열선"],
    ]);
    const defaultWinterSite = Object.freeze({ id: "default-sejong-cheonan-site", name: DEFAULT_PROJECT_NAME });
    const seasonPeriodKey = "winter-season-period";
    const state = {
      database: null, boards: new Map(), sites: [], captures: new Map(), active: null, recentSite: "",
      daySlotAdmin: !cloud && loadAdminMode(), session: null, busy: new Set(), runtimeWeather: new Map(), forecastCache: new Map(),
      draftDateBoard: null,
      tasks: Promise.resolve(), versions: new Map(), writes: new Map(), failed: new Set(), conflicts: new Set(),
      photoUrls: new Map(), unavailablePhotoBlobs: new WeakSet(),
      previewVisible: false, previewToken: 0, previewTimer: null, previewBuilding: false, pendingPreview: null,
      pasteSlot: null, viewerTrigger: null, seasonPeriod: defaultWinterSeasonPeriod,
    };
    const winterStoredBoardSizes = new Map();
    const winterDayWorkspace = createDayWorkspace(byId("summaryList"), byId("journal-slots"), clearPhotoPasteSlot);

    function element(tag, text, className) {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      if (className) node.className = className;
      return node;
    }

    function report(message, error = false) {
      const output = byId("status");
      output.textContent = message;
      output.dataset.error = String(error);
    }

    function newId() {
      if (crypto.randomUUID) return crypto.randomUUID();
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
      return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
    }

    function openDatabase() {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open("hanjung-field-boards", 1);
        let abandoned = false;
        request.onupgradeneeded = () => {
          if (abandoned) {
            request.transaction.abort();
            return;
          }
          for (const name of ["boards", "sites", "captures", "preferences"]) {
            request.result.createObjectStore(name, { keyPath: "id" });
          }
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => {
          abandoned = true;
          reject(new Error("다른 한중 탭을 닫은 뒤 다시 열어 주세요."));
        };
        request.onsuccess = () => {
          if (abandoned) {
            request.result.close();
            return;
          }
          request.result.onversionchange = () => request.result.close();
          resolve(request.result);
        };
      });
    }

    function readAll(store) {
      return new Promise((resolve, reject) => {
        const request = state.database.transaction(store).objectStore(store).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }

    function write(store, value, expectedRevision, confirmation) {
      return new Promise((resolve, reject) => {
        const transaction = state.database.transaction(confirmation ? [store, "captures"] : store, "readwrite");
        const table = transaction.objectStore(store);
        let failure;
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(failure || transaction.error || new Error("저장에 실패했습니다."));
        const abort = error => {
          failure = error;
          transaction.abort();
        };
        const put = () => {
          try {
            if (confirmation && !confirmation.reuse) transaction.objectStore("captures").add(confirmation.capture);
            table.put(value);
          } catch (error) {
            abort(error);
          }
        };
        if (expectedRevision === undefined) {
          put();
          return;
        }
        const before = table.get(value.id);
        before.onsuccess = () => {
          if ((before.result?.revision || 0) !== expectedRevision) {
            const conflict = new Error("다른 탭에서 이 대지를 변경했습니다. 내 변경본을 별도 대지로 저장할 수 있습니다.");
            conflict.name = "BoardRevisionConflict";
            abort(conflict);
            return;
          }
          if (!confirmation?.reuse) {
            put();
            return;
          }
          const existing = transaction.objectStore("captures").get(confirmation.capture.id);
          existing.onsuccess = () => {
            const capture = existing.result;
            if (!capture?.blob || capture.snapshotId !== confirmation.capture.snapshotId ||
                capture.gridKey !== confirmation.capture.gridKey) {
              abort(new Error("저장된 기상 캡처를 찾을 수 없습니다. 파일을 다시 첨부하세요."));
              return;
            }
            put();
          };
        };
      });
    }

    function queue(action) {
      const job = state.tasks.then(action);
      state.tasks = job.catch(() => {});
      return job;
    }

    function current() {
      const board = state.boards.get(state.active);
      return board && accessible(board) ? board : null;
    }

    function workspace() {
      if (!cloud) return "";
      const key = state.session?.user?.app_metadata?.hanjung_workspace;
      return typeof key === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(key) ? key : "";
    }

    function accountScope() {
      if (!cloud) return "";
      return workspace() ? "team:" + workspace() : state.session?.user?.id ? "user:" + state.session.user.id : "";
    }

    function accessible(record) {
      return !record?.cloudScope || record.cloudScope === accountScope();
    }

    async function persist(board, confirmation) {
      const queuedCopy = confirmation ? null : structuredClone(board);
      const id = board.id;
      state.writes.set(id, (state.writes.get(id) || 0) + 1);
      return queue(async () => {
        try {
          if (confirmation && !confirmation.stillCurrent()) {
            if (current() === board) report("확인 중인 대지나 예보가 바뀌었습니다. 다시 확인해 주세요.", true);
            return false;
          }
          const changedAt = board.changedAt;
          const copy = queuedCopy || structuredClone({ ...board, lock: confirmation.lock, changedAt: new Date().toISOString() });
          if (confirmation || (!copy.lock && board.lock)) {
            // A normal edit queued during confirmation must retain the committed evidence.
            if (!confirmation) copy.lock = board.lock;
            delete copy.pendingCapture;
          }
          const revision = state.versions.get(id) || 0;
          copy.revision = revision + 1;
          await write("boards", copy, revision, confirmation);
          if (confirmation) {
            board.lock = confirmation.lock;
            delete board.pendingCapture;
            if (board.changedAt === changedAt) board.changedAt = copy.changedAt;
            if (!confirmation.reuse) state.captures.set(confirmation.capture.id, confirmation.capture);
          }
          state.versions.set(id, copy.revision);
          state.failed.delete(id);
          state.conflicts.delete(id);
          const bytes = winterBoardPhotoBytes(copy);
          if (confirmation || bytes !== (winterStoredBoardSizes.get(id) || 0)) {
            winterStoredBoardSizes.set(id, bytes);
            scheduleWinterStorage();
          }
          publishWinterBoardChange(id, copy.revision);
          return true;
        } catch (error) {
          const conflict = error?.name === "BoardRevisionConflict";
          if (!confirmation || conflict) state.failed.add(id);
          if (conflict) state.conflicts.add(id);
          report(error?.name === "QuotaExceededError"
            ? confirmation ? "저장 공간이 부족합니다. 예보와 캡처를 보관하지 못했습니다." : "저장 공간이 부족합니다. 이 대지를 저장하지 못했습니다."
            : error.message, true);
          return false;
        } finally {
          state.writes.set(id, state.writes.get(id) - 1);
          if (current() === board) renderSaveRetry();
          scheduleStoredWinterBoardRefresh();
        }
      });
    }

    function preferredSite() {
      const configured = state.sites.filter(accessible);
      return configured.find(site => site.id === state.recentSite) || configured[0] || defaultWinterSite;
    }

    function hasUsablePhoto(photo) {
      const blob = photo.blob;
      return blob instanceof Blob && blob.size > 0 && !state.unavailablePhotoBlobs.has(blob);
    }

    function hasPhotoAttachment(photo) {
      return Boolean(photo?.blob || photo?.asset);
    }

    function photoDayCount(board) {
      return getWinterPhotoDayCount(board?.photos || []);
    }

    const emptyPhotoSlot = Object.freeze({});

    function visiblePhotoSlots(board) {
      return Array.from({ length: photoDayCount(board) }, (_, index) => board?.photos[index] || emptyPhotoSlot);
    }

    function hasUnavailablePhoto(photo) {
      return hasPhotoAttachment(photo) && !hasUsablePhoto(photo);
    }

    function isCompletedPhotoSlot(photo) {
      return hasUsablePhoto(photo) || (!hasPhotoAttachment(photo) && Boolean(curingHoldLabel(photo)));
    }

    function rememberUnavailablePhoto(blob) {
      if (state.unavailablePhotoBlobs.has(blob)) return;
      state.unavailablePhotoBlobs.add(blob);
      renderList();
    }

    function rememberOutputPhotoFailure(error) {
      const blob = failedOutputPhotos.get(error) || failedOutputPhotos.get(error?.cause);
      if (blob) rememberUnavailablePhoto(blob);
    }

    let winterListFrame = 0;
    let winterCatalogLoading = false;

    function scheduleWinterList() {
      if (!winterListFrame) winterListFrame = window.requestAnimationFrame(renderList);
    }

    function renderList() {
      if (winterListFrame) window.cancelAnimationFrame(winterListFrame);
      winterListFrame = 0;
      const target = byId("board-list");
      const keyword = byId("board-filter").value;
      const query = createBoardSearch(keyword);
      const inventory = Array.from(state.boards.values()).filter(accessible);
      const { year, season } = workspaceFolder;
      renderWorkspaceFolders(inventory);
      const boards = (season === "seojung" ? [] : inventory).filter(board => !year || getBoardYear(board) === year)
        .filter(board => !query.text || matchesBoardSearch(query, board.pourDate, ...[board.part, board.site?.name, board.site?.area,
          board.concreteSpec, curingMethodLabel(board), curingEquipmentLabel(board)].map(normalizeSearchText)))
        .sort((a, b) => b.pourDate.localeCompare(a.pourDate) || b.changedAt.localeCompare(a.changedAt));
      target.setAttribute("aria-busy", String(winterCatalogLoading));
      const activeBoard = current();
      const activeSlots = activeBoard ? visiblePhotoSlots(activeBoard) : [];
      renderSelectedBoardOverview("한중", activeBoard, {
        completed: activeSlots.filter(isCompletedPhotoSlot).length,
        total: activeSlots.length,
        dayRange: activeBoard ? describeWinterDayRange(activeSlots) : "",
      });
      const rows = boards.map(board => {
        const photos = visiblePhotoSlots(board);
        const method = winterCuringMethods.get(board.curingMethod);
        return renderWorkspaceBoardRow({
          id: board.id, season: "hanjung", pourDate: board.pourDate,
          title: getPourPartInlineText(board.part, "작성 중인 대지"),
          details: [board.site?.name, method].filter(Boolean).join(" · "),
          method,
          completed: photos.filter(isCompletedPhotoSlot).length, total: photos.length,
          badges: board.recoveredFrom ? [["is-pending", "복구본"]] : [],
          active: board.id === state.active,
        });
      });
      renderWorkspaceBoardRows(rows, "hanjung", keyword, {
        emptyText: query.text ? "검색 결과가 없습니다." : year ? "이 폴더에 사진대지가 없습니다." : PHOTO_BOARD_LIST_EMPTY_TEXT,
        activeBoard,
        currentLoading: winterCatalogLoading,
        showWeatherStatus: state.daySlotAdmin && canManageWinterDaySlots(),
      });
    }

    let winterStorageTimer = null;

    function scheduleWinterStorage() {
      if (winterCatalogLoading || winterStorageTimer !== null) return;
      winterStorageTimer = window.setTimeout(() => {
        winterStorageTimer = null;
        if (winterCatalogLoading) return;
        let bytes = 0;
        for (const board of state.boards.values()) if (accessible(board)) bytes += winterStoredBoardSizes.get(board.id) || 0;
        for (const capture of state.captures.values()) if (accessible(capture)) bytes += capturePhotoBytes(capture);
        updateWorkspaceStorage("hanjung", bytes);
      }, 0);
    }

    function curingMethodLabel(board) {
      return winterCuringMethods.get(board?.curingMethod) || "미지정";
    }

    function curingEquipmentLabel(board) {
      if (board?.curingMethod !== "insulation" || !Array.isArray(board.curingEquipment)) return "";
      return board.curingEquipment.map(value => curingEquipmentNames.get(value)).filter(Boolean).join("·");
    }

    function renderForm() {
      const board = current();
      const form = byId("board-form");
      const site = board ? board.site : preferredSite();
      field(form, "project").readOnly = true;
      for (const name of ["project", "part", "pourDate"]) {
        const input = field(form, name);
        if (input) input.value = name === "project" ? site?.name || "" : board?.[name] || (name === "pourDate" && !board ? weather.dateKey() : "");
      }
      renderHeaderSiteName(field(form, "project").value);
      for (const item of form.elements) {
        item.disabled = !board;
        if (item.name === "curingMethod") item.checked = board?.curingMethod === item.value;
      }
      applyWinterPourDateUi(board);
      renderLocalForecastArea(board, site);
      renderSaveRetry();
    }

    function renderSaveRetry() {
      const board = current();
      const retry = byId("winter-retry-save");
      retry.hidden = !board || !state.failed.has(board.id);
      retry.disabled = Boolean(board && state.writes.get(board.id));
      retry.textContent = board && state.conflicts.has(board.id) ? "내 변경본 따로 저장" : "저장 다시 시도";
    }

    function readStoredRecord(store, id) {
      return new Promise((resolve, reject) => {
        const request = state.database.transaction(store).objectStore(store).get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }

    async function recoverBoardCopy(board) {
      if (hasPendingWork() || state.writes.get(board.id)) {
        report("진행 중인 저장이나 사진 첨부가 끝난 뒤 변경본을 저장하세요.", true);
        return;
      }
      const layout = document.querySelector(".layout");
      const task = "board-conflict-recovery";
      state.busy.add(task);
      layout.inert = true;
      report("원본을 확인하고 내 변경본을 저장하는 중입니다.");
      let saved = false;
      try {
        const latest = await readStoredRecord("boards", board.id);
        if (!latest || !accessible(latest)) throw new Error("저장된 원본을 확인할 수 없습니다. 이 탭의 변경은 화면에 남아 있습니다.");
        const captureId = latest.lock?.captureId || latest.pendingCapture?.reuseId;
        const capture = captureId && await readStoredRecord("captures", captureId);
        const copy = { ...board, id: newId(), recoveredFrom: board.id, changedAt: new Date().toISOString(),
          photos: board.photos.map(photo => ({ ...photo, id: newId() })) };
        delete copy.cloudLink;
        delete copy.revision;
        if (!await persist(copy)) {
          state.failed.delete(copy.id);
          state.conflicts.delete(copy.id);
          return;
        }
        if (capture && accessible(capture)) state.captures.set(capture.id, capture);
        state.runtimeWeather.delete(board.id);
        state.boards.set(board.id, latest);
        winterStoredBoardSizes.set(board.id, winterBoardPhotoBytes(latest));
        state.versions.set(board.id, latest.revision || 0);
        state.failed.delete(board.id);
        state.conflicts.delete(board.id);
        state.boards.set(copy.id, copy);
        scheduleWinterStorage();
        setActive(copy.id);
        saved = true;
        report("내 변경본을 별도 대지로 저장했습니다.");
      } catch (error) {
        report(error.message || "변경본을 저장하지 못했습니다.", true);
      } finally {
        state.busy.delete(task);
        layout.inert = false;
        if (saved) {
          field(byId("board-form"), "part").focus({ preventScroll: true });
        } else byId("winter-retry-save").focus({ preventScroll: true });
      }
    }

    function photoControl(label, index, action, className) {
      const button = element("button", label, className);
      button.type = "button";
      button.dataset.photo = String(index);
      button.dataset.action = action;
      return button;
    }

    function canManageWinterDaySlots() {
      return !cloud || state.session?.user?.app_metadata?.hanjung_admin === true;
    }

    function setWinterDaySlotAdmin(enabled) {
      if (state.daySlotAdmin === enabled) return;
      state.daySlotAdmin = enabled;
      if (!cloud) saveAdminModePreference(enabled);
      renderAdminModeStatus(enabled);
      clearPhotoPasteSlot();
      if (current()) {
        renderForm();
        renderPhotos();
      }
    }

    function canEditWinterPourDate(board) {
      return Boolean(board && !board.lock && (
        (state.daySlotAdmin && canManageWinterDaySlots()) ||
        (state.draftDateBoard === board && !board.pouredAt && !board.photos.some(hasWinterPhotoSlotRecord))
      ));
    }

    function applyWinterPourDateUi(board) {
      const editable = canEditWinterPourDate(board);
      const { pourDateInput, prevPourDateButton, nextPourDateButton } = elements;
      pourDateInput.disabled = prevPourDateButton.disabled = nextPourDateButton.disabled = !editable;
      pourDateInput.title = board?.lock ? "확정 예보 증빙에 타설일이 연결되어 있습니다."
        : board && !editable ? "기존 대지의 타설일은 관리자 모드에서 변경합니다." : "";
    }

    async function commitWinterPourDate(date) {
      const board = current();
      if (!canEditWinterPourDate(board)) return;
      const originalDate = board.pourDate;
      const dateInput = elements.pourDateInput;
      if (board.pouredAt || board.photos.some(hasWinterPhotoSlotRecord)) {
        dateInput.value = originalDate;
        const confirmed = await confirmDangerousAction({
          title: "타설일 변경",
          message: `타설일: ${originalDate} → ${date}\n기록된 사진과 타설 시각은 유지됩니다.`,
          confirmLabel: "저장",
          dangerous: false,
        });
        if (!confirmed || board !== current() || board.pourDate !== originalDate || !canEditWinterPourDate(board)) return;
      }
      if (board.pendingCapture && !board.pendingCapture.pourDate) board.pendingCapture.pourDate = originalDate;
      board.pourDate = date;
      state.runtimeWeather.delete(board.id);
      if (await updateBoard(board, { form: true, photos: true })) {
        if (board === current()) void loadAutomatically(board);
      }
    }

    function canRemoveWinterPhotoDay(board, index) {
      if (!state.daySlotAdmin || !canManageWinterDaySlots() || !board ||
          index < HANJUNG_DEFAULT_DAY_COUNT || index !== photoDayCount(board) - 1 || !board.photos[index]) return false;
      const { addedDay, ...record } = board.photos[index];
      return !hasWinterPhotoSlotRecord(record);
    }

    async function removeWinterPhotoDay(board, index) {
      if (!canRemoveWinterPhotoDay(board, index)) return;
      const photos = board.photos.slice();
      if (index === photos.length - 1) photos.pop();
      else {
        // Hidden legacy placeholders keep their day positions and IDs.
        const { addedDay, ...reserved } = photos[index];
        photos[index] = reserved;
      }
      if (getWinterPhotoDayCount(photos) < index) {
        photos[index - 1] = { ...(photos[index - 1] || newPhotoSlot()), addedDay: true };
      }
      await commitWinterPhotoDeletion(board, index, photos, "일차", `빈 ${index + 1}일차를 삭제할까요?`);
    }

    async function commitWinterPhotoDeletion(board, index, photos, label, message) {
      if (hasPendingWork() || state.writes.get(board.id) || state.failed.has(board.id)) {
        report(`진행 중이거나 실패한 저장을 확인한 뒤 ${label} 삭제를 다시 시도하세요.`, true);
        return;
      }
      if (!confirm(message)) return;
      const replacement = { ...board, photos, changedAt: new Date().toISOString() };
      const layout = elements.mainLayout;
      const forecastInput = byId("forecastAreaInput");
      const wasInert = layout.inert;
      const wasForecastDisabled = forecastInput.disabled;
      const token = photoOperationToken(board, index);
      state.busy.add(token);
      layout.inert = true;
      forecastInput.disabled = true;
      let saved = false;
      try {
        saved = await persist(replacement);
        if (!saved) {
          const conflict = state.conflicts.delete(board.id);
          state.failed.delete(board.id);
          if (conflict) requestStoredWinterBoardRefresh(board.id);
          report(conflict ? "다른 탭에서 먼저 변경했습니다. 최신 대지를 확인한 뒤 다시 삭제하세요."
            : `${label} 삭제를 저장하지 못했습니다. 기존 기록을 유지했습니다.`, true);
          renderSaveRetry();
          return;
        }
        state.boards.set(board.id, replacement);
        if (state.draftDateBoard === board) state.draftDateBoard = replacement;
        renderList();
        if (current() === replacement) {
          applyWinterPourDateUi(replacement);
          renderPhotos();
          schedulePreview();
        }
      } finally {
        state.busy.delete(token);
        layout.inert = wasInert;
        forecastInput.disabled = wasForecastDisabled;
        if (saved && current() === replacement) {
          winterDayWorkspace.focusSelected();
        }
      }
    }

    let renderedWinterBoard;
    const renderedWinterSlots = [];

    function describeWinterDayRange(photos) {
      const basic = `기본 ${HANJUNG_DEFAULT_DAY_COUNT}일차`;
      if (photos.length === HANJUNG_DEFAULT_DAY_COUNT) return basic;
      const finalDay = photos.at(-1);
      const reason = hasPhotoAttachment(finalDay) ? "사진 기록"
        : curingHoldLabel(finalDay) ? "양생 대기 기록"
        : finalDay.addedDay ? "추가한 일차" : "기존 일차 기록";
      return `${basic} · ${photos.length}일차까지 표시(${reason})`;
    }

    function bindWarmHoldHelp(help) {
      let touch;
      let timer;
      let suppressClick = false;

      function clearTimer() {
        clearTimeout(timer);
        timer = undefined;
      }

      function showTouchHelp() {
        clearTimer();
        if (!help.isConnected) return;
        suppressClick = true;
        help.classList.add("is-help-open");
        document.addEventListener("pointerdown", () => help.classList.remove("is-help-open"), {
          capture: true, once: true,
        });
      }

      help.addEventListener("pointerdown", event => {
        suppressClick = false;
        help.classList.remove("is-help-dismissed");
        if (event.pointerType !== "touch" || !event.isPrimary) return;
        touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
        timer = setTimeout(showTouchHelp, 450);
      });
      help.addEventListener("pointermove", event => {
        if (touch?.id === event.pointerId && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 10) {
          clearTimer();
        }
      });
      for (const eventName of ["pointerup", "pointercancel"]) {
        help.addEventListener(eventName, event => {
          if (touch?.id !== event.pointerId) return;
          clearTimer();
          touch = undefined;
        });
      }
      help.addEventListener("contextmenu", event => {
        if (event.pointerType !== "touch" && !touch) return;
        event.preventDefault();
        if (timer !== undefined) showTouchHelp();
      });
      help.addEventListener("click", event => {
        if (!suppressClick || event.detail === 0) return;
        suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
      });
      help.addEventListener("keydown", event => {
        if (event.key === "Escape") help.classList.add("is-help-dismissed");
      });
      help.addEventListener("focusout", () => help.classList.remove("is-help-dismissed"));
      help.addEventListener("pointerleave", event => {
        if (event.pointerType !== "touch" && !help.querySelector("button:focus-visible")) {
          help.classList.remove("is-help-dismissed");
        }
      });
    }

    function renderPhotos() {
      const container = byId("journal-slots");
      const summary = byId("summaryList");
      const board = current();
      const usePicker = prefersPhotoPicker();
      const thumbFocus = summary.contains(document.activeElement);
      if (renderedWinterBoard !== board) {
        container.replaceChildren();
        summary.replaceChildren();
        renderedWinterSlots.length = 0;
        renderedWinterBoard = board;
      }
      const photos = visiblePhotoSlots(board);
      const addDay = byId("add-photo-day");
      const dayRange = describeWinterDayRange(photos);
      const addDayHint = board ? `${dayRange} · ${photos.length + 1}일차 추가` : dayRange;
      addDay.disabled = !board;
      addDay.title = addDayHint;
      addDay.setAttribute("aria-description", addDayHint);
      summary.setAttribute("aria-description", dayRange);
      const slots = photos.map((_, index) => index + 1);
      const preferred = slots.filter(day => hasUsablePhoto(photos[day - 1])).at(-1);
      const sameScope = winterDayWorkspace.prepare(board?.id || "", slots, preferred);
      const visibleBlobs = new Set(photos.map(photo => photo.blob));
      for (const [blob, url] of state.photoUrls) {
        if (visibleBlobs.has(blob)) continue;
        URL.revokeObjectURL(url);
        state.photoUrls.delete(blob);
      }
      const pourDate = board?.pourDate;
      const method = winterCuringMethods.get(board?.curingMethod) || "양생";
      const canDeletePhoto = state.daySlotAdmin && canManageWinterDaySlots();
      photos.forEach((photo, index) => {
        const hold = curingHoldLabel(photo);
        const attached = hasPhotoAttachment(photo);
        const usable = hasUsablePhoto(photo);
        const canRemove = canRemoveWinterPhotoDay(board, index);
        const appearance = [pourDate, method, hold, attached, usable, canRemove, canDeletePhoto];
        const existing = renderedWinterSlots[index];
        if (existing?.photo === photo && existing.blob === photo.blob &&
            appearance.every((value, offset) => value === existing.appearance[offset])) return;
        const card = element("article", "", "day-card");
        card.classList.toggle("rain-hold", Boolean(hold));
        card.id = `winter-photo-${index + 1}`;
        card.dataset.dayCard = String(index + 1);
        const date = pourDate ? weather.addDate(pourDate, index) : "";
        const day = `${index + 1}일차`;
        const jump = element("button", "", "summary-item day-thumbnail");
        const dateText = formatCuringDayLabel(date, pourDate);
        jump.innerHTML = renderDayThumbnailContent(day, formatCuringDayLabel(date, pourDate, true), "");
        const media = jump.querySelector(".day-thumbnail-media");
        const summaryStatus = jump.querySelector(".day-thumbnail-status");
        const loadMessage = element("span", PHOTO_LOAD_ERROR_TEXT, "photo-load-message");
        const syncPhotoStatus = () => {
          const usable = hasUsablePhoto(photo);
          const unavailable = attached && !usable;
          card.classList.toggle("complete", usable);
          card.classList.toggle("photo-unavailable", unavailable);
          loadMessage.hidden = !unavailable;
          jump.classList.toggle("done", usable);
          jump.classList.toggle("rain-hold", !attached && Boolean(hold));
          summaryStatus.textContent = unavailable ? PHOTO_UNAVAILABLE_TEXT : usable ? "" : hold || PHOTO_MISSING_TEXT;
          if (!usable) media.querySelector("img")?.remove();
        };
        syncPhotoStatus();
        const warm = photoControl("", index, "warm-hold", "rain-toggle");
        warm.innerHTML = renderWeatherHoldIcon("warming");
        warm.setAttribute("aria-label", `${day} 기온 상승으로 양생 대기`);
        warm.setAttribute("aria-pressed", String(photo.warmHold === true));
        const warmHelp = element("div", "", "warm-hold-help");
        const warmHint = element("span", "일평균기온 4℃ 초과 시 적용", "warm-hold-hint");
        warmHint.id = `winter-warm-hint-${index + 1}`;
        warmHint.setAttribute("role", "tooltip");
        warm.setAttribute("aria-describedby", warmHint.id);
        warm.disabled = !board;
        warmHelp.append(warm, warmHint);
        const thumbnailSlot = element("div", "", "day-thumbnail-slot");
        thumbnailSlot.append(jump);
        if (canRemove) {
          const removeDay = dayThumbnailRemoveButton(day);
          removeDay.dataset.photo = String(index);
          removeDay.dataset.action = "remove-day";
          thumbnailSlot.append(removeDay);
        }
        card.insertAdjacentHTML("beforeend", renderDayCardHeader({
          label: day, date: dateText, weatherButtons: warmHelp.outerHTML,
        }));
        bindWarmHoldHelp(card.querySelector(".warm-hold-help"));
        const preview = element("div", "", "photo-preview");
        if (usable) {
          const blob = photo.blob;
          if (!state.photoUrls.has(blob)) state.photoUrls.set(blob, URL.createObjectURL(blob));
          const image = element("img");
          image.alt = `${day} ${method} 사진`;
          image.loading = "lazy";
          image.decoding = "async";
          const markPhotoUnavailable = () => {
            if (!card.isConnected || current() !== board || board.photos[index] !== photo || photo.blob !== blob) return;
            rememberUnavailablePhoto(blob);
            syncPhotoStatus();
          };
          const url = state.photoUrls.get(blob);
          image.addEventListener("error", markPhotoUnavailable, { once: true });
          image.src = url;
          const thumbnail = element("img", "", "day-thumbnail-img");
          thumbnail.alt = "";
          thumbnail.loading = "lazy";
          thumbnail.decoding = "async";
          thumbnail.addEventListener("error", markPhotoUnavailable, { once: true });
          thumbnail.src = url;
          media.append(thumbnail);
          const open = photoControl("", index, "preview", "photo-preview-button");
          open.title = `${day} 사진 크게 보기`;
          open.append(image);
          preview.append(open);
        } else if (!attached) {
          const empty = photoControl("", index, "paste", hold ? "empty-photo rain-hold" : "empty-photo");
          empty.title = usePicker ? PHOTO_PICK_SLOT_TITLE : PHOTO_PASTE_SLOT_TITLE;
          empty.setAttribute("aria-label", `${day} ${method} ${usePicker ? PHOTO_PICK_SLOT_TITLE : "사진 붙여넣기 대상 선택"}`);
          if (!usePicker) empty.setAttribute("aria-pressed", "false");
          empty.append(element("span", hold || PHOTO_MISSING_TEXT));
          preview.append(empty);
        }
        preview.append(loadMessage);
        card.append(preview);
        const controls = element("div", "", "day-card-body");
        const row = element("div", "", "upload-row");
        controls.append(row);
        for (const [action, label] of Object.entries(PHOTO_FILE_LABELS)) {
          const button = photoControl("", index, action, "file-control");
          button.setAttribute("aria-label", `${day} ${method} 사진 ${label}`);
          button.innerHTML = renderPhotoFileLabel(action);
          row.append(button);
        }
        if (attached && canDeletePhoto) {
          const remove = photoControl("", index, "delete", "small-button danger-button");
          remove.setAttribute("aria-label", `${day} ${method} 사진 삭제`);
          const icon = element("span", "×", "button-icon");
          icon.setAttribute("aria-hidden", "true");
          remove.append(icon, element("span", "삭제"));
          row.append(remove);
        }
        if (!attached && canRemove) {
          const removeSlot = photoControl("× 삭제", index, "remove-day", "small-button danger-button");
          removeSlot.setAttribute("aria-label", `${day} 일차칸 삭제`);
          row.append(removeSlot);
        }
        card.append(controls);
        jump.type = "button";
        jump.dataset.winterSlot = card.id;
        jump.dataset.summaryDay = String(index + 1);
        jump.setAttribute("aria-controls", card.id);
        if (existing) {
          existing.card.replaceWith(card);
          existing.thumbnail.replaceWith(thumbnailSlot);
        } else {
          container.append(card);
          summary.append(thumbnailSlot);
        }
        renderedWinterSlots[index] = { photo, blob: photo.blob, appearance, card, thumbnail: thumbnailSlot };
      });
      for (const removed of renderedWinterSlots.splice(photos.length)) {
        removed.card.remove();
        removed.thumbnail.remove();
      }
      winterDayWorkspace.sync();
      if (sameScope && thumbFocus) winterDayWorkspace.focusSelected();
    }

    function newPhotoSlot() {
      return { id: newId() };
    }

    function freshSlots() {
      return Array.from({ length: HANJUNG_DEFAULT_DAY_COUNT }, newPhotoSlot);
    }

    function usePhotoSlot(board, index) {
      while (board.photos.length <= index) board.photos.push(newPhotoSlot());
      const photo = board.photos[index] ??= newPhotoSlot();
      if (index >= HANJUNG_DEFAULT_DAY_COUNT) photo.addedDay = true;
      return photo;
    }

    function photoOperationToken(board, index) {
      return `photo:${board.id}:${index}`;
    }

    function updateBoard(board, { photos = false, form = false, typing = false } = {}) {
      board.changedAt = new Date().toISOString();
      if (typing) scheduleWinterList();
      else renderList();
      if (state.active === board.id) {
        if (form) renderForm();
        if (photos) {
          applyWinterPourDateUi(board);
          renderPhotos();
        }
        schedulePreview(typing ? 150 : 0);
      }
      return persist(board);
    }

    function setActive(id, explicit = true) {
      state.active = id && accessible(state.boards.get(id)) ? id : null;
      if (state.draftDateBoard?.id !== state.active) state.draftDateBoard = null;
      clearPhotoPasteSlot();
      renderList();
      renderForm();
      renderPhotos();
      schedulePreview();
      if (explicit) {
        const url = new URL(location.href);
        url.searchParams.delete("board");
        if (state.active) url.searchParams.set("winterBoard", state.active);
        else url.searchParams.delete("winterBoard");
        try { history.replaceState(null, "", url); } catch { /* Some file origins restrict URL changes. */ }
      }
      if (state.active) void loadAutomatically(current());
    }

    function startBoard(photos = freshSlots()) {
      const board = {
        id: newId(), site: structuredClone(preferredSite()), pourDate: weather.dateKey(), part: "", expectedAt: "", pouredAt: "",
        changedAt: new Date().toISOString(), photos, cloudScope: accountScope(),
      };
      state.boards.set(board.id, board);
      state.draftDateBoard = board;
      setActive(board.id);
      return persist(board);
    }

    function newBoard() {
      if (state.active && state.failed.has(state.active)) {
        report("현재 대지의 저장이 실패했습니다. 다시 저장한 뒤 새 대지를 만드세요.", true);
        return;
      }
      const draft = current();
      if (draft && !draft.part.trim() && !draft.lock && !draft.pouredAt) {
        field(byId("board-form"), "part").focus();
        return;
      }
      void startBoard();
      field(byId("board-form"), "part").focus();
    }

    function handleBoardInput(event) {
      const board = current();
      const input = event.target;
      if (!board || !input.name || input.name === "project") return;
      if (input.name === "pourDate") return;
      if (input.name === "forecastArea") {
        if (event.type !== "change" || board.lock) return;
        const area = normalizeWeatherCaptureArea(input.value);
        if (!weatherCaptureAreas.includes(area) || board.forecastArea === area) return;
        board.forecastArea = area;
        void updateBoard(board, { form: true });
        return;
      }
      if (input.name === "curingMethod") {
        if (!input.checked || !winterCuringMethods.has(input.value) || board.curingMethod === input.value) return;
        board.curingMethod = input.value;
        void updateBoard(board, { form: true, photos: true });
        return;
      }
      if (board[input.name] === input.value) return;
      board[input.name] = input.value;
      void updateBoard(board, {
        typing: input.name === "part" && event.type === "input",
      });
      if (input.name === "part") void loadAutomatically(board);
    }

    async function imageFile(file, original) {
      if (!(file instanceof Blob) || !file.size) throw new Error("읽을 수 있는 사진을 선택하세요.");
      const isHeic = isHeicFile(file);
      if (original && (isHeic || !/^image\/(jpeg|png|webp)$/i.test(file.type))) {
        throw new Error("기상청 캡처는 원본 JPG, PNG 또는 WebP로 첨부하세요.");
      }
      if (!isHeic && !/^image\/(jpeg|png|webp|gif|avif|bmp)$/i.test(file.type) &&
        !(!file.type && /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name || ""))) {
        throw new Error("사진은 JPG, PNG, WebP 또는 휴대폰 이미지 형식으로 첨부하세요.");
      }
      if (file.size > 30 * 1024 * 1024 || (original && file.size > 15 * 1024 * 1024)) {
        throw new Error(original ? "캡처는 15MB 이하 원본으로 첨부하세요." : "30MB 이하 사진으로 첨부하세요.");
      }
      const image = original ? await loadPhotoImage(file) : await loadAttachedPhotoImage(file, 0.7);
      if (original) return file;
      const ratio = Math.min(1, 1280 / image.naturalWidth, 853 / image.naturalHeight);
      const canvas = element("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      const context = canvas.getContext("2d", { alpha: false });
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return new Promise((resolve, reject) => canvas.toBlob(blob => blob
        ? resolve(blob) : reject(new Error("사진을 변환하지 못했습니다.")), "image/jpeg", 0.7));
    }

    async function attachPhoto(board, index, previousPhoto, file) {
      const token = photoOperationToken(board, index);
      if (state.busy.has(token)) return;
      state.busy.add(token);
      try {
        const blob = await imageFile(file, false);
        const currentPhoto = board.photos[index];
        if (state.boards.get(board.id) !== board || !accessible(board) ||
              (previousPhoto ? previousPhoto !== currentPhoto : hasWinterPhotoSlotRecord(currentPhoto))) {
          report("대지 내용이 바뀌었습니다. 사진을 다시 선택해 주세요.", true);
          return;
        }
        const photo = usePhotoSlot(board, index);
        delete photo.asset;
        photo.blob = blob;
        photo.takenAt = new Date().toISOString();
        if (await updateBoard(board, { photos: true })) report("사진을 저장했습니다.");
      } catch (error) {
        report(error.message, true);
      } finally {
        state.busy.delete(token);
      }
    }

    async function attachFirstPhoto(index, file) {
      const token = "photo:new-board";
      if (state.busy.has(token)) {
        report("첫 사진을 처리하는 중입니다. 잠시 뒤 다시 시도하세요.");
        return;
      }
      state.busy.add(token);
      try {
        if (current()) throw new Error("대지가 바뀌었습니다. 사진을 다시 선택해 주세요.");
        const blob = await imageFile(file, false);
        if (current()) throw new Error("대지가 바뀌었습니다. 사진을 다시 선택해 주세요.");
        const photos = freshSlots();
        Object.assign(photos[index], { blob, takenAt: new Date().toISOString() });
        if (await startBoard(photos)) report("사진을 저장했습니다.");
      } catch (error) {
        report(error.message, true);
      } finally {
        state.busy.delete(token);
      }
    }

    function clearPhotoPasteSlot() {
      const slot = state.pasteSlot;
      if (slot) {
        const { button, label, text } = slot;
        button.classList.remove("paste-armed");
        button.setAttribute("aria-pressed", "false");
        label.textContent = text;
      }
      state.pasteSlot = null;
    }

    function photoClick(event) {
      const button = event.target.closest("button[data-photo]");
      if (!button) return;
      const board = current();
      const index = Number(button.dataset.photo);
      const touchPicker = prefersPhotoPicker(event);
      const action = button.dataset.action === "paste" && touchPicker
        ? "choose"
        : button.dataset.action;
      if (!Number.isInteger(index) || index < 0 || index >= photoDayCount(board)) return;
      if (board ? state.busy.has(photoOperationToken(board, index)) : !["take", "choose", "paste"].includes(action)) return;
      const previousPhoto = board?.photos[index];
      const wasArmed = state.pasteSlot?.button === button;
      clearPhotoPasteSlot();
      if (action === "preview") {
        const image = button.querySelector("img");
        openPhotoViewer(image.src, image.alt, "사진 크게 보기", button);
        return;
      }
      if (action === "paste") {
        if (wasArmed) return;
        const label = button.querySelector("span");
        state.pasteSlot = { board, photo: previousPhoto, index, button, label, text: label.textContent };
        button.classList.add("paste-armed");
        button.setAttribute("aria-pressed", "true");
        label.textContent = "Ctrl+V로 사진 붙여넣기";
        return;
      }
      if (action === "warm-hold") {
        const photo = usePhotoSlot(board, index);
        if (photo.warmHold === true) {
          delete photo.warmHold;
          delete photo.warmHoldAt;
        } else {
          photo.warmHold = true;
          photo.warmHoldAt = new Date().toISOString();
        }
        void updateBoard(board, { photos: true });
        byId("journal-slots").querySelector(`button[data-photo="${index}"][data-action="${action}"]`)?.focus();
        return;
      }
      if (action === "remove-day") {
        void removeWinterPhotoDay(board, index);
        return;
      }
      if (action === "delete") {
        if (!state.daySlotAdmin || !canManageWinterDaySlots() || !hasPhotoAttachment(previousPhoto)) return;
        const photos = board.photos.slice();
        const { blob, takenAt, asset, ...slot } = previousPhoto;
        photos[index] = index >= HANJUNG_DEFAULT_DAY_COUNT ? { ...slot, addedDay: true } : slot;
        void commitWinterPhotoDeletion(board, index, photos, "사진", "이 일차의 사진을 삭제할까요?");
        return;
      }
      if (action !== "take" && action !== "choose") return;
      const input = element("input");
      input.type = "file";
      input.accept = touchPicker ? "image/*" : "image/*,.heic,.heif";
      if (action === "take") input.setAttribute("capture", "environment");
      input.hidden = true;
      document.body.append(input);
      input.addEventListener("change", () => {
        const file = input.files[0];
        input.remove();
        if (!file) return;
        if (board) void attachPhoto(board, index, previousPhoto, file);
        else void attachFirstPhoto(index, file);
      }, { once: true });
      input.addEventListener("cancel", () => input.remove(), { once: true });
      input.click();
    }

    function openPhotoViewer(source, alt, label, trigger) {
      const viewer = byId("photoViewer");
      const image = byId("photoViewerImage");
      viewer.setAttribute("aria-label", label);
      image.src = source;
      image.alt = alt;
      state.viewerTrigger = trigger;
      viewer.hidden = false;
      document.body.classList.add("viewer-open");
      byId("photoViewerClose").focus();
    }

    function closePhotoViewer() {
      byId("photoViewer").hidden = true;
      byId("photoViewerImage").removeAttribute("src");
      document.body.classList.remove("viewer-open");
      state.viewerTrigger?.focus({ preventScroll: true });
      state.viewerTrigger = null;
    }

    function officialLink(value, fallback) {
      try {
        const url = new URL(value);
        if (url.protocol === "https:" && (url.hostname === "kma.go.kr" || url.hostname.endsWith(".kma.go.kr") ||
          url.hostname === "weather.go.kr" || url.hostname.endsWith(".weather.go.kr")) && !url.username && !url.password) return url.href;
      } catch { /* Fall back to the official overview. */ }
      return fallback;
    }

    function pendingForecastCapture(board) {
      const pending = board?.pendingCapture;
      return pending && (!pending.pourDate || pending.pourDate === board.pourDate) ? pending : null;
    }

    function selectedForecast(board) {
      if (board.lock) return board.lock.snapshot;
      const runtime = state.runtimeWeather.get(board.id);
      const pending = pendingForecastCapture(board);
      const snapshot = runtime?.snapshot || pending?.snapshot;
      return matchesForecastPlan(snapshot, board.site, forecastPlan(board)) ? snapshot : null;
    }

    function forecastProofCoverage(board, snapshot) {
      if (!snapshot) return null;
      const { pourDate, expectedAt } = board;
      const data = weather.evaluate(pourDate, expectedAt, snapshot);
      if (expectedAt) {
        return data.complete && data.rows.length
          ? { pourDate, firstHour: data.rows[0].time, lastHour: data.rows.at(-1).time } : null;
      }
      return data.average !== null ? { pourDate, firstHour: null, lastHour: null } : null;
    }

    function lockedCapture(board) {
      const record = state.captures.get(board?.lock?.captureId);
      return record && accessible(record) ? record : null;
    }

    function forecastPlan(board) {
      if (!isValidDateKey(board?.pourDate)) return null;
      const day = weather.addDate(board.pourDate, -1);
      return {
        day,
        issuedAt: weather.parseLocal(day + "T14:00"),
        collectAt: weather.parseLocal(day + "T14:15"),
        nextReleaseAvailableAt: weather.parseLocal(day + "T17:10"),
      };
    }

    function matchesForecastPlan(snapshot, site, plan) {
      return Boolean(plan && archivedForecastMatches(snapshot, site, Math.min(Date.now(), plan.nextReleaseAvailableAt - 1)) &&
        Date.parse(snapshot.issuedAt) === plan.issuedAt &&
        Date.parse(snapshot.fetchedAt) >= plan.collectAt);
    }

    function manualForecastConfirmed(board, pending = pendingForecastCapture(board)) {
      const plan = forecastPlan(board);
      const attached = Date.parse(pending?.attachedAt);
      const verified = Date.parse(pending?.verifiedAt);
      return Boolean(plan && pending?.blob && pending.selected === null && pending.pourDate === board.pourDate &&
        pending.issuedAt === plan.issuedAt && attached >= plan.collectAt && verified >= attached && verified <= Date.now() &&
        !state.failed.has(board.id));
    }

    async function weatherRequest(payload) {
      if (!endpoint) throw new Error("기상 서버가 연결되어야 자료를 조회할 수 있습니다.");
      const loginMessage = "공유 저장소에 로그인한 뒤 기상자료를 조회하세요.";
      if (weatherCloudPath && !state.session?.access_token) throw new Error(loginMessage);
      const options = {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(25_000),
      };
      const response = weatherCloudPath
        ? await cloudRequest(weatherCloudPath, options)
        : await fetch(endpoint, { ...options, credentials: "omit" });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        const fallback = response.status === 401
          ? (weatherCloudPath ? loginMessage : "기상 서버 인증을 확인하세요.")
          : response.status === 429 ? "같은 지점의 자료를 조회 중입니다. 잠시 후 다시 조회하세요."
          : response.status === 404 ? "요청한 기간의 기상자료가 없습니다." : "기상 서버 조회에 실패했습니다.";
        throw Object.assign(new Error(json?.message || fallback), { status: response.status });
      }
      return json;
    }

    function weatherRecord(board) {
      if (!state.runtimeWeather.has(board.id)) state.runtimeWeather.set(board.id, {});
      return state.runtimeWeather.get(board.id);
    }

    function gridForecast(site, plan) {
      const asOf = Date.now() >= plan.nextReleaseAvailableAt
        ? new Date(plan.nextReleaseAvailableAt - 1).toISOString() : "";
      const key = [accountScope(), weather.gridKey(site), plan.day, asOf].join("|");
      const previous = state.forecastCache.get(key);
      if (previous?.request) return previous.request;
      if (previous?.result && Date.now() - previous.received < 10 * 60_000) {
        return Promise.resolve(previous.result);
      }
      const entry = { result: previous?.result, received: previous?.received, request: null };
      entry.request = weatherRequest({ action: "forecast", gridX: site.gridX, gridY: site.gridY, ...(asOf && { asOf }) })
        .then(result => {
          entry.result = result;
          entry.received = Date.now();
          return result;
        })
        .finally(() => { entry.request = null; });
      state.forecastCache.set(key, entry);
      return entry.request;
    }

    async function fetchForecast(board) {
      const plan = forecastPlan(board);
      if (!plan || board.lock || Date.now() < plan.collectAt || !weather.gridKey(board.site) || !endpoint) return;
      const runtime = weatherRecord(board);
      if (runtime.loading) return;
      const site = board.site;
      const pourDate = board.pourDate;
      runtime.loading = true;
      runtime.requestedAt = Date.now();
      try {
        const result = await gridForecast(site, plan);
        if (board.site !== site || board.pourDate !== pourDate || state.runtimeWeather.get(board.id) !== runtime) return;
        const pending = pendingForecastCapture(board);
        const matching = [pending?.snapshot, runtime.snapshot, result?.snapshot, ...(result?.alternates || [])]
          .filter(snapshot => matchesForecastPlan(snapshot, site, plan));
        runtime.snapshot = matching.find(item => forecastProofCoverage(board, item)) || matching[0] || null;
      } catch {
        // The scheduled retrieval can retry later. A failed request provides no evidence image.
      } finally {
        runtime.loading = false;
      }
    }

    function archivedWeather(snapshot, kind) {
      return snapshot?.persisted === true && snapshot.kind === kind && typeof snapshot.rawSha256 === "string" &&
        /^[a-f0-9]{64}$/i.test(snapshot.rawSha256);
    }

    function archivedForecastMatches(snapshot, site, notAfter = Date.now()) {
      return archivedWeather(snapshot, "forecast") && typeof snapshot.id === "string" && Boolean(snapshot.id.trim()) &&
        weather.forecastMatches(snapshot, site) && Date.parse(snapshot.issuedAt) <= Date.parse(snapshot.fetchedAt) &&
        Date.parse(snapshot.fetchedAt) <= notAfter;
    }

    async function loadAutomatically(board) {
      if (automaticForecastEvidence) return;
      const plan = forecastPlan(board);
      if (!plan || !board.part?.trim() || board.recoveredFrom || board.lock ||
          !weather.gridKey(board.site) || !endpoint || (weatherCloudPath && !state.session?.access_token)) return;
      const now = Date.now();
      if (now < plan.collectAt || selectedForecast(board)) return;
      const runtime = weatherRecord(board);
      if (!runtime.requestedAt || now - runtime.requestedAt >= 10 * 60_000) await fetchForecast(board);
    }

    function forecastImagesForOutput(board) {
      if (board.lock) {
        const capture = lockedCapture(board);
        const snapshot = board.lock.snapshot;
        const confirmed = Date.parse(board.lock.confirmedAt);
        if (!capture?.blob || (capture.detailAsset && !capture.detailBlob)) {
          throw new Error("보관된 기상청 예보 이미지 원본을 확인해 주세요.");
        }
        if (!Number.isFinite(confirmed) || confirmed > Date.now() || !archivedForecastMatches(snapshot, board.site, confirmed) ||
            capture.snapshotId !== snapshot.id || capture.gridKey !== snapshot.gridKey ||
            capture.coverage?.pourDate !== board.pourDate || Date.parse(capture.issuedAt) !== Date.parse(snapshot.issuedAt)) {
          throw new Error("보관된 기상청 예보 이미지의 발표본과 타설일을 확인해 주세요.");
        }
        const issue = `${weather.labelTime(capture.issuedAt)} KST 발표`;
        const images = [{ src: capture.blob, label: `일별 예보 · ${issue}` }];
        if (capture.detailBlob) images.push({ src: capture.detailBlob, label: `시간별 예보 · ${issue}` });
        return images;
      }
      const pending = pendingForecastCapture(board);
      if (!manualForecastConfirmed(board, pending)) return [];
      const label = (name, timestamp) => `${name} · 화면 첨부 ${weather.labelTime(timestamp)} KST`;
      const images = [{ src: pending.blob, label: label("일별 예보", pending.attachedAt) }];
      if (pending.detailBlob) {
        images.push({ src: pending.detailBlob, label: label("시간별 예보", pending.detailAttachedAt || pending.attachedAt) });
      }
      return images;
    }

    function normalizeWeatherCaptureArea(value) {
      return typeof value === "string" ? value.normalize("NFC").trim().replace(/\s+/g, " ") : "";
    }

    function localWeatherCaptureArea(board) {
      const explicit = normalizeWeatherCaptureArea(board.forecastArea);
      if (explicit) return weatherCaptureAreas.includes(explicit) ? explicit : "";
      const site = board.site;
      const area = normalizeWeatherCaptureArea(site?.area);
      if (weatherCaptureAreas.includes(area)) return area;
      if (area || site?.id !== defaultWinterSite.id) return "";
      return weatherCaptureAreas.find(value => value.split(" ").at(-1) === "장군면") ||
        (weatherCaptureAreas.length === 1 ? weatherCaptureAreas[0] : "");
    }

    function renderLocalForecastArea(board, site) {
      const container = byId("forecastAreaControl");
      const select = byId("forecastAreaInput");
      const headerText = byId("forecastAreaText");
      const stored = normalizeWeatherCaptureArea(board?.forecastArea);
      const stale = Boolean(stored && !weatherCaptureAreas.includes(stored));
      const available = automaticForecastEvidence &&
        (!forecastEvidenceFrom || !board?.pourDate || board.pourDate >= forecastEvidenceFrom);
      const selectedArea = available ? localWeatherCaptureArea(board || { site }) : "";
      const shortNames = weatherCaptureAreas.map(area => area.split(" ").at(-1));
      const distinct = new Set(shortNames).size === weatherCaptureAreas.length;
      const label = distinct ? selectedArea.split(" ").at(-1) : selectedArea;
      const editable = Boolean(available && board && !board.lock && (weatherCaptureAreas.length > 1 || !selectedArea));
      container.hidden = !selectedArea && !editable;
      headerText.hidden = editable;
      if (headerText.textContent !== label) headerText.textContent = label;
      select.hidden = select.disabled = !editable;
      if (!editable) return;
      if (!select.options.length) {
        const placeholder = new Option("지역 선택", "");
        placeholder.disabled = true;
        placeholder.hidden = true;
        select.add(placeholder);
        weatherCaptureAreas.forEach((area, index) => select.add(new Option(distinct ? shortNames[index] : area, area)));
      }
      if (stale) select.setAttribute("aria-invalid", "true");
      else select.removeAttribute("aria-invalid");
      select.value = selectedArea;
      select.title = !select.value ? "예보 지역을 선택해 주세요" : "예보 지역";
    }

    function loadLocalForecastRecord(targetDate, areaKey, slot) {
      return new Promise(resolve => {
        // The collector emits a classic local script because file-origin fetch is restricted.
        // Each script gives its record to its own element, including when loads overlap.
        const script = document.createElement("script");
        const finish = record => {
          window.clearTimeout(timeout);
          script.onload = script.onerror = null;
          script.remove();
          resolve(record);
        };
        const timeout = window.setTimeout(() => finish(null), 10_000);
        script.onload = () => finish(script.hanjungWeatherEvidence);
        script.onerror = () => finish(null);
        script.src = `./결과/기상증빙/${targetDate}/${areaKey}/${slot}.js`;
        document.head.append(script);
      });
    }

    async function loadSharedForecastRecord(targetDate, areaKey, slot) {
      const base = new URL(forecastEvidenceArchiveUrl);
      if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) {
        throw new Error("공유 기상증빙 주소를 확인해 주세요.");
      }
      if (!base.pathname.endsWith("/")) base.pathname += "/";
      const response = await fetch(new URL(`${targetDate}/${areaKey}/${slot}.js`, base), {
        credentials: "omit", redirect: "error", signal: AbortSignal.timeout(4500),
      });
      if (response.status === 404) return null;
      if (!response.ok || !response.body) throw new Error("공유 기상증빙을 읽지 못했습니다.");

      // 공유 보관본은 로컬 파일과 형식이 같아도 실행하지 않고 데이터만 읽습니다.
      const prefix = "document.currentScript.hanjungWeatherEvidence = ";
      const decoder = new TextDecoder("utf-8", { fatal: true });
      const reader = response.body.getReader();
      const chunks = [];
      let byteLength = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          byteLength += value.byteLength;
          if (byteLength > 20 * 1024 * 1024 + 4096) throw new Error("기상증빙 파일 크기를 확인해 주세요.");
          chunks.push(decoder.decode(value, { stream: true }));
        }
        chunks.push(decoder.decode());
      } finally {
        await reader.cancel().catch(() => {});
      }
      const contents = chunks.join("").trim();
      const wrapped = contents.startsWith(prefix) && contents.endsWith(";");
      const record = JSON.parse(wrapped ? contents.slice(prefix.length, -1) : contents);
      if (!record || typeof record !== "object") throw new Error("공유 기상증빙의 형식을 확인해 주세요.");
      return record;
    }

    async function forecastPng(record, limit = 20 * 1024 * 1024) {
      const pngHeader = "data:image/png;base64,";
      if (!/^[a-f0-9]{64}$/i.test(record?.imageSha256 || "") ||
          typeof record.image !== "string" || !record.image.startsWith(pngHeader) ||
          record.image.length > pngHeader.length + limit) {
        throw new Error("보관한 기상청 화면 파일의 형식을 확인할 수 없습니다.");
      }
      const bytes = Uint8Array.from(atob(record.image.slice(pngHeader.length)), character => character.charCodeAt(0));
      const signature = [137, 80, 78, 71, 13, 10, 26, 10];
      if (bytes.length < 33 || !signature.every((value, index) => bytes[index] === value) ||
          await digestHex(bytes) !== record.imageSha256.toLowerCase()) {
        throw new Error("보관한 기상청 화면 파일의 원본을 확인할 수 없습니다.");
      }
      const blob = new Blob([bytes], { type: "image/png" });
      await loadPhotoImage(blob);
      return blob;
    }

    async function forecastEvidenceImages(record, area, targetDate, slot, slotTime, readThreeHour) {
      const sourceUrl = officialLink(record?.sourceUrl, "");
      if (record?.area !== area || record.targetDate !== targetDate || record.slot !== slot ||
          !sourceUrl || !["www.weather.go.kr", "weather.go.kr"].includes(new URL(sourceUrl).host)) {
        throw new Error("기상청 화면 증빙의 지역·날짜·출처를 확인할 수 없습니다.");
      }
      const manual = slot === "manual";
      const evidenceTime = manual ? record.attachedAt : record.capturedAt;
      const recordedAt = Date.parse(evidenceTime);
      const previousDay = weather.addDate(targetDate, -1);
      const windowStart = manual ? null : weather.parseLocal(previousDay + "T" + slotTime);
      const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
      if (!timestamp.test(evidenceTime || "") ||
          !Number.isFinite(recordedAt) || recordedAt > Date.now() ||
          (manual ? record.schema !== 3 || record.kind !== "manual-weather-nuri-screenshots" :
            windowStart === null || recordedAt < windowStart || recordedAt >= windowStart + 60 * 60_000)) {
        throw new Error("기상청 화면 증빙의 수집 또는 첨부 시각을 확인할 수 없습니다.");
      }
      if (!manual && record.issuedAt !== undefined) {
        const earliestIssue = weather.parseLocal(previousDay + (slot === "pm13" ? "T11:00" : "T05:00"));
        const issuedAt = Date.parse(record.issuedAt);
        if (!timestamp.test(record.issuedAt) || !Number.isFinite(issuedAt) || issuedAt < earliestIssue ||
            issuedAt > recordedAt || (issuedAt - earliestIssue) % (60 * 60_000) !== 0) {
          throw new Error("기상청 화면 증빙의 발표 시각을 확인할 수 없습니다.");
        }
      }
      if (record.schema === 1) {
        return [{ src: await forecastPng(record),
          label: `기상청 날씨누리 · ${targetDate} 예보 · ${weather.labelTime(recordedAt)} KST 수집 · ${area}` }];
      }
      const rangeEnd = weather.addDate(targetDate, 6);
      const sections = record.sections;
      if (record.schema !== 3 || record.rangeEnd !== rangeEnd || !Array.isArray(sections) ||
          sections.length !== 2 || sections[0]?.kind !== "range" || sections[1]?.kind !== "day" ||
          sections[0].imageSha256 === sections[1].imageSha256) {
        throw new Error("7일 예보와 타설일 3시간 예보의 화면 원본을 각각 확인해 주세요.");
      }
      const hourly = record.hourlyCoverage?.intervalMinutes === 60;
      const threeHour = hourly && readThreeHour ? await readThreeHour().catch(() => null) : null;
      const threeHourSource = officialLink(threeHour?.sourceUrl, "");
      const threeHourCapture = Date.parse(threeHour?.capturedAt);
      const threeHourIssue = Date.parse(threeHour?.issuedAt);
      const threeHourValid = threeHour?.schema === 1 && threeHour.kind === "weather-nuri-three-hour-screen" &&
        threeHour.area === area && threeHour.targetDate === targetDate && threeHour.slot === slot &&
        threeHour.throughHour === 18 && threeHourSource &&
        /^https:\/\/(?:www\.)?weather\.go\.kr\/w\/forecast\/overall\/short-term\.do#dong\/\d+\//.test(threeHourSource) &&
        timestamp.test(threeHour.capturedAt || "") && threeHourCapture >= windowStart &&
        threeHourCapture < windowStart + 60 * 60_000 && threeHourCapture <= Date.now() &&
        timestamp.test(threeHour.issuedAt || "") && threeHourIssue >= weather.parseLocal(previousDay + "T00:00") &&
        threeHourIssue <= threeHourCapture && !sections.some(entry => entry.imageSha256 === threeHour.imageSha256);
      const threeHourImage = threeHourValid ? await forecastPng(threeHour, 10 * 1024 * 1024).catch(() => null) : null;
      const hourlyOnly = hourly && !threeHourImage;
      return Promise.all(sections.map(async entry => ({
        src: (entry.kind === "day" && threeHourImage) || await forecastPng(entry, 10 * 1024 * 1024),
        label: entry.kind === "range" ? "기상청 7일 예보 화면"
          : hourlyOnly ? "기상청 1시간 예보 참고 화면" : "기상청 타설일 3시간 예보 화면",
        ...(hourlyOnly ? {} : { section: entry.kind, rangeEnd }),
      })));
    }

    async function loadForecastEvidence(area, targetDate) {
      const areaKey = btoa(String.fromCharCode(...new TextEncoder().encode(area)))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const readers = [];
      if (forecastEvidenceArchiveUrl) readers.push(loadSharedForecastRecord);
      if (localForecastEvidence) readers.push(loadLocalForecastRecord);
      if (!readers.length) return { images: [], error: "공개 기상증빙 보관소가 아직 연결되지 않았습니다." };
      let unavailable = false;
      let invalid = false;
      let referenceImages = [];
      for (const [slot, slotTime] of [["pm13", "13:00"], ["am07", "07:00"]]) {
        for (const read of readers) {
          let record;
          try { record = await read(targetDate, areaKey, slot); }
          catch { unavailable = true; continue; }
          if (record === null) continue;
          try {
            if (record?.schema === 2) continue;
            const images = await forecastEvidenceImages(record, area, targetDate, slot, slotTime,
              () => read(targetDate, areaKey, slot + "-three-hour"));
            if (!images.some(image => image.section === "day")) {
              if (images.length > referenceImages.length) referenceImages = images;
              continue;
            }
            return {
              images,
              preferred: slot === "pm13" && (!forecastEvidenceArchiveUrl || read === loadSharedForecastRecord),
            };
          } catch {
            invalid = true;
          }
        }
      }
      const attached = localForecastEvidence ? await loadLocalForecastRecord(targetDate, areaKey, "manual") : null;
      if (attached !== null) {
        try {
          const images = await forecastEvidenceImages(attached, area, targetDate, "manual");
          if (images.some(image => image.section === "day")) return { images };
          if (images.length > referenceImages.length) referenceImages = images;
        } catch {
          invalid = true;
        }
      }
      if (referenceImages.length) {
        return { images: referenceImages, error: "7일 예보와 타설일 3시간 예보 화면이 모두 필요합니다." };
      }
      return { images: [], error: invalid ? "보관한 기상청 화면의 지역·날짜·시각과 원본 이미지를 확인해 주세요."
        : unavailable ? "공유 기상청 화면을 읽지 못했습니다. 보관소 연결과 이미지 파일을 확인해 주세요."
        : "해당 현장·타설일의 기상청 화면 캡처가 없습니다." };
    }

    function forecastForOutput(board, { preview = false } = {}) {
      const legacy = forecastImagesForOutput(board);
      if (legacy.length || !automaticForecastEvidence) return { images: legacy };
      const { pourDate } = board;
      if (forecastEvidenceFrom && pourDate < forecastEvidenceFrom) {
        return { images: [] };
      }
      const today = weather.dateKey();
      const latestDate = preview ? weather.addDate(today, 1) : today;
      if (pourDate > latestDate) {
        return { images: [], error: preview
          ? "타설 전날부터 기상청 예보 증빙을 미리 볼 수 있습니다."
          : "타설일부터 전날 기상청 예보 증빙을 출력할 수 있습니다." };
      }
      const area = localWeatherCaptureArea(board);
      if (!area) {
        const stored = normalizeWeatherCaptureArea(board.forecastArea);
        const error = stored ? "저장된 예보 지역이 수집 대상에 없습니다. 예보 지역을 다시 선택해 주세요."
          : weatherCaptureAreas.length > 1 ? "예보 지역을 선택해 주세요."
            : "현장 설정의 지역을 기상청 증빙 수집 지역과 동일하게 입력해 주세요.";
        return { images: [], error };
      }
      // 전날 미리 본 오전 예보가 다음 날 PDF의 오후 보관본 조회를 막지 않게 한다.
      if (pourDate > today) return loadForecastEvidence(area, pourDate);
      const key = JSON.stringify([area, pourDate]);
      if (!forecastEvidenceCache.has(key)) {
        const request = loadForecastEvidence(area, pourDate).then(result => {
          // Only keep the preferred afternoon record after resolving a request.
          if (!result.preferred && forecastEvidenceCache.get(key) === request) forecastEvidenceCache.delete(key);
          return result;
        }, error => {
          if (forecastEvidenceCache.get(key) === request) forecastEvidenceCache.delete(key);
          throw error;
        });
        forecastEvidenceCache.set(key, request);
        if (forecastEvidenceCache.size > 24) forecastEvidenceCache.delete(forecastEvidenceCache.keys().next().value);
      }
      return forecastEvidenceCache.get(key);
    }

    function outputData(board, forecast) {
      const photos = visiblePhotoSlots(board);
      const missingSharedPhoto = photos.findIndex(photo => photo.asset && !photo.blob);
      if (missingSharedPhoto >= 0) throw new Error(`${missingSharedPhoto + 1}일차 ${PHOTO_UNAVAILABLE_TEXT}`);
      const reasons = [];
      const pourPart = board.part?.trim() || "";
      if (!pourPart) reasons.push("타설부위를 입력해 주세요.");
      if (board.recoveredFrom) reasons.push("다른 탭과 저장이 겹쳤을 때 보관한 변경본입니다. 원본 대지와 대조하세요.");
      if (forecast.error) reasons.push(forecast.error);
      const missingDays = photos.flatMap((photo, index) => photo.blob?.size || curingHoldLabel(photo) ? [] : [index + 1]);
      if (!board.photos.length) reasons.push("양생사진 등록이 필요합니다.");
      else if (missingDays.length) reasons.push(`양생사진 또는 대기 기록 누락 · ${missingDays.slice(0, 8).join(", ")}일차${missingDays.length > 8 ? ` 외 ${missingDays.length - 8}일` : ""}`);
      return {
        projectName: board.site?.name, pourPart, pourDate: board.pourDate,
        showPourDate: printPourDateVisible,
        curingMethod: winterCuringMethods.get(board.curingMethod) || "",
        photos: photos.map((photo, index) => ({
          day: index + 1, src: photo.blob, takenAt: photo.takenAt, snow: photo.snow, warmHold: photo.warmHold,
        })),
        forecastImages: forecast.images,
        review: { status: reasons.length ? "review" : "ready", reasons },
      };
    }

    function schedulePreview(delay = 0) {
      window.HanjungPrint?.cancelPendingDownload();
      const token = ++state.previewToken;
      window.clearTimeout(state.previewTimer);
      state.previewTimer = null;
      const area = byId("print-preview");
      const board = current();
      const available = board?.site?.name && weather.parseLocal(board.pourDate + "T00:00") !== null;
      state.pendingPreview = available ? { board, token, readyAt: performance.now() + delay } : null;
      if (!available || state.previewBoard !== board || previewHeaders.get(area)?.date !== board.pourDate ||
          !area.querySelector(".print-preview-page")) {
        const message = available ? "출력 미리보기를 준비하는 중입니다."
          : board ? "현장과 타설일을 입력하면 미리보기를 볼 수 있습니다." : PHOTO_PREVIEW_EMPTY_TEXT;
        setWorkspacePreviewMessage(area, message);
      }
      area.toggleAttribute("aria-busy", Boolean(available));
      renderVisiblePreview();
    }

    function renderVisiblePreview() {
      if (isSeasonNavigationPending || !state.previewVisible || !state.pendingPreview ||
          state.previewTimer !== null || state.previewBuilding) return;
      const delay = Math.max(0, state.pendingPreview.readyAt - performance.now());
      state.previewTimer = window.setTimeout(async () => {
        state.previewTimer = null;
        if (!state.previewVisible || !state.pendingPreview) return;
        const pending = state.pendingPreview;
        const { board, token } = pending;
        state.pendingPreview = null;
        const area = byId("print-preview");
        let building = false;
        try {
          const proof = board.part?.trim()
            ? forecastForOutput(board, { preview: true })
            : { images: forecastImagesForOutput(board) };
          const forecast = proof instanceof Promise ? await proof : proof;
          if (state.previewToken !== token || current() !== board) return;
          if (isSeasonNavigationPending) {
            state.pendingPreview = pending;
            return;
          }
          const snapshot = outputData(board, forecast);
          state.previewBuilding = building = true;
          const result = await window.HanjungPrint.build({ ...snapshot, showPourDate: false });
          if (state.previewToken !== token || current() !== board) return;
          renderWorkspacePreviewPages(area, result.pages, snapshot, forecast.images.length > 0);
          state.previewBoard = board;
        } catch (error) {
          if (state.previewToken !== token || current() !== board) return;
          rememberOutputPhotoFailure(error);
          setWorkspacePreviewMessage(area, error.message);
        } finally {
          if (state.previewToken === token && !state.pendingPreview) area.removeAttribute("aria-busy");
          if (building) state.previewBuilding = false;
          renderVisiblePreview();
        }
      }, delay);
    }

    function observePreview() {
      const section = byId("print-preview").closest(".preview-section");
      observeWorkspacePreview(section, (visible) => {
        if (state.previewVisible === visible) return;
        state.previewVisible = visible;
        if (visible) renderVisiblePreview();
        else {
          window.clearTimeout(state.previewTimer);
          state.previewTimer = null;
        }
      });
      window.addEventListener("pageshow", event => {
        if (event.persisted) renderVisiblePreview();
      });
    }

    async function output(kind) {
      if (state.busy.has("output") || showPrintDialogBlock()) return;
      window.HanjungPrint?.cancelPendingDownload();
      const board = current();
      if (!board?.part?.trim() || !board.site?.name || weather.parseLocal(board.pourDate + "T00:00") === null) {
        report("현장, 타설부위, 타설일을 입력한 뒤 출력하세요.", true);
        return;
      }
      if (state.writes.get(board.id) || state.failed.has(board.id) ||
          visiblePhotoSlots(board).some((_, index) => state.busy.has(photoOperationToken(board, index)))) {
        report("대지와 사진 저장이 끝난 뒤 출력하세요. 저장 오류가 있으면 다시 저장하세요.", true);
        return;
      }
      const unavailablePhoto = board.photos.findIndex(hasUnavailablePhoto);
      if (unavailablePhoto >= 0) {
        report(`${unavailablePhoto + 1}일차 ${PHOTO_UNAVAILABLE_TEXT}`, true);
        return;
      }
      state.busy.add("output");
      try {
        const token = state.previewToken;
        const proof = forecastForOutput(board);
        const forecast = proof instanceof Promise ? await proof : proof;
        if (current() !== board || state.previewToken !== token || showPrintDialogBlock()) return;
        if (forecast.error && forecastEvidenceFrom) throw new Error(forecast.error);
        if (state.writes.get(board.id) || state.failed.has(board.id) ||
            visiblePhotoSlots(board).some((_, index) => state.busy.has(photoOperationToken(board, index)))) {
          throw new Error("대지와 사진 저장이 끝난 뒤 출력하세요.");
        }
        const snapshot = outputData(board, forecast);
        if (!window.HanjungPrint?.[kind]) throw new Error("출력 도구를 불러오지 못했습니다. 화면을 다시 열어 주세요.");
        const textConfirmation = confirmPrintText(snapshot, kind);
        if (textConfirmation && !await textConfirmation) return;
        if (current() !== board || state.previewToken !== token) return;
        report("");
        const result = await window.HanjungPrint[kind](snapshot, () =>
          current() === board && state.previewToken === token && !showPrintDialogBlock());
        if (result?.mode === "unavailable") showToast("브라우저에서 인쇄 창을 열지 못했습니다. PDF로 저장해 인쇄해 주세요.");
      } catch (error) {
        rememberOutputPhotoFailure(error);
        report(error.message || "출력 생성에 실패했습니다.", true);
      } finally {
        state.busy.delete("output");
      }
    }

    function bindOutput() {
      bindPrintPourDateToggle(byId("print-preview"));
      const save = byId("print-record");
      const print = byId("native-print-record");
      save.disabled = print.disabled = false;
      save.addEventListener("click", () => void output("save"));
      print.addEventListener("click", () => void output("print"));
      window.addEventListener("beforeprint", () => document.body.classList.toggle("print-blocked",
        !nativePrintPages || !document.body.classList.contains("native-printing")));
      window.addEventListener("afterprint", () => document.body.classList.remove("print-blocked"));
    }

    function renderSeasonPeriod() {
      for (const [limit, date] of [["start", state.seasonPeriod.from], ["end", state.seasonPeriod.to]]) {
        const time = byId(`winter-season-${limit}`);
        time.dateTime = date;
        time.textContent = formatKstDateLabel(date);
      }
    }

    function bindSeasonPeriod() {
      const open = byId("winter-season-open");
      const dialog = byId("winter-season-dialog");
      const form = byId("winter-season-form");
      const status = byId("winter-season-status");
      const endpoints = { from: byId("winter-season-from"), to: byId("winter-season-to") };
      const year = byId("winter-calendar-year");
      const month = byId("winter-calendar-month");
      const days = byId("winter-calendar-days");
      const save = byId("winter-season-save");
      const daySteps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      let draft, endpoint, cursor;
      let saving = false;

      function monthDay(key, day = 1) {
        const last = new Date(key + "-01T12:00:00+09:00");
        last.setUTCMonth(last.getUTCMonth() + 1, 0);
        return `${key}-${String(Math.min(day, last.getUTCDate())).padStart(2, "0")}`;
      }

      function shiftedMonth(offset) {
        const date = new Date(cursor.slice(0, 7) + "-01T12:00:00+09:00");
        date.setUTCMonth(date.getUTCMonth() + offset);
        const key = date.toISOString().slice(0, 7);
        return monthDay(key, Number(cursor.slice(-2)));
      }

      function renderCalendar(focus = false) {
        const key = cursor.slice(0, 7);
        const currentYear = Number(key.slice(0, 4));
        const firstWeekday = new Date(key + "-01T12:00:00+09:00").getUTCDay();
        const lastDay = Number(monthDay(key, 31).slice(-2));
        const today = weather.dateKey();
        year.replaceChildren();
        for (let value = Math.max(0, currentYear - 5); value <= Math.min(9999, currentYear + 5); value += 1) {
          year.add(new Option(`${value}년`, String(value).padStart(4, "0")));
        }
        year.value = key.slice(0, 4);
        month.value = key.slice(5);
        for (const [name, control] of Object.entries(endpoints)) {
          const time = control.querySelector("time");
          time.dateTime = draft[name];
          time.textContent = formatKstDateLabel(draft[name]);
          control.setAttribute("aria-pressed", String(name === endpoint));
        }
        days.replaceChildren();
        for (let count = -firstWeekday; count < lastDay; count += 7) {
          const row = element("tr");
          for (let step = 1; step <= 7; step += 1) {
            const day = count + step;
            const cell = element("td");
            row.append(cell);
            if (day < 1 || day > lastDay) continue;
            const date = `${key}-${String(day).padStart(2, "0")}`;
            const button = element("button", String(day));
            button.type = "button";
            button.dataset.date = date;
            const bounds = date === draft.from && date === draft.to ? "시작일 및 종료일"
              : date === draft.from ? "시작일" : date === draft.to ? "종료일" : "";
            button.setAttribute("aria-label", [formatKstDateLabel(date), bounds].filter(Boolean).join(" "));
            button.tabIndex = date === cursor ? 0 : -1;
            if (date === today) button.setAttribute("aria-current", "date");
            cell.setAttribute("aria-selected", String(date === draft[endpoint]));
            if (date >= draft.from && date <= draft.to) cell.classList.add("winter-calendar-range");
            if (bounds) cell.classList.add("winter-calendar-boundary");
            cell.append(button);
          }
          days.append(row);
        }
        const range = normalizeBoardPeriodRange(draft.from, draft.to);
        status.textContent = range.message;
        save.disabled = saving || !range.valid;
        if (focus) days.querySelector('[tabindex="0"]')?.focus();
      }

      function moveTo(date, focus = false) {
        if (!isValidDateKey(date)) return;
        cursor = date;
        renderCalendar(focus);
      }

      month.replaceChildren(...Array.from({ length: 12 }, (_, index) =>
        new Option(`${index + 1}월`, String(index + 1).padStart(2, "0"))));
      for (const [name, control] of Object.entries(endpoints)) {
        control.addEventListener("click", () => {
          endpoint = name;
          moveTo(draft[name], true);
        });
      }
      function chooseMonth() { moveTo(monthDay(`${year.value}-${month.value}`, Number(cursor.slice(-2)))); }
      year.addEventListener("change", chooseMonth);
      month.addEventListener("change", chooseMonth);
      byId("winter-calendar-prev").addEventListener("click", () => moveTo(shiftedMonth(-1)));
      byId("winter-calendar-next").addEventListener("click", () => moveTo(shiftedMonth(1)));
      days.addEventListener("click", event => {
        const button = event.target.closest("[data-date]");
        if (!button) return;
        draft[endpoint] = button.dataset.date;
        moveTo(button.dataset.date, true);
      });
      days.addEventListener("keydown", event => {
        const button = event.target.closest("[data-date]");
        if (!button) return;
        let date;
        if (Object.hasOwn(daySteps, event.key)) date = weather.addDate(button.dataset.date, daySteps[event.key]);
        else if (event.key === "PageUp" || event.key === "PageDown") {
          date = shiftedMonth((event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1));
        } else if (event.key === "Home" || event.key === "End") {
          const weekday = new Date(button.dataset.date + "T12:00:00+09:00").getUTCDay();
          date = weather.addDate(button.dataset.date, (event.key === "End" ? 6 : 0) - weekday);
        } else return;
        event.preventDefault();
        moveTo(date, true);
      });
      open.addEventListener("click", () => {
        draft = { from: state.seasonPeriod.from, to: state.seasonPeriod.to };
        endpoint = "from";
        cursor = draft.from;
        renderCalendar();
        dialog.showModal();
        days.querySelector('[tabindex="0"]')?.focus();
      });
      byId("winter-season-cancel").addEventListener("click", () => dialog.close());
      dialog.addEventListener("cancel", event => { if (saving) event.preventDefault(); });
      dialog.addEventListener("keydown", event => {
        if (event.key === "Tab") trapDialogFocus(dialog, event);
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "p") event.preventDefault();
      });
      form.addEventListener("submit", async event => {
        event.preventDefault();
        if (saving) return;
        const range = normalizeBoardPeriodRange(draft.from, draft.to);
        if (!range.valid) return;
        const value = { from: range.from, to: range.to };
        saving = true;
        state.busy.add(seasonPeriodKey);
        Array.from(form.elements).forEach(control => { control.disabled = true; });
        try {
          await queue(() => write("preferences", { id: seasonPeriodKey, value }));
          state.seasonPeriod = value;
          renderSeasonPeriod();
          dialog.close();
        } catch {
          status.textContent = "적용기간을 저장하지 못했습니다. 다시 시도해 주세요.";
        } finally {
          saving = false;
          state.busy.delete(seasonPeriodKey);
          Array.from(form.elements).forEach(control => { control.disabled = false; });
        }
      });
      renderSeasonPeriod();
      open.disabled = false;
    }

    function bindWinterViewers() {
      byId("standard-open").addEventListener("click", toggleStandardPanel);
      bindStandardDocumentViewer();
      byId("standard-panel").addEventListener("click", event => {
        const trigger = event.target.closest("[data-shortcut-guide]");
        if (trigger) {
          openPhotoViewer("./assets/mobile-home-shortcut-guide.jpg?v=20260728-1",
            "브라우저와 크롬에서 바탕화면 바로가기를 생성하는 방법", "휴대폰 바탕화면 바로가기 생성 안내", trigger);
          return;
        }
        const button = event.target.closest("[data-standard-doc]");
        if (button) openStandardDocumentViewer(button.dataset.standardDoc);
      });
      byId("photoViewerClose").addEventListener("click", closePhotoViewer);
      byId("photoViewer").addEventListener("click", event => { if (event.target === event.currentTarget) closePhotoViewer(); });
      document.addEventListener("keydown", event => {
        if (!byId("photoViewer").hidden && (event.key === "Escape" || event.key === "Tab")) {
          event.preventDefault();
          if (event.key === "Escape") closePhotoViewer();
          else byId("photoViewerClose").focus();
          return;
        }
        handleStandardDocumentKeydown(event);
      });
    }

    function bind() {
      const on = (id, type, handler) => byId(id)?.addEventListener(type, handler);
      bindSeasonPeriod();
      const search = event => {
        if (event.isComposing) return;
        const input = event.currentTarget;
        if (isAdminCode(input.value)) {
          input.value = "";
          if (canManageWinterDaySlots()) {
            setWinterDaySlotAdmin(!state.daySlotAdmin);
            report(state.daySlotAdmin ? "관리자 모드를 켰습니다." : "관리자 모드를 껐습니다.");
          } else report("관리자 권한을 확인하세요.", true);
          renderList();
        } else {
          scheduleWinterList();
        }
      };
      on("board-filter", "input", search);
      on("board-filter", "compositionend", search);
      on("searchButton", "click", () => {
        const bar = byId("boardSearchBar");
        const input = byId("board-filter");
        bar.hidden = !bar.hidden;
        byId("searchButton").setAttribute("aria-expanded", String(!bar.hidden));
        byId("searchButton").classList.toggle("active", !bar.hidden);
        if (!bar.hidden) {
          input.focus();
          input.select();
        } else if (input.value) {
          input.value = "";
          renderList();
        }
      });
      on("clearSearchButton", "click", () => {
        byId("board-filter").value = "";
        renderList();
        byId("board-filter").focus();
      });
      on("board-list", "click", event => {
        const id = event.target.closest("button[data-board-code]")?.dataset.boardCode;
        if (!id || id === state.active) return;
        if (startupImportCommit === id) return report("이 대지의 공유 변경사항을 반영하는 중입니다.");
        if (state.active && state.failed.has(state.active)) return report("현재 대지를 다시 저장한 뒤 이동하세요.", true);
        setActive(id);
        requestStoredWinterBoardRefresh(id);
      });
      on("board-form", "input", handleBoardInput);
      on("board-form", "change", handleBoardInput);
      on("forecastAreaInput", "change", handleBoardInput);
      on("winter-curing-method", "change", handleBoardInput);
      bindPourDateControl({
        getDate: () => current()?.pourDate,
        commit: commitWinterPourDate,
        commitDraftOnInput: () => Boolean(state.draftDateBoard && !state.draftDateBoard.photos.some(hasWinterPhotoSlotRecord)),
        reportInvalid: message => report(message, true),
      });
      on("pourPartLineBreakButton", "click", () => {
        const part = field(byId("board-form"), "part");
        part.setRangeText("\n", part.selectionStart, part.selectionEnd, "end");
        part.dispatchEvent(new Event("input", { bubbles: true }));
        part.focus();
      });
      on("board-form", "submit", event => event.preventDefault());
      on("winter-retry-save", "click", async () => {
        const board = current();
        if (!board) return;
        if (state.conflicts.has(board.id)) {
          await recoverBoardCopy(board);
          return;
        }
        byId("winter-retry-save").disabled = true;
        if (await updateBoard(board)) {
          report("대지를 저장했습니다.");
          void loadAutomatically(board);
        }
      });
      on("journal-slots", "click", photoClick);
      on("summaryList", "click", photoClick);
      winterDayWorkspace.bind();
      on("journal-slots", "keydown", event => {
        if (event.key === "Escape") clearPhotoPasteSlot();
      });
      document.addEventListener("paste", event => {
        const slot = state.pasteSlot;
        if (!slot || event.defaultPrevented) return;
        if (!slot.button.isConnected || slot.board !== current() || slot.photo?.blob ||
            document.querySelector("dialog[open]") || !byId("photoViewer").hidden) {
          clearPhotoPasteSlot();
          return;
        }
        if (event.target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return;
        const file = Array.from(event.clipboardData?.files || []).find(item => item.type.startsWith("image/"));
        if (!file) return;
        event.preventDefault();
        clearPhotoPasteSlot();
        if (slot.board) void attachPhoto(slot.board, slot.index, slot.photo, file);
        else void attachFirstPhoto(slot.index, file);
      });
      on("add-photo-day", "click", () => {
        const board = current();
        if (!board) return;
        const index = photoDayCount(board);
        usePhotoSlot(board, index);
        void updateBoard(board, { photos: true });
        winterDayWorkspace.select(index + 1);
        const heading = byId(`winter-photo-${index + 1}`)?.querySelector("h3");
        heading?.scrollIntoView({ block: "nearest", inline: "nearest" });
        heading?.focus({ preventScroll: true });
      });
      bindOutput();
      document.addEventListener("keydown", event => {
        if (event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "p") return;
        event.preventDefault();
        if (!event.repeat && !isViewerOpen()) void output("print");
      });
      window.addEventListener("beforeunload", event => {
        if (!state.failed.size && !Array.from(state.writes.values()).some(Boolean) &&
            !hasNavigationWork()) return;
        event.preventDefault();
        event.returnValue = true;
      });
      const checkForecastPlans = () => {
        if (document.hidden) return;
        const now = Date.now();
        for (const board of state.boards.values()) {
          const plan = forecastPlan(board);
          if (accessible(board) && plan && now >= plan.collectAt && now < plan.nextReleaseAvailableAt) {
            void loadAutomatically(board);
          }
        }
      };
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) return;
        checkForecastPlans();
        void loadAutomatically(current());
      });
      bindWinterBoardChanges(requestStoredWinterBoardRefresh);
      const refreshActiveBoard = () => requestStoredWinterBoardRefresh(state.active);
      window.addEventListener("focus", refreshActiveBoard);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshActiveBoard(); });
      window.addEventListener("pageshow", (event) => { if (event.persisted) refreshActiveBoard(); });
      window.setInterval(checkForecastPlans, 30_000);
    }

    function hasPendingWork() {
      return state.busy.size > 0;
    }

    let startupCloudRefresh = false;
    let startupImportCommit = null;
    function hasNavigationWork() {
      return [...state.busy].some(task => task !== "cloud" || !startupCloudRefresh);
    }

    async function navigateFromWinter(control, navigate) {
      if (isSeasonNavigationPending) return;
      if (hasNavigationWork()) return report("현재 저장·출력 작업이 끝난 뒤 이동해 주세요.");
      isSeasonNavigationPending = true;
      window.clearTimeout(state.previewTimer);
      state.previewTimer = null;
      control.setAttribute("aria-busy", "true");
      const active = state.active;
      let navigationStarted = false;
      try {
        await state.tasks;
        if (state.active !== active) return;
        if (hasNavigationWork() || state.failed.size || Array.from(state.writes.values()).some(Boolean)) {
          return report("저장 상태를 확인한 뒤 이동해 주세요.", true);
        }
        navigate();
        navigationStarted = true;
      } catch {
        report("저장 상태를 확인하지 못해 이동을 중단했습니다.", true);
      } finally {
        isSeasonNavigationPending = false;
        control.removeAttribute("aria-busy");
        if (navigationStarted) window.setTimeout(renderVisiblePreview, 500);
        else renderVisiblePreview();
      }
    }

    async function initialize() {
      bindWinterViewers();
      restoreWorkspaceListView("hanjung");
      renderAdminModeStatus(state.daySlotAdmin);
      const sharedSummerInventory = canUseCloud() ? prepareWorkspaceInventory("hanjung") : null;
      const deepLink = winterBoardParameter();
      let workspaceReady = false;
      let enabled = false;
      const enableWorkspace = () => {
        if (enabled || !workspaceReady) return;
        enabled = true;
        elements.mainLayout.inert = false;
      };
      try {
        state.database = await openDatabase();
        const [sites, preferences, linkedBoard] = await Promise.all([
          readAll("sites"), readAll("preferences"), !cloud && deepLink ? readStoredRecord("boards", deepLink) : null,
          cloud ? loadWinterCatalog() : null,
        ]);
        // A device-only link can be opened independently of the rest of the archive.
        // Keep the complete inventory on the shared startup path for its scope and revision checks.
        winterCatalogLoading = !cloud && (!deepLink || Boolean(linkedBoard && !linkedBoard.cloudScope));
        if (winterCatalogLoading && linkedBoard) {
          rememberStoredWinterBoard(linkedBoard);
          const captureId = linkedBoard.lock?.captureId;
          if (captureId) {
            const capture = await readStoredRecord("captures", captureId);
            if (capture) state.captures.set(capture.id, capture);
          }
        } else if (!winterCatalogLoading && !cloud) {
          await loadWinterCatalog();
        }
        state.sites = sites.sort((a, b) => a.name.localeCompare(b.name, "ko"));
        state.recentSite = preferences.find(item => item.id === "site")?.value || "";
        const storedPeriod = preferences.find(item => item.id === seasonPeriodKey)?.value;
        const period = normalizeBoardPeriodRange(storedPeriod?.from, storedPeriod?.to);
        if (period.valid && period.from && period.to) state.seasonPeriod = period;
        bind();
        // Leave the synchronous scan of local summer records until this editor has been set up.
        const initialInventory = sharedSummerInventory ?? new Promise(resolve => {
          window.setTimeout(() => resolve(prepareWorkspaceInventory("hanjung")), 0);
        });
        bindWorkspaceLibrary("hanjung", renderList, newBoard, navigateFromWinter, initialInventory);
        observePreview();
        workspaceReady = true;
        const cloudReady = initializeCloud(enableWorkspace);
        scheduleWinterStorage();
        const cachedBoard = state.boards.get(deepLink);
        const expiresAt = state.session?.expires_at;
        const currentSession = Number.isFinite(expiresAt) && expiresAt > Date.now() / 1000;
        setActive(cachedBoard && (!cachedBoard.cloudScope || currentSession) ? deepLink : null, false);
        if (!deepLink || current()) report("");
        if (cachedBoard && !cachedBoard.cloudScope) enableWorkspace();
        if (winterCatalogLoading) {
          try {
            await loadWinterCatalog();
          } finally {
            winterCatalogLoading = false;
            renderList();
          }
          scheduleWinterStorage();
        }
        if (!deepLink) enableWorkspace();
        if (takeWorkspaceNewBoardRequest("hanjung") && !deepLink) newBoard();
        await cloudReady;
        if (deepLink && !current()) report("이 기기에 해당 한중 대지가 없습니다.", true);
      } catch (error) {
        winterCatalogLoading = false;
        if (workspaceStorageBytes.hanjung === undefined) updateWorkspaceStorage("hanjung", null);
        takeWorkspaceNewBoardRequest("hanjung");
        if (!enabled) {
          workspaceReady = false;
          elements.mainLayout.hidden = true;
          setOutputButtonsDisabled(true);
          const notice = byId("winterStorageError");
          notice.textContent = error?.message === "다른 한중 탭을 닫은 뒤 다시 열어 주세요." ? error.message
            : "이 브라우저의 저장소를 읽지 못해 한중 대지를 열거나 저장할 수 없습니다. 브라우저 저장 설정을 확인한 뒤 새로고침해 주세요.";
          notice.hidden = false;
        } else report(error.message || "기기에서 한중 대지 목록을 읽지 못했습니다.", true);
      } finally {
        enableWorkspace();
      }
      if (location.hash === "#cloud-panel" && !byId("cloud-panel").hidden) byId("cloud-panel").scrollIntoView({ block: "nearest" });
    }

    function rememberStoredWinterBoard(board) {
      if (state.boards.has(board.id)) return;
      state.boards.set(board.id, board);
      winterStoredBoardSizes.set(board.id, winterBoardPhotoBytes(board));
      state.versions.set(board.id, board.revision || 0);
    }

    const pendingStoredWinterBoards = new Set();
    let winterBoardRefreshScheduled = false;

    function requestStoredWinterBoardRefresh(id) {
      if (!id) return;
      pendingStoredWinterBoards.add(id);
      scheduleStoredWinterBoardRefresh();
    }

    function scheduleStoredWinterBoardRefresh() {
      if (!state.database || state.busy.has("cloud") || winterBoardRefreshScheduled ||
          ![...pendingStoredWinterBoards].some(id => !state.writes.get(id))) return;
      winterBoardRefreshScheduled = true;
      window.setTimeout(() => void refreshStoredWinterBoards(), 0);
    }

    async function refreshStoredWinterBoards() {
      const updatedBoards = new Set();
      try {
        for (const id of [...pendingStoredWinterBoards]) {
          if (state.busy.has("cloud")) break;
          if (state.writes.get(id)) continue;
          pendingStoredWinterBoards.delete(id);
          if (state.failed.has(id)) continue;
          const board = await readStoredRecord("boards", id);
          if (!board || !accessible(board) || (board.revision || 0) <= (state.versions.get(id) ?? -1)) continue;
          const captureId = board.lock?.captureId;
          const capture = captureId && !state.captures.has(captureId) ? await readStoredRecord("captures", captureId) : null;
          if (state.busy.has("cloud") || state.writes.get(id)) {
            pendingStoredWinterBoards.add(id);
            continue;
          }
          if (state.failed.has(id) || !accessible(board) ||
              (board.revision || 0) <= (state.versions.get(id) ?? -1)) continue;
          if (capture && accessible(capture)) state.captures.set(capture.id, capture);
          state.boards.delete(id);
          rememberStoredWinterBoard(board);
          cloudLinks.delete(id);
          if (state.draftDateBoard?.id === id) state.draftDateBoard = null;
          state.runtimeWeather.delete(id);
          updatedBoards.add(id);
        }
      } catch (error) {
        console.warn("Could not refresh a photo board from storage", error);
      } finally {
        winterBoardRefreshScheduled = false;
        scheduleStoredWinterBoardRefresh();
      }
      if (!updatedBoards.size) return;
      if (updatedBoards.has(state.active)) {
        const viewerTrigger = state.viewerTrigger;
        const closedPhoto = viewerTrigger?.dataset.action === "preview" &&
          !hasPhotoAttachment(current()?.photos[Number(viewerTrigger.dataset.photo)]);
        if (closedPhoto) closePhotoViewer();
        setActive(state.active, false);
        if (closedPhoto) winterDayWorkspace.focusSelected();
      } else renderList();
      scheduleWinterStorage();
    }

    async function loadWinterCatalog() {
      const [boards, captures] = await Promise.all([readAll("boards"), readAll("captures")]);
      for (const board of boards) rememberStoredWinterBoard(board);
      for (const capture of captures) if (!state.captures.has(capture.id)) state.captures.set(capture.id, capture);
    }

    function winterBoardParameter() {
      const query = new URL(location.href).searchParams;
      return query.get("winterBoard") || query.get("board");
    }

    const cloudSessionKey = "hanjung-cloud-session";
    const cloudLinks = new Map();

    function rememberSession(session) {
      const previousScope = accountScope();
      const previousUser = state.session?.user?.id;
      state.session = session;
      const proofContextChanged = accountScope() !== previousScope || state.session?.user?.id !== previousUser;
      if (proofContextChanged) forecastEvidenceCache.clear();
      if (proofContextChanged || !canManageWinterDaySlots()) setWinterDaySlotAdmin(false);
      try {
        if (session) sessionStorage.setItem(cloudSessionKey, JSON.stringify(session));
        else sessionStorage.removeItem(cloudSessionKey);
      } catch { /* Session can remain limited to the open tab. */ }
      if (state.active && !current()) setActive(null, false);
      scheduleWinterStorage();
      renderList();
      renderForm();
      if (automaticForecastEvidence && proofContextChanged && current()) schedulePreview();
    }

    async function cloudRequest(path, options = {}, retry = true) {
      const headers = new Headers(options.headers);
      headers.set("apikey", cloud.key);
      if (state.session?.access_token) headers.set("Authorization", `Bearer ${state.session.access_token}`);
      if (options.body && !(options.body instanceof Blob)) headers.set("Content-Type", "application/json");
      const response = await fetch(cloud.url + path, { ...options, headers, signal: AbortSignal.timeout(35_000) });
      if (response.status === 401 && retry && state.session?.refresh_token && !path.startsWith("/auth/v1/token")) {
        if (await refreshSession()) return cloudRequest(path, options, false);
      }
      return response;
    }

    let refreshingSession;
    function refreshSession() {
      if (refreshingSession) return refreshingSession;
      const session = state.session;
      if (!session?.refresh_token) return Promise.resolve(false);
      refreshingSession = (async () => {
        const response = await cloudRequest("/auth/v1/token?grant_type=refresh_token",
          { method: "POST", body: JSON.stringify({ refresh_token: session.refresh_token }) }, false);
        if (state.session !== session) return false;
        if (!response.ok) {
          rememberSession(null);
          renderCloud("로그인이 만료됐습니다. 다시 로그인하세요.");
          return false;
        }
        const renewed = await response.json();
        if (state.session !== session) return false;
        rememberSession(renewed);
        renderCloud();
        return true;
      })().finally(() => { refreshingSession = null; });
      return refreshingSession;
    }

    async function requiredResponse(response) {
      if (!response.ok) {
        if (response.status === 403) throw new Error("공유 자료에 접근할 권한이 없습니다.");
        if (response.status === 404) throw new Error("공유 저장소를 확인할 수 없습니다.");
        throw new Error(`공유 저장소 요청에 실패했습니다. (${response.status})`);
      }
      return response;
    }

    function renderCloud(message) {
      if (!cloud) return;
      const session = state.session;
      const signIn = byId("cloud-signin");
      if (signIn) signIn.hidden = Boolean(session);
      byId("cloud-signout").hidden = !session;
      for (const id of ["cloud-save", "cloud-reload"]) {
        if (byId(id)) byId(id).hidden = !session;
      }
      byId("cloud-status").textContent = message || (session ? "" : "로그인하면 공유 저장소를 사용할 수 있습니다.");
    }

    function safeSegment(value) {
      if (!/^[a-f0-9-]{36}$/i.test(value || "")) throw new Error("공유 자료의 식별자가 올바르지 않습니다.");
      return value;
    }

    function digestHex(buffer) {
      return crypto.subtle.digest("SHA-256", buffer).then(hash =>
        Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join(""));
    }

    async function openCloudBoard(id) {
      const response = await requiredResponse(await cloudRequest(`/rest/v1/hanjung_boards?id=eq.${id}&select=id,revision,payload`));
      const [found] = await response.json();
      if (found) return found;
      const created = await cloudRequest("/rest/v1/hanjung_boards", {
        method: "POST", headers: { Prefer: "return=representation" },
        body: JSON.stringify({ id, payload: { schema: 1, draft: true } }),
      });
      if (created.status === 409) {
        const checked = await requiredResponse(await cloudRequest(`/rest/v1/hanjung_boards?id=eq.${id}&select=id,revision,payload`));
        const [other] = await checked.json();
        if (other) return other;
      }
      const [remote] = await (await requiredResponse(created)).json();
      return remote;
    }

    async function fetchCloudSites() {
      if (!workspace()) return;
      const scope = accountScope();
      const response = await requiredResponse(await cloudRequest("/rest/v1/hanjung_sites?select=id,profile"));
      const profiles = await response.json();
      if (scope !== accountScope()) return;
      for (const entry of profiles) {
        if (entry.id !== entry.profile?.id || !entry.profile.name || !weather.gridKey(entry.profile)) continue;
        const site = { ...entry.profile, cloudScope: scope };
        await queue(() => write("sites", site));
        state.sites = state.sites.filter(item => item.id !== site.id).concat(site);
      }
      state.sites.sort((a, b) => a.name.localeCompare(b.name, "ko"));
      renderForm();
    }

    async function uploadAsset(board, blob, kind) {
      const hash = await digestHex(await blob.arrayBuffer());
      const mixed = await digestHex(new TextEncoder().encode(`${board.id}:${kind}:${hash}`));
      const id = `${mixed.slice(0, 8)}-${mixed.slice(8, 12)}-4${mixed.slice(13, 16)}-8${mixed.slice(17, 20)}-${mixed.slice(20, 32)}`;
      const path = [safeSegment(state.session.user.id), safeSegment(board.id), id].join("/");
      const from = await requiredResponse(await cloudRequest(`/rest/v1/hanjung_assets?id=eq.${id}&select=id,object_path,sha256`));
      const [existing] = await from.json();
      if (existing) {
        if (existing.sha256 !== hash) throw new Error("공유 사진의 원본이 일치하지 않습니다.");
        return { id, path: existing.object_path, sha256: hash };
      }
      const up = await cloudRequest(`/storage/v1/object/hanjung-assets/${path}`, {
        method: "POST", headers: { "Content-Type": blob.type || "image/jpeg", "x-upsert": "false" }, body: blob,
      });
      if (!up.ok) {
        // A prior request might have put the object before its asset row was acknowledged.
        const saved = await cloudRequest(`/storage/v1/object/authenticated/hanjung-assets/${path}`);
        if (!saved.ok || await digestHex(await saved.arrayBuffer()) !== hash) await requiredResponse(up);
      }
      await requiredResponse(await cloudRequest("/rest/v1/hanjung_assets", {
        method: "POST", body: JSON.stringify({
          id, board_id: board.id, object_path: path, sha256: hash, media_type: blob.type || "image/jpeg", byte_size: blob.size, kind,
        }),
      }));
      return { id, path, sha256: hash };
    }

    async function loadAsset(boardId, asset, cached) {
      if (!asset || typeof asset.path !== "string") throw new Error("공유 첨부자료 경로가 없습니다.");
      const parts = asset.path.split("/");
      if (parts.length !== 3 || parts[1] !== boardId) throw new Error("공유 첨부자료 경로가 대지와 일치하지 않습니다.");
      const path = parts.map(safeSegment).join("/");
      if (cached?.blob && cached.asset?.path === asset.path && cached.asset?.sha256 === asset.sha256 &&
          await digestHex(await cached.blob.arrayBuffer()) === asset.sha256) return cached.blob;
      const response = await requiredResponse(await cloudRequest(`/storage/v1/object/authenticated/hanjung-assets/${path}`));
      const blob = await response.blob();
      if (await digestHex(await blob.arrayBuffer()) !== asset.sha256) throw new Error("공유 첨부자료의 원본이 일치하지 않습니다.");
      return blob;
    }

    async function syncBoard() {
      const board = current();
      if (!state.session || !board || state.busy.has("cloud") || state.writes.get(board.id) || state.failed.has(board.id)) {
        report("대지 선택과 기기 저장이 끝난 뒤 공유 저장하세요.", true);
        return;
      }
      if (board.recoveredFrom) {
        report("복구본은 이 기기에서 원본과 대조한 뒤 정리하세요.", true);
        return;
      }
      if (board.photos.some(hasUnavailablePhoto)) {
        renderCloud("공유 사진의 원본을 확인한 뒤 저장하세요.");
        return;
      }
      const author = accountScope();
      state.busy.add("cloud");
      try {
        const copy = structuredClone(board);
        const localRevision = state.versions.get(board.id);
        const rowId = safeSegment(board.id);
        const remote = await openCloudBoard(rowId);
        const known = cloudLinks.get(rowId) || board.cloudLink;
        if (!remote.payload.draft && (known?.author !== author || Number(known.remoteRevision) !== Number(remote.revision))) {
          throw new Error("공유본이 다른 기기에서 바뀌었습니다. 현재 초안은 기기에 보관돼 있습니다.");
        }
        const photos = [];
        for (const { blob, ...photo } of copy.photos) {
          photos.push(blob ? { ...photo, asset: await uploadAsset(copy, blob, "photo") } : photo);
        }
        let capture;
        const locked = lockedCapture(copy);
        if (copy.lock) {
          if (!locked?.blob) throw new Error("보관된 기상청 캡처를 확인할 수 없습니다.");
          const { blob, detailBlob, asset, detailAsset, cloudScope, ...metadata } = locked;
          capture = { ...metadata, asset: await uploadAsset(copy, blob, "screenshot") };
          if (detailBlob) capture.detailAsset = await uploadAsset(copy, detailBlob, "screenshot");
        }
        const { pendingCapture, cloudLink, revision, cloudScope, ...metadata } = copy;
        const written = await requiredResponse(await cloudRequest(`/rest/v1/hanjung_boards?id=eq.${rowId}&revision=eq.${remote.revision}`, {
          method: "PATCH", headers: { Prefer: "return=representation" },
          body: JSON.stringify({ payload: { schema: 1, board: { ...metadata, photos }, capture } }),
        }));
        const [updated] = await written.json();
        if (!updated) throw new Error("다른 기기에서 먼저 공유 저장했습니다. 이 기기의 내용은 보관돼 있습니다.");
        const link = { author, remoteRevision: updated.revision, localRevision };
        cloudLinks.set(board.id, link);
        board.cloudLink = link;
        board.cloudScope = author;
        const changed = localRevision !== state.versions.get(board.id) || state.writes.get(board.id);
        if (!changed) link.localRevision = localRevision + 1;
        const linked = await persist(board);
        renderCloud(!linked ? "공유본은 저장됐지만 이 기기의 연결 기록 저장에 실패했습니다. 저장 상태를 확인하세요."
          : changed ? "공유 저장 후 이 기기에서 추가 변경이 있습니다." : "공유 저장을 완료했습니다.");
      } catch (error) {
        renderCloud(error.message);
      } finally {
        state.busy.delete("cloud");
        scheduleStoredWinterBoardRefresh();
      }
    }

    async function refreshCloudBoards(onSelectedReady) {
      if (!state.session || state.busy.has("cloud")) return;
      const author = accountScope();
      startupCloudRefresh = typeof onSelectedReady === "function";
      state.busy.add("cloud");
      try {
        const [response] = await Promise.all([
          cloudRequest("/rest/v1/hanjung_boards?select=id,revision,payload&order=updated_at.desc").then(requiredResponse),
          fetchCloudSites(),
        ]);
        const rows = await response.json();
        const selected = winterBoardParameter();
        if (/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(selected || "") && !rows.some(row => row.id === selected)) {
          try {
            const exact = await requiredResponse(await cloudRequest(`/rest/v1/hanjung_boards?id=eq.${selected}&select=id,revision,payload`));
            rows.unshift(...await exact.json());
          } catch (error) {
            console.warn("Could not read the linked photo board", error);
          }
        }
        const selectedIndex = rows.findIndex(row => row.id === selected);
        if (selectedIndex > 0) rows.unshift(...rows.splice(selectedIndex, 1));
        const imported = new Set();
        let displayedDuringRefresh = null;
        let conflicts = 0;
        let skipped = 0;
        for (const row of rows) {
          const payload = row.payload;
          if (payload?.schema !== 1 || payload.board?.id !== row.id || !Array.isArray(payload.board?.photos)) continue;
          const local = state.boards.get(row.id);
          const previous = local?.cloudLink;
          if (previous?.author === author && previous?.remoteRevision === row.revision) {
            if (row.id === selected && state.active === selected) onSelectedReady?.();
            continue;
          }
          if (local && (previous?.author !== author || previous.localRevision !== state.versions.get(row.id) ||
              state.writes.get(row.id) || state.failed.has(row.id))) {
            conflicts += 1;
            continue;
          }
          const canImport = () => !state.writes.get(row.id) && !state.failed.has(row.id) && state.boards.get(row.id) === local &&
            (!local || previous.localRevision === state.versions.get(row.id)) &&
            !(startupCloudRefresh && row.id === state.active && !elements.mainLayout.inert);
          try {
            const board = payload.board;
            const localPhotos = new Map(local?.photos.map(photo => [photo.id, photo]));
            for (const photo of board.photos) {
              if (photo.asset) photo.blob = await loadAsset(board.id, photo.asset, localPhotos.get(photo.id));
            }
            const item = payload.capture;
            const cached = item && state.captures.get(item.id);
            const previousCapture = accessible(cached) ? cached : null;
            const capture = item?.asset ? { ...item, blob: await loadAsset(board.id, item.asset, previousCapture), cloudScope: author } : null;
            if (capture && item.detailAsset) {
              capture.detailBlob = await loadAsset(board.id, item.detailAsset,
                previousCapture && { asset: previousCapture.detailAsset, blob: previousCapture.detailBlob });
            }
            if (!state.session || accountScope() !== author) break;
            if (!canImport()) {
              conflicts += 1;
              continue;
            }
            if (capture) {
              await queue(() => write("captures", capture));
              state.captures.set(capture.id, capture);
              scheduleWinterStorage();
            }
            if (!state.session || accountScope() !== author) break;
            if (!canImport()) {
              conflicts += 1;
              continue;
            }
            const prior = state.versions.get(row.id) || 0;
            board.cloudLink = { author, remoteRevision: row.revision, localRevision: prior + 1 };
            board.cloudScope = author;
            if (startupCloudRefresh) startupImportCommit = row.id;
            if (await persist(board)) {
              state.boards.set(board.id, board);
              cloudLinks.set(board.id, board.cloudLink);
              imported.add(board.id);
              if (board.id === selected && winterBoardParameter() === selected && (!state.active || state.active === selected)) {
                setActive(selected, false);
                displayedDuringRefresh = board;
                onSelectedReady?.();
              }
            }
          } catch {
            skipped += 1;
          } finally {
            startupImportCommit = null;
          }
        }
        const id = state.active || winterBoardParameter();
        if (id && state.boards.has(id) && (!state.active || (imported.has(id) && displayedDuringRefresh !== current()))) setActive(id, false);
        else renderList();
        renderCloud(`공유 대지 ${imported.size}건 반영${conflicts ? ` · 변경 충돌 ${conflicts}건` : ""}${skipped ? ` · 첨부 확인 실패 ${skipped}건` : ""}`);
      } catch (error) {
        renderCloud(error.message);
      } finally {
        state.busy.delete("cloud");
        startupCloudRefresh = false;
        scheduleStoredWinterBoardRefresh();
      }
    }

    async function initializeCloud(onSelectedReady) {
      if (!cloud) return;
      byId("cloud-panel").hidden = false;
      byId("cloud-signin").addEventListener("submit", async event => {
        event.preventDefault();
        const form = event.currentTarget;
        try {
          const response = await requiredResponse(await cloudRequest("/auth/v1/token?grant_type=password", {
            method: "POST", body: JSON.stringify({ email: field(form, "email").value.trim(), password: field(form, "password").value }),
          }));
          rememberSession(await response.json());
          renderCloud();
          void refreshCloudBoards();
          void loadAutomatically(current());
        } catch {
          renderCloud("로그인 정보를 확인하거나 공유 계정 발급 담당자에게 문의하세요.");
        } finally {
          field(form, "password").value = "";
        }
      });
      byId("cloud-signout").addEventListener("click", async () => {
        if (state.busy.has("cloud")) return;
        try { await cloudRequest("/auth/v1/logout?scope=local", { method: "POST" }, false); }
        finally {
          rememberSession(null);
          renderCloud();
        }
      });
      byId("cloud-save")?.addEventListener("click", syncBoard);
      byId("cloud-reload")?.addEventListener("click", () => void refreshCloudBoards());
      try {
        const value = JSON.parse(sessionStorage.getItem(cloudSessionKey) || "null");
        if (value?.access_token && value?.user?.id) rememberSession(value);
      } catch { /* Sign in again for this browser tab. */ }
      renderCloud();
      if (state.session) await refreshCloudBoards(onSelectedReady);
    }

    void initialize();
  })();
}
