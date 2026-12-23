const DEFAULT_PROJECT_NAME = "세종천안 2공구 (주)한화";
// The standalone app and older entry pages start without the HTML's optional prefetch and navigation handoff.
const hasStartupSummerCatalog = typeof workspaceSummerStart !== "undefined" && typeof workspaceSummerPageSize === "number" &&
  typeof startupSummerClient === "function" && typeof publicSummerCatalogClient === "function" &&
  typeof readWorkspaceSummerPage === "function" && typeof getCloudBoardListColumns === "function";
const hasWorkspaceHandoff = typeof workspaceListPreview !== "undefined" && typeof workspacePreviewLocks !== "undefined" &&
  typeof workspaceHandoffTtl === "number" && typeof workspaceHandoffScope === "function" &&
  typeof clearWorkspacePreview === "function" && typeof releasePreviewControls === "function";
const summerCatalogPageSize = hasStartupSummerCatalog ? workspaceSummerPageSize : 200;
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
// Android Chrome loses its photo picker when a foldable is folded or opened while the picker is up: no change or cancel
// event comes, and the tab opens no picker again, even after a reload. From then on this tab asks through the file picker.
const LOST_PICKER_KEY = "concrete-photo-board-ui:lost-picker";
let openPickerInput = null;
let pickerLost = false;
try { pickerLost = sessionStorage.getItem(LOST_PICKER_KEY) === "1"; } catch { /* Storage can be off. */ }
function rememberLostPicker(lost) {
  try {
    if (lost) sessionStorage.setItem(LOST_PICKER_KEY, "1");
    else sessionStorage.removeItem(LOST_PICKER_KEY);
  } catch { /* This page still knows. */ }
}
let pickerPageWidth = window.innerWidth;
window.addEventListener("resize", () => {
  if (window.innerWidth === pickerPageWidth) return;
  pickerPageWidth = window.innerWidth;
  if (!openPickerInput) return;
  openPickerInput.resized = true;
  // Kept at once, in case the page is reloaded before the next tap; an answer from the picker takes it back.
  rememberLostPicker(true);
});
document.addEventListener("click", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== "file" || input.disabled) return;
  if (openPickerInput?.resized) pickerLost = true;
  if (pickerLost && typeof window.showOpenFilePicker === "function") {
    event.preventDefault();
    void pickFilesWithoutPhotoPicker(input);
    return;
  }
  const opened = { input, resized: false };
  openPickerInput = opened;
  const settle = () => {
    if (openPickerInput !== opened) return;
    openPickerInput = null;
    if (opened.resized && !pickerLost) rememberLostPicker(false);
  };
  input.addEventListener("change", settle, { once: true });
  input.addEventListener("cancel", settle, { once: true });
}, true);

async function pickFilesWithoutPhotoPicker(input) {
  try {
    const handles = await window.showOpenFilePicker({
      multiple: input.multiple,
      types: [{ description: "사진", accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"] } }],
    });
    const transfer = new DataTransfer();
    for (const handle of handles) transfer.items.add(await handle.getFile());
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  } catch (error) {
    if (error?.name !== "AbortError") console.warn("사진 선택 실패", error);
    input.dispatchEvent(new Event("cancel", { bubbles: true }));
  }
}
const PHOTO_MISSING_TEXT = "사진 미등록";
const PHOTO_UNAVAILABLE_TEXT = "사진 확인 필요";
const PHOTO_LOAD_ERROR_TEXT = "등록 사진을 불러오지 못했습니다";
const PHOTO_PASTE_SLOT_TITLE = "여기를 누른 뒤 Ctrl+V로 붙여넣기";
const PHOTO_PICK_SLOT_TITLE = "사진 선택";
const PHOTO_FILE_LABELS = { take: "촬영", choose: "첨부" };
const winterCuringMethods = new Map([["insulation", "보온양생"], ["steam", "증기양생"]]);
const PHOTO_BOARD_LIST_EMPTY_TEXT = "등록된 사진대지가 없습니다.";
const PHOTO_PREVIEW_EMPTY_TEXT = "사진대지를 선택하면 미리보기를 볼 수 있습니다.";
const RAIN_HOLD_TEXT = "우천으로 인한 양생 대기";
const RAIN_HOLD_CONTENT_TEXT = "우천 대기";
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
const SUPABASE_JS_URL = "./assets/supabase-2.45.4/supabase.js";
const HEIC2ANY_URL = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js";
const JSPDF_URL = "./assets/jspdf.umd.min.js?v=2.5.2";
const SCRIPT_LOAD_TIMEOUT_MS = 10000;
const PRINT_PHOTO_LOAD_TIMEOUT_MS = 15000;
const SHARED_BOARD_READ_TIMEOUT_MS = 15_000;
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
// PDF·인쇄로 내보내는 사진대지 쪽은 2배(12px/mm)로 그립니다. 6px/mm에서는 9~11pt 위치·현장명 글자가 15~19픽셀뿐이라
// 가장자리가 번졌습니다(사용자 지적 2026-12-14 ‘글자 왜 번지냐’, 해상도 2배 시안 ‘나’). 화면 미리보기 배율은 그대로입니다.
const PRINT_MM_SCALE_OUTPUT = 12;
const PRINT_EXPORT_JPEG_QUALITY = 0.95;
// 타설일 11-30·12-01은 당시 기상청 예보 화면 원본이 없어, 기상청 과거관측 일별자료 세종(무) 화면으로 대체 증빙
// 쪽을 붙입니다(사용자 결정 2026-12-10, 승인본 `자료/운영기록/기상증빙-대체증빙-20261130-20261201.pdf`).
// 화면은 덧칠 없이 자르기만 하고, 원본 PNG는 크기와 SHA-256을 대조한 뒤 PDF에 그대로 첨부합니다.
const PAST_OBSERVATION_SCREENS_URL = "./assets/weather-past-obs-20261210.js";
const PAST_OBSERVATION_SCREEN_LOAD_TIMEOUT_MS = 30_000;
const PAST_OBSERVATION_STATION = "세종(무)";
const PAST_OBSERVATION_LOOKUP_DATE = "2026-12-10";
const PAST_OBSERVATION_SCREENS = Object.freeze({
  "2026-11": Object.freeze({
    name: "kma-past-obs-sejong-2026-11.png", bytes: 594468,
    sha256: "488fb67f9be94d01e2c28195cd1cedbf6c587350867ab81fe720d281afd7d2de",
    url: "https://www.weather.go.kr/w/weather/land/past-obs/obs-by-day.do?stn=239&yy=2026&mm=11&obs=1",
    capturedAt: "2026-12-09T19:44:04.618Z",
  }),
  "2026-12": Object.freeze({
    name: "kma-past-obs-sejong-2026-12.png", bytes: 372934,
    sha256: "412768dbc1e46a4f214cd33f98bb53149318d54a76b6ac9db594226d379bf208",
    url: "https://www.weather.go.kr/w/weather/land/past-obs/obs-by-day.do?stn=239&yy=2026&mm=12&obs=1",
    capturedAt: "2026-12-09T19:44:11.651Z",
  }),
});
// The verdict and the two values are read off the screens printed on the page (기준: 일평균 4℃ 이하, 최저 0℃ 이하).
const PAST_OBSERVATION_EVIDENCE = Object.freeze({
  "2026-11-30": Object.freeze({
    verdict: "제외", average: 9.9, minimum: 0.9,
    basis: "11-30 평균기온 9.9℃·최저기온 0.9℃, 12-01 최저기온 4.7℃",
    // The November calendar and the first week of December, cut at the same width so both print at the same scale.
    pieces: Object.freeze([
      Object.freeze({ screen: "2026-11", crop: Object.freeze({ x: 78, y: 1659, width: 3084, height: 2325 }),
        label: "기상청 과거관측 일별자료 세종(무) 2026년 11월" }),
      Object.freeze({ screen: "2026-12", crop: Object.freeze({ x: 78, y: 1659, width: 3084, height: 636 }),
        label: "기상청 과거관측 일별자료 세종(무) 2026년 12월 첫 주" }),
    ]),
  }),
  "2026-12-01": Object.freeze({
    verdict: "제외", average: 10.9, minimum: 1.2,
    basis: "12-01 평균기온 10.9℃·최저기온 4.7℃, 12-02 최저기온 1.2℃",
    // The whole December screen, the site's own header and selectors included, not cut.
    pieces: Object.freeze([
      Object.freeze({ screen: "2026-12", crop: null, label: "기상청 과거관측 일별자료 세종(무) 2026년 12월 화면 전체" }),
    ]),
  }),
});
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
let exportCanvasReadHint;
// Body text of the photo pages (사진대지 쪽): measured and drawn with this one family. A device without 바탕체 (phones)
// draws it with 고운바탕 shipped in assets/fonts (OFL, common 2,350 Hangul + Latin + symbols, 199,100 bytes) instead of
// its own serif. 바탕체 stays first, so a PC that has it prints as before and never requests the file (2026-12-12).
const PRINT_BODY_FONT_ALIAS = "HotConc Gowun Batang";
const PRINT_BODY_FONT_FAMILY = `"Batang", "HCR Batang", "${PRINT_BODY_FONT_ALIAS}", serif`;
const PRINT_BODY_FONT_URL = "./assets/fonts/GowunBatang-B1.woff2";
const PRINT_BODY_FONT_TIMEOUT_MS = 10000;
const PRINT_BODY_FONT_PREFETCH_DELAY_MS = 800;
let printBodyFontPromise = null;
let printBodyFontPrefetchTimer = 0;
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
  "winterStandard-site": createWinterStandardDocument("세종~천안 한중 콘크리트 관리방안", "hanjung-site-2025", 20, [14]),
};
const STANDARD_DOCUMENT_SEARCH_INDEX_URL = "./standards/search-index.js?v=20261204-2";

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
    indexUrl: `./standards/${folder}/search-index.js?v=20261201-2`,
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
  standardDocSearchPrevious: document.getElementById("standardDocSearchPrevious"),
  standardDocSearchNext: document.getElementById("standardDocSearchNext"),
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

enableLegacyLayoutLock(elements.mainLayout);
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
let deferredRainRequest = null;
let deferredRainDisplay = false;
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
let checkedPhotoRpcUnavailableClient = null;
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
const pendingDeletedBoardCodes = new Map();
const activeDeletedBoardCleanups = new Map();
let lastSyncedMeta = { projectName: "", pourPart: "", pourDate: "", updatedAt: "" };
const localBoardBaseValues = new Map();
const unresolvedLocalBoardWrites = new Set();
let localBoardRevisionConnection = null;
let boardList = [];
let renderedSummerBoardList = null;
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
let pendingSummerDayGridWeather = false;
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
let renderedSummerSummary = null;
let lastPhotoViewerTrigger = null;
let lastStandardDocumentTrigger = null;
let printImageCache = {
  signature: "",
  images: [],
};
const photoAvailability = new Map();
const photoAvailabilityChangedAt = new Map();
let photoAvailabilityRevision = 0;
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
let standardDocumentSearchQueued = false;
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

// The printed 타설부위 has three lines, so the field keeps three: Enter on the third line does nothing, and extra
// lines that arrive by pasting join the third line with a space. Both seasons share the field.
const POUR_PART_MAX_LINES = 3;

function canAddPourPartLine(input) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const rest = input.value.slice(0, start) + input.value.slice(end);
  return rest.split("\n").length < POUR_PART_MAX_LINES;
}

function limitPourPartLines(input) {
  let breaks = 0;
  const limited = input.value.replace(/\n/g, (match) => ++breaks < POUR_PART_MAX_LINES ? match : " ");
  if (limited === input.value) return;
  const { selectionStart: start, selectionEnd: end } = input;
  input.value = limited;
  input.setSelectionRange(start, end);
}

if (typeof elements.pourPartInput?.addEventListener === "function") {
  elements.pourPartInput.addEventListener("beforeinput", (event) => {
    if ((event.inputType === "insertLineBreak" || event.inputType === "insertParagraph") &&
        !canAddPourPartLine(event.target)) event.preventDefault();
  }, true);
  elements.pourPartInput.addEventListener("input", (event) => {
    if (!event.isComposing) limitPourPartLines(event.target);
  }, true);
}

if (document.documentElement.dataset.season !== "hanjung") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else queueMicrotask(init);
}

async function init() {
  restoreWorkspaceListView("seojung");
  const initialInventory = prepareWorkspaceInventory("seojung");
  isInitializing = true;
  state.shareCode = ensureShareCode();
  if (!hasWorkspaceHandoff || !workspacePreviewLocks) elements.mainLayout?.setAttribute("inert", "");
  setOutputButtonsDisabled(true);
  cleanupLegacyPreferences();
  applyAdminModeUi();
  loadWeatherData().catch(console.error);

  const enableWorkspace = () => {
    if (!isInitializing) return;
    bindEvents(initialInventory);
    setupPrintPreviewVisibility();
    if (hasWorkspaceHandoff) releasePreviewControls();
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
    if (!unsavedStorageCleanupPaths.size &&
        (!state.shareCode || !isMetaInputDirty() || preserveMetaBeforeBoardChange())) return;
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

  window.addEventListener("pagehide", saveMetaBeforeSuspension);
  document.addEventListener("visibilitychange", () => {
    if (isFilePickerOpen) return;
    if (document.visibilityState === "hidden") {
      saveMetaBeforeSuspension();
    } else {
      resumeRealtimeSync();
    }
  });
  window.addEventListener("online", () => resumeRealtimeSync(true));
  window.addEventListener("pageshow", (event) => { if (event.persisted) resumeRealtimeSync(true); });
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
    endFilePickNow();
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
  elements.standardDocSearchPrevious.addEventListener("click", () => moveToStandardDocumentSearchMatch(-1));
  elements.standardDocSearchNext.addEventListener("click", () => moveToStandardDocumentSearchMatch(1));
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
    if (standardDocumentSearchQueued) {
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
  bindStandardDocumentPinch(elements.standardDocStage);
}

// The stage keeps touch-action: pan-x pan-y so the page itself never zooms; two fingers zoom the pages here
// around the point between them, and moving both fingers pans.
function bindStandardDocumentPinch(stage) {
  let pinch = null;
  let pending = null;
  let frame = 0;
  const measure = touches => ({
    distance: Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY),
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2,
  });
  const apply = () => {
    frame = 0;
    if (!pending || !pinch) return;
    const { zoom, x, y } = pending;
    pending = null;
    stage.scrollLeft -= x - pinch.x;
    stage.scrollTop -= y - pinch.y;
    pinch.x = x;
    pinch.y = y;
    setStandardDocumentZoom(clamp(zoom, STANDARD_DOCUMENT_MIN_ZOOM, STANDARD_DOCUMENT_MAX_ZOOM), x, y);
  };
  stage.addEventListener("touchstart", event => {
    if (event.touches.length !== 2) return;
    const start = measure(event.touches);
    if (start.distance < 1) return;
    pinch = { ...start, zoom: standardDocumentZoom };
  }, { passive: true });
  stage.addEventListener("touchmove", event => {
    if (!pinch || event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const now = measure(event.touches);
    pending = { zoom: pinch.zoom * now.distance / pinch.distance, x: now.x, y: now.y };
    if (!frame) frame = requestAnimationFrame(apply);
  }, { passive: false });
  const end = event => {
    if (event.touches.length >= 2) return;
    if (frame) cancelAnimationFrame(frame);
    if (pending) apply();
    pinch = null;
    frame = 0;
  };
  stage.addEventListener("touchend", end, { passive: true });
  stage.addEventListener("touchcancel", end, { passive: true });
}

function setStandardDocumentSearchOpen(open) {
  elements.standardDocSearch.hidden = !open;
  elements.standardDocSearchToggle.setAttribute("aria-expanded", String(open));
  if (!open) {
    resetStandardDocumentSearch();
    return;
  }
  elements.standardDocSearchInput.focus({ preventScroll: true });
  if (activeStandardDocumentKey) void loadStandardDocumentIndex(activeStandardDocumentKey);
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
  const files = Array.from(event.clipboardData?.items || [])
    .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
    .map((item) => item.getAsFile())
    .filter(Boolean);
  if (!files.length) return;

  event.preventDefault();
  if (showCloudReadBlock()) return;
  if (!state.shareCode || (dbClient && !state.boardId)) {
    showToast("새 대지를 먼저 만들어 주세요.");
    return;
  }

  // A chosen day takes the photo; without one (a KakaoTalk copy on a PC) it goes to the first empty day.
  const target = getCurrentPasteSlot() ? pasteTarget : null;
  if (!target) clearPasteTarget();
  const photoType = activePhotoType;
  const day = target?.day ?? days(photoType).find((slot) => isEmptyPhotoDay(state.entries[slot], photoType) &&
    (!dbClient || slot <= CLOUD_MAX_DAY_SLOT_COUNT));
  if (!day) {
    showToast("사진을 넣을 빈 일차가 없습니다.");
    return;
  }
  const pastedFiles = files.map((file) => normalizePastedImageName(file, day, photoType));
  if (pastedFiles.length > 1) {
    if (pasteTarget === target) clearPasteTarget();
    await handlePhotoSelection(photoType, day, pastedFiles);
    return;
  }

  const ok = await handlePhotoUpload(photoType, day, pastedFiles[0]);
  if (ok) {
    if (target && pasteTarget === target) clearPasteTarget();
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
  const seasonName = workspaceSeasonNames[season];
  const buttonLabel = `${seasonName} 콘크리트 기준 보기`;
  elements.standardButton.title = buttonLabel;
  elements.standardButton.setAttribute("aria-label", buttonLabel);
  elements.standardPanel.setAttribute("aria-label", `${seasonName} 콘크리트 시방서 요약`);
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

function requestTimeoutSignal(milliseconds) {
  if (typeof AbortSignal.timeout === "function") return AbortSignal.timeout(milliseconds);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), milliseconds);
  return controller.signal;
}

function cloneBoardData(record) {
  if (typeof structuredClone === "function") return structuredClone(record);
  // Board fields are plain records and arrays; Blob/File contents are immutable.
  const copies = new WeakMap();
  const copy = value => {
    if (value === null || typeof value !== "object" || value instanceof Blob) return value;
    if (copies.has(value)) return copies.get(value);
    if (value instanceof Date) return new Date(value.getTime());
    if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype &&
        Object.getPrototypeOf(value) !== null) return value;
    const result = Array.isArray(value) ? value.slice() : { ...value };
    copies.set(value, result);
    for (const key of Object.keys(result)) result[key] = copy(value[key]);
    return result;
  };
  return copy(record);
}

function enableLegacyLayoutLock(layout) {
  if (!layout || "inert" in layout) return;
  Object.defineProperty(layout, "inert", {
    get: () => layout.hasAttribute("inert"),
    set: locked => layout.toggleAttribute("inert", Boolean(locked)),
  });
  const blockWhileLocked = event => {
    if (!layout.inert) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "focusin") event.target.blur?.();
  };
  for (const type of ["focusin", "click", "keydown", "beforeinput", "change", "submit", "paste", "drop"]) {
    layout.addEventListener(type, blockWhileLocked, true);
  }
}

function prepareAppDialog(dialog) {
  if (typeof dialog.showModal === "function") return dialog;
  let restore;
  Object.defineProperty(dialog, "open", { get: () => dialog.hasAttribute("open") });
  dialog.showModal = () => {
    if (dialog.open) return;
    const trigger = document.activeElement;
    const placeholder = document.createComment("dialog");
    const overlay = document.createElement("div");
    overlay.className = "dialog-fallback-overlay";
    dialog.replaceWith(placeholder);
    overlay.append(dialog);
    document.body.append(overlay);
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("open", "");
    const redirectFocus = event => {
      if (!dialog.contains(event.target)) dialog.querySelector('button:not([disabled]), [tabindex="0"]')?.focus();
    };
    const handleKey = event => {
      if (event.key === "Tab") trapDialogFocus(dialog, event);
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
    };
    document.addEventListener("focusin", redirectFocus, true);
    document.addEventListener("keydown", handleKey, true);
    restore = () => {
      document.removeEventListener("focusin", redirectFocus, true);
      document.removeEventListener("keydown", handleKey, true);
      dialog.removeAttribute("open");
      placeholder.replaceWith(dialog);
      overlay.remove();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      dialog.dispatchEvent(new Event("close"));
    };
  };
  dialog.close = () => {
    const finish = restore;
    restore = null;
    finish?.();
  };
  return dialog;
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
  const stage = elements.standardDocStage;
  const bounds = stage.getBoundingClientRect();
  setStandardDocumentZoom(nextZoom,
    event ? event.clientX : bounds.left + stage.clientWidth / 2,
    event ? event.clientY : bounds.top + stage.clientHeight / 2);
}

// Zoom keeps the page point under (x, y) in place.
function setStandardDocumentZoom(nextZoom, x, y) {
  if (Math.abs(nextZoom - standardDocumentZoom) < 0.001) return;
  const stage = elements.standardDocStage;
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
  standardDocumentSearchQueued = false;
  standardDocumentSearchRequest += 1;
}

function queueStandardDocumentSearch() {
  cancelStandardDocumentSearch();
  if (!normalizeStandardDocumentSearchText(elements.standardDocSearchInput.value)) {
    void handleStandardDocumentSearchInput();
    return;
  }
  const request = standardDocumentSearchRequest;
  standardDocumentSearchQueued = true;
  Promise.resolve().then(() => {
    if (request !== standardDocumentSearchRequest) return;
    standardDocumentSearchQueued = false;
    void handleStandardDocumentSearchInput();
  });
}

async function loadStandardDocumentIndex(documentKey) {
  const config = STANDARD_DOCUMENTS[documentKey];
  if (!config || getStandardDocumentIndex(documentKey)) return;
  const indexUrl = config.indexUrl || STANDARD_DOCUMENT_SEARCH_INDEX_URL;
  unavailableStandardDocumentIndexes.delete(documentKey);
  if (!standardDocumentSearchLoads.has(indexUrl)) {
    const load = loadScript(indexUrl).finally(() => standardDocumentSearchLoads.delete(indexUrl));
    standardDocumentSearchLoads.set(indexUrl, load);
  }
  try {
    await standardDocumentSearchLoads.get(indexUrl);
    if (!getStandardDocumentIndex(documentKey)) {
      document.querySelector(`script[src="${indexUrl}"]`)?.remove();
      unavailableStandardDocumentIndexes.add(documentKey);
    }
  } catch {
    unavailableStandardDocumentIndexes.add(documentKey);
  }
}

async function handleStandardDocumentSearchInput() {
  const request = ++standardDocumentSearchRequest;
  const query = elements.standardDocSearchInput.value;
  const documentKey = activeStandardDocumentKey;
  const config = getActiveStandardDocument();
  if (config && normalizeStandardDocumentSearchText(query) && !getStandardDocumentIndex(documentKey)) {
    const loading = loadStandardDocumentIndex(documentKey);
    renderStandardDocumentSearchState();
    await loading;
    if (request !== standardDocumentSearchRequest || elements.standardDocViewer.hidden ||
        elements.standardDocSearch.hidden || activeStandardDocumentKey !== documentKey ||
        elements.standardDocSearchInput.value !== query) return;
  }
  if (normalizeStandardDocumentSearchText(query)) syncStandardDocumentPageFromScroll();
  standardDocumentSearchMatches = findStandardDocumentSearchMatches(documentKey, query);
  const nextMatch = standardDocumentSearchMatches.find(match => match.page >= activeStandardDocumentPage) ||
    standardDocumentSearchMatches[0];
  if (nextMatch) activeStandardDocumentPage = nextMatch.page;
  renderStandardDocumentSearchHighlights();
  renderStandardDocumentSearchState();
  if (nextMatch) scrollStandardDocumentSearchMatchIntoView(nextMatch.page);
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
    const itemEnds = new Uint32Array(items.length);
    let end = 0;
    items.forEach((item, itemIndex) => {
      const text = normalizeStandardDocumentSearchText(item.text);
      normalizedText.push(text);
      end += text.length;
      itemEnds[itemIndex] = end;
    });
    cached = { haystack: normalizedText.join(""), itemEnds };
    normalizedStandardDocumentPages.set(page, cached);
  }
  const { haystack, itemEnds } = cached;
  const boxes = [];
  let itemIndex = 0;
  let matchIndex = haystack.indexOf(normalizedQuery);

  while (matchIndex >= 0) {
    const matchEnd = matchIndex + normalizedQuery.length;
    // Non-overlapping matches arrive in reading order, including those spanning text runs.
    while (itemEnds[itemIndex] <= matchIndex) itemIndex++;
    for (let i = itemIndex; i < items.length; i++) {
      const start = i ? itemEnds[i - 1] : 0;
      if (start >= matchEnd) break;
      const end = itemEnds[i];
      if (end === start) continue;
      const item = items[i];
      const characterWidth = item.w / (end - start);
      const first = Math.max(start, matchIndex);
      const last = Math.min(end, matchEnd);
      boxes.push({
        x: item.x + characterWidth * (first - start),
        y: item.y,
        w: Math.max(characterWidth * (last - first), 0.3),
        h: item.h,
      });
    }

    matchIndex = haystack.indexOf(normalizedQuery, matchIndex + normalizedQuery.length);
  }

  return boxes;
}

function renderStandardDocumentSearchHighlights() {
  const byPage = new Map(standardDocumentSearchMatches.map(match => [match.page, match.boxes]));
  for (const layer of elements.standardDocPages.querySelectorAll(".standard-doc-highlight-layer")) {
    const boxes = byPage.get(Number(layer.closest("[data-standard-page]").dataset.standardPage));
    if (!boxes) {
      if (layer.firstChild) layer.replaceChildren();
      continue;
    }
    const fragment = document.createDocumentFragment();
    for (const box of boxes) {
      const highlight = document.createElement("span");
      highlight.className = "standard-doc-search-highlight";
      highlight.style.left = `${box.x}%`;
      highlight.style.top = `${box.y}%`;
      highlight.style.width = `${box.w}%`;
      highlight.style.height = `${box.h}%`;
      fragment.appendChild(highlight);
    }
    layer.replaceChildren(fragment);
  }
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
  const loading = standardDocumentSearchLoads.has(indexUrl);
  const unavailable = unavailableStandardDocumentIndexes.has(activeStandardDocumentKey);
  const pending = standardDocumentSearchQueued;
  const canNavigate = hasQuery && !pending && !loading && !unavailable && standardDocumentSearchMatches.length > 0;
  elements.standardDocSearchPrevious.disabled = !canNavigate;
  elements.standardDocSearchNext.disabled = !canNavigate;
  if (!hasQuery || pending) {
    elements.standardDocSearchCount.textContent = "";
  } else if (loading) {
    elements.standardDocSearchCount.textContent = "불러오는 중";
  } else if (unavailable) {
    elements.standardDocSearchCount.textContent = "검색 실패 · 다시 입력";
  } else if (!standardDocumentSearchMatches.length) {
    elements.standardDocSearchCount.textContent = "0쪽";
  } else if (currentMatchIndex >= 0) {
    elements.standardDocSearchCount.textContent = `${currentMatchIndex + 1}/${standardDocumentSearchMatches.length}쪽`;
  } else {
    elements.standardDocSearchCount.textContent = `${standardDocumentSearchMatches.length}쪽`;
  }

}

function normalizeStandardDocumentSearchText(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "");
}

function canUseCloud() {
  return Boolean(config.supabaseUrl && config.supabaseAnonKey && config.bucket);
}

async function setupCloudMode(enableWorkspace) {
  const linkedCode = state.shareCode;
  const startupBoardToken = boardLoadToken;
  let startupDetail;
  try {
    await ensureSupabaseClient();
    const prepared = hasStartupSummerCatalog && startupSummerClient(config, "seojung");
    if (prepared) startupDetail = workspaceSummerStart.detail;
    dbClient = prepared || window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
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
    settleWorkspaceHandoffSeason("seojung", false);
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
      const usedDraft = await loadCloudBoard({ preserveCurrentOnUnavailable: true, updateListSummary: false, startupDetail });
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
      setSyncStatus(message);
      enableWorkspace();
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

async function readSharedBoardQuery(query) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), SHARED_BOARD_READ_TIMEOUT_MS);
  try {
    return await query.abortSignal(controller.signal);
  } finally {
    window.clearTimeout(timer);
  }
}

async function takeStartupSummerDetail(early, code) {
  if (early?.code !== code || early.client !== dbClient || Date.now() - early.started >= SHARED_BOARD_READ_TIMEOUT_MS) return null;
  try {
    const reply = await early.result;
    if (!reply) return null;
    const identity = await dbClient.auth.getSession();
    const age = Date.now() - early.started;
    if (identity.error || age < 0 || age >= SHARED_BOARD_READ_TIMEOUT_MS ||
        (identity.data.session?.access_token || config.supabaseAnonKey) !== reply.token ||
        (reply.read.data && reply.read.data.share_code !== code)) return null;
    return reply.read;
  } catch { return null; }
}

async function loadCloudBoard(options = {}) {
  const requestedShareCode = state.shareCode;
  const initialVersion = state.updatedAt;
  const initialMutation = photoMutationSequence;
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

  let board = null;
  if (!(createIfMissing && options.freshShareCode)) {
    const early = options.startupDetail && await takeStartupSummerDetail(options.startupDetail, requestedShareCode);
    const result = early || await readSharedBoardQuery(dbClient.from("photo_boards").select("*, photo_entries(*)")
      .eq("share_code", requestedShareCode).maybeSingle());
    if (!isCurrentLoad()) return null;
    if (result.error) throw result.error;
    board = result.data;
  }

  if (!isCurrentLoad()) return null;
  if (options.realtime) {
    // Read legacy responses without nested entries before changing the editor.
    if (board && !board.photo_entries && !isDeletedBoardRecord(board) && isValidDateKey(board.pour_date)) {
      const entries = await readCloudEntryRows(board.id);
      if (!isCurrentLoad()) return null;
      if (entries.error) throw entries.error;
      board = { ...board, photo_entries: entries.data || [] };
    }
    if (shouldDeferRealtimeRefresh() || initialVersion !== state.updatedAt ||
        initialMutation !== photoMutationSequence || requestedEntrySequence !== entryLoadSequence) {
      scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: false });
      return null;
    }
  }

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
      .select("*, photo_entries(*)")
      .single();
    if (insertError && Object.prototype.hasOwnProperty.call(createPayload, "settings") && isMissingBackendFeature(insertError, "settings")) {
      boardSettingsColumnAvailable = false;
      delete createPayload.settings;
      ({ data: created, error: insertError } = await dbClient
        .from("photo_boards")
        .insert(createPayload)
        .select("*, photo_entries(*)")
        .single());
    }

    if (!isCurrentLoad()) return null;
    if (insertError) throw insertError;

    board = created;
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

function readCloudEntryRows(boardId) {
  return readSharedBoardQuery(dbClient.from("photo_entries").select("*")
    .eq("board_id", boardId).order("day_no", { ascending: true }));
}

async function loadCloudEntries(options = {}) {
  const requestedBoardId = state.boardId;
  const requestedSequence = ++entryLoadSequence;
  if (!requestedBoardId) {
    state.entries = {};
    return;
  }

  const { data, error } = await readCloudEntryRows(requestedBoardId);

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
    cloudEntryId: row?.id || null,
    cloudEntryUpdatedAt: row?.updated_at || null,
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
async function syncCurrentBoardIntoList({ meta } = {}) {
  if (!state.shareCode) return;

  const summary = updateCurrentBoardSummaryFromState(meta);
  if (summary) return summary;

  try {
    await loadBoardList();
  } catch (error) {
    console.warn("Board list refresh failed", error);
    pendingRealtimeRefresh = Boolean(dbClient);
  }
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
  settleWorkspaceHandoffSeason("seojung", true);
}

function updateCurrentBoardSummaryFromState(meta = state) {
  if (!state.shareCode) return;
  const current = boardList.find((board) => board.shareCode === state.shareCode);
  if (!current) return;
  if (dbClient && meta !== state && Date.parse(meta.updatedAt) < Date.parse(current.updatedAt)) {
    scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: true });
    return { board: current, orderChanged: false };
  }
  const pourDate = meta.pourDate || current.pourDate;
  const createdAt = state.createdAt || current.createdAt;
  const orderChanged = current.pourDate !== pourDate || current.createdAt !== createdAt;

  current.boardId = state.boardId || current.boardId;
  current.projectName = normalizeProjectName(meta.projectName || DEFAULT_PROJECT_NAME);
  current.pourPart = normalizePourPartValue(meta.pourPart);
  current.searchText = normalizeSearchText(current.pourPart);
  current.pourDate = pourDate;
  current.createdAt = createdAt;
  current.updatedAt = meta.updatedAt || current.updatedAt;
  current.entries = state.entries;
  current.settings = normalizeBoardSettings(state.settings);
  current.completedCount = countCompletedEntries(state.entries, PHOTO_TYPES.CURING, null, { pourDate });
  current.temperatureCount = countCompletedEntries(state.entries, PHOTO_TYPES.TEMPERATURE);
  current.photoCount = countPhotoEntries(state.entries);
  return { board: current, orderChanged };
}

function summerCatalogColumns(extended) {
  if (hasStartupSummerCatalog) return getCloudBoardListColumns(extended);
  return "id, share_code, project_name, pour_part, pour_date, created_at, updated_at, " +
    (extended ? "settings, deleted_at, " : "") + "photo_entries(day_no, photo_url, photo_path, memo)";
}

function readSummerCatalogPage(client, extended, offset) {
  if (hasStartupSummerCatalog) return readWorkspaceSummerPage(client, extended, offset);
  return readSharedBoardQuery(client.from("photo_boards").select(summerCatalogColumns(extended), { count: "exact" })
    .order("pour_date", { ascending: false }).order("created_at", { ascending: false })
    .order("id", { ascending: false }).range(offset, offset + summerCatalogPageSize - 1));
}

async function fetchCloudBoardListRows(includeExtendedColumns, client = dbClient) {
  const start = hasStartupSummerCatalog ? workspaceSummerStart : null;
  const first = start?.client === client && includeExtendedColumns && Date.now() - start.started < SHARED_BOARD_READ_TIMEOUT_MS ? start.first : null;
  if (start && start.client === client) workspaceSummerStart = null;
  const rows = [];
  let result = first ? await first : null;
  while (true) {
    if (!result) result = await readSummerCatalogPage(client, includeExtendedColumns, rows.length);
    if (result.error) return { data: null, error: result.error };
    const page = result.data || [];
    rows.push(...page);
    if (!page.length || (Number.isInteger(result.count)
      ? rows.length >= result.count
      : page.length < summerCatalogPageSize)) {
      return { data: rows, error: null };
    }
    result = null;
  }
}

function scheduleDeletedBoardCleanup(boards) {
  if (!dbClient || deletedBoardCleanupPromise || !boards?.length) return;
  const now = Date.now();
  const targets = [];
  for (const board of boards) {
    if (!board.id || now < (deletedBoardCleanupRetryAt.get(board.id) || 0)) continue;
    const shareCode = pendingDeletedBoardCode(board.id);
    if (shareCode && shareCode === board.share_code) targets.push({ boardId: board.id, shareCode });
  }
  if (!targets.length) return;

  deletedBoardCleanupPromise = (async () => {
    for (const target of targets) {
      try {
        const result = await finishDeletedBoardCleanup(target, true);
        if (result.cleanupPending || result.status === "unknown") {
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

function deletedBoardCleanupKey(id) {
  return "concrete-photo-board-ui:pending-board-cleanup:" +
    JSON.stringify([String(config.supabaseUrl || "").replace(/\/$/, ""), config.bucket, id]);
}

function pendingDeletedBoardCode(id) {
  const key = deletedBoardCleanupKey(id);
  if (pendingDeletedBoardCodes.has(key)) return pendingDeletedBoardCodes.get(key);
  try { return localStorage.getItem(key); } catch { return null; }
}

function setDeletedBoardCleanupPending(target, pending) {
  const key = deletedBoardCleanupKey(target.boardId);
  try {
    if (pending) localStorage.setItem(key, target.shareCode);
    else localStorage.removeItem(key);
    pendingDeletedBoardCodes.delete(key);
  } catch (error) {
    pendingDeletedBoardCodes.set(key, pending ? target.shareCode : null);
    console.warn("Could not persist this device's board cleanup", error);
  }
}

function loadLocalBoardList() {
  boardList = readLocalBoardList();
}

let previousLocalBoardRows = new Map();

function readLocalBoardList() {
  const hiddenBoardCodes = loadHiddenBoardCodes();
  const legacySettings = getLegacyBoardSettings();
  const legacyKey = JSON.stringify(legacySettings);
  const today = getSeoulTodayDateKey();
  const next = new Map();
  const boards = [];
  for (const key of Object.keys(localStorage).filter(isBrowserLocalBoardKey)) {
    const shareCode = key.slice(LOCAL_PREFIX.length);
    if (hiddenBoardCodes.has(shareCode)) continue;
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      const fallback = localStorage.getItem(BOARD_SETTINGS_FALLBACK_PREFIX + shareCode);
      let cached = previousLocalBoardRows.get(shareCode);
      if (!cached || cached.raw !== raw || cached.fallback !== fallback || cached.legacyKey !== legacyKey ||
          cached.settings !== cached.board.settings || cached.entries !== cached.board.entries) {
        const board = parseLocalBoardListItem(shareCode, raw, (fallback && loadBoardSettingsFallback(shareCode)) || legacySettings);
        if (!board) continue;
        cached = { board, raw, fallback, legacyKey, settings: board.settings, entries: board.entries,
          photoSources: getSummerBoardPhotoSources(board), today, weather: weatherDailyByDate, availability: photoAvailabilityRevision };
      } else if (cached.today !== today || cached.weather !== weatherDailyByDate ||
          (cached.availability !== photoAvailabilityRevision && cached.photoSources.some(src => photoAvailabilityChangedAt.get(src) > cached.availability))) {
        refreshBoardListSummaryCounts(cached.board);
        cached.today = today;
        cached.weather = weatherDailyByDate;
      }
      cached.availability = photoAvailabilityRevision;
      boards.push(cached.board);
      next.set(shareCode, cached);
    } catch { /* An unreadable board does not hide the other records. */ }
  }
  previousLocalBoardRows = next;
  return boards.sort(compareSummerBoardOrder);
}

function readLocalBoardListItem(shareCode, hiddenBoardCodes) {
  if (hiddenBoardCodes.has(shareCode)) return null;
  const raw = localStorage.getItem(LOCAL_PREFIX + shareCode);
  if (raw === null) return null;
  return parseLocalBoardListItem(shareCode, raw, loadBoardSettingsFallback(shareCode) || getLegacyBoardSettings());
}

function parseLocalBoardListItem(shareCode, raw, fallback) {
  try {
    const parsed = JSON.parse(raw);
    const projectName = normalizeProjectName(parsed.projectName || DEFAULT_PROJECT_NAME);
    if (!parsed.pourDate || isDeletedBoardRecord({ projectName })) return null;
    const entries = parsed.entries || {};
    const pourPart = normalizePourPartValue(parsed.pourPart);
    const settings = normalizeBoardSettings(parsed.settings, { fallback });
    return {
      shareCode, projectName, pourPart,
      searchText: normalizeSearchText(pourPart),
      pourDate: parsed.pourDate,
      createdAt: parsed.createdAt || parsed.updatedAt || "",
      updatedAt: parsed.updatedAt || "",
      entries,
      settings,
      completedCount: countCompletedEntries(entries, PHOTO_TYPES.CURING, null, { pourDate: parsed.pourDate }),
      temperatureCount: countCompletedEntries(entries, PHOTO_TYPES.TEMPERATURE),
      photoCount: countPhotoEntries(entries),
    };
  } catch {
    return null;
  }
}

function compareSummerBoardOrder(a, b) {
  const dateCompare = (b.pourDate || "").localeCompare(a.pourDate || "");
  if (dateCompare) return dateCompare;
  return (b.createdAt || "").localeCompare(a.createdAt || "");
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
  const dialog = prepareAppDialog(document.getElementById("pourDateCalendar"));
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
  window.addEventListener("resize", () => {
    if (!dialog.open) return;
    const focused = document.activeElement;
    if (focused !== dialog && dialog.contains(focused)) {
      focused.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open && document.activeElement === input) {
      input.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  });
  input.addEventListener("beforeinput", event => {
    if (event.inputType === "insertLineBreak" || event.inputType === "insertParagraph") event.preventDefault();
  });
  input.addEventListener("input", event => {
    if (event.isComposing) return;
    const date = input.value.replace(/\n/g, " ");
    if (date !== input.value) {
      const { selectionStart, selectionEnd } = input;
      input.value = date;
      input.setSelectionRange(selectionStart, selectionEnd);
    }
    if (commitDraftOnInput() && isValidDateKey(date)) void selectDate(date);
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
    if (Object.prototype.hasOwnProperty.call(dayOffsets, event.key)) {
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
        const affectsCurrent = Boolean(state.shareCode && (payload.new?.share_code === state.shareCode ||
          payload.old?.share_code === state.shareCode || (state.boardId && payload.old?.id === state.boardId)));
        if (document.hidden) {
          scheduleRealtimeRefresh({ refreshCurrentBoard: affectsCurrent, refreshList: true });
          return;
        }
        applyRealtimeBoardListChange(payload);
        if (affectsCurrent) {
          scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: false });
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "photo_entries" }, (payload) => {
        if (realtimeChannel !== channel) return;
        const owner = payload.new?.board_id || payload.old?.board_id;
        const affectsCurrent = Boolean(state.boardId && (!owner ||
          payload.new?.board_id === state.boardId || payload.old?.board_id === state.boardId));
        if (document.hidden || !owner) {
          scheduleRealtimeRefresh({ refreshCurrentBoard: affectsCurrent, refreshList: true });
          return;
        }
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

function resumeRealtimeSync(checkServer = false) {
  if (!dbClient) return;
  if (checkServer || realtimeNeedsReconcile) {
    scheduleRealtimeRefresh({ refreshCurrentBoard: true, refreshList: true });
  } else if (pendingRealtimeRefresh && !document.hidden && navigator.onLine) {
    scheduleRealtimeRefresh({ refreshCurrentBoard: pendingRealtimeCurrentBoardRefresh, refreshList: pendingRealtimeListRefresh });
  }
  if (!realtimeChannel && !document.hidden && navigator.onLine) void subscribeToChanges().catch(console.warn);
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

  if (Date.parse(row.updated_at) < Date.parse(existing.updatedAt)) {
    // Recheck the server without painting an older update over a confirmed row.
    scheduleRealtimeRefresh({ refreshCurrentBoard: false, refreshList: true });
    return;
  }

  const previousVisibleSignature = JSON.stringify([
    existing.shareCode,
    existing.projectName,
    existing.pourPart,
    existing.pourDate,
    existing.createdAt,
    existing.settings,
  ]);
  const previousPourDate = existing.pourDate;
  const previousCreatedAt = existing.createdAt;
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
    existing.createdAt,
    existing.settings,
  ]);
  if (previousVisibleSignature !== nextVisibleSignature) {
    const orderChanged = existing.pourDate !== previousPourDate || existing.createdAt !== previousCreatedAt;
    renderUpdatedSummerBoardList({ board: existing, orderChanged });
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
  boardList.sort(compareSummerBoardOrder);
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
  const winterName = document.getElementById("winterProjectName");
  const siteName = value.trim();
  if (input.title !== siteName) input.title = siteName;
  if (winterName.value !== input.value) winterName.value = input.value;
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

  if (!canAddPourPartLine(input)) {
    input.focus();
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
  metaSaveTimer = window.setTimeout(() => {
    metaSaveTimer = null;
    saveMeta({ allowConfirm: false }).catch(console.error);
  }, 300);
}

function saveMetaBeforeSuspension() {
  if (!isFilePickerOpen && state.shareCode && (metaSaveTimer !== null || isMetaInputDirty())) {
    flushMetaSave({ silent: true });
  }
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

  // A saved board keeps a part (사용자 지시 2026-12-14 ‘둘 다 막아’): clearing it is not saved; the last part comes back
  // once the input is left, as for the pour date.
  if (state.shareCode && !normalizePourPartValue(state.pourPart) && normalizePourPartValue(lastSyncedMeta.pourPart)) {
    if (!allowConfirm && document.activeElement === elements.pourPartInput) return;
    state.pourPart = lastSyncedMeta.pourPart;
    elements.pourPartInput.value = state.pourPart;
    if (!silent) showToast("타설부위는 비워둘 수 없어요.");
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
          const loaded = await loadCloudBoard({ syncInputs: true, applyDraft: false, updateListSummary: false });
          const summary = loaded !== null && isCurrentBoard(saveContext)
            ? updateCurrentBoardSummaryFromState(lastSyncedMeta) : null;
          renderMetaPreview();
          if (summary) renderUpdatedSummerBoardList(summary);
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
    publishSharedSummerBoardChange(saveContext.shareCode);
    clearMetaDraftIfMatches(saveContext.shareCode, saveContext);
    rebaseMetaDraftRevision(saveContext.shareCode, syncedAtStart.updatedAt, savedMeta.updatedAt);
    const cancelledSettingsCount = overwroteSaveConflict && boardSettingsColumnAvailable === true
      ? cancelPendingBoardSettingsContexts(saveContext.boardId)
      : 0;
    let summary;
    if (isCurrentBoard(saveContext)) {
      applySavedMetaResponse(saveContext, syncedAtStart, savedMeta, dirtyFields);
      state.updatedAt = savedMeta.updatedAt;
      lastSyncedMeta = savedMeta;
      if (overwroteSaveConflict && Object.prototype.hasOwnProperty.call(savedBoard, "settings")) {
        state.settings = getBoardSettingsForRecord(savedBoard, saveContext.shareCode);
        updateBoardListSettings(saveContext.shareCode, state.settings);
        appliedRemoteSettings = true;
      }
      // A newer edit can still be in the editor while this saved version is acknowledged.
      summary = await syncCurrentBoardIntoList({ meta: savedMeta });
    }
    if (appliedRemoteSettings) {
      if (summary?.orderChanged) sortBoardListInPlace();
      renderAll();
    } else {
      renderUpdatedSummerBoardList(summary);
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
    const summary = await syncCurrentBoardIntoList({ meta: lastSyncedMeta });
    renderUpdatedSummerBoardList(summary);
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

function preserveMetaBeforeBoardChange() {
  if (!state.shareCode) return true;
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

  const listSelection = await syncCurrentBoardIntoList();
  renderAll({ listSelection });
  return true;
}

async function persistEntry(day, photoType = activePhotoType, patch = null) {
  if (showCloudReadBlock()) return false;
  if (normalizePhotoType(photoType) !== PHOTO_TYPES.CURING || !isSupportedPhotoSlot(day)) return false;
  if (patch?.uploadContext) assertPhotoUploadContext(patch.uploadContext);
  const normalizedType = normalizePhotoType(photoType);
  const slotLabel = getPhotoSlotLabel(day, normalizedType);

  if (dbClient && state.boardId) {
    const shareCode = state.shareCode;
    const entry = getEntry(day);
    const atomicResult = await persistEntryAtomically(day, normalizedType, entry, patch);
    if (atomicResult.supported) {
      if (patch) {
        patch.usedAtomic = true;
        patch.replacedPhotoPath = atomicResult.oldPhotoPath || "";
        patch.keepNewPathOnFailure = atomicResult.cleanupSafe === false;
        patch.conflict = Boolean(atomicResult.conflict);
      }
      if (!atomicResult.saved) {
        showToast(
          atomicResult.conflict
            ? "대지나 사진의 최신 상태를 확인한 뒤 다시 시도해 주세요."
            : atomicResult.backendUpgradeRequired
            ? "서버 업데이트가 필요합니다. 관리자에게 데이터베이스 업데이트를 요청해 주세요."
            : `${slotLabel} 저장에 실패했습니다.`,
        );
      } else publishSharedSummerBoardChange(shareCode);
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

function captureSharedPhotoVersion(entry) {
  return {
    boardUpdatedAt: state.updatedAt || lastSyncedMeta.updatedAt || null,
    entryId: entry?.cloudEntryId || null,
    entryUpdatedAt: entry?.cloudEntryUpdatedAt || null,
  };
}

async function requestCheckedSharedPhotoMutation(args, expected, remaining = null) {
  const client = dbClient;
  if (checkedPhotoRpcUnavailableClient === client) return { unavailable: true };
  const name = "save_photo_entry_atomic_v2";
  try {
    const { data, error } = await client.rpc(name, {
      ...args,
      p_expected_entry_id: expected.entryId,
      p_expected_entry_updated_at: expected.entryUpdatedAt,
      p_expected_board_updated_at: expected.boardUpdatedAt,
      p_remaining_day_slots: remaining,
    });
    // Only the API's explicit missing-function response permits a legacy write.
    if (error?.code === "PGRST202" && `${error.message || ""} ${error.details || ""}`.includes(name)) {
      checkedPhotoRpcUnavailableClient = client;
      return { unavailable: true };
    }
    return { result: Array.isArray(data) ? data[0] : data, error };
  } catch (error) {
    return { error };
  }
}

async function readSharedPhotoMutationState(client, boardId, day, includeSettings = true) {
  const columns = includeSettings ? "id, settings, updated_at, photo_entries(*)" : "id, updated_at, photo_entries(*)";
  const { data: board, error } = await client.from("photo_boards")
    .select(columns)
    .eq("id", boardId)
    .eq("photo_entries.day_no", Number(day))
    .maybeSingle();
  if (error) throw error;
  if (board?.id !== boardId || !Array.isArray(board.photo_entries) || board.photo_entries.length > 1) {
    throw new Error("Shared photo slot readback identity could not be confirmed.");
  }
  const entry = board.photo_entries[0] || null;
  if (entry && !isCloudEntryForRequest(entry, boardId, day)) {
    throw new Error("Shared photo slot readback does not match the request.");
  }
  return { board, entry };
}

async function checkLegacySharedPhotoVersion(client, boardId, day, expected) {
  try {
    const { board, entry } = await readSharedPhotoMutationState(client, boardId, day, false);
    return (board.updated_at || null) === expected.boardUpdatedAt &&
      (entry?.id || null) === expected.entryId &&
      (entry?.updated_at || null) === expected.entryUpdatedAt;
  } catch (error) {
    console.warn("Shared photo preflight failed", error);
    return false;
  }
}

async function persistEntryAtomically(day, photoType, entry, patch = null) {
  if (!dbClient || !state.boardId) {
    return { supported: false, saved: false };
  }

  const client = dbClient;
  const requestedBoardId = state.boardId;
  const photo = patch?.photo || getTypedPhoto(entry, photoType);
  const rainHold = typeof patch?.rainHold === "boolean" ? patch.rainHold : isRainHoldEntry(entry);
  const args = {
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
  };
  const expected = patch?.expectedSharedVersion || captureSharedPhotoVersion(entry);
  const checked = await requestCheckedSharedPhotoMutation(args, expected);
  let { result, error } = checked;
  if (checked.unavailable) {
    if (atomicPhotoRpcAvailable === false) {
      return { supported: true, saved: false, backendUpgradeRequired: true, cleanupSafe: true };
    }
    const current = await checkLegacySharedPhotoVersion(client, requestedBoardId, day, expected);
    if (!current || dbClient !== client || state.boardId !== requestedBoardId) {
      scheduleRealtimeRefresh({ refreshCurrentBoard: true });
      return { supported: true, saved: false, conflict: true, cleanupSafe: true };
    }
    try {
      const response = await client.rpc("save_photo_entry_atomic", args);
      error = response.error;
      result = Array.isArray(response.data) ? response.data[0] : response.data;
    } catch (requestError) {
      error = requestError;
    }
    if (!error) atomicPhotoRpcAvailable = true;
  }

  if (!error && result?.status === "conflict") {
    scheduleRealtimeRefresh({ refreshCurrentBoard: true });
    return { supported: true, saved: false, conflict: true, cleanupSafe: true };
  }

  if (error) {
    if (checked.unavailable && isMissingBackendFeature(error, "save_photo_entry_atomic")) {
      atomicPhotoRpcAvailable = false;
      console.warn("Atomic photo save RPC is unavailable; cloud writes are paused until the server is updated.");
      return { supported: true, saved: false, backendUpgradeRequired: true, cleanupSafe: true };
    }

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

  const row = result?.entry;
  if (!isCloudEntryForRequest(row, requestedBoardId, day) ||
      (expected.entryId && row.id !== expected.entryId) || !cloudEntryMatchesPatch(row, photoType, patch)) {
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
    // An old row can still be visible while the original request is committing.
    return { confirmed, cleanupSafe: confirmed };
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
    requestPersistentStorage();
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
    const observedEntry = state.entries[day];
    const expectedSharedVersion = captureSharedPhotoVersion(observedEntry);
    showToast(`${slotLabel} ${typeConfig.label} 사진을 압축하는 중입니다.`);
    image = await preparePhotoEntry(normalizedType, day, file);
    assertPhotoUploadContext(image.uploadContext);
    const entry = getEntry(day);
    const patch = photoPatch = {
      uploadContext: image.uploadContext,
      expectedSharedVersion,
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

  // Several photos fill the empty days from the chosen one in order; a day with a photo or a rain hold stays as it is.
  const targetDays = days(normalizedType).filter((day) => day >= startDay && (!dbClient || day <= CLOUD_MAX_DAY_SLOT_COUNT) &&
    isEmptyPhotoDay(state.entries[day], normalizedType));
  if (!targetDays.length) {
    showToast("사진을 넣을 빈 일차가 없습니다.");
    return;
  }

  const placements = targetDays.slice(0, imageFiles.length).map((day, index) => ({
    day,
    file: imageFiles[index],
    expectedSharedVersion: captureSharedPhotoVersion(state.entries[day]),
  }));
  const overflowCount = imageFiles.length - placements.length;
  const overflowText = getOverflowPhotoText(overflowCount, normalizedType);
  const invalidCount = files.length - imageFiles.length;
  const invalidText = invalidCount > 0 ? ` 이미지가 아닌 파일 ${invalidCount}개는 제외했습니다.` : "";
  const uploadContext = { client: dbClient, boardId: state.boardId, shareCode: state.shareCode };

  let completed = 0;
  let failed = 0;
  const failedSlots = [];
  const startLabel = getPhotoSlotLabel(placements[0].day, normalizedType);
  beginPhotoMutation();
  try {
    assertPhotoUploadContext(uploadContext);
    showToast(`${startLabel}부터 ${typeConfig.label} 사진 ${placements.length}장을 등록하는 중입니다.`);
    for (const { day, file, expectedSharedVersion } of placements) {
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
          expectedSharedVersion,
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

    const listSelection = await syncCurrentBoardIntoList();
    renderAll({ listSelection });

    const failedText = failed > 0 ? ` ${failedSlots.join(", ")} 등록 실패. 뒤 사진의 일차는 변경하지 않았습니다.` : "";
    const doneText = completed > 0
      ? `${typeConfig.label} 사진 ${completed}장을 등록했습니다.`
      : `${typeConfig.label} 사진을 등록하지 못했습니다.`;
    if (overflowCount || invalidCount || failed) showToast(`${doneText}${overflowText}${invalidText}${failedText}`);
  } catch (error) {
    console.error(error);
    await loadBoardList();
    renderAll();
    showToast(`${completed}장 등록 후 중단됐습니다. 실패한 사진은 다시 시도해 주세요.`);
  } finally {
    await endPhotoMutation();
  }
}

function isEmptyPhotoDay(entry, photoType) {
  return !hasTypedPhotoAttachment(getTypedPhoto(entry, photoType)) && !isRainHoldEntry(entry);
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
  const blob = await resizePhotoToJpeg(file);
  const shared = Boolean(uploadContext.client && uploadContext.boardId);
  const photoUrl = shared ? "" : await blobToDataUrl(blob);
  assertPhotoUploadContext(uploadContext);
  const entry = getEntry(day);
  const previousPhoto = getTypedPhoto(entry, normalizedType);
  const oldPath = previousPhoto.photoPath;
  const uploadedAt = new Date().toISOString();
  let newPath = "";
  const nextPhoto = {
    photoUrl,
    photoPath: "",
    uploadedAt,
    verifiedAt: dbClient ? "" : uploadedAt,
    verifiedAtSource: dbClient ? "" : "device",
    capturedAt: "",
    capturedAtSource: "",
    sizeBytes: blob.size,
  };

  if (shared) {
    if (state.boardId !== uploadContext.boardId || state.shareCode !== uploadContext.shareCode) {
      throw new Error("Photo board changed while preparing the upload.");
    }
    const objectId = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const path = `${uploadContext.shareCode}/${normalizedType}/day-${day}-${objectId}.jpg`;
    let uploadError = null;
    try {
      ({ error: uploadError } = await uploadContext.client.storage
        .from(config.bucket)
        .upload(path, blob, {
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
    uploadContext,
    oldPath,
    newPath,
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
  const expectedSharedVersion = captureSharedPhotoVersion(entry);
  if (!hasTypedPhotoAttachment(previousPhoto)) return true;
  if (!skipConfirm) {
    const ok = window.confirm(`${slotLabel} ${typeConfig.label} 사진을 삭제할까요?`);
    if (!ok) return false;
  }

  endFilePickNow();
  beginPhotoMutation();

  try {
    const patch = {
      expectedSharedVersion,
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
      if (!patch.conflict) showToast(`${slotLabel} ${typeConfig.label} 사진 삭제 저장에 실패했습니다.`);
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
  if (!previousRainHold && hasTypedPhotoAttachment(getTypedPhoto(entry, PHOTO_TYPES.CURING))) {
    showToast("사진이 등록된 일차는 사진 삭제 후 우천대기로 변경해 주세요.");
    return;
  }

  beginPhotoMutation();
  try {
    const patch = { rainHold: !previousRainHold, expectedSharedVersion: captureSharedPhotoVersion(entry) };
    const saved = await saveEntry(day, PHOTO_TYPES.CURING, patch);
    if (!saved && !patch.conflict) {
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
  if (!force && document.hidden) {
    deferredRainRequest = { recheck: recheck || Boolean(deferredRainRequest?.recheck) };
    return;
  }
  deferredRainRequest = null;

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
  if (document.hidden) {
    deferredRainDisplay = true;
    return;
  }
  deferredRainDisplay = false;
  if (document.documentElement.dataset.season === "hanjung") {
    window.dispatchEvent(new Event("workspace-summer-weather-change"));
    return;
  }
  const audit = isAdminMode ? getRainAuditStats() : null;
  if (audit) renderWeatherAuditPanel(audit);
  if (!renderUpdatedSummerProgressRows(audit)) scheduleBoardListRender();
  if (activePhotoType === PHOTO_TYPES.CURING && (isAdminMode || hasRainHoldEntries(state.entries))) {
    updateSummerEditorWeather();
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

// Printed dates read "2026. 12. 08. (화)".
function formatPrintDate(dateKey) {
  if (!isValidDateKey(dateKey)) return String(dateKey || "");
  const [year, month, day] = dateKey.split("-");
  const weekday = "일월화수목금토"[new Date(`${dateKey}T00:00:00Z`).getUTCDay()];
  return `${year}. ${month}. ${day}. (${weekday})`;
}

// A tab marks the gap between a printed date and the time after it; it is drawn 1.5 spaces wide.
const PRINT_DATE_TIME_GAP = "\t";

function printCanvasTextWidth(ctx, text) {
  const parts = String(text || "").split(PRINT_DATE_TIME_GAP);
  const gap = ctx.measureText(" ").width * 1.5;
  return parts.reduce((sum, part) => sum + ctx.measureText(part).width, 0) + gap * (parts.length - 1);
}

function fillPrintCanvasText(ctx, text, x, y) {
  const parts = String(text || "").split(PRINT_DATE_TIME_GAP);
  if (parts.length === 1) return ctx.fillText(parts[0], x, y);
  const align = ctx.textAlign;
  const gap = ctx.measureText(" ").width * 1.5;
  if (align === "right" || align === "end") {
    // Right-aligned text keeps its right edge: draw from the last part backwards.
    let right = x;
    for (const part of parts.reverse()) {
      ctx.fillText(part, right, y);
      right -= ctx.measureText(part).width + gap;
    }
    return;
  }
  let left = align === "center" ? x - printCanvasTextWidth(ctx, text) / 2 : x;
  ctx.textAlign = "left";
  try {
    for (const part of parts) {
      ctx.fillText(part, left, y);
      left += ctx.measureText(part).width + gap;
    }
  } finally {
    ctx.textAlign = align;
  }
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
let persistentStorageRequested = false;

// Ask once per page life, after this device first keeps a board or photo, that the browser not evict it.
// Firefox shows a permission prompt for this request, so it is skipped there.
function requestPersistentStorage() {
  if (persistentStorageRequested) return;
  persistentStorageRequested = true;
  const storage = globalThis.navigator?.storage;
  if (location.protocol === "file:" || /\bFirefox\//.test(navigator.userAgent || "") ||
      typeof storage?.persist !== "function" || typeof storage.persisted !== "function") return;
  storage.persisted().then(persisted => persisted || storage.persist()).catch(() => {});
}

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

function renderWeatherAuditPanel(stats) {
  const panel = elements.weatherAuditPanel;
  if (!panel) return;
  if (!isAdminMode) {
    if (weatherAuditMarkup) panel.replaceChildren();
    weatherAuditMarkup = "";
    weatherAuditDetail = "";
    return;
  }

  stats ??= getRainAuditStats();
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
  return normalizeBoardSettings(board?.settings, {
    fallback: hasBoardSettingsFields(board?.settings) ? null : loadBoardSettingsFallback(shareCode) || getLegacyBoardSettings(),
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
          publishSharedSummerBoardChange(context.shareCode);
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
    hasTypedPhotoAttachment(getTypedPhoto(entry, PHOTO_TYPES.CURING)) ||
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

function matchesSharedDayRemoval(board, entry, boardId, day, remaining, expected) {
  const slots = board?.settings?.daySlots;
  if (board?.id !== boardId || !board.updated_at || board.updated_at === expected.boardUpdatedAt ||
      !Array.isArray(slots) || slots.length !== remaining.length ||
      !slots.every((slot, index) => slot === remaining[index])) return false;
  if (!expected.entryId) return entry === null;
  return isCloudEntryForRequest(entry, boardId, day) && entry.id === expected.entryId &&
    !hasDaySlotData(cloudRowToEntry(entry));
}

async function removeSharedDaySlot(board, day, remaining, expected) {
  const client = dbClient;
  const boardId = board.boardId;
  const args = {
    p_board_id: boardId,
    p_day_no: day,
    p_photo_type: PHOTO_TYPES.CURING,
    p_photo_url: null,
    p_photo_path: null,
    p_size_bytes: 0,
    p_captured_at: null,
    p_captured_at_source: null,
    p_rain_hold: false,
    p_mutate_photo: true,
  };
  const checked = await requestCheckedSharedPhotoMutation(args, expected, remaining);
  if (state !== board || dbClient !== client) return false;

  if (checked.unavailable) {
    // A legacy server can commit a slots-only change in one write.
    if (hasDaySlotData(board.entries[day])) {
      showToast("사진이나 우천 기록이 있는 일차를 한 번에 삭제하려면 공유 서버 업데이트가 필요합니다.");
      return false;
    }
    if (await checkLegacySharedPhotoVersion(client, boardId, day, expected) && state === board && dbClient === client) {
      return saveDaySlotList(remaining);
    }
    return reportSharedDayConflict();
  }

  const { result, error } = checked;
  if (!error && result?.status === "conflict") return reportSharedDayConflict();
  if (isExplicitWriteDenied(error)) {
    showToast("공유 일차를 삭제할 권한이 없습니다.");
    return false;
  }
  let savedBoard = result?.board;
  let savedEntry = result?.entry;
  const receiptConfirmed = !error && matchesSharedDayRemoval(savedBoard, savedEntry, boardId, day, remaining, expected);
  if (!receiptConfirmed) {
    try {
      ({ board: savedBoard, entry: savedEntry } = await readSharedPhotoMutationState(client, boardId, day));
    } catch (readError) {
      console.warn("Shared day removal readback failed", readError);
      savedBoard = null;
    }
    if (!matchesSharedDayRemoval(savedBoard, savedEntry, boardId, day, remaining, expected)) {
      scheduleRealtimeRefresh({ refreshCurrentBoard: true });
      showToast("공유 일차 삭제를 확인하지 못했습니다. 최신 기록을 확인해 주세요.");
      return false;
    }
  }

  publishSharedSummerBoardChange(board.shareCode);
  if (state !== board || dbClient !== client) return false;
  const nextSettings = normalizeBoardSettings(savedBoard.settings);
  clearBoardSettingsFallback(board.shareCode);
  rebaseMetaDraftRevision(board.shareCode, expected.boardUpdatedAt, savedBoard.updated_at);
  updateBoardListSettings(board.shareCode, nextSettings);
  const listBoard = boardList.find((item) => item.shareCode === board.shareCode);
  if (listBoard) listBoard.updatedAt = savedBoard.updated_at;
  board.settings = nextSettings;
  board.updatedAt = savedBoard.updated_at;
  lastSyncedMeta = { ...lastSyncedMeta, updatedAt: savedBoard.updated_at };
  if (savedEntry) board.entries[day] = cloudRowToEntry(savedEntry);
  else delete board.entries[day];
  printImageCache = { signature: "", images: [] };
  await syncCurrentBoardIntoList();
  renderAll();
  if (receiptConfirmed && dbClient === client) await cleanupOldPhotoPath(result.old_photo_path || "", "");
  return true;
}

function reportSharedDayConflict() {
  scheduleRealtimeRefresh({ refreshCurrentBoard: true });
  showToast("공유 대지나 사진의 최신 상태가 달라졌습니다. 확인 후 삭제를 다시 시도해 주세요.");
  return false;
}

async function removeDaySlot(day) {
  const dayNo = Number(day);
  const board = state;
  const slots = getDaySlotList();
  if (!isAdminMode || !board.shareCode || !slots.includes(dayNo) || activePhotoMutationCount > 0 || boardSettingsSaveCount > 0) return;
  if (dbClient && showCloudReadBlock()) return;
  if (slots.length <= 1) {
    showToast("최소 1개의 일차는 남겨야 합니다.");
    return;
  }

  const entry = state.entries[dayNo];
  const expected = captureSharedPhotoVersion(entry);
  const photoCount = hasTypedPhotoAttachment(getTypedPhoto(entry, PHOTO_TYPES.CURING)) ? 1 : 0;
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

  const keptDays = slots.filter(value => value !== dayNo);
  const remaining = cleanBoardSlotList(getStoredDaySlotList().filter(value => value !== dayNo),
    keptDays.slice(0, 1), MAX_DAY_SLOT_COUNT);
  const local = !dbClient;
  const layout = elements.mainLayout;
  const wasInert = layout.inert;
  beginPhotoMutation();
  if (local) layout.inert = true;
  try {
    if (local) {
      const settings = normalizeBoardSettings({ ...board.settings, daySlots: remaining });
      const entries = { ...board.entries };
      if (entry) {
        const updated = { ...entry, photos: { ...entry.photos } };
        if (photoCount) clearTypedPhoto(updated, PHOTO_TYPES.CURING);
        if (hadRainHold) updated.rainHold = false;
        entries[dayNo] = updated;
      }
      if (!await saveLocalBoard({ entries, settings })) return;
      board.entries = entries;
      board.settings = settings;
      if (state === board) {
        printImageCache = { signature: "", images: [] };
        await syncCurrentBoardIntoList();
        renderAll();
      }
    } else if (!await removeSharedDaySlot(board, dayNo, remaining, expected)) return;
    showToast(`${label}을(를) 삭제했습니다.`);
  } finally {
    if (local) layout.inert = wasInert;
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
    // Explicit empty fields are written when a photo is removed or replaced.
    entry.verifiedAt ??= memoCuringPhoto.verifiedAt;
    entry.capturedAt ??= memoCuringPhoto.capturedAt;
    entry.capturedAtSource ??= memoCuringPhoto.capturedAtSource;
    entry.verifiedAtSource ??= memoCuringPhoto.verifiedAtSource;
    entry.sizeBytes ??= memoCuringPhoto.sizeBytes;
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
    for (const key of ["photo_url", "photo_path", "uploaded_at", "verified_at", "verified_at_source",
      "captured_at", "captured_at_source", "size_bytes"]) delete entry[key];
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

function hasTypedPhotoAttachment(photo) {
  return Boolean(photo.photoUrl || photo.photoPath);
}

function isTypedPhotoUnavailable(photo) {
  return photo.photoUrl ? photoAvailability.get(photo.photoUrl) === false : Boolean(photo.photoPath);
}

function isCompletedEntry(entry, photoType = PHOTO_TYPES.CURING, context = {}) {
  const normalizedType = normalizePhotoType(photoType);
  const photo = getTypedPhoto(entry, normalizedType);
  if (isTypedPhotoUnavailable(photo)) return false;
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
  if (isTypedPhotoUnavailable(photo)) {
    return { complete: false, statusText: PHOTO_UNAVAILABLE_TEXT };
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
  const previous = photoAvailability.get(src);
  if (!src || previous === available) return false;
  photoAvailability.set(src, Boolean(available));
  if ((previous === false) !== (available === false)) photoAvailabilityChangedAt.set(src, ++photoAvailabilityRevision);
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
  const view = getCurrentSummerBoardListView();
  if (!view || !hasCurrentSummerBoardListWeather(view) || view.winterStatus !== otherSeasonListStatus) {
    scheduleBoardListRender();
    return;
  }
  for (const board of view.visible) {
    const row = renderedWorkspaceRows.get(`seojung:${board.shareCode}`);
    if (!row?.photoSources || row.photoSources.some(src => photoAvailabilityChangedAt.get(src) > view.photoAvailabilityRevision)) {
      renderBoardListItem(board);
    }
  }
  view.photoAvailabilityRevision = photoAvailabilityRevision;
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

function renderAll({ refreshList = true, listSelection } = {}) {
  renderNewBoardButton();
  renderWeatherAuditPanel();
  if (listSelection) renderUpdatedSummerBoardList(listSelection);
  else if (refreshList) renderBoardList();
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
    endFilePickNow();
    flushPendingRealtimeRefresh();
  }, 120000);
}

function endFilePickSoon() {
  window.clearTimeout(filePickerClearTimer);
  filePickerClearTimer = window.setTimeout(() => {
    endFilePickNow();
    flushPendingRealtimeRefresh();
  }, 800);
}

function endFilePickNow() {
  window.clearTimeout(filePickerClearTimer);
  isFilePickerOpen = false;
  if (pendingSummerDayGridWeather) queueMicrotask(() => {
    if (pendingSummerDayGridWeather && !isFilePickerOpen) updateSummerDayGridWeather(getSummerEditorWeatherView());
  });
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
    document.hidden || globalThis.navigator?.onLine === false || Boolean(getCurrentCloudReadBlockReason()) ||
    isFilePickerOpen ||
    activePhotoMutationCount > 0 ||
    isMetaSaveInProgress ||
    boardSettingsSaveCount > 0 ||
    (Boolean(state.shareCode) && isMetaInputDirty())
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
      await loadCloudBoard({ syncInputs: true, realtime: true });
    }
    if (shouldDeferRealtimeRefresh()) {
      if (refreshList) scheduleRealtimeRefresh({ refreshCurrentBoard: false, refreshList: true });
      return;
    }
    if (refreshList) {
      await loadBoardList();
    }
    if (document.hidden) {
      scheduleRealtimeRefresh({ refreshCurrentBoard: false, refreshList: true });
      return;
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
  const photoDates = [];
  const rainHoldDates = [];
  for (const { entry, dayNo } of getEntryItems(entries)) {
    if (!visibleDaySet.has(dayNo)) continue;
    const date = getDateKeyForPourDay(board?.pourDate, dayNo);
    if (!date) continue;
    const photo = getTypedPhoto(entry, PHOTO_TYPES.CURING);
    if (isTypedPhotoUnavailable(photo)) continue;
    if (photo.photoUrl) {
      photoDates.push(date);
    } else if (isBoardRainHoldEntry(entry)) {
      rainHoldDates.push(date);
    }
  }
  return { total: Math.max(daySlots.length, 1), photoDates, rainHoldDates };
}

function isSummerRainCheckInProgress() {
  return weatherLoadState === "idle" || weatherLoadState === "loading";
}

function resolveBoardCuringProgress({ total, photoDates = [], photoCompleted = 0, rainHoldDates }) {
  const today = getSeoulTodayDateKey();
  let completed = photoCompleted;
  for (const date of photoDates) if (date <= today) completed += 1;
  let uncertain = false;
  for (const date of rainHoldDates) {
    const status = getDailyRainAuditStatus(date, today);
    if (status === "confirmed") completed += 1;
    else if (status === "pending" || status === "no-data") uncertain = true;
  }
  const weatherPending = uncertain ? (isSummerRainCheckInProgress() ? "우천 확인 중" : "우천 미확인") : "";
  return { completed, total, complete: completed >= total, weatherPending };
}

function renderBoardList() {
  cancelScheduledBoardListRender();
  const inventory = boardListUnavailable ? [] : boardList;
  const includeCurrent = !workspaceFolder.season || workspaceFolder.season === "seojung";
  const visible = includeCurrent && !boardListUnavailable ? getVisibleBoardList() : [];
  renderWorkspaceFolders(inventory);
  const today = getSeoulTodayDateKey();
  const weatherChecking = isSummerRainCheckInProgress();
  const rows = visible.map(board => getCurrentSummerListRow(board, today, weatherChecking));
  renderWorkspaceBoardRows(rows, "seojung", boardSearchQuery, {
    inventory,
    emptyText: getEmptyBoardListText(),
    activeBoard: inventory.find(board => board.shareCode === state.shareCode),
    currentUnavailable: boardListUnavailable,
    currentLoading: initialCloudListLoading,
    showOther: !weatherMismatchFilterActive,
  });
  renderedSummerBoardList = {
    inventory: boardList,
    visible,
    viewKey: getSummerBoardListViewKey(),
    weather: weatherDailyByDate,
    weatherChecking: isSummerRainCheckInProgress(),
    photoAvailabilityRevision,
    winterStatus: otherSeasonListStatus,
    winterLinkBase: getWorkspaceBoardUrl("hanjung").href,
  };
}

const summerListRowSources = new WeakMap();

function getCurrentSummerListRow(board, today, weatherChecking) {
  const row = renderedWorkspaceRows.get(`seojung:${board.shareCode}`);
  const cached = summerListRowSources.get(board);
  // The open editor can change a photo in place before it finishes saving.
  if (board.shareCode !== state.shareCode && cached && cached.row === row &&
      cached.entries === board.entries && cached.settings === board.settings && cached.date === board.pourDate &&
      cached.part === board.pourPart && cached.project === board.projectName &&
      cached.today === today && cached.admin === isAdminMode && cached.weather === weatherDailyByDate &&
      cached.weatherChecking === weatherChecking &&
      (cached.availability === photoAvailabilityRevision || !row.photoSources.some(src => photoAvailabilityChangedAt.get(src) > cached.availability))) {
    cached.availability = photoAvailabilityRevision;
    return row;
  }
  const updated = getSummerBoardListRow(board);
  if (board.shareCode !== state.shareCode) summerListRowSources.set(board, {
    row: updated, entries: board.entries, settings: board.settings, date: board.pourDate, part: board.pourPart,
    project: board.projectName, today, admin: isAdminMode, weather: weatherDailyByDate,
    weatherChecking, availability: photoAvailabilityRevision,
  });
  return updated;
}

function getSummerBoardListViewKey(today = getSeoulTodayDateKey()) {
  return JSON.stringify([workspaceFolder.year, workspaceFolder.season, boardSearchQuery, isAdminMode,
    weatherMismatchFilterActive, today]);
}

function getCurrentSummerBoardListView(today) {
  const view = renderedSummerBoardList;
  if (boardListUnavailable || initialCloudListLoading || boardListRenderFrame || pendingWorkspaceListView !== null ||
      view?.inventory !== boardList || view.viewKey !== getSummerBoardListViewKey(today)) return null;
  return view;
}

function hasCurrentSummerBoardListWeather(view) {
  return view.weather === weatherDailyByDate && view.weatherChecking === isSummerRainCheckInProgress();
}

function hasCuringRecordOnDateChange(board, start, end) {
  return board.photoDates?.some(date => date > start && date <= end) ||
    board.rainHoldDates?.some(date => date >= start && date <= end);
}

function renderUpdatedSummerProgressRows(audit, previousDate) {
  const today = getSeoulTodayDateKey();
  const todayView = getCurrentSummerBoardListView(today);
  // On January 1 the year folders also need to be updated.
  const view = todayView || (previousDate?.slice(0, 4) === today.slice(0, 4) && getCurrentSummerBoardListView(previousDate));
  if (!view || view.winterStatus !== otherSeasonListStatus || view.winterLinkBase !== getWorkspaceBoardUrl("hanjung").href) return false;
  const dateChanged = !todayView;
  // An upload or print-image load can change a row before its normal render.
  if (dateChanged && (activePhotoMutationCount || boardSettingsSaveCount || view.photoAvailabilityRevision !== photoAvailabilityRevision)) {
    return false;
  }
  const weatherChanged = !hasCurrentSummerBoardListWeather(view);
  if (!dateChanged && !weatherChanged) return true;

  if (workspaceFolder.season !== "hanjung") {
    const [start, end] = previousDate < today ? [previousDate, today] : [today, previousDate];
    const rainyBoards = new Set();
    const mismatches = new Map();
    for (const { board, date, status } of audit?.records || []) {
      if (date && date <= today) rainyBoards.add(board);
      if (status === "mismatch") mismatches.set(board, (mismatches.get(board) || 0) + 1);
    }
    const filtered = weatherMismatchFilterActive ? new Set(getVisibleBoardList(boardList, mismatches)) : null;
    const changes = [];
    for (const board of boardList) {
      const row = renderedWorkspaceRows.get(`seojung:${board.shareCode}`);
      const attached = row?.element?.parentElement === elements.boardList;
      // Reorder and rebuild the list if a board enters or leaves the active filter.
      if (filtered && filtered.has(board) !== attached) return false;
      if (!attached) continue;
      const needsRainCheck = weatherChanged && (audit ? rainyBoards.has(board) : hasRainHoldEntries(board.entries));
      const mismatch = mismatches.get(board) || 0;
      if (!needsRainCheck && row.weatherMismatch === mismatch &&
          !(dateChanged && hasCuringRecordOnDateChange(row.curingRecords, start, end))) continue;
      const records = needsRainCheck ? getBoardCuringRecords(board) : row.curingRecords;
      row.curingRecords = records;
      const progress = resolveBoardCuringProgress(records);
      if (workspaceBoardCuringDisplayChanged(row, progress, isAdminMode) || row.weatherMismatch !== mismatch) {
        changes.push({ board, row, progress, mismatch, records });
      }
    }
    if (changes.length) {
      const activeBoard = boardList.find(board => board.shareCode === state.shareCode);
      for (const { board, row, progress, mismatch, records } of changes) {
        const updated = getSummerBoardListRow(board, { curingRecords: records, progress, weatherMismatch: mismatch });
        replaceWorkspaceBoardRow(row.element, updated, "seojung", activeBoard);
      }
    }
  }
  if (dateChanged) view.viewKey = getSummerBoardListViewKey(today);
  view.weather = weatherDailyByDate;
  view.weatherChecking = isSummerRainCheckInProgress();
  return true;
}

function renderUpdatedSummerBoardList({ board, orderChanged } = {}) {
  if (!board || !boardList.includes(board)) {
    renderBoardList();
    return;
  }
  const row = renderedWorkspaceRows.get(`seojung:${board.shareCode}`);
  if (orderChanged) sortBoardListInPlace();
  const view = getCurrentSummerBoardListView();
  if (orderChanged || !view || !hasCurrentSummerBoardListWeather(view) ||
      row?.element?.parentElement !== elements.boardList || row.pourDate !== board.pourDate) {
    renderBoardList();
    return;
  }
  renderBoardListItem(board);
  if (board.shareCode === state.shareCode) renderWorkspaceBoardSelection("seojung", board);
}

function renderUpdatedInactiveWinterRows(changes) {
  const view = getCurrentSummerBoardListView();
  const url = getWorkspaceBoardUrl("hanjung");
  if (!view || !hasCurrentSummerBoardListWeather(view) || view.winterLinkBase !== url.href ||
      view.winterStatus !== "ready" || otherSeasonListStatus !== "ready") return false;

  const includeWinter = !weatherMismatchFilterActive && (!workspaceFolder.season || workspaceFolder.season === "hanjung");
  const activeBoard = boardList.find(board => board.shareCode === state.shareCode);
  return replaceChangedOppositeBoardRows(changes, "seojung", boardSearchQuery, { url, activeBoard, includeOther: includeWinter });
}

function getSummerBoardListRow(board, { curingRecords = getBoardCuringRecords(board), progress = resolveBoardCuringProgress(curingRecords),
  weatherMismatch = isAdminMode ? getRainAuditStats([board]).mismatch : 0 } = {}) {
  const boardTemperatureSlots = getTemperatureSlotList(board.entries || {}, board.settings);
  const visibleTemperatureSet = new Set(boardTemperatureSlots);
  const temperatureCount = countCompletedEntries(board.entries || {}, PHOTO_TYPES.TEMPERATURE, visibleTemperatureSet);
  const badges = [];
  if (temperatureCount) badges.push(["temperature", `${temperatureCount}장 측정`]);
  if (weatherMismatch) badges.push(["weather-mismatch", `우천 ${weatherMismatch}건 확인`]);
  const row = renderWorkspaceBoardRow({
    id: board.shareCode, season: "seojung", pourDate: board.pourDate,
    title: getPourPartInlineText(board.pourPart), details: "", // 목록 안내에 현장명은 쓰지 않음(사용자 지시 2026-12-14)
    ...progress, badges, canDelete: isAdminMode, weatherMismatch,
    showWeatherStatus: isAdminMode,
  });
  row.curingRecords = curingRecords;
  // The same URL can be used by several boards or by both photo types.
  row.photoSources = getSummerBoardPhotoSources(board);
  summerListRowSources.delete(board);
  return row;
}

function getSummerBoardPhotoSources(board) {
  return getEntryItems(board.entries).flatMap(({ entry }) =>
    [getTypedPhoto(entry, PHOTO_TYPES.CURING).photoUrl, getTypedPhoto(entry, PHOTO_TYPES.TEMPERATURE).photoUrl].filter(Boolean));
}

function renderBoardListItem(board) {
  if (!board?.shareCode) return;
  const visible = (!workspaceFolder.season || workspaceFolder.season === "seojung") &&
    getVisibleBoardList([board]).length > 0;
  const cached = renderedWorkspaceRows.get(`seojung:${board.shareCode}`)?.element;
  const container = cached?.parentElement === elements.boardList ? cached : null;
  if (!visible) {
    if (container) renderBoardList();
    return;
  }
  if (!container) {
    renderBoardList();
    return;
  }
  replaceWorkspaceBoardRow(container, getSummerBoardListRow(board), "seojung", board);
}

async function loadOtherSeasonBoardSummaries(season) {
  if (season === "seojung") return readInactiveWinterBoardSummaries();
  if (season !== "hanjung") throw new Error("Invalid curing season.");

  if (!canUseCloud()) {
    const boards = readLocalBoardList().map(summarizeLocalSummerBoard);
    return { boards, bytes: boards.reduce((sum, board) => sum + board.deviceBytes, 0), localOnly: true };
  }
  const client = hasStartupSummerCatalog
    ? startupSummerClient(config, "hanjung") || publicSummerCatalogClient(config)
    : await createInactiveSummerBoardClient();
  const boards = await readInactiveSharedSummerRows(client);
  return { boards, bytes: boards.reduce((sum, board) => sum + board.estimatedBytes, 0), sharedSummer: true };
}

async function createInactiveSummerBoardClient() {
  await ensureSupabaseClient();
  return window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function readInactiveSharedSummerRows(client, shareCode) {
  const fetchRows = extended => shareCode ? readSharedBoardQuery(client.from("photo_boards")
    .select(summerCatalogColumns(extended)).eq("share_code", shareCode).maybeSingle())
    : fetchCloudBoardListRows(extended, client);
  let { data, error } = await fetchRows(true);
  if (error && (isMissingBackendFeature(error, "settings") || isMissingBackendFeature(error, "deleted_at"))) {
    ({ data, error } = await fetchRows(false));
  }
  if (error) throw error;
  const hiddenCodes = loadHiddenBoardCodes();
  const records = shareCode ? (data ? [data] : []) : (data || []);
  return records
    .filter((board) => board.share_code && board.pour_date && !hiddenCodes.has(board.share_code) && !isDeletedBoardRecord(board))
    .map(board => {
      const entries = cloudRowsToEntries(board.photo_entries || []);
      const row = summarizeSummerBoard({
        shareCode: board.share_code,
        pourDate: board.pour_date,
        pourPart: normalizePourPartValue(board.pour_part),
        projectName: normalizeProjectName(board.project_name || DEFAULT_PROJECT_NAME),
        entries,
        settings: getBoardSettingsForRecord(board, board.share_code, { trackAvailability: false }),
      });
      return { ...row, boardId: board.id, createdAt: board.created_at, estimatedBytes: countPhotoEntries(entries) * ESTIMATED_PHOTO_BYTES };
    });
}

async function readChangedInactiveSharedSummerBoards(inventory, ids) {
  const rows = new Map(inventory.boards.map(row => [row.id, row]));
  if ([...ids].some(id => !rows.has(id))) return null;
  const client = await createInactiveSummerBoardClient();
  const changes = [];
  let bytes = inventory.bytes;
  for (const id of ids) {
    const [row] = await readInactiveSharedSummerRows(client, id);
    const previous = rows.get(id);
    // Changes to membership or ordering require the current server-ordered list.
    if (row?.id !== id || row.boardId !== previous.boardId || row.pourDate !== previous.pourDate ||
        row.createdAt !== previous.createdAt) return null;
    bytes += row.estimatedBytes - previous.estimatedBytes;
    rows.set(id, row);
    changes.push({ previous, row });
  }
  return { result: { ...inventory, boards: Array.from(rows.values()), bytes }, changes };
}

function summarizeSummerBoard(board) {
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
}

function summarizeLocalSummerBoard(board) {
  return { ...summarizeSummerBoard(board), createdAt: board.createdAt, deviceBytes: board.photoCount * ESTIMATED_PHOTO_BYTES };
}

function readChangedInactiveSummerBoards(inventory, ids) {
  const hiddenCodes = loadHiddenBoardCodes();
  const rows = new Map(inventory.boards.map(row => [row.id, row]));
  const changes = [];
  let bytes = inventory.bytes;
  for (const id of ids) {
    const previous = rows.get(id);
    bytes -= previous?.deviceBytes || 0;
    const board = readLocalBoardListItem(id, hiddenCodes);
    if (board) {
      const row = summarizeLocalSummerBoard(board);
      rows.set(id, row);
      bytes += row.deviceBytes;
      changes.push({ previous, row });
    } else rows.delete(id);
  }
  let storageOrder;
  const boards = Array.from(rows.values()).sort((a, b) => {
    const order = compareSummerBoardOrder(a, b);
    if (order) return order;
    // Match the stable browser-key order used by a full read for exact ties.
    storageOrder ??= new Map(Object.keys(localStorage).map((key, index) => [key, index]));
    return (storageOrder.get(LOCAL_PREFIX + a.id) ?? storageOrder.size) - (storageOrder.get(LOCAL_PREFIX + b.id) ?? storageOrder.size);
  });
  const result = { ...inventory, boards, bytes };
  const sameOrder = boards.length === inventory.boards.length && boards.every((board, index) => board.id === inventory.boards[index].id);
  return sameOrder ? { result, changes } : { result };
}

function getWinterSharedRoom() {
  const config = window.HANJUNG_CONFIG;
  const key = config?.publicRoomKey;
  if (!config?.supabaseUrl || !config.supabasePublishableKey || !/^[a-f0-9]{64}$/.test(key || "")) return null;
  return { key, scope: "room:" + key };
}

async function winterRoomRpc(room, operation, parameters = {}) {
  const config = window.HANJUNG_CONFIG;
  if (!room || !config?.supabaseUrl || !config.supabasePublishableKey) throw new Error("현장 공유 주소를 확인하세요.");
  let response;
  try {
    // No cache: "no-store" here. A POST is never answered from the HTTP cache anyway, and no-store also makes Chrome drop
    // the server's one-hour CORS permission, so every call sent an OPTIONS first (2026-12-18: 6 calls, 6 OPTIONS → 1).
    response = await fetch(config.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/hanjung_room_" + operation, {
      method: "POST", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
      headers: { apikey: config.supabasePublishableKey, "Content-Type": "application/json" },
      body: JSON.stringify({ ...parameters, p_key: room.key }), signal: requestTimeoutSignal(15_000),
    });
  } catch (error) {
    // A dropped connection or the 15-second limit. The browser's own words ("Failed to fetch", "Load failed",
    // "signal timed out") would otherwise reach the board screen as they are; the change stays on this device.
    throw Object.assign(new Error("현장 공유 서버에 연결하지 못했습니다."), { cause: error });
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw winterRoomResponseError(response.status, body?.code);
  }
  try {
    return await response.json();
  } catch (error) {
    // A body cut off on the way, or a site Wi-Fi sign-in page answering with its own HTML: the browser's JSON words
    // ("Unexpected token '<'") stay off the board screen, as for a dropped connection; the change stays on this device.
    throw Object.assign(new Error("현장 공유 서버에 연결하지 못했습니다."), { cause: error });
  }
}

function winterRoomResponseError(status, code) {
  const conflict = status === 409 || ["40001", "PT409"].includes(code);
  const denied = status === 401 || status === 403;
  const full = status === 507 || code === "PT507";
  const message = full ? "현장 공유 저장 공간이 부족합니다. 이 기기의 변경본을 보관했습니다."
    : conflict ? "다른 기기에서 공유본을 변경했습니다. 이 기기의 변경본을 보관했습니다."
    : denied ? "이 기기의 현장 공유 주소를 확인하세요." : "현장 공유 서버에 연결하지 못했습니다. (" + status + ")";
  const terminal = full || conflict || (status >= 400 && status < 500 && ![408, 429].includes(status));
  return Object.assign(new Error(message), { status, code, terminal, name: terminal ? "CloudBoardConflict" : "Error" });
}

function getInactiveWinterBoardAccess() {
  return getWinterSharedRoom();
}

async function readWinterRoomSummaryPage(room, parameters) {
  try {
    const start = window.workspaceStartupWinterPage;
    if (start && !parameters.p_after) {
      delete window.workspaceStartupWinterPage;
      const config = window.HANJUNG_CONFIG;
      if (room?.key === start.key && start.key === config?.publicRoomKey &&
          start.url === config.supabaseUrl?.replace(/\/$/, "") && start.publishableKey === config.supabasePublishableKey &&
          start.limit === parameters.p_limit && Date.now() - start.started < 15000) {
        const { rows, error } = await start.result;
        if (error) throw error.status ? winterRoomResponseError(error.status, error.code) : error;
        if (!Array.isArray(rows) || rows.length > start.limit) throw new Error("한중 목록을 읽지 못했습니다.");
        return rows;
      }
    }
    return await winterRoomRpc(room, "summaries_with_progress", parameters);
  } catch (error) {
    if (error.status !== 404 || error.code !== "PGRST202") throw error;
    return winterRoomRpc(room, "summaries", parameters);
  }
}

function readWinterSummaryCounts({ completed_count: completed, total_count: total }) {
  if (Number.isSafeInteger(total) && total >= HANJUNG_DEFAULT_DAY_COUNT &&
      Number.isSafeInteger(completed) && completed >= 0 && completed <= total) return { completed, total };
  return { completed: null, total: null };
}

async function readInactiveWinterBoardSummaries(sharedRows) {
  const access = getInactiveWinterBoardAccess();
  const [cached, shared] = await Promise.allSettled([
    readCachedInactiveWinterBoardSummaries(access?.scope || ""),
    sharedRows || (access ? readSharedInactiveWinterBoardSummaries(access) : Promise.resolve([])),
  ]);
  const currentAccess = getInactiveWinterBoardAccess();
  const sameAccess = access?.key === currentAccess?.key && access?.scope === currentAccess?.scope;
  const sharedAvailable = Boolean(access && sameAccess && shared.status === "fulfilled");
  const credentialsDenied = shared.status === "rejected" && [401, 403].includes(shared.reason?.status);
  if (cached.status === "rejected" && !sharedAvailable) throw cached.reason;

  const rows = new Map();
  if (sharedAvailable) {
    for (const row of shared.value) rows.set(row.id, row);
  }
  if (cached.status === "fulfilled") {
    for (const { cloudScoped, cloudRevision, pendingEdit, ...row } of cached.value.boards) {
      if (cloudScoped && (!sameAccess || credentialsDenied)) continue;
      const server = rows.get(row.id);
      // A copy that once reached the room and is missing from the full shared list was removed there (7 days after
      // its delete). Only the list leaves it out; the 한중 season marks the copy after asking the room (20261210-1).
      if (!server && sharedAvailable && cloudScoped && cloudRevision > 0 && !pendingEdit) continue;
      if (!server || pendingEdit || cloudRevision >= server.revision) rows.set(row.id, row);
      else if (server && Number.isFinite(row.deviceBytes)) server.deviceBytes = row.deviceBytes;
    }
  }
  const allowScopedCache = sameAccess && !credentialsDenied;
  const bytes = cached.status !== "fulfilled" ? null : cached.value.localBytes + (allowScopedCache ? cached.value.scopedBytes : 0);
  return {
    // A hidden board keeps its row on the server and on the device; only the list leaves it out.
    boards: Array.from(rows.values()).filter(row => !row.deleted).sort((a, b) => b.pourDate.localeCompare(a.pourDate)),
    bytes,
    incomplete: cached.status === "rejected" || !sameAccess || Boolean(access && !sharedAvailable),
    localOnly: !access && !currentAccess && cached.status === "fulfilled",
  };
}

async function readChangedInactiveWinterBoards(inventory, ids) {
  const { boards } = await readCachedInactiveWinterBoardSummaries("", ids);
  if (boards.length !== ids.size || getInactiveWinterBoardAccess()) return null;
  const rows = new Map(inventory.boards.map(row => [row.id, row]));
  const changes = [];
  let bytes = inventory.bytes;
  for (const { cloudScoped, ...row } of boards) {
    const previous = rows.get(row.id);
    // Confirming a forecast can write a separate capture along with the board. A hidden board leaves the list.
    if (row.hasForecastCapture || previous?.hasForecastCapture || row.deleted) return null;
    bytes += row.deviceBytes - (previous?.deviceBytes || 0);
    rows.set(row.id, row);
    changes.push({ previous, row });
  }
  return { result: { ...inventory, boards: Array.from(rows.values()), bytes }, changes };
}

async function readSharedInactiveWinterBoardSummaries(access) {
  const summaries = [];
  const limit = 50;
  let after = "";
  while (true) {
    const rows = await readWinterRoomSummaryPage(access, { p_after: after, p_limit: limit });
    if (!Array.isArray(rows) || rows.length > limit) throw new Error("한중 목록을 읽지 못했습니다.");
    if (!rows.length) return summaries;
    const next = rows[rows.length - 1]?.id;
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(next) || next <= after) {
      throw new Error("한중 목록의 다음 페이지를 확인할 수 없습니다.");
    }
    after = next;
    for (const row of rows) {
      if (!row?.id || !Number.isSafeInteger(row.revision)) continue;
      const pourDate = typeof row.pour_date === "string" ? row.pour_date : "";
      const title = getPourPartInlineText(row.part, "작성 중인 대지");
      summaries.push({
        id: row.id,
        revision: row.revision,
        pourDate,
        title,
        searchText: normalizeSearchText([title, row.site_name, row.site_area, row.concrete_spec].join(" ")),
        method: winterCuringMethods.get(row.curing_method),
        ...readWinterSummaryCounts(row),
        source: "shared",
        deleted: Boolean(row.deleted_at),
      });
    }
    if (rows.length < limit) return summaries;
  }
}

function visitWinterStorePages(store, visit) {
  const pageSize = 32;
  const readPage = range => {
    const request = store.getAll(range, pageSize);
    request.onsuccess = () => {
      const rows = request.result;
      for (const row of rows) visit(row);
      // Both stores use id as their primary key. Queue the next page in the same read transaction.
      if (rows.length === pageSize) readPage(IDBKeyRange.lowerBound(rows[rows.length - 1].id, true));
    };
  };
  readPage();
}

function readCachedInactiveWinterBoardSummaries(scope, ids) {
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
        const transaction = database.transaction(ids ? "boards" : ["boards", "captures"], "readonly");
        transaction.oncomplete = () => resolve(result);
        transaction.onabort = () => reject(transaction.error);
        const collectBoard = board => {
          if (typeof board?.id === "string" && board.id && (!board.cloudScope || board.cloudScope === scope)) {
            const photos = Array.isArray(board.photos) ? board.photos : [];
            const total = getWinterPhotoDayCount(photos);
            const completed = photos.slice(0, total).filter((photo) =>
              winterBlobBytes(photo?.blob) > 0 ||
              (!photo?.blob && !photo?.asset && (photo?.warmHold === true || photo?.snow === true))
            ).length;
            const pourDate = typeof board.pourDate === "string" ? board.pourDate : "";
            const title = getPourPartInlineText(board.part, "작성 중인 대지");
            const deviceBytes = winterBoardPhotoBytes(board);
            result[board.cloudScope ? "scopedBytes" : "localBytes"] += deviceBytes;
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
              cloudRevision: Number(board.cloudLink?.remoteRevision) || 0,
              pendingEdit: Boolean(board.cloudPending),
              deviceBytes,
              hasForecastCapture: Boolean(board.lock || board.pendingCapture),
              deleted: Boolean(board.deletedAt),
            });
          }
        };
        const table = transaction.objectStore("boards");
        if (ids) {
          for (const id of ids) {
            const entry = table.get(id);
            entry.onsuccess = () => collectBoard(entry.result);
          }
          return;
        }
        visitWinterStorePages(table, collectBoard);
        visitWinterStorePages(transaction.objectStore("captures"), capture => {
          if (!capture.cloudScope || capture.cloudScope === scope) {
            result[capture.cloudScope ? "scopedBytes" : "localBytes"] += capturePhotoBytes(capture);
          }
        });
      } catch (error) {
        reject(error);
      } finally {
        database.close();
      }
    };
  });
}

const winterStoredBlobFormat = "hanjung-blob-v1";

function isStoredWinterBlob(value) {
  return value?.format === winterStoredBlobFormat && value.bytes instanceof ArrayBuffer;
}

function winterBlobBytes(value) {
  if (value instanceof Blob) return value.size;
  return isStoredWinterBlob(value) ? value.bytes.byteLength : 0;
}

function capturePhotoBytes(capture) {
  return winterBlobBytes(capture?.blob) + winterBlobBytes(capture?.detailBlob);
}

// 보온시설 전경(근경·전경) 사진 두 칸. 일차(photos)와 따로 두고 양생 x/y·사진대지 쪽에는 세지 않습니다(2026-12-17).
const WINTER_FACILITY_KEYS = ["near", "far"];
const WINTER_FACILITY_LABELS = { near: "근경", far: "전경" };

function winterFacilitySlots(board) {
  const facility = board?.facility;
  if (!facility || typeof facility !== "object") return [];
  return WINTER_FACILITY_KEYS.map(key => facility[key]).filter(slot => slot && typeof slot === "object");
}

function winterBoardPhotoBytes(board) {
  return capturePhotoBytes(board.pendingCapture) + (board.photos || []).reduce((sum, photo) => sum + winterBlobBytes(photo?.blob), 0) +
    winterFacilitySlots(board).reduce((sum, photo) => sum + winterBlobBytes(photo.blob), 0);
}

function readBlobAsArrayBuffer(blob) {
  if (typeof blob.arrayBuffer === "function") return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

function mapWinterAttachmentRows(store, record, mapRow) {
  if (store === "captures") return mapRow(record);
  const board = { ...record };
  if (Array.isArray(record.photos)) board.photos = record.photos.map(mapRow);
  if (record.pendingCapture) board.pendingCapture = mapRow(record.pendingCapture);
  if (winterFacilitySlots(record).length) {
    board.facility = Object.fromEntries(Object.entries(record.facility).map(([key, row]) =>
      [key, WINTER_FACILITY_KEYS.includes(key) && row && typeof row === "object" ? mapRow(row) : row]));
  }
  return board;
}

async function encodeWinterStoredRecord(store, record) {
  const pending = [];
  const copy = mapWinterAttachmentRows(store, record, row => {
    if (!row) return row;
    let result = row;
    for (const key of ["blob", "detailBlob"]) {
      const blob = row[key];
      if (!(blob instanceof Blob)) continue;
      if (result === row) result = { ...row };
      pending.push(readBlobAsArrayBuffer(blob).then(bytes => {
        const stored = { format: winterStoredBlobFormat, bytes, type: blob.type };
        if (typeof File === "function" && blob instanceof File) {
          stored.name = blob.name;
          stored.lastModified = blob.lastModified;
        }
        result[key] = stored;
      }));
    }
    return result;
  });
  if (!pending.length) return record;
  await Promise.all(pending);
  copy.storageBlobFormat = winterStoredBlobFormat;
  return copy;
}

function restoreWinterStoredBlob(stored) {
  return typeof stored.name === "string" && typeof File === "function"
    ? new File([stored.bytes], stored.name, { type: stored.type, lastModified: stored.lastModified })
    : new Blob([stored.bytes], { type: stored.type });
}

function restoreWinterStoredRecord(store, record) {
  if (record?.storageBlobFormat !== winterStoredBlobFormat) return record;
  const restoreRow = row => {
    for (const key of ["blob", "detailBlob"]) {
      const stored = row?.[key];
      if (isStoredWinterBlob(stored)) row[key] = restoreWinterStoredBlob(stored);
    }
  };
  // Keep record identity for edits and cloud imports that may already refer to it.
  if (store === "boards") {
    if (Array.isArray(record.photos)) record.photos.forEach(restoreRow);
    if (record.pendingCapture) restoreRow(record.pendingCapture);
    winterFacilitySlots(record).forEach(restoreRow);
  } else if (store === "captures") restoreRow(record);
  else return record;
  delete record.storageBlobFormat;
  return record;
}

const winterBoardChangeKey = "hanjung-field-boards:committed-change";
const sharedSummerBoardChangeKey = "concrete-photo-board-ui:shared-summer-commit";
const workspaceBoardChangeChannels = new Map();

function getWorkspaceBoardChangeChannel(key) {
  if (!workspaceBoardChangeChannels.has(key)) {
    try { workspaceBoardChangeChannels.set(key, new BroadcastChannel(key)); }
    catch { workspaceBoardChangeChannels.set(key, null); }
  }
  return workspaceBoardChangeChannels.get(key);
}

function publishWorkspaceBoardChange(key, id, revision) {
  const channel = getWorkspaceBoardChangeChannel(key);
  if (channel) {
    try {
      channel.postMessage(id);
      return;
    } catch { /* Focus refresh and the storage event remain available. */ }
  }
  try { localStorage.setItem(key, JSON.stringify({ id, revision })); }
  catch { /* Foreground refresh still reads the underlying store. */ }
}

function publishSharedSummerBoardChange(shareCode) {
  if (shareCode) publishWorkspaceBoardChange(sharedSummerBoardChangeKey, shareCode, createShareCode());
}

function bindWorkspaceBoardChanges(key, onChange) {
  const notify = id => {
    if (typeof id === "string" && id.length > 0 && id.length <= 128) onChange(id);
  };
  getWorkspaceBoardChangeChannel(key)?.addEventListener("message", event => notify(event.data));
  window.addEventListener("storage", event => {
    if (event.key !== key || !event.newValue) return;
    try { notify(JSON.parse(event.newValue)?.id); }
    catch { /* A notification is only a signal to read the underlying store. */ }
  });
}

function bindWorkspaceResume(onResume) {
  let timer;
  const schedule = () => {
    window.clearTimeout(timer);
    if (!document.hidden) timer = window.setTimeout(() => {
      if (!document.hidden) onResume();
    }, 150);
  };
  window.addEventListener("focus", schedule);
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("pagehide", () => window.clearTimeout(timer));
  window.addEventListener("pageshow", event => { if (event.persisted) schedule(); });
}

function getWinterPhotoDayCount(photos) {
  // Older records have five default placeholders. Keep additional configured days.
  if (photos.length > 5) return photos.length;
  let count = photos.length;
  while (count > HANJUNG_DEFAULT_DAY_COUNT && !hasWinterPhotoSlotRecord(photos[count - 1])) count--;
  return Math.max(HANJUNG_DEFAULT_DAY_COUNT, count);
}

function hasWinterPhotoSlotRecord(photo) {
  return Object.entries(photo || {}).some(([key, value]) =>
    key !== "id" && value !== undefined && value !== null && value !== false && value !== "");
}

// 한중은 겨울을 넘기므로 1~6월 타설은 전년도 폴더에 묶습니다(사용자 2026-12-23 ‘27년 넘어가도 2026 한중 폴더에 묶어’).
// 서중(7~9월)은 타설 연도 그대로입니다.
function workspaceYearOf(date, season) {
  if (typeof date !== "string" || !isValidDateKey(date)) return "";
  const year = date.slice(0, 4);
  return season === "hanjung" && date.slice(5, 7) <= "06" ? String(Number(year) - 1) : year;
}

function workspacePageSeason() {
  return document.documentElement.dataset.season === "hanjung" ? "hanjung" : "seojung";
}

function workspaceOtherSeason() {
  return workspacePageSeason() === "hanjung" ? "seojung" : "hanjung";
}

function getBoardYear(board, season) {
  const date = board?.pourDate;
  if (typeof date !== "string") return "";
  const key = season === "hanjung" ? "h" + date : date;
  if (!workspaceDateYears.has(key)) {
    if (workspaceDateYears.size >= 1024) workspaceDateYears.clear();
    workspaceDateYears.set(key, workspaceYearOf(date, season));
  }
  return workspaceDateYears.get(key);
}

const workspaceDateYears = new Map();
const workspaceSeasonNames = { seojung: "서중", hanjung: "한중" };
const workspaceLocation = new URL(location.href);
const workspaceFolder = {
  year: /^\d{4}$/.test(workspaceLocation.searchParams.get("listYear") || "") ? workspaceLocation.searchParams.get("listYear") : "",
  season: ["seojung", "hanjung"].find(value => workspaceLocation.searchParams.get("listSeason") === value) || "",
};
if (!workspaceFolder.year) workspaceFolder.season = "";
const workspaceNewBoardKey = "concrete-photo-board-ui:new-board-request";
const workspaceListViewKey = "concrete-photo-board-ui:next-list-view";
// The list view to restore when a list row opened the other season's page (사용자 지시 2026-12-10: the clicked row
// stays where it was): {key, offset, scrollTop, settling}. It is applied after every list render and whenever a row
// changes size, until 1.5 seconds after the list is final (both seasons' rows, no carried rows), until the person
// scrolls, types or searches in the list, or at most 10 seconds.
let pendingWorkspaceListView = null;
let workspaceListViewWatch = null;
let otherSeasonBoards = [];
let otherSeasonListStatus = "loading";
// A first launch draws the list once: other-season rows wait briefly for the current season's first rows.
const OTHER_SEASON_ROW_HOLD_MS = 2500;
let otherSeasonRowHold = null; // null = armed, timer id = holding, false = released for this page life
let renderHeldWorkspaceList = null;
let carriedSummerYears = [];
const workspaceStorageBytes = { seojung: undefined, hanjung: undefined };
const carriedStorageBytes = { seojung: undefined, hanjung: undefined };
let renderedWorkspaceFolders = "";
const renderedWorkspaceRows = new Map();
let selectedWorkspaceRow = null;
let workspaceSelectionBoard = null;
const workspaceListSkeleton = (hasWorkspaceHandoff && workspaceListPreview?.skeleton) || elements.boardList.querySelector(".workspace-list-skeleton");
const workspaceLastConfirmed = { seojung: 0, hanjung: 0 };

function setWorkspaceFolderParams(url) {
  for (const [key, value] of [["listYear", workspaceFolder.year], ["listSeason", workspaceFolder.season]]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
}

function getWorkspaceBoardUrl(season, id) {
  const url = new URL(location.href);
  for (const key of ["mode", "board", "winterBoard", "newBoardRequest"]) url.searchParams.delete(key);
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

function workspaceBoardLinkFor(season) {
  const url = getWorkspaceBoardUrl(season);
  const hash = url.hash;
  url.hash = "";
  url.searchParams.set(season === "hanjung" ? "winterBoard" : "board", "");
  const prefix = url.href;
  return id => {
    const value = /^[a-zA-Z0-9_-]+$/.test(id) ? id : new URLSearchParams([["", id]]).toString().slice(1);
    return prefix + value + hash;
  };
}

function settleWorkspaceHandoffSeason(season, confirmed) {
  if (!hasWorkspaceHandoff) return;
  workspaceLastConfirmed[season] = confirmed ? Date.now() : 0;
  const preview = workspaceListPreview;
  if (!preview || !preview.pending.delete(season)) return;
  for (const row of preview.rows) if (row.season === season) row.element.remove();
  if (!preview.pending.size) clearWorkspacePreview();
}

function recentWorkspaceRows(destination) {
  if (!hasWorkspaceHandoff) return null;
  const scope = workspaceHandoffScope();
  const checked = Math.min(workspaceLastConfirmed.seojung, workspaceLastConfirmed.hanjung);
  const age = Date.now() - checked;
  if (!scope || !(age >= 0 && age < workspaceHandoffTtl) || !navigator.onLine || workspaceListPreview ||
      destination.origin !== location.origin || destination.pathname !== location.pathname ||
      destination.searchParams.get("mode") === document.documentElement.dataset.season ||
      weatherMismatchFilterActive || elements.boardList.children.length > 400) return null;
  const rows = workspaceRowSnapshot();
  return rows.length ? { scope, checked, rows } : null;
}

// The rows on screen in the handoff form [season, id, pourDate, title, dateText, count]; device-only rows are left out.
function workspaceRowSnapshot() {
  const rows = [];
  for (const element of elements.boardList.children) {
    const key = element.dataset.listKey;
    const record = renderedWorkspaceRows.get(key);
    if (!record || record.element !== element || record.deviceOnly || !isValidDateKey(record.pourDate)) continue;
    const separator = key.indexOf(":");
    const title = element.querySelector(".board-part")?.textContent;
    if (!title || title.length > 400) continue;
    rows.push([key.slice(0, separator), key.slice(separator + 1), record.pourDate, title,
      element.querySelector(".board-date")?.textContent || "",
      element.querySelector(".board-primary-count > .board-count")?.textContent || ""]);
  }
  return rows;
}

// index.html shows these rows on the next normal open until the shared lists are read (2026-12-11). Saved only for a
// final list: both seasons confirmed from the server, no search or weather filter, nothing still loading.
const workspaceSavedListKey = "concrete-photo-board-ui:startup-list";
let workspaceStartupListTimer = 0;
function scheduleWorkspaceStartupListSave() {
  if (!hasWorkspaceHandoff || workspaceStartupListTimer) return;
  workspaceStartupListTimer = window.setTimeout(() => {
    workspaceStartupListTimer = 0;
    try {
      const scope = workspaceHandoffScope();
      if (!scope || !workspaceLastConfirmed.seojung || !workspaceLastConfirmed.hanjung || workspaceListPreview ||
          weatherMismatchFilterActive || (!elements.boardSearchBar.hidden && elements.boardSearchInput.value) ||
          elements.boardList.children.length > 400) return;
      const rows = workspaceRowSnapshot();
      if (!rows.length || rows.length !== elements.boardList.children.length) return;
      const value = JSON.stringify({ scope, saved: Date.now(), year: workspaceFolder.year || "",
        folder: workspaceFolder.season || "", rows });
      localStorage.setItem(workspaceSavedListKey, value);
    } catch { /* A full or blocked storage only means the next open waits for the shared lists. */ }
  }, 1000);
}

function addWorkspaceHandoffRows(records, season, search, currentUnavailable, includeOther) {
  if (!hasWorkspaceHandoff) return;
  const preview = workspaceListPreview;
  if (!preview) return;
  if (workspaceFolder.year !== preview.year || workspaceFolder.season !== preview.folder ||
      String(search || "") !== preview.search || preview.scope !== workspaceHandoffScope() || !navigator.onLine) {
    clearWorkspacePreview();
    return;
  }
  if (currentUnavailable) settleWorkspaceHandoffSeason(season, false);
  if (!workspaceListPreview) return;
  const present = new Set(records.map(row => row.key));
  for (const row of preview.rows) {
    if (preview.pending.has(row.season) && (row.season === season || includeOther) && !present.has(row.key)) records.push(row);
  }
}

function rememberWorkspaceListView(destination, keepListView = true, anchorRow = null) {
  try {
    const list = elements.boardList;
    const anchor = keepListView && anchorRow?.parentElement === list && anchorRow.dataset.listKey ? anchorRow : null;
    const toWinter = new URL(destination).searchParams.get("mode") === "hanjung";
    const localView = !canUseCloud() && !getWinterSharedRoom();
    const canCarrySummer = localView && keepListView && toWinter && document.documentElement.dataset.season !== "hanjung" &&
      !boardListUnavailable && !initialCloudListLoading;
    let summerRows;
    let summerYears;
    if (canCarrySummer) {
      summerYears = [...new Set(boardList.map(board => getBoardYear(board, "seojung")).filter(Boolean))];
      if (workspaceFolder.season !== "hanjung") {
        const matching = workspaceFolder.year ? boardList.filter(board => getBoardYear(board, "seojung") === workspaceFolder.year) : boardList;
        if (matching.length <= 400) summerRows = matching.map(summarizeSummerBoard);
      }
    }
    const winterConfig = window.HANJUNG_CONFIG;
    sessionStorage.setItem(workspaceListViewKey, JSON.stringify({
      destination,
      recent: keepListView ? recentWorkspaceRows(new URL(destination)) : null,
      localView,
      checked: Date.now(),
      search: keepListView && !elements.boardSearchBar.hidden ? elements.boardSearchInput.value : null,
      scrollTop: keepListView ? list.scrollTop : 0,
      anchorKey: anchor ? anchor.dataset.listKey : null,
      anchorOffset: anchor ? anchor.getBoundingClientRect().top - list.getBoundingClientRect().top : null,
      summerBytes: workspaceStorageBytes.seojung ?? carriedStorageBytes.seojung,
      winterBytes: winterConfig?.supabaseUrl && winterConfig.supabasePublishableKey
        ? undefined : workspaceStorageBytes.hanjung ?? carriedStorageBytes.hanjung,
      summerRows,
      summerYears,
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
  if (hasWorkspaceHandoff && season === "hanjung" && view.localView && !canUseCloud() && !getWinterSharedRoom() &&
      Date.now() - view.checked >= 0 && Date.now() - view.checked < workspaceHandoffTtl) {
    if (Array.isArray(view.summerYears)) {
      carriedSummerYears = view.summerYears.slice(0, 400).filter(year => typeof year === "string" && /^\d{4}$/.test(year));
    }
    if (Array.isArray(view.summerRows) && view.summerRows.length <= 400) {
      otherSeasonBoards = view.summerRows.filter(row => typeof row?.id === "string" && isValidDateKey(row.pourDate) &&
        typeof row.title === "string" && typeof row.searchText === "string" && Number.isInteger(row.completed) && Number.isInteger(row.total));
    }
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
  const anchored = typeof view.anchorKey === "string" && view.anchorKey.length <= 200 && Number.isFinite(view.anchorOffset);
  const scrollTop = Number.isFinite(view.scrollTop) ? Math.max(0, view.scrollTop) : 0;
  if (anchored || scrollTop > 0) {
    const pending = { key: anchored ? view.anchorKey : "", offset: anchored ? view.anchorOffset : 0, scrollTop, settling: false };
    pendingWorkspaceListView = pending;
    window.setTimeout(() => releaseWorkspaceListView(pending), 10_000);
  }
}

function releaseWorkspaceListView(view = pendingWorkspaceListView) {
  if (!view || pendingWorkspaceListView !== view) return;
  pendingWorkspaceListView = null;
  workspaceListViewWatch?.disconnect();
  workspaceListViewWatch = null;
}

// After a list render: the remembered row is put back, and again whenever a row changes size (text and icons settle
// after the rows are drawn). Once the list is final, the view is kept 1.5 seconds more.
function holdWorkspaceListView(final) {
  const view = pendingWorkspaceListView;
  if (!view) return;
  applyWorkspaceListView(view);
  if (typeof ResizeObserver === "function") {
    workspaceListViewWatch ??= new ResizeObserver(() => {
      if (pendingWorkspaceListView) applyWorkspaceListView(pendingWorkspaceListView);
    });
    for (const row of elements.boardList.children) workspaceListViewWatch.observe(row);
  }
  if (final && !view.settling) {
    view.settling = true;
    window.setTimeout(() => releaseWorkspaceListView(view), 1500);
  }
}

// Puts the remembered row back at its offset in the list; without that row, the remembered scroll position.
function applyWorkspaceListView(view) {
  const list = elements.boardList;
  let row = null;
  if (view.key) {
    for (const child of list.children) {
      if (child.dataset.listKey === view.key) { row = child; break; }
    }
  }
  const top = row ? list.scrollTop + row.getBoundingClientRect().top - list.getBoundingClientRect().top - view.offset : view.scrollTop;
  if (Math.abs(list.scrollTop - top) > 1) list.scrollTop = top;
}

function prepareWorkspaceInventory(season) {
  if (document.hidden) return Promise.resolve({ deferred: true });
  return loadOtherSeasonBoardSummaries(season).then(result => ({ result }), error => ({ error }));
}

function bindOppositeBoardInventoryUpdates(initialRefresh, refresh, subscribe, readChanges) {
  let timer;
  let refreshing = false;
  let fullInventoryRequested = false;
  const pendingBoardIds = new Set();
  const schedule = () => {
    window.clearTimeout(timer);
    if (!document.hidden) timer = window.setTimeout(() => void refreshPendingInventory(), 150);
  };
  const refreshPendingInventory = async () => {
    if (document.hidden || refreshing || (!fullInventoryRequested && !pendingBoardIds.size)) return;
    refreshing = true;
    try {
      await initialRefresh;
      if (document.hidden) return;
      if (!fullInventoryRequested) {
        const ids = new Set(pendingBoardIds);
        pendingBoardIds.clear();
        let update;
        try { update = await readChanges(ids); }
        catch { /* An unreadable board requires a full inventory. */ }
        if (document.hidden) {
          fullInventoryRequested = true;
          return;
        }
        if (update) {
          if (fullInventoryRequested || [...ids].some(id => pendingBoardIds.has(id))) {
            for (const id of ids) pendingBoardIds.add(id);
          } else await refresh(Promise.resolve(update));
          return;
        }
      }
      fullInventoryRequested = false;
      pendingBoardIds.clear();
      await refresh();
    } finally {
      refreshing = false;
      if (fullInventoryRequested || pendingBoardIds.size) schedule();
    }
  };
  subscribe(id => {
    if (document.hidden || !id) {
      fullInventoryRequested = true;
      pendingBoardIds.clear();
    } else if (!fullInventoryRequested) pendingBoardIds.add(id);
    if (document.hidden) return;
    schedule();
  });
  bindWorkspaceResume(() => {
    fullInventoryRequested = true;
    window.clearTimeout(timer);
    void refreshPendingInventory();
  });
}

function bindWorkspaceLibrary(season, render, createBoard, guardNavigation, initialInventory, renderChangedOppositeRows = renderUpdatedInactiveWinterRows) {
  const overviewToggle = document.getElementById("boardOverviewToggle");
  overviewToggle.addEventListener("click", () => {
    const open = overviewToggle.getAttribute("aria-expanded") !== "true";
    overviewToggle.setAttribute("aria-expanded", String(open));
    document.getElementById("boardOverview").hidden = !open;
  });
  const folders = document.getElementById("boardYearFilters");
  const add = elements.newBoardButton;
  syncStandardPanelSeason();
  renderNewBoardButton();
  const selectFolder = (year, leaf) => {
    if (leaf && year === workspaceFolder.year && leaf === workspaceFolder.season) return;
    if (!year && !workspaceFolder.year && !elements.boardSearchInput.value) return;
    const previousYear = workspaceFolder.year;
    const previousSeason = workspaceFolder.season;
    const hadSearch = Boolean(elements.boardSearchInput.value);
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
    releaseWorkspaceListView();
    elements.boardList.scrollTop = 0;
    const narrowing = year && workspaceFolder.year && (!previousYear || previousYear === year) &&
      (!previousSeason || previousSeason === leaf);
    if (hadSearch || !narrowing || !narrowWorkspaceFolderRows(season, folders)) {
      render({ folderChange: true });
    }
  };
  // The heading folds the folder column sideways. It starts open; a fold is kept on this device.
  const listSection = document.getElementById("boardListSection");
  const foldToggle = document.getElementById("boardFolderToggle");
  const foldKey = "workspaceFoldersFolded";
  const setFoldersFolded = (folded, remember = true) => {
    if (!listSection || !foldToggle) return;
    listSection.classList.toggle("folders-folded", folded);
    foldToggle.setAttribute("aria-expanded", String(!folded));
    foldToggle.title = folded ? "폴더 펼치기" : "폴더 접기";
    if (!remember) return;
    try { folded ? localStorage.setItem(foldKey, "1") : localStorage.removeItem(foldKey); } catch { /* The fold still works for this visit. */ }
  };
  try {
    // 20261208-5~-7 folded the whole list under this key; that fold no longer exists.
    localStorage.removeItem("workspaceListFolded");
    if (localStorage.getItem(foldKey) === "1") setFoldersFolded(true, false);
  } catch { /* Storage blocked: start open. */ }
  foldToggle?.addEventListener("click", () => setFoldersFolded(!listSection.classList.contains("folders-folded")));
  folders.addEventListener("click", event => {
    const button = event.target.closest("button[data-board-year]");
    if (!button) return;
    selectFolder(button.dataset.boardYear, button.dataset.boardSeason || "");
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
      rememberWorkspaceListView(link.href, true, link.closest("[data-list-key]"));
      location.assign(link.href);
    });
  });
  const releaseListScroll = () => releaseWorkspaceListView();
  elements.boardList.addEventListener("wheel", releaseListScroll, { passive: true });
  elements.boardList.addEventListener("pointerdown", releaseListScroll);
  elements.boardList.addEventListener("keydown", releaseListScroll);
  elements.searchButton.addEventListener("click", releaseListScroll, { capture: true });
  elements.boardSearchInput.addEventListener("input", releaseListScroll, { capture: true });
  elements.clearSearchButton.addEventListener("click", releaseListScroll, { capture: true });
  renderHeldWorkspaceList = () => render();
  let refreshSequence = 0;
  let localWinterInventory;
  let localSummerInventory;
  let sharedSummerInventory;
  const refresh = async (inventoryRequest = prepareWorkspaceInventory(season)) => {
    const sequence = ++refreshSequence;
    const { result, error, changes, deferred } = await inventoryRequest;
    if (sequence !== refreshSequence || document.hidden) return;
    if (deferred) return refresh();
    carriedSummerYears = [];
    localWinterInventory = season === "seojung" && result?.localOnly && Number.isFinite(result.bytes) ? result : null;
    localSummerInventory = season === "hanjung" && result?.localOnly && Number.isFinite(result.bytes) ? result : null;
    sharedSummerInventory = season === "hanjung" && result?.sharedSummer && Number.isFinite(result.bytes) ? result : null;
    const opposite = season === "seojung" ? "hanjung" : "seojung";
    settleWorkspaceHandoffSeason(opposite, Boolean(result && !result.incomplete && !result.localOnly));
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
    if (!changes || !renderChangedOppositeRows(changes)) render();
  };
  const initialRefresh = refresh(initialInventory);
  if (season === "hanjung") window.addEventListener("workspace-summer-weather-change", () => {
    if (!renderChangedOppositeRows([], { weatherChanged: true })) render();
  });
  if (season === "seojung") {
    bindOppositeBoardInventoryUpdates(initialRefresh, refresh, notify => bindWorkspaceBoardChanges(winterBoardChangeKey, notify), ids =>
      localWinterInventory && !getInactiveWinterBoardAccess() ? readChangedInactiveWinterBoards(localWinterInventory, ids) : null);
    if (getInactiveWinterBoardAccess()) {
      let previous = "";
      let backoff = 5000;
      const watchWinterList = async () => {
        try {
          if (!document.hidden && navigator.onLine !== false) {
            const rows = await readSharedInactiveWinterBoardSummaries(getInactiveWinterBoardAccess());
            const version = rows.map(row => row.id + "/" + row.revision).join(",");
            if (version !== previous && !document.hidden) {
              await refresh(readInactiveWinterBoardSummaries(Promise.resolve(rows)).then(result => ({ result })));
              previous = version;
            }
            backoff = 5000;
          }
        } catch { backoff = Math.min(backoff * 2, 60000); }
        window.setTimeout(watchWinterList, backoff);
      };
      window.setTimeout(watchWinterList, backoff);
    }
  }
  window.addEventListener("online", () => {
    if (weatherLoadState === "error" && getWeatherFunctionUrl()) void loadWeatherData();
  });
  const resumeRainWeather = () => {
    if (document.hidden) return;
    if (deferredRainDisplay) renderWeatherDataIfVisible();
    if (deferredRainRequest) {
      const request = deferredRainRequest;
      deferredRainRequest = null;
      void loadWeatherData(request);
    }
  };
  document.addEventListener("visibilitychange", resumeRainWeather);
  window.addEventListener("pageshow", event => { if (event.persisted) resumeRainWeather(); });
  resumeRainWeather();
  if (season === "hanjung" && !canUseCloud()) {
    const subscribe = notify => window.addEventListener("storage", event => {
      if (event.storageArea !== localStorage) return;
      const key = event.key;
      if (key === null || [HIDDEN_BOARD_CODES_STORAGE_KEY, DAY_SLOT_LIST_STORAGE_KEY, TEMPERATURE_SLOT_LIST_STORAGE_KEY,
        DAY_SLOT_EXTRA_HIDDEN_STORAGE_KEY, DAY_SLOT_LABELS_STORAGE_KEY].includes(key)) {
        notify();
      } else if (key.startsWith(BOARD_SETTINGS_FALLBACK_PREFIX)) {
        notify(key.slice(BOARD_SETTINGS_FALLBACK_PREFIX.length));
      } else if (isBrowserLocalBoardKey(key)) {
        notify(key.slice(LOCAL_PREFIX.length));
      }
    });
    bindOppositeBoardInventoryUpdates(initialRefresh, refresh, subscribe, ids =>
      localSummerInventory ? readChangedInactiveSummerBoards(localSummerInventory, ids) : null);
  } else if (season === "hanjung") {
    bindOppositeBoardInventoryUpdates(initialRefresh, refresh, notify => bindWorkspaceBoardChanges(sharedSummerBoardChangeKey, notify), ids =>
      sharedSummerInventory ? readChangedInactiveSharedSummerBoards(sharedSummerInventory, ids) : null);
  }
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
    if (season === "hanjung") {
      const today = getSeoulTodayDateKey();
      const [start, end] = previousDate < today ? [previousDate, today] : [today, previousDate];
      const changes = otherSeasonBoards.filter(board => hasCuringRecordOnDateChange(board, start, end))
        .map(row => ({ previous: row, row }));
      if (!renderChangedOppositeRows(changes, { previousDate })) render();
    } else {
      const audit = isAdminMode ? getRainAuditStats() : null;
      if (audit) renderWeatherAuditPanel(audit);
      if (!renderUpdatedSummerProgressRows(audit, previousDate)) render();
      updateSummerEditorWeather();
    }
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

function renderWorkspaceFolders(inventory, knownYears) {
  const nav = document.getElementById("boardYearFilters");
  const year = workspaceFolder.year;
  const pageSeason = workspacePageSeason();
  const currentYear = workspaceYearOf(getSeoulTodayDateKey(), pageSeason);
  renderSummerSeasonPeriod(year || currentYear);
  const years = knownYears || [...new Set([
    year, currentYear, ...inventory.map(board => getBoardYear(board, pageSeason)),
    ...otherSeasonBoards.map(board => getBoardYear(board, workspaceOtherSeason())), ...carriedSummerYears,
  ].filter(Boolean))].sort().reverse();
  const signature = [year, currentYear, workspaceFolder.season, ...years].join("|");
  if (signature === renderedWorkspaceFolders) return;

  // The heading carries the chosen folder's name for screen readers (nothing for 전체); it is not drawn.
  const folderButtonText = document.getElementById("boardFolderButtonText");
  if (folderButtonText) {
    const folderLabel = !year ? "" : workspaceFolder.season ? `${year} ${workspaceSeasonNames[workspaceFolder.season]}` : `${year}년`;
    if (folderButtonText.textContent !== folderLabel) folderButtonText.textContent = folderLabel;
  }

  const focused = nav.contains(document.activeElement) ? document.activeElement : null;
  const existing = new Map(Array.from(nav.children, node => [node.dataset.folderKey || node.id, node]));
  const icon = `<svg class="control-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v11H3z"/></svg>`;
  const makeButton = (key, boardYear, label, season) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "workspace-folder";
    button.dataset.folderKey = key;
    button.dataset.boardYear = boardYear;
    if (season) button.dataset.boardSeason = season;
    button.innerHTML = icon;
    button.append(label);
    return button;
  };

  const all = existing.get("all") || makeButton("all", "", "전체");
  const allSelected = String(!year);
  if (all.getAttribute("aria-pressed") !== allSelected) all.setAttribute("aria-pressed", allSelected);
  const next = [all];
  for (const value of years) {
    const button = existing.get(value) || makeButton(value, value, `${value}년`);
    const expanded = value === (year || currentYear);
    const chosen = String(value === year && !workspaceFolder.season);
    if (button.getAttribute("aria-pressed") !== chosen) button.setAttribute("aria-pressed", chosen);
    if (button.getAttribute("aria-expanded") !== String(expanded)) button.setAttribute("aria-expanded", String(expanded));
    next.push(button);
    if (!expanded) {
      if (button.hasAttribute("aria-controls")) button.removeAttribute("aria-controls");
      continue;
    }
    const groupId = `board-folder-${value}`;
    if (button.getAttribute("aria-controls") !== groupId) button.setAttribute("aria-controls", groupId);
    let group = existing.get(groupId);
    if (!group) {
      group = document.createElement("div");
      group.className = "workspace-folder-children";
      group.id = groupId;
      for (const [season, name] of Object.entries(workspaceSeasonNames)) {
        group.append(makeButton(`${value}-${season}`, value, name, season));
      }
    }
    for (const leaf of group.children) {
      const selected = String(workspaceFolder.season === leaf.dataset.boardSeason);
      if (leaf.getAttribute("aria-pressed") !== selected) leaf.setAttribute("aria-pressed", selected);
    }
    next.push(group);
  }

  const retained = new Set(next);
  for (const node of existing.values()) if (!retained.has(node)) node.remove();
  let cursor = nav.firstElementChild;
  for (const node of next) {
    if (cursor === node) cursor = cursor.nextElementSibling;
    else nav.insertBefore(node, cursor);
  }
  renderedWorkspaceFolders = signature;
  if (focused && focused.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
}

function getWorkspaceBoardRainDisplay(completed, weatherPending, showWeatherStatus) {
  return {
    status: showWeatherStatus ? weatherPending || "" : "",
    pendingWithoutPhotos: Boolean(weatherPending && !completed),
  };
}

function workspaceBoardCuringDisplayChanged(row, progress, showWeatherStatus) {
  const rain = getWorkspaceBoardRainDisplay(progress.completed, progress.weatherPending, showWeatherStatus);
  return row.completed !== progress.completed || row.rain.status !== rain.status ||
    row.rain.pendingWithoutPhotos !== rain.pendingWithoutPhotos;
}

// Count colours: none yet, in progress, complete; a rain hold keeps its own colour.
function getWorkspaceBoardCountClass(completed, total, weatherStatus) {
  if (total > 0 && completed >= total) return " complete";
  if (weatherStatus) return " is-pending";
  return completed > 0 ? " is-progress" : " is-empty";
}

function renderWorkspaceBoardRow({ id, season, pourDate, title, details = "", completed, total, method, weatherPending, showWeatherStatus = false,
  badges = [], canDelete = false, href = "", weatherMismatch = 0 }) {
  const key = `${season}:${id}`;
  const rain = getWorkspaceBoardRainDisplay(completed, weatherPending, showWeatherStatus);
  const appearance = [pourDate, title, details, completed, total, method, rain.status, rain.pendingWithoutPhotos,
    canDelete, Boolean(href), ...badges.flat()];
  const cached = renderedWorkspaceRows.get(key);
  if (cached && appearance.length === cached.appearance.length && appearance.every((value, index) => value === cached.appearance[index])) {
    cached.href = href;
    return cached;
  }
  const date = formatListDate(pourDate);
  const weatherStatus = rain.status;
  const count = rain.pendingWithoutPhotos ? "–" : completed;
  const progress = total == null ? ""
    : weatherStatus ? (completed ? `양생 ${completed}/${total} · ${weatherStatus}` : weatherStatus)
      : `양생 ${count}/${total}`;
  const countClass = getWorkspaceBoardCountClass(completed, total, weatherStatus);
  // The list shows the short method word; the full name stays in the label.
  const methodKind = /증기/.test(method || "") ? "steam" : /보온/.test(method || "") ? "insulation" : "";
  const methodText = methodKind ? method.replace(/양생$/, "") : method;
  const label = [`${date} ${title} 사진대지 열기`, workspaceSeasonNames[season], progress, method, ...badges.map(badge => badge[1])].filter(Boolean).join(", ");
  const tag = href ? "a" : "button";
  const attributes = href
    ? `data-workspace-board="${escapeAttribute(id)}"`
    : `type="button" data-board-code="${escapeAttribute(id)}" aria-current="false"`;
  // The weekday is its own span so narrow screens can drop it ("12.04"); the text stays "12.04.(금)".
  const dateHtml = escapeHtml(date).replace(/\.\([^()]*\)$/, weekday => `<span class="board-date-week">${weekday}</span>`);
  const html = `<div class="board-list-item" data-list-key="${escapeAttribute(key)}" data-pour-date="${escapeAttribute(pourDate || "")}">
    <${tag} class="board-open-button" ${attributes} aria-label="${escapeAttribute(label)}" title="${escapeAttribute([title, details].filter(Boolean).join("\n"))}">
      <span class="board-date">${dateHtml}</span>
      ${method ? `<span class="board-curing-method${methodKind ? ` is-${methodKind}` : ""}">${escapeHtml(methodText)}</span>` : ""}
      <span class="board-part">${escapeHtml(title)}</span>
      <span class="board-counts${progress ? "" : " without-progress"}">
        <span class="board-primary-count">
          ${progress ? `<span class="board-count${countClass}">${escapeHtml(progress)}</span>` : ""}
        </span>
        ${badges.map(([className, text]) => `<span class="board-count ${className}">${escapeHtml(text)}</span>`).join("")}
      </span>
    </${tag}>
    ${canDelete ? `<button class="board-list-delete-button admin-only" type="button" data-delete-board-code="${escapeAttribute(id)}" title="사진대지 삭제" aria-label="${escapeAttribute(title)} 사진대지 삭제">×</button>` : ""}
  </div>`;
  const row = { key, pourDate: String(pourDate || ""), appearance, completed, rain, weatherMismatch, html, href, element: null };
  const onlyCountsChanged = (season === "seojung" || !href) && progress && cached?.element &&
    appearance.length === cached.appearance.length && appearance.every((value, index) =>
      value === cached.appearance[index] || index === 3 || index === 4 ||
      (season === "seojung" && (index === 6 || index === 7)));
  const existingCount = onlyCountsChanged && cached.element.querySelector(".board-primary-count .board-count");
  if (existingCount) {
    existingCount.textContent = progress;
    existingCount.className = `board-count${countClass}`;
    cached.element.firstElementChild.setAttribute("aria-label", label);
    row.element = cached.element;
  }
  renderedWorkspaceRows.set(key, row);
  return row;
}

function getWorkspaceBoardRowNodes(rows) {
  const unrendered = rows.filter(row => !row.element);
  if (unrendered.length) {
    const template = document.createElement("template");
    template.innerHTML = unrendered.map(row => row.html).join("");
    for (const [index, row] of unrendered.entries()) row.element = template.content.children[index];
  }
  return rows.map(({ element, href }) => {
    if (href && element.firstElementChild.getAttribute("href") !== href) {
      element.firstElementChild.setAttribute("href", href);
    }
    return element;
  });
}

function restoreWorkspaceRowFocus(focused, row) {
  if (!focused || !row || document.activeElement === focused) return;
  const target = focused.matches("[data-delete-board-code]") ? row.querySelector("[data-delete-board-code]") :
    row.matches("a") ? row : row.firstElementChild;
  target?.focus({ preventScroll: true });
}

function replaceWorkspaceBoardRow(container, record, season, activeBoard) {
  const [row] = getWorkspaceBoardRowNodes([record]);
  if (row === container) return;
  const focused = container.contains(document.activeElement) ? document.activeElement : null;
  const scrollTop = elements.boardList.scrollTop;
  container.replaceWith(row);
  if (selectedWorkspaceRow === container) renderWorkspaceBoardSelection(season, activeBoard);
  if (pendingWorkspaceListView) holdWorkspaceListView(false);
  else if (elements.boardList.scrollTop !== scrollTop) elements.boardList.scrollTop = scrollTop;
  restoreWorkspaceRowFocus(focused, row);
}

function renderWorkspaceBoardSelection(season, activeBoard) {
  workspaceSelectionBoard = activeBoard || null;
  // An open board outside the chosen folder is not announced (사용자 지시 2026-12-10: no in-between notice).
  const id = season === "seojung" ? activeBoard?.shareCode : activeBoard?.id;
  const row = id && renderedWorkspaceRows.get(`${season}:${id}`)?.element;
  const next = row?.parentElement === elements.boardList ? row : null;
  if (selectedWorkspaceRow === next) return;
  selectedWorkspaceRow?.classList.remove("active");
  selectedWorkspaceRow?.firstElementChild.setAttribute("aria-current", "false");
  selectedWorkspaceRow = next;
  selectedWorkspaceRow?.classList.add("active");
  selectedWorkspaceRow?.firstElementChild.setAttribute("aria-current", "true");
}

function narrowWorkspaceFolderRows(season, folders) {
  const list = elements.boardList;
  if (list.getAttribute("aria-busy") === "true" || otherSeasonListStatus !== "ready" ||
      list.querySelector(".empty-list, [role=status]")) return false;
  const { year, season: leaf } = workspaceFolder;
  const visible = [], removed = [];
  for (const element of list.children) {
    const key = element.dataset.listKey;
    if (!key || !element.classList.contains("board-list-item")) return false;
    const matches = getBoardYear(element.dataset, key.startsWith("hanjung:") ? "hanjung" : "seojung") === year && (!leaf || key.startsWith(leaf + ":"));
    (matches ? visible : removed).push(element);
  }
  if (!visible.length) return false;
  // A narrower folder is an ordered subset of the currently displayed rows.
  // Independently scheduled data refreshes still render from the authoritative inventory.
  for (const element of removed) element.remove();
  const hrefFor = workspaceBoardLinkFor(season === "hanjung" ? "seojung" : "hanjung");
  for (const element of visible) {
    const link = element.firstElementChild;
    if (!link.dataset.workspaceBoard) continue;
    const href = hrefFor(link.dataset.workspaceBoard);
    link.setAttribute("href", href);
    const record = renderedWorkspaceRows.get(element.dataset.listKey);
    if (record) record.href = href;
  }
  const years = Array.from(folders.children, button => button.dataset.boardYear).filter(Boolean);
  renderWorkspaceFolders([], years);
  renderWorkspaceBoardSelection(season, workspaceSelectionBoard);
  return true;
}

function matchesOtherSeasonBoardSearch(board, query) {
  return (!workspaceFolder.year || getBoardYear(board, workspaceOtherSeason()) === workspaceFolder.year) &&
    (!query.text || matchesBoardSearch(query, board.pourDate, board.searchText || normalizeSearchText(board.title), normalizeSearchText(board.method)));
}

function renderOtherSeasonWorkspaceBoardRow(board, season, href, showWeatherStatus = false, currentProgress) {
  const today = getSeoulTodayDateKey();
  const checking = isSummerRainCheckInProgress();
  const cached = oppositeWorkspaceRows.get(board);
  if (!currentProgress && cached && cached.row === renderedWorkspaceRows.get(`${season}:${board.id}`) &&
      cached.showWeatherStatus === showWeatherStatus && cached.today === today &&
      cached.weather === weatherDailyByDate && cached.checking === checking) {
    cached.row.href = href;
    return cached.row;
  }
  const progress = currentProgress ?? (season === "seojung" && Array.isArray(board.rainHoldDates) &&
      (Array.isArray(board.photoDates) || Number.isInteger(board.photoCompleted))
    ? resolveBoardCuringProgress(board) : {});
  const row = renderWorkspaceBoardRow({
    ...board, ...progress, season, href, showWeatherStatus,
    details: board.source === "device" ? "이 기기에 보관된 사진대지" : "",
  });
  row.deviceOnly = board.source === "device";
  oppositeWorkspaceRows.set(board, { row, showWeatherStatus, today, weather: weatherDailyByDate, checking });
  return row;
}

const oppositeWorkspaceRows = new WeakMap();

function scheduleSummerRainWeather(boards) {
  if (weatherLoadState !== "idle") return;
  const today = getSeoulTodayDateKey();
  if (!boards.some(board => board.rainHoldDates?.some(date => date <= today))) return;
  queueMicrotask(() => {
    if (weatherLoadState === "idle") void loadWeatherData();
  });
}

function replaceChangedOppositeBoardRows(changes, season, search, { url, activeBoard, includeOther, showWeatherStatus = false }) {
  const opposite = season === "seojung" ? "hanjung" : "seojung";
  const boardParam = opposite === "hanjung" ? "winterBoard" : "board";
  const query = createBoardSearch(search);
  const visibleChanges = [];
  for (const { previous, row, progress } of changes) {
    if (!previous || previous.pourDate !== row.pourDate) return false;
    const container = renderedWorkspaceRows.get(`${opposite}:${row.id}`)?.element;
    const visible = includeOther && matchesOtherSeasonBoardSearch(row, query);
    if (visible !== (container?.parentElement === elements.boardList)) return false;
    if (visible) visibleChanges.push({ row, container, progress });
  }
  if (opposite === "seojung" && weatherLoadState === "idle") scheduleSummerRainWeather(visibleChanges.map(({ row }) => row));
  for (const { row, container, progress } of visibleChanges) {
    url.searchParams.set(boardParam, row.id);
    const record = renderOtherSeasonWorkspaceBoardRow(row, opposite, url.href, showWeatherStatus, progress);
    replaceWorkspaceBoardRow(container, record, season, activeBoard);
  }
  return true;
}

function holdOtherSeasonRows(waitingForFirstRows, target) {
  if (otherSeasonRowHold === false) return false;
  if (waitingForFirstRows && !(hasWorkspaceHandoff && workspaceListPreview) && !target.querySelector(".board-list-item")) {
    if (!otherSeasonBoards.length) return false;
    otherSeasonRowHold ||= window.setTimeout(() => {
      otherSeasonRowHold = false;
      renderHeldWorkspaceList?.();
    }, OTHER_SEASON_ROW_HOLD_MS);
    return true;
  }
  window.clearTimeout(otherSeasonRowHold);
  otherSeasonRowHold = false;
  return false;
}

// Same-day order: 서중 rows keep their arrival (creation) order. 한중 board IDs made from now on carry their
// creation time (UUID version 7), so the newest board comes first as in 서중, and typing in a new board never moves
// it; older random IDs follow in their stable ID order.
function compareWorkspaceRowKeys(a, b) {
  const season = a.slice(0, a.indexOf(":") + 1);
  if (season !== b.slice(0, b.indexOf(":") + 1)) return a.localeCompare(b);
  if (season === "seojung:") return 0;
  const timed = key => key.charAt(season.length + 14) === "7";
  if (timed(a) !== timed(b)) return timed(a) ? -1 : 1;
  return timed(a) ? b.localeCompare(a) : a.localeCompare(b);
}

function renderWorkspaceBoardRows(currentRows, season, search, {
  inventory, emptyText, activeBoard, currentUnavailable = false, currentLoading = false, showOther = true, showWeatherStatus = false,
}) {
  const target = elements.boardList;
  const opposite = season === "seojung" ? "hanjung" : "seojung";
  const waitingForCurrent = currentLoading && (!workspaceFolder.season || workspaceFolder.season === season);
  const includeOther = showOther && (!workspaceFolder.season || workspaceFolder.season === opposite);
  const holdOther = includeOther && holdOtherSeasonRows(waitingForCurrent && !currentRows.length, target);
  const waitingForOther = includeOther && (holdOther || otherSeasonListStatus === "loading");
  const records = [...currentRows];
  if (includeOther && !holdOther) {
    const query = createBoardSearch(search);
    const matches = otherSeasonBoards.filter(board => matchesOtherSeasonBoardSearch(board, query));
    if (opposite === "seojung") scheduleSummerRainWeather(matches);
    const hrefFor = workspaceBoardLinkFor(opposite);
    for (const board of matches) {
      records.push(renderOtherSeasonWorkspaceBoardRow(board, opposite, hrefFor(board.id), showWeatherStatus));
    }
  }
  addWorkspaceHandoffRows(records, season, search, currentUnavailable, includeOther);
  const inventoryKeys = new Set(inventory.map(board => `${season}:${season === "seojung" ? board.shareCode : board.id}`));
  for (const board of otherSeasonBoards) inventoryKeys.add(`${opposite}:${board.id}`);
  for (const key of renderedWorkspaceRows.keys()) {
    if (!inventoryKeys.has(key)) renderedWorkspaceRows.delete(key);
  }
  records.sort((a, b) => {
    return b.pourDate.localeCompare(a.pourDate) || compareWorkspaceRowKeys(a.key, b.key);
  });
  const rows = getWorkspaceBoardRowNodes(records);
  if (hasWorkspaceHandoff && workspaceListPreview && rows.some(row => row.hasAttribute("data-workspace-provisional"))) rows.push(workspaceListPreview.notice);
  const previous = Array.from(target.children);
  const previousStatuses = new Map(previous.filter(row => !row.classList.contains("board-list-item"))
    .map(row => [row.dataset.listKey, row]));
  const messages = [];
  if (currentUnavailable && (!workspaceFolder.season || workspaceFolder.season === season)) {
    messages.push(`${workspaceSeasonNames[season]} 목록을 읽지 못했습니다. 연결을 확인해 주세요.`);
  }
  if (includeOther && !holdOther && otherSeasonListStatus === "unavailable") messages.push(`${workspaceSeasonNames[opposite]} 목록을 확인하지 못했습니다.`);
  if (includeOther && !holdOther && otherSeasonListStatus === "partial") messages.push(`${workspaceSeasonNames[opposite]} 공유 목록을 모두 확인하지 못했습니다.`);
  if (!rows.length && (waitingForCurrent || waitingForOther)) {
    rows.push(previousStatuses.get("loading") || workspaceListSkeleton);
  }
  if (!rows.length && !messages.length) messages.push(emptyText);
  for (const [index, message] of messages.entries()) {
    const key = `status:${index}`;
    let notice = previousStatuses.get(key);
    if (!notice) {
      notice = document.createElement("p");
      notice.className = "empty-list";
      notice.dataset.listKey = key;
      notice.setAttribute("role", "status");
    }
    if (notice.textContent !== message) notice.textContent = message;
    rows.push(notice);
  }
  const changed = rows.length !== previous.length || rows.some((row, index) => row !== previous[index]);
  if (changed) {
    const focused = target.contains(document.activeElement) ? document.activeElement : null;
    const scrollTop = target.scrollTop;
    const kept = new Set(rows);
    if (!previous.some(row => kept.has(row))) {
      const replacement = document.createDocumentFragment();
      for (const row of rows) replacement.append(row);
      target.replaceChildren(replacement);
    } else {
      for (const row of previous) {
        if (!kept.has(row)) row.remove();
      }
      let cursor = target.firstElementChild;
      let detached = null;
      for (const row of rows) {
        if (row !== cursor && row.parentElement !== target) {
          detached ||= document.createDocumentFragment();
          detached.append(row);
          continue;
        }
        if (detached) {
          target.insertBefore(detached, cursor);
          detached = null;
        }
        if (row === cursor) cursor = cursor.nextElementSibling;
        else target.insertBefore(row, cursor);
      }
      if (detached) target.append(detached);
    }
    if (pendingWorkspaceListView === null && scrollTop > 0 && target.scrollTop !== scrollTop) {
      target.scrollTop = scrollTop;
    }
    if (focused && document.activeElement !== focused) {
      const key = focused.closest("[data-list-key]")?.dataset.listKey;
      restoreWorkspaceRowFocus(focused, rows.find(row => row.dataset.listKey === key));
    }
  }
  // Carried rows are replaced and rows of the other season arrive later, each moving the rows below them;
  // the remembered row is put back after every render until the list is final.
  holdWorkspaceListView(!elements.mainLayout.inert && !waitingForCurrent && !waitingForOther &&
    !(hasWorkspaceHandoff && workspaceListPreview));
  renderWorkspaceBoardSelection(season, activeBoard);
  if (!waitingForCurrent && !waitingForOther && !messages.length && !search && records.length) scheduleWorkspaceStartupListSave();
  // The print font follows the first final list, not the page load, so it never competes with reading the list.
  if (!waitingForCurrent && !waitingForOther) schedulePrintBodyFontPrefetch();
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

function getVisibleBoardList(boards = boardList, weatherMismatches) {
  const source = workspaceFolder.year ? boards.filter(board => getBoardYear(board, "seojung") === workspaceFolder.year) : boards;
  const searched = getBoardSearchFilteredList(source);
  if (!isAdminMode || !weatherMismatchFilterActive) return searched;
  return searched.filter(board => (weatherMismatches ? weatherMismatches.get(board) : getRainAuditStats([board]).mismatch) > 0);
}

function getBoardSearchFilteredList(sourceBoards = boardList) {
  const query = createBoardSearch(boardSearchQuery);
  if (!query.text) return sourceBoards;
  const projectNames = new Map();
  return sourceBoards.filter(board => matchesSummerBoardSearch(board, query, projectNames));
}

function matchesSummerBoardSearch(board, query, projectNames) {
  if (!projectNames.has(board.projectName)) projectNames.set(board.projectName, normalizeSearchText(board.projectName));
  return matchesBoardSearch(query, board.pourDate, board.searchText || normalizeSearchText(board.pourPart), projectNames.get(board.projectName));
}

function searchKeepsVisibleBoards(view, value) {
  if (!view || !hasCurrentSummerBoardListWeather(view) || view.photoAvailabilityRevision !== photoAvailabilityRevision ||
      view.winterStatus !== otherSeasonListStatus || activePhotoMutationCount || boardSettingsSaveCount) return false;
  const before = createBoardSearch(boardSearchQuery);
  const after = createBoardSearch(value);
  // Adding text can only remove results. Date queries also match parsed date components.
  if (!after.text || before.date || after.date || !after.text.includes(before.text)) return false;
  if (!before.text && !elements.boardList.querySelector(".board-list-item")) return false;
  const projectNames = new Map();
  if (!view.visible.every(board => matchesSummerBoardSearch(board, after, projectNames))) return false;
  return workspaceFolder.season === "seojung" || weatherMismatchFilterActive ||
    otherSeasonBoards.every(board => !matchesOtherSeasonBoardSearch(board, before) || matchesOtherSeasonBoardSearch(board, after));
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
  if (value === boardSearchQuery) return;

  const view = getCurrentSummerBoardListView();
  const sameResults = searchKeepsVisibleBoards(view, value);
  boardSearchQuery = value;
  if (sameResults) {
    view.viewKey = getSummerBoardListViewKey();
    return;
  }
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
  // Four digits can identify either a year or a month and day, e.g. 1203.
  const compactMonthDay = /^\d{4}$/.test(raw) ? raw : "";
  return { text, compactMonthDay, date: validDate ? [year, month?.padStart(2, "0"), day?.padStart(2, "0")] : null };
}

function matchesBoardSearch(query, date, ...fields) {
  if (!query.text || fields.some(field => field.includes(query.text))) return true;
  if (!query.date || !isValidDateKey(date)) return false;
  const parts = date.split("-");
  return query.compactMonthDay === parts[1] + parts[2] ||
    query.date.every((part, index) => !part || part === parts[index]);
}

function createDayWorkspace(summary, grid, clearPaste, checkSelectedPhoto, extraPanel = null) {
  let scope;
  let activeDay;
  let revealActive = false;
  // The one extra thumbnail after the last day (한중 근경·전경) is not a day: it has no data-summary-day, so day
  // lists, counts and the remembered day never include it. Choosing it hides the day cards and shows extraPanel.
  let extraActive = false;
  const buttons = () => Array.from(summary.querySelectorAll("[data-summary-day]"));
  const extraButton = () => extraPanel ? summary.querySelector("[data-summary-extra]") : null;

  function prepare(nextScope, days, preferredDay) {
    const sameScope = scope === nextScope;
    if (!sameScope) {
      scope = nextScope;
      activeDay = preferredDay ?? days[0];
      extraActive = false;
      revealActive = true;
    } else if (!days.includes(activeDay)) {
      activeDay = days.filter(day => day < activeDay).pop() ?? days[0];
      revealActive = true;
    }
    return sameScope;
  }

  function focusSelected() {
    if (extraActive) return extraButton()?.focus({ preventScroll: true });
    buttons().find(button => Number(button.dataset.summaryDay) === activeDay)?.focus({ preventScroll: true });
  }

  function revealButton(button) {
    if (!button || !summary.clientWidth) return;
    const rail = summary.getBoundingClientRect();
    const edge = button.getBoundingClientRect();
    // The extra thumbnail stays pinned at the right edge while days scroll under it.
    const pinned = extraButton()?.parentElement;
    const reserve = pinned && !pinned.contains(button) && getComputedStyle(pinned).position === "sticky"
      ? pinned.getBoundingClientRect().width + 5 : 0;
    if (edge.left < rail.left) summary.scrollLeft += edge.left - rail.left;
    else if (edge.right > rail.right - reserve) summary.scrollLeft += edge.right - rail.right + reserve;
  }

  function sync() {
    const days = buttons();
    const extra = extraButton();
    if (!extra) extraActive = false;
    const activeIndex = days.findIndex(button => Number(button.dataset.summaryDay) === activeDay);
    const activeButton = extraActive ? extra : days[activeIndex];
    if (extra) {
      const pressed = String(extraActive);
      if (extra.getAttribute("aria-pressed") !== pressed) extra.setAttribute("aria-pressed", pressed);
      extra.tabIndex = extraActive || !days[activeIndex] ? 0 : -1;
    }
    if (extraPanel && extraPanel.hidden === extraActive) extraPanel.hidden = !extraActive;
    for (const button of days) {
      const selected = !extraActive && Number(button.dataset.summaryDay) === activeDay;
      const pressed = String(selected);
      const tabIndex = selected ? 0 : -1;
      if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
      if (button.tabIndex !== tabIndex) button.tabIndex = tabIndex;
    }
    for (const card of grid.querySelectorAll("[data-day-card]")) {
      const selected = !extraActive && Number(card.dataset.dayCard) === activeDay;
      if (card.hidden === selected) card.hidden = !selected;
      card.classList.toggle("is-day-active", selected);
    }
    if (revealActive && activeButton) {
      revealButton(activeButton);
      revealActive = false;
    }
    if (activeButton && !extraActive && checkSelectedPhoto) checkSelectedPhoto(activeDay);
  }

  function select(day, focus = false) {
    const button = buttons().find(item => Number(item.dataset.summaryDay) === day);
    if (!button) return;
    if (day !== activeDay || extraActive) {
      clearPaste();
      activeDay = day;
      extraActive = false;
      revealActive = true;
      sync();
    }
    if (focus) button.focus();
  }

  function selectExtra(focus = false) {
    const button = extraButton();
    if (!button) return;
    if (!extraActive) {
      clearPaste();
      extraActive = true;
      revealActive = true;
      sync();
    }
    if (focus) button.focus();
  }

  function step(direction, keyboard = false) {
    const days = buttons();
    if (extraActive) {
      if (direction > 0 || !days.length) return false;
      select(Number(days[days.length - 1].dataset.summaryDay));
      return true;
    }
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
      else if (extraPanel && event.target.closest("[data-summary-extra]")) selectExtra();
    });
    summary.addEventListener("keydown", event => {
      const button = event.target.closest("[data-summary-day]") || (extraPanel && event.target.closest("[data-summary-extra]"));
      if (!button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const extra = extraButton();
      const items = extra ? [...buttons(), extra] : buttons();
      const index = items.indexOf(button);
      const offsets = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : index + offsets[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      const target = items[Math.min(items.length - 1, Math.max(0, next))];
      if (target === extra) selectExtra(true);
      else select(Number(target.dataset.summaryDay), true);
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

  return { prepare, sync, select, selectExtra, isExtraActive: () => extraActive, bind, focusSelected };
}

function renderDayThumbnailContent(label, date, mediaStatus, photoStatus) {
  return `<span class="day-thumbnail-media"><span class="day-thumbnail-status">${escapeHtml(mediaStatus)}</span></span>
    <span class="day-thumbnail-meta">
      <strong>${escapeHtml(label)}</strong>
      <small>${escapeHtml(date)}</small>
      ${photoStatus === undefined ? "" : `<span class="summary-status">${escapeHtml(photoStatus)}</span>`}
    </span>`;
}

function setDayThumbnailRemoveLabel(button, label) {
  button.setAttribute("aria-label", `${label} 일차칸 삭제`);
  button.title = `${label} 일차칸 삭제`;
}

function dayThumbnailRemoveButton(label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "day-thumbnail-remove";
  setDayThumbnailRemoveLabel(button, label);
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

function updateSummerThumbnailPhoto(button, photoSource) {
  const media = button.querySelector(".day-thumbnail-media");
  // An event queued for the previous image must never read the new source.
  media.querySelector("img")?.remove();
  if (!photoSource) return;
  const image = document.createElement("img");
  image.className = "day-thumbnail-img";
  image.alt = "";
  image.crossOrigin = "anonymous";
  image.loading = "lazy";
  image.decoding = "async";
  image.setAttribute("src", photoSource);
  media.prepend(image);
}

function getSummerEditorWeatherView() {
  return {
    board: state, entries: state.entries, settings: state.settings,
    key: JSON.stringify([state.shareCode, state.pourDate, activePhotoType, isAdminMode, getCurrentCloudReadBlockReason()]),
  };
}

function updateSummerEditorWeather() {
  const view = getSummerEditorWeatherView();
  updateSummerSummaryWeather(view);
  if (activePhotoType === PHOTO_TYPES.CURING) {
    updateSummerDayGridWeather(view);
    updateSummerPrintWeather(view);
  }
}

function matchesSummerEditorWeatherView(previous, next) {
  return previous?.board === next.board && previous.entries === next.entries &&
    previous.settings === next.settings && previous.key === next.key;
}

function getSummerOverviewBoard() {
  return state.shareCode && !getCurrentCloudReadBlockReason() ? state : null;
}

function getSummerOverviewWeatherKey(progress) {
  if (!progress) return "";
  const rain = getWorkspaceBoardRainDisplay(progress.completed, progress.weatherPending, isAdminMode);
  return JSON.stringify([progress.completed, progress.total, rain.status, rain.pendingWithoutPhotos]);
}

function updateSummerSummaryWeather(view) {
  const previous = renderedSummerSummary;
  const board = getSummerOverviewBoard();
  const progress = board && getBoardCuringProgress(board);
  if (!matchesSummerEditorWeatherView(previous?.weatherView, view) ||
      previous.weatherKey !== getSummerOverviewWeatherKey(progress) ||
      previous.items.some(({ day, complete }) =>
        getEntryCompletionDisplay(state.entries[day], activePhotoType, day, state.pourDate).complete !== complete)) renderSummary();
}

// index.html reserves the default day workspace before this script runs; the first real render replaces it in the same task.
const startupDayPlaceholders = new Set(["summaryList", "dayGrid"]);
function clearStartupDayPlaceholders(...ids) {
  for (const id of ids.length ? ids : startupDayPlaceholders) {
    if (!startupDayPlaceholders.delete(id)) continue;
    for (const node of document.querySelectorAll(`#${id} > [data-startup-placeholder]`)) node.remove();
  }
}

function renderSummary() {
  clearStartupDayPlaceholders("summaryList");
  const progress = renderSummerBoardOverview();
  const summary = elements.summaryList;
  const photoType = activePhotoType;
  const slots = days(photoType);
  const focused = document.activeElement;
  const thumbFocus = summary.contains(focused);
  const preferred = slots.filter(day => {
    const url = getTypedPhoto(getEntry(day), photoType).photoUrl;
    return url && photoAvailability.get(url) !== false;
  }).pop();
  const sameScope = summerDayWorkspace.prepare(`${state.shareCode}:${photoType}`, slots, preferred);
  const canRemove = Boolean(isAdminMode && state.shareCode && photoType === PHOTO_TYPES.CURING && slots.length > 1);
  const items = slots.map(day => {
    const entry = getEntry(day);
    const rainHold = photoType === PHOTO_TYPES.CURING && isRainHoldEntry(entry);
    const { complete, statusText } = getEntryCompletionDisplay(entry, photoType, day, state.pourDate);
    const photo = getTypedPhoto(entry, photoType);
    const url = statusText === PHOTO_UNAVAILABLE_TEXT ? "" : photo.photoUrl;
    return {
      day, complete, rainHold,
      label: getPhotoSlotLabel(day, photoType),
      date: getPhotoSlotCompactLabel(day, photoType),
      mediaStatus: url ? "" : hasTypedPhotoAttachment(photo) ? PHOTO_UNAVAILABLE_TEXT : rainHold ? RAIN_HOLD_THUMBNAIL_TEXT : PHOTO_MISSING_TEXT,
      photoStatus: url && statusText === "사전등록·미집계" ? statusText : "",
      photoSource: url ? String(url) : "",
    };
  });
  const previous = renderedSummerSummary;
  const reset = !sameScope || previous?.items.length !== items.length ||
    items.some(({ day }, index) => day !== previous.items[index].day);
  if (reset) {
    summary.innerHTML = items.map(({ day, complete, rainHold, label, date, mediaStatus, photoStatus }) => `<div class="day-thumbnail-slot">
      <button class="summary-item day-thumbnail ${complete ? "done" : ""} ${rainHold ? "rain-hold" : ""}" type="button" data-summary-day="${day}" aria-controls="dayCard-${day}">
        ${renderDayThumbnailContent(label, date, mediaStatus, photoStatus)}
      </button>
    </div>`).join("");
  }
  const hadRemove = !reset && previous.canRemove;
  items.forEach((item, index) => {
    const slot = summary.children[index];
    const button = slot.firstElementChild;
    const before = reset ? item : previous.items[index];
    if (item.label !== before.label) button.querySelector("strong").textContent = item.label;
    if (item.date !== before.date) button.querySelector("small").textContent = item.date;
    if (item.complete !== before.complete) button.classList.toggle("done", item.complete);
    if (item.rainHold !== before.rainHold) button.classList.toggle("rain-hold", item.rainHold);
    if (item.mediaStatus !== before.mediaStatus) button.querySelector(".day-thumbnail-status").textContent = item.mediaStatus;
    if (item.photoStatus !== before.photoStatus) button.querySelector(".summary-status").textContent = item.photoStatus;
    if (item.photoSource !== (reset ? "" : before.photoSource)) updateSummerThumbnailPhoto(button, item.photoSource);
    if (canRemove && !hadRemove) {
      const remove = dayThumbnailRemoveButton(item.label);
      remove.dataset.removeDay = String(item.day);
      slot.append(remove);
    } else if (hadRemove && !canRemove) {
      slot.lastElementChild.remove();
    } else if (canRemove && item.label !== before.label) {
      setDayThumbnailRemoveLabel(slot.lastElementChild, item.label);
    }
  });
  renderedSummerSummary = { items, canRemove, weatherView: getSummerEditorWeatherView(), weatherKey: getSummerOverviewWeatherKey(progress) };
  summerDayWorkspace.sync();
  if (sameScope && thumbFocus && !focused.isConnected) summerDayWorkspace.focusSelected();
}

function renderSummerBoardOverview() {
  const board = getSummerOverviewBoard();
  const progress = board && getBoardCuringProgress(board);
  renderSelectedBoardOverview("서중", board, progress, isAdminMode);
  return progress;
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

function setDayGridPhoto(preview, photoSource, unavailable) {
  preview.querySelector("img").setAttribute("src", photoSource);
  preview.querySelector(".photo-load-message").hidden = !unavailable;
}

function createDayGridCards(cards) {
  const template = document.createElement("template");
  template.innerHTML = cards.map(card => card.day
    ? `<article class="${card.className}" id="dayCard-${card.day}" data-day-card="${card.day}">${card.sections.join("")}</article>`
    : card.html).join("");
  cards.forEach(({ photoSource, unavailable }, index) => {
    if (photoSource) setDayGridPhoto(template.content.children[index].querySelector(".photo-preview"), photoSource, unavailable);
  });
  return template.content;
}

function createDayGridSections(changes) {
  const template = document.createElement("template");
  template.innerHTML = changes.map(change => change.html).join("");
  const sections = Array.from(template.content.children);
  changes.forEach(({ photoSource, unavailable }, index) => {
    if (photoSource) setDayGridPhoto(sections[index], photoSource, unavailable);
  });
  return sections;
}

function updateDayGridCards(cards, sameBoardAndType, retryUnavailablePhotos) {
  const grid = elements.dayGrid;
  const currentCards = grid.children;
  if (!sameBoardAndType || currentCards.length !== cards.length || cards.some((next, index) => {
    const card = currentCards[index];
    return next.day !== card.dataset.dayCard || (next.sections && card.children.length !== next.sections.length);
  })) {
    grid.replaceChildren(createDayGridCards(cards));
    return true;
  }

  const changes = [];
  let classesChanged = false;
  cards.forEach((next, index) => {
    const card = currentCards[index];
    const previous = renderedDayGrid.cards[index];
    if (!next.sections) {
      if (previous?.html !== next.html) changes.push({ section: card, html: next.html });
      return;
    }
    const wasUnavailable = card.classList.contains("photo-unavailable");
    const className = card.classList.contains("is-day-active") ? `${next.className} is-day-active` : next.className;
    if (card.className !== className) {
      card.className = className;
      classesChanged = true;
    }
    next.sections.forEach((html, sectionIndex) => {
      const section = card.children[sectionIndex];
      const isPreview = sectionIndex === 1;
      const retry = retryUnavailablePhotos && isPreview && next.unavailable && Boolean(section.querySelector("img"));
      if (retry || previous?.sections?.[sectionIndex] !== html || (isPreview && previous?.photoSource !== next.photoSource)) {
        changes.push({ section, html, photoSource: isPreview ? next.photoSource : "", unavailable: next.unavailable, retry });
      } else if (isPreview && wasUnavailable !== next.unavailable) {
        const notice = section.querySelector(".photo-load-message");
        if (notice) notice.hidden = !next.unavailable;
      }
    });
  });
  if (!changes.length) return classesChanged;

  const sections = createDayGridSections(changes);
  changes.forEach(({ section, retry }, index) => {
    if (retry || !section.isEqualNode(sections[index])) section.replaceWith(sections[index]);
  });
  return true;
}

function updateSummerDayGridWeather(view) {
  if (isFilePickerOpen) {
    pendingSummerDayGridWeather = true;
    return;
  }
  pendingSummerDayGridWeather = false;
  const previous = renderedDayGrid;
  const slots = days();
  const elementsByDay = elements.dayGrid.children;
  if (!matchesSummerEditorWeatherView(previous?.weatherView, view) ||
      elementsByDay.length !== previous.cards.length ||
      slots.length !== previous.cards.filter(card => card.day).length ||
      slots.some((day, index) => String(day) !== previous.cards[index]?.day ||
        String(day) !== elementsByDay[index]?.dataset.dayCard)) {
    renderDayGrid({ retryUnavailablePhotos: false });
    return;
  }

  const weatherProofs = [];
  const completions = [];
  for (const [index, day] of slots.entries()) {
    const card = previous.cards[index];
    const element = elementsByDay[index];
    const entry = state.entries[day];
    const proof = renderWeatherProof(day, isRainHoldEntry(entry));
    if (proof !== card.weatherProof) {
      const target = element.firstElementChild?.querySelector(".weather-proof");
      if (!proof || !target) {
        renderDayGrid({ retryUnavailablePhotos: false });
        return;
      }
      weatherProofs.push({ card, target, html: proof });
    }
    const { complete, statusText } = getEntryCompletionDisplay(entry, activePhotoType, day, state.pourDate);
    const preRegistered = statusText === "사전등록·미집계";
    if (element.classList.contains("complete") !== complete || element.classList.contains("pre-registered") !== preRegistered) {
      completions.push({ element, complete, preRegistered });
    }
  }
  if (weatherProofs.length) {
    const proofs = createDayGridSections(weatherProofs);
    weatherProofs.forEach(({ card, target, html }, index) => {
      target.replaceWith(proofs[index]);
      card.weatherProof = html;
      card.sections[0] = renderDayCardHeader({ ...card.headerOptions, extra: html });
    });
  }
  for (const { element, complete, preRegistered } of completions) {
    element.classList.toggle("complete", complete);
    element.classList.toggle("pre-registered", preRegistered);
  }
}

function renderDayGrid({ retryUnavailablePhotos = true } = {}) {
  clearStartupDayPlaceholders("dayGrid");
  const focusedId = document.activeElement?.id;
  const restoreFocus = focusedId && elements.dayGrid.contains(document.activeElement);
  const photoType = activePhotoType;
  const typeConfig = getPhotoTypeConfig(photoType);
  const canEditSlots = isAdminMode && photoType === PHOTO_TYPES.CURING;
  const maxSlotCount = dbClient ? CLOUD_MAX_DAY_SLOT_COUNT : MAX_DAY_SLOT_COUNT;
  const usePicker = prefersPhotoPicker();
  const emptySlotTitle = usePicker ? PHOTO_PICK_SLOT_TITLE : PHOTO_PASTE_SLOT_TITLE;
  const emptySlotAction = usePicker ? PHOTO_PICK_SLOT_TITLE : "사진 붙여넣기 대상 선택";
  const cards = days(photoType)
    .map(day => {
      const entry = getEntry(day);
      const photo = getTypedPhoto(entry, photoType);
      const hasPhoto = Boolean(photo.photoUrl);
      const hasAttachment = hasTypedPhotoAttachment(photo);
      const rainHold = photoType === PHOTO_TYPES.CURING && isRainHoldEntry(entry);
      const emptyPhotoText = hasAttachment ? PHOTO_LOAD_ERROR_TEXT : getEmptyPhotoText(day, photoType);
      const slotLabel = getPhotoSlotLabel(day, photoType);
      const slotDateLabel = getPhotoSlotDateLabel(day, photoType);
      const completion = getEntryCompletionDisplay(entry, photoType, day, state.pourDate);
      const unavailable = completion.statusText === "사진 확인 필요";
      const unsupportedSlot = dbClient && day > CLOUD_MAX_DAY_SLOT_COUNT;
      const weatherButtons = photoType === PHOTO_TYPES.CURING
        ? `<button class="rain-toggle" type="button" data-rain-day="${day}" ${unsupportedSlot ? "disabled" : ""} aria-pressed="${rainHold}" title="${escapeAttribute(slotLabel)} 우천 대기 표시" aria-label="${escapeAttribute(slotLabel)} 우천 대기 표시">${renderWeatherHoldIcon("rain")}</button>`
        : "";
      const className = ["day-card", completion.complete && "complete", completion.statusText === "사전등록·미집계" && "pre-registered",
        unavailable && "photo-unavailable", rainHold && "rain-hold"].filter(Boolean).join(" ");
      const weatherProof = renderWeatherProof(day, rainHold);
      const headerOptions = { label: slotLabel, date: slotDateLabel, headingId: `dayHeading-${day}`, weatherButtons };
      const header = renderDayCardHeader({ ...headerOptions, extra: weatherProof });
      const preview = `
          <div class="photo-preview" data-photo-slot="${day}">
            ${
              hasPhoto
                ? `<button class="photo-preview-button" type="button" data-preview-day="${day}" data-preview-type="${escapeAttribute(photoType)}" title="${escapeAttribute(slotLabel)} 사진 크게 보기">
                    <img alt="${escapeAttribute(slotLabel)} ${escapeAttribute(typeConfig.label)} 사진" crossorigin="anonymous" loading="lazy" decoding="async">
                  </button><span class="photo-load-message" hidden>${PHOTO_LOAD_ERROR_TEXT}</span>`
                : `<button class="empty-photo ${rainHold ? "rain-hold" : ""}" type="button" data-paste-day="${day}" title="${emptySlotTitle}" aria-label="${escapeAttribute(`${slotLabel} ${typeConfig.label} ${emptySlotAction}`)}" ${unsupportedSlot ? "disabled" : ""}><span>${escapeHtml(emptyPhotoText)}</span></button>`
            }
          </div>`;
      const controls = `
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
                hasAttachment && isAdminMode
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
          </div>`;
      return { day: String(day), className, sections: [header, preview, controls], headerOptions, weatherProof, unavailable,
        photoSource: hasPhoto ? String(photo.photoUrl) : "" };
    });

  if (canEditSlots && getPhotoSlotList(photoType).length < maxSlotCount) {
    const addLabel = photoType === PHOTO_TYPES.TEMPERATURE ? "측정 추가" : "일차 추가";
    const html = `
      <article class="day-card add-slot-card admin-only">
        <button type="button" class="add-slot-button" data-add-slot="${escapeAttribute(photoType)}" title="${escapeAttribute(addLabel)}">
          <span class="add-slot-plus" aria-hidden="true">＋</span>
          <span>${escapeHtml(addLabel)}</span>
        </button>
      </article>
    `;
    cards.push({ html });
  }

  const sameBoardAndType = renderedDayGrid?.shareCode === state.shareCode && renderedDayGrid.photoType === photoType;
  const changed = updateDayGridCards(cards, sameBoardAndType, retryUnavailablePhotos);
  renderedDayGrid = { shareCode: state.shareCode, photoType, cards, weatherView: getSummerEditorWeatherView() };
  pendingSummerDayGridWeather = false;
  if (!changed) return;
  summerDayWorkspace.sync();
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
    if (document.hidden) {
      onVisibility(false);
      return;
    }
    const rect = section.getBoundingClientRect();
    onVisibility(rect.top < window.innerHeight + margin && rect.bottom > -margin);
  };

  document.addEventListener("visibilitychange", refresh);
  if (typeof window.IntersectionObserver === "function") {
    const observer = new IntersectionObserver(entries => {
      onVisibility(!document.hidden && entries[entries.length - 1].isIntersecting);
    }, { rootMargin: `${margin}px 0px` });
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

let renderedSummerPrintWeather = null;

// The rain-hold cell prints only the hold text since 20261211-4, so arriving rain data no longer changes the print and
// no longer redraws it (until then each weather arrival rebuilt the preview of a board with a rain hold).
function updateSummerPrintWeather(view) {
  if (!matchesSummerEditorWeatherView(renderedSummerPrintWeather?.view, view)) renderPrintArea({ weather: { view } });
}

function renderPrintArea({ typing = false, weather } = {}) {
  renderedSummerPrintWeather = weather || { view: getSummerEditorWeatherView() };
  const dateIssue = getCurrentCloudBoardDateIssueReason();
  const checkingSharedBoard = currentCloudRead?.status === "pending" && isCurrentCloudRead(currentCloudRead);
  if (dateIssue || checkingSharedBoard || !state.shareCode || (dbClient && !state.boardId)) {
    cancelScheduledPrintPreview();
    printPreviewRenderToken += 1;
    const pending = checkingSharedBoard && !dateIssue;
    showPrintPreviewMessage(dateIssue || (pending ? "미리보기 준비 중" : PHOTO_PREVIEW_EMPTY_TEXT), { pending });
    return;
  }
  schedulePrintBodyFontPrefetch();
  const hasCurrentPreview = displayedPrintImages && displayedPrintBoardKey === state.shareCode &&
    displayedPrintPhotoType === activePhotoType && displayedPrintPourDate === state.pourDate;
  const countUnavailable = countObservedPrintPhotoFailures();

  // 화면 밖에 남아 있는 미리보기만 확인해, 다시 보일 때 오래된 출력이 최신처럼 보이지 않게 합니다.
  if (!isPrintPreviewNearViewport) {
    cancelScheduledPrintPreview();
    if (countUnavailable) {
      renderPrintPreviewImages([], countUnavailable);
    } else if (!hasCurrentPreview || !printImageSignaturesMatch(displayedPrintSignature, getPrintImageSignature())) {
      showPrintPreviewMessage("아래로 이동하면 미리보기를 준비합니다.", { pending: true, pages: getPrintPageGroups().length });
    } else {
      setPrintPreviewUpdating(false);
    }
    return;
  }

  const signature = getPrintImageSignature();
  if (printImageSignaturesMatch(printImageCache.signature, signature) && Array.isArray(printImageCache.images) &&
      !printImageCache.failedCount && !countUnavailable) {
    cancelScheduledPrintPreview();
    renderPrintPreviewImages(printImageCache.images);
    return;
  }

  if (countUnavailable) renderPrintPreviewImages([], countUnavailable);
  else if (hasCurrentPreview && printImageSignaturesMatch(displayedPrintSignature, signature)) setPrintPreviewUpdating(true);
  else showPrintPreviewMessage("미리보기 준비 중", { pending: true, pages: getPrintPageGroups().length });
  if (printImageSignaturesMatch(scheduledPrintPreviewSignature, signature)) return;
  cancelScheduledPrintPreview();
  const token = printPreviewRenderToken;
  if (Array.from(activePrintPreviewSignatures).some(([activeSignature, activeToken]) =>
    activeToken === token && printImageSignaturesMatch(activeSignature, signature))) return;
  scheduledPrintPreviewSignature = signature;
  printPreviewTimer = window.setTimeout(async () => {
    cancelScheduledPrintPreview();
    if (token !== printPreviewRenderToken || !isPrintPreviewNearViewport ||
        !printImageSignaturesMatch(signature, getPrintImageSignature())) return;
    activePrintPreviewSignatures.set(signature, token);
    let deferred = false;
    try {
      const { images, failedCount, signature: builtSignature, leftViewport } = await getPrintPageImages(token);
      deferred = leftViewport;
      if (token !== printPreviewRenderToken || !isPrintPreviewNearViewport ||
          !printImageSignaturesMatch(builtSignature, getPrintImageSignature())) return;
      renderPrintPreviewImages(images, failedCount);
    } catch (error) {
      console.error(error);
      if (token !== printPreviewRenderToken || !printImageSignaturesMatch(signature, getPrintImageSignature())) return;
      showPrintPreviewMessage("미리보기를 만들지 못했습니다.");
    } finally {
      if (activePrintPreviewSignatures.get(signature) === token) activePrintPreviewSignatures.delete(signature);
      if (deferred && token === printPreviewRenderToken && isPrintPreviewNearViewport &&
          printImageSignaturesMatch(signature, getPrintImageSignature())) {
        renderPrintArea();
      }
    }
  }, typing ? PRINT_PREVIEW_EDIT_DELAY_MS : 0);
}

const WORKSPACE_PREVIEW_LOADING_HEIGHT = "--preview-loading-height";

// A pending preview with a known page count shows that many blank A4 frames, so arriving pages fill them in place.
function setWorkspacePreviewMessage(area, message, { pending = false, visible = false, pages = 0 } = {}) {
  const body = area.parentElement;
  const current = area.firstElementChild;
  if (!pending) body.style.removeProperty(WORKSPACE_PREVIEW_LOADING_HEIGHT);
  else if (visible && current?.classList.contains("print-preview-page")) {
    body.style.setProperty(WORKSPACE_PREVIEW_LOADING_HEIGHT, `${body.offsetHeight}px`);
  }
  previewHeaders.delete(area);
  const slots = pending && Number.isInteger(pages) && pages > 0 ? pages : 0;
  if (area.childElementCount === Math.max(slots, 1) && current.classList.contains("print-render-loading") &&
      current.classList.contains("print-preview-slot") === slots > 0 && current.textContent === message) return;
  const notice = document.createElement("div");
  notice.className = slots ? "print-render-loading print-preview-slot" : "print-render-loading";
  notice.setAttribute("role", "status");
  notice.textContent = message;
  area.replaceChildren(notice, ...Array.from({ length: Math.max(slots - 1, 0) }, createWorkspacePreviewSlot));
}

function createWorkspacePreviewSlot() {
  const blank = document.createElement("div");
  blank.className = "print-preview-slot";
  blank.setAttribute("aria-hidden", "true");
  return blank;
}

function createWorkspacePreviewImage(src, position, label) {
  const image = document.createElement("img");
  image.className = "print-raster-page";
  image.width = Math.round(PRINT_PAGE_WIDTH_MM * PRINT_MM_SCALE_EXPORT);
  image.height = Math.round(PRINT_PAGE_HEIGHT_MM * PRINT_MM_SCALE_EXPORT);
  image.loading = position === 1 ? "eager" : "lazy";
  image.decoding = "async";
  image.alt = label;
  image.src = src;
  return image;
}

const previewHeaders = new WeakMap();

// formPages: 사진대지 쪽 바로 뒤(기상증빙 앞)의 한중 표준양식 쪽 수. 그 쪽에는 타설일 덧그림을 얹지 않습니다.
function renderWorkspacePreviewPages(area, pages, printContext, evidenceLabels = [], partial = false, formPages = 0, ledgerPages = 0) {
  const firstEvidence = pages.length - evidenceLabels.length;
  const firstForm = firstEvidence - formPages;
  const previousHeader = previewHeaders.get(area);
  const sameHeader = previousHeader && previousHeader.projectName === printContext.projectName &&
    previousHeader.pourPart === printContext.pourPart && previousHeader.date === printContext.pourDate;
  const frames = pages.map((src, index) => {
    const evidence = evidenceLabels[index - firstEvidence];
    // 한중 관리대장은 맨 앞 쪽입니다(ledgerPages). 부분 그리기 중에도 첫 쪽이면 관리대장입니다.
    const ledger = index < ledgerPages;
    const form = !evidence && !ledger && index >= firstForm && index < firstEvidence;
    const label = ledger ? "한중콘크리트 관리대장" : evidence || (form ? "한중콘크리트 양생관리 현황" : `사진대지 ${index + 1 - ledgerPages}쪽`);
    const existing = area.children[index];
    const image = existing?.firstElementChild;
    if (sameHeader && existing?.classList.contains("print-preview-page") &&
        image?.getAttribute("src") === src && image.alt === label) return existing;
    const frame = document.createElement("div");
    frame.className = "print-preview-page";
    if (ledger) frame.dataset.ledgerPage = "";
    else if (evidence) frame.dataset.forecastPage = "";
    else if (form) frame.dataset.formPage = "";
    else frame.dataset.photoPage = "";
    frame.append(createWorkspacePreviewImage(src, index + 1, label));
    return frame;
  });
  if (!sameHeader) previewHeaders.set(area, { projectName: printContext.projectName, pourPart: printContext.pourPart, date: printContext.pourDate });
  // A partial render keeps the space of the pages that are still being drawn: reserved blank frames stay,
  // and older pages beyond the new first page become blank frames of the same size.
  const reserved = partial ? Array.from(area.children).slice(frames.length).flatMap(node => {
    if (node.classList.contains("print-preview-slot")) return [node];
    return node.classList.contains("print-preview-page") ? [createWorkspacePreviewSlot()] : [];
  }) : [];
  const nodes = reserved.length ? [...frames, ...reserved] : frames;
  const existingCount = area.childElementCount;
  if (existingCount <= nodes.length && Array.from(area.children).every((frame, index) => frame === nodes[index])) {
    if (existingCount < nodes.length) area.append(...nodes.slice(existingCount));
  } else area.replaceChildren(...nodes);
  if (!partial) area.parentElement.style.removeProperty(WORKSPACE_PREVIEW_LOADING_HEIGHT);
  updateWorkspacePreviewPourDate(area);
}

function updateWorkspacePreviewPourDate(area) {
  const header = previewHeaders.get(area);
  if (!header || !isValidDateKey(header.date)) return;
  for (const frame of area.querySelectorAll("[data-photo-page]")) {
    let layer = frame.querySelector(".print-preview-pour-date");
    if (!layer && printPourDateVisible) {
      // 덧그림은 아래 쪽 그림과 같은 배율로 그립니다(한중 12px/mm, 서중은 화면 배율). 배율이 낮으면 바탕체가 작은
      // 크기용 모양으로 그려져, 켜는 순간 현장명까지 모양이 바뀌었습니다(사용자 지적 2026-12-21).
      const pageImage = frame.querySelector("img.print-raster-page");
      if (pageImage && !pageImage.complete) {
        const retry = () => updateWorkspacePreviewPourDate(area);
        pageImage.addEventListener("load", retry, { once: true });
        pageImage.addEventListener("error", retry, { once: true });
        continue;
      }
      const scale = pageImage?.naturalWidth > 0
        ? Math.round(100 * pageImage.naturalWidth / PRINT_PAGE_WIDTH_MM) / 100 : PRINT_MM_SCALE_EXPORT;
      if (header.layer && header.layerScale !== scale) header.layer = null;
      if (!header.layer) {
        const previousScale = printMmScale;
        printMmScale = scale;
        header.layerScale = scale;
        try {
          const rowY = getPrintProjectNameY();
          const top = Math.floor(rowY) - 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(printMm(PRINT_PAGE_WIDTH_MM));
          canvas.height = Math.ceil(printMm(5)) + 1;
          const ctx = getExportCanvasContext(canvas);
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.translate(0, -top);
          drawPrintProjectName(ctx, { projectName: header.projectName, pourDate: header.date, showPourDate: true });
          header.layer = document.createElement("img");
          header.layer.className = "print-preview-pour-date";
          header.layer.alt = `타설일 ${formatPrintDate(header.date)}`;
          // 쪽 그림에는 위아래 1px 테가 있어, 그림 안쪽 높이(틀 높이 - 2px) 기준으로 놓습니다.
          const ratio = top / Math.round(printMm(PRINT_PAGE_HEIGHT_MM));
          header.layer.style.top = `calc(${100 * ratio}% + ${1 - 2 * ratio}px)`;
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

function showPrintPreviewMessage(message, { pending = false, pages = 0 } = {}) {
  setPrintPreviewUpdating(pending);
  displayedPrintBoardKey = "";
  displayedPrintPhotoType = "";
  displayedPrintPourDate = "";
  displayedPrintSignature = "";
  displayedPrintImages = null;
  setWorkspacePreviewMessage(elements.printArea, message, { pending, visible: isPrintPreviewNearViewport, pages });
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

function getPrintImageSignature(printContext = null, exportSignature = false) {
  const photoType = printContext?.photoType || activePhotoType;
  const printSlots = getPrintSlots(photoType, printContext);
  const entriesSource = printContext?.entries || state.entries;
  const photoSources = [];
  const entries = printSlots.map((day) => {
    const entry = entriesSource?.[day] || {};
    const photo = getTypedPhoto(entry, photoType);
    const source = photo.photoUrl || "";
    const isStringSource = typeof source === "string";
    photoSources.push(isStringSource ? source : "");
    return [
      day,
      isStringSource ? null : source,
      photo.photoPath || "",
      photo.uploadedAt || "",
      photo.verifiedAt || "",
      photo.verifiedAtSource || "",
      photo.capturedAt || "",
      photoType === PHOTO_TYPES.CURING && isRainHoldEntry(entry),
    ];
  });

  const metadata = JSON.stringify({
    shareCode: printContext?.shareCode ?? state.shareCode,
    photoType,
    projectName: printContext?.projectName ?? state.projectName ?? "",
    pourPart: printContext?.pourPart ?? state.pourPart ?? "",
    pourDate: printContext?.pourDate ?? state.pourDate ?? "",
    showPourDate: exportSignature && (printContext?.showPourDate ?? printPourDateVisible),
    printSlots,
    entries,
    dayLabels: getNormalizedBoardSettings(printContext?.settings || state.settings).dayLabels,
    // 브라우저 확대/모니터 이동으로 화소 밀도가 바뀌면 미리보기를 다시 그립니다.
    previewScale: getPrintPreviewScale(),
  });
  return { metadata, photoSources };
}

function printImageSignaturesMatch(first, second) {
  if (first === second) return true;
  return Boolean(first && second && first.metadata === second.metadata &&
    first.photoSources.length === second.photoSources.length &&
    first.photoSources.every((source, index) => source === second.photoSources[index]));
}

function getPrintSlots(photoType = activePhotoType, printContext = null) {
  const normalizedType = normalizePhotoType(photoType);
  const entries = printContext?.entries || state.entries;
  const settings = printContext?.settings || state.settings;
  const slots = printContext?.slots || getPhotoSlotList(normalizedType, entries, settings);
  if (normalizedType === PHOTO_TYPES.CURING) return [...slots];

  return slots.filter((day) => hasTypedPhotoAttachment(getTypedPhoto(entries?.[day], normalizedType)));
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
  if (printImageSignaturesMatch(printImageCache.signature, signature) && Array.isArray(printImageCache.images) &&
      !printImageCache.failedCount && !countObservedPrintPhotoFailures()) {
    return { images: printImageCache.images, failedCount: printImageCache.failedCount || 0, signature };
  }

  const isCurrent = () => token === printPreviewRenderToken && !getCurrentCloudBoardDateIssueReason() &&
    printImageSignaturesMatch(getPrintImageSignature(), signature);
  let leftViewport = false;
  const result = await buildPrintPageImages({
    scale: getPrintPreviewScale(),
    quality: PRINT_PREVIEW_JPEG_QUALITY,
    printContext,
    preview: true,
    onFirstPhotoPage: page => {
      if (isCurrent() && isPrintPreviewNearViewport) {
        renderWorkspacePreviewPages(elements.printArea, [page], printContext, [], true);
      }
    },
    // 화면을 벗어나거나 출력 내용이 바뀌면 중단합니다. 같은 내용의 렌더 호출은 진행 중인 생성을 유지합니다.
    shouldAbort: () => {
      leftViewport = !isPrintPreviewNearViewport;
      return leftViewport || !isCurrent();
    },
  });
  if (result.aborted || !isCurrent()) return { images: [], failedCount: 0, signature: "", leftViewport };
  if (!result.failedCount && printImageSignaturesMatch(printImageCache.signature, signature) && !printImageCache.failedCount) {
    return { images: printImageCache.images, failedCount: 0, signature };
  }

  printImageCache = { signature, images: result.images, failedCount: result.failedCount };
  return { images: result.images, failedCount: result.failedCount, signature };
}

// PDF/인쇄는 원본을 다시 확인하고 인쇄 해상도의 페이지를 사용합니다.
async function getPrintExportImages(printContext = createPrintRenderContext()) {
  const result = await buildPrintPageImages({
    scale: PRINT_MM_SCALE_OUTPUT,
    quality: PRINT_EXPORT_JPEG_QUALITY,
    printContext,
  });
  return { images: result.images, failedCount: result.failedCount };
}

const summerPrintPageCache = new Map();
const summerPrintPageCacheLimit = 8;
const summerPrintPageCacheLengthLimit = 1_000_000;

function planSummerPrintPage(group, options) {
  const { scale, quality, printContext } = options;
  const { projectName, pourPart, pourDate, showPourDate, photoType, entries, settings,
    dayContent, dayPlaceholder } = printContext;
  const records = group.map(day => day ? getTypedPhoto(entries?.[day], photoType) : null);
  const canReuse = records.every(photo => {
    if (!photo?.photoUrl) return !photo?.photoPath;
    return typeof photo.photoUrl === "string" && photo.photoUrl.startsWith("data:image/jpeg;base64,/9j/");
  });
  if (!canReuse) return { group };
  const sources = records.map(photo => photo?.photoUrl || "");
  const labels = group.map(day => day ? [day, getPhotoSlotLabel(day, photoType, settings),
    isRainHoldEntry(entries?.[day]), dayContent?.[day], dayPlaceholder?.[day]] : null);
  const key = JSON.stringify([scale, quality, photoType, projectName, pourPart, pourDate, showPourDate, labels]);
  const cached = summerPrintPageCache.get(key);
  const image = cached && sources.every((source, index) => source === cached.sources[index]) ? cached.image : undefined;
  return { group, key, sources, image };
}

async function getSummerPrintPage({ group, key, sources, image: cached }, photos, options) {
  const image = cached ?? await createPrintPageImage(group, photos, options.printContext.photoType, options);
  if (key && image.startsWith("data:image/jpeg;base64,") &&
      image.length + sources.reduce((length, source) => length + source.length, 0) <= summerPrintPageCacheLengthLimit) {
    summerPrintPageCache.delete(key);
    summerPrintPageCache.set(key, { sources, image });
    if (summerPrintPageCache.size > summerPrintPageCacheLimit) summerPrintPageCache.delete(summerPrintPageCache.keys().next().value);
  }
  return image;
}

async function buildPrintPageImages({ scale, quality, shouldAbort = null, printContext = createPrintRenderContext(),
  preview = false, onFirstPhotoPage = null } = {}) {
  const photoType = printContext.photoType;
  const options = { scale, quality, printContext };
  const pages = getPrintPageGroups(photoType, printContext).map(group => planSummerPrintPage(group, options));
  const skippedSources = new Map();
  if (preview) {
    for (const { group, sources, image } of pages) {
      if (!image) continue;
      group.forEach((day, index) => {
        const source = sources[index];
        if (source && photoAvailability.get(source) === true) skippedSources.set(day, source);
      });
    }
  }
  const photos = await loadPrintPhotos(photoType, printContext, skippedSources);
  if (shouldAbort && shouldAbort()) return { images: [], failedCount: 0, aborted: true };

  const failedCount = countPrintPhotoFailures(photos);
  if (failedCount > 0) return { images: [], failedCount, aborted: false };
  const images = [];
  for (const page of pages) {
    // 페이지를 하나씩 순차 처리해 한 번에 여러 캔버스가 메모리에 남지 않게 합니다.
    images.push(await getSummerPrintPage(page, photos, options));
    if (shouldAbort && shouldAbort()) return { images: [], failedCount: 0, aborted: true };
    if (images.length === 1 && pages.length > 1 && onFirstPhotoPage && !countObservedPrintPhotoFailures()) {
      onFirstPhotoPage(images[0]);
    }
  }

  const lateFailures = Array.from(skippedSources.values()).filter(source => photoAvailability.get(source) === false).length;
  if (lateFailures) return { images: [], failedCount: lateFailures, aborted: false };
  return { images, failedCount, aborted: false };
}

async function loadPrintPhotos(photoType = activePhotoType, printContext = null, skippedSources = new Map()) {
  const normalizedType = normalizePhotoType(photoType);
  const entries = printContext?.entries || state.entries;
  const slots = getPrintSlots(normalizedType, printContext);
  let changed = false;
  const readPhoto = async day => {
    const { photoUrl, photoPath } = getTypedPhoto(entries?.[day], normalizedType);
    if (!photoUrl) return [day, { image: null, failed: Boolean(photoPath) }];
    const image = await loadPrintPhoto(photoUrl);
    if (!printContext || printContext.shareCode === state.shareCode) {
      const wasUnavailable = photoAvailability.get(photoUrl) === false;
      recordPhotoAvailability(photoUrl, Boolean(image));
      changed ||= wasUnavailable !== !image;
    }
    return [day, { image, failed: !image }];
  };
  const photoPairs = await Promise.all(slots.filter(day => !skippedSources.has(day)).map(readPhoto));
  const needsRecheck = slots.filter(day => skippedSources.has(day) && photoAvailability.get(skippedSources.get(day)) !== true);
  if (needsRecheck.length) photoPairs.push(...await Promise.all(needsRecheck.map(readPhoto)));
  if (changed) refreshPhotoAvailabilityDisplay();

  return Object.fromEntries(photoPairs);
}

function countObservedPrintPhotoFailures() {
  return getPrintSlots().filter((day) =>
    isTypedPhotoUnavailable(getTypedPhoto(state.entries[day], activePhotoType))).length;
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

  await ensurePrintTitleFont();
  await ensurePrintBodyFont();
  const canvas = drawPrintPage(group, photos, true, photoType, scale, options.printContext || null);
  return await canvasToJpegDataUrl(canvas, quality);
}

// The body font is settled once per page session, before the first photo page is drawn, so every page of the
// session (preview and PDF, and the page caches that serve both) has the same face. The shipped file is added to
// document.fonts only after it has fully loaded within the time limit: a face still loading would hold
// document.fonts.ready, which the 한중 output awaits, and could arrive between the pages of one PDF. On a timeout or a
// failure the device font is kept for the rest of the session, as before 20261212-1.
// 제목(사진대지·양생관리 현황): HY헤드라인M. 윈도 크롬은 설치된 이 글꼴을 font-family 이름으로는 못 찾고 local()로만
// 찾습니다(2026-12-17 확인, 2026-12-21 사진대지 제목도 그래서 맑은 고딕 900으로 나오던 것을 고침). 한 가지 굵기뿐이라 굵게를
// 주지 않습니다(주면 가짜 굵게). 없는 기기는 맑은 고딕 굵게(예전과 같음). 본문 글꼴처럼 첫 쪽을 그리기 전에 정합니다.
const PRINT_TITLE_FONT_ALIAS = "HotConc Print Title";
let printTitleFontPromise = null;
let printTitleFontLoaded = false;
function ensurePrintTitleFont() {
  printTitleFontPromise ||= (async () => {
    try {
      if (typeof FontFace !== "function" || !document.fonts?.add) return;
      const face = new FontFace(PRINT_TITLE_FONT_ALIAS, 'local("HY헤드라인M"), local("HYHeadLine-Medium")');
      // 설치 글꼴(local)이라 보통 바로 끝나지만, 끝나지 않는 기기에서 출력이 멈추지 않게 3초까지만 기다립니다.
      let timer = 0;
      const loaded = await Promise.race([face.load(),
        new Promise(resolve => { timer = window.setTimeout(() => resolve(null), 3000); })]).finally(() => window.clearTimeout(timer));
      if (!loaded) return;
      document.fonts.add(face);
      printTitleFontLoaded = true;
    } catch { /* 맑은 고딕 굵게로 그립니다. */ }
  })();
  return printTitleFontPromise;
}

function getPrintTitleFont(fontPx, fallbackWeight = "900") {
  return printTitleFontLoaded ? `${fontPx}px "${PRINT_TITLE_FONT_ALIAS}", "Malgun Gothic", sans-serif`
    : `${fallbackWeight} ${fontPx}px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
}

function ensurePrintBodyFont() {
  printBodyFontPromise ||= loadPrintBodyFont();
  return printBodyFontPromise;
}

async function loadPrintBodyFont() {
  let face;
  try {
    if (hasLocalPrintBodyFont() || typeof FontFace !== "function" || !document.fonts?.add) return;
    face = new FontFace(PRINT_BODY_FONT_ALIAS, `url(${PRINT_BODY_FONT_URL}) format("woff2")`);
  } catch {
    return;
  }
  let timer = 0;
  try {
    const loaded = await Promise.race([
      face.load(),
      new Promise((resolve) => { timer = window.setTimeout(resolve, PRINT_BODY_FONT_TIMEOUT_MS, null); }),
    ]);
    if (loaded) document.fonts.add(loaded);
    else console.warn("인쇄 글꼴을 제한 시간 안에 받지 못해 기기 글꼴로 그립니다.");
  } catch (error) {
    console.warn("인쇄 글꼴을 불러오지 못해 기기 글꼴로 그립니다.", error);
  } finally {
    window.clearTimeout(timer);
  }
}

// 바탕체 or 함초롬바탕 is on the device when naming it changes the width of a Hangul+Latin line against two different
// generic families. document.fonts.check() cannot tell: it answers true for any installed-or-not local name.
let printBodyFontLocalCache;
function printBodyFontIsLocal() {
  if (printBodyFontLocalCache === undefined) printBodyFontLocalCache = typeof document !== "undefined" && hasLocalPrintBodyFont();
  return printBodyFontLocalCache;
}

function hasLocalPrintBodyFont() {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return true;
  const sample = "사진대지 위치 내용 양생 대기 일차 Batang WMwil 0123";
  return ["monospace", "serif"].some((generic) => {
    ctx.font = `40px ${generic}`;
    const plain = ctx.measureText(sample).width;
    ctx.font = `40px "Batang", "HCR Batang", ${generic}`;
    return ctx.measureText(sample).width !== plain;
  });
}

// The final list and an opened board start the font early, so a phone's first preview or PDF does not wait for it. Same rule as the
// 한중 evidence prefetch: not with data saver on, offline, or in a background tab (a failed try would settle the
// session on the device font).
function schedulePrintBodyFontPrefetch() {
  if (printBodyFontPromise || printBodyFontPrefetchTimer || navigator.connection?.saveData) return;
  printBodyFontPrefetchTimer = window.setTimeout(() => {
    printBodyFontPrefetchTimer = 0;
    if (document.hidden || navigator.onLine === false) return;
    void ensurePrintBodyFont();
  }, PRINT_BODY_FONT_PREFETCH_DELAY_MS);
}

// 쪽 그림의 JPEG 변환(픽셀 읽기·압축)을 화면 스레드 밖의 작업자에서 합니다(사용자 지시 2026-12-14 ‘멈추는 0.4초도 없애 봐’).
// 같은 픽셀·같은 품질이라 결과 바이트가 toBlob과 같고, 작업자·OffscreenCanvas가 없거나 실패·15초 초과면 null을 돌려
// 예전 toBlob 경로를 그대로 씁니다. PC 실행본(file://)에서도 열리도록 작업자는 글에서 만든 blob 주소입니다.
const pageJpegWorker = (() => {
  let worker = null;
  let unavailable = false;
  let sequence = 0;
  const waiting = new Map();
  const source = `onmessage = async (event) => {
    const { id, bitmap, quality } = event.data;
    try {
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      bitmap.close();
      postMessage({ id, blob: await canvas.convertToBlob({ type: "image/jpeg", quality }) });
    } catch (error) {
      postMessage({ id, error: String(error && error.message || error) });
    }
  };`;
  const settleAll = () => { for (const done of waiting.values()) done(null); waiting.clear(); };
  function start() {
    if (worker || unavailable) return worker;
    try {
      if (typeof Worker !== "function" || typeof OffscreenCanvas !== "function" || typeof createImageBitmap !== "function" ||
          typeof OffscreenCanvas.prototype.convertToBlob !== "function") throw new Error("unsupported");
      worker = new Worker(URL.createObjectURL(new Blob([source], { type: "text/javascript" })));
      worker.onmessage = (event) => {
        const done = waiting.get(event.data?.id);
        if (!done) return;
        waiting.delete(event.data.id);
        done(event.data.blob instanceof Blob ? event.data.blob : null);
      };
      worker.onerror = () => { unavailable = true; worker?.terminate(); worker = null; settleAll(); };
    } catch {
      unavailable = true;
      worker = null;
    }
    return worker;
  }
  async function encode(canvas, quality) {
    if (!start()) return null;
    let bitmap;
    try {
      bitmap = await createImageBitmap(canvas);
    } catch {
      return null;
    }
    if (!worker) { bitmap.close(); return null; }
    return new Promise((resolve) => {
      const id = ++sequence;
      const timer = window.setTimeout(() => { waiting.delete(id); resolve(null); }, 15000);
      waiting.set(id, (blob) => { window.clearTimeout(timer); resolve(blob); });
      try {
        worker.postMessage({ id, bitmap, quality }, [bitmap]);
      } catch {
        waiting.delete(id);
        window.clearTimeout(timer);
        bitmap.close();
        resolve(null);
      }
    });
  }
  return { encode, get used() { return Boolean(worker); } };
})();

async function canvasToJpegDataUrl(canvas, quality) {
  try {
    let dataUrl = "";
    try {
      const offThread = await pageJpegWorker.encode(canvas, quality);
      dataUrl = offThread?.type === "image/jpeg" && offThread.size > 0
        ? await blobToDataUrl(offThread)
        : await blobToDataUrl(await canvasToJpegBlob(canvas, quality));
    } catch (error) {
      if (canvasReadDenied(error)) throw error;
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

    const ctx = getExportCanvasContext(canvas);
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
  ctx.font = getPrintTitleFont(fontPx);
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
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  // 현장명·타설일도 내용(13pt)과 같은 모양으로 그립니다(사용자 지시 2026-12-14 ‘현장명 및 타설일에도 적용’; 같은 날 앞서
  // ‘원래 모양으로’ 했던 바탕체 작은 크기 글자를 바꿈). 재는 것도 그리는 방식과 같게 합니다.
  const measurer = getPrintTextMeasurer(ctx, fontPx);
  const { text, date, maxWidth, siteWidth } = getPrintProjectNameLine(
    measurer, printContext?.projectName ?? state.projectName ?? DEFAULT_PROJECT_NAME,
    printContext?.pourDate ?? state.pourDate, printContext?.showPourDate ?? printPourDateVisible, printMmScale,
  );
  const truncated = measurer.measureText(text).width > siteWidth;
  fillPrintBodyText(ctx, fitPrintCanvasText(measurer, text, siteWidth, truncated ? "…" : ""), tableX, textY, fontPx);
  if (date) {
    ctx.textAlign = "right";
    fillPrintBodyText(ctx, date, tableX + maxWidth, textY, fontPx);
  }
  ctx.restore();
}

function getPrintProjectNameLine(ctx, projectName, pourDate, showPourDate, scale) {
  const text = `□ ${normalizeProjectName(projectName)}`;
  const date = showPourDate && isValidDateKey(pourDate) ? `타설일 ${formatPrintDate(pourDate)}` : "";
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
  drawCenteredPrintText(ctx, "위  치", x, infoY, labelW, infoH, 13, PRINT_BODY_FONT_FAMILY);
  drawPrintMainTextCanvas(ctx, printContext?.pourPart ?? state.pourPart ?? "", x + labelW, infoY, mainW, infoH);
  drawCenteredPrintText(
    ctx,
    getPhotoSlotLabel(day, photoType, printContext?.settings || state.settings),
    x + labelW + mainW,
    infoY,
    dayW,
    infoH,
    13,
    PRINT_BODY_FONT_FAMILY
  );
  drawCenteredPrintText(ctx, "내  용", x, contentY, labelW, contentH, 13, PRINT_BODY_FONT_FAMILY);
  // 서중 우천 대기 일차의 내용은 ‘우천 대기’(사용자 2026-12-23 ‘습윤양생은 우천 대기로 바꿔’). 양생 사진을 넣으면 대기가 풀립니다.
  const holdEntry = printContext ? printContext.entries?.[day] : getEntry(day);
  const content = printContext?.dayContent?.[day]
    ?? (normalizePhotoType(photoType) === PHOTO_TYPES.CURING && isRainHoldEntry(holdEntry) ? RAIN_HOLD_CONTENT_TEXT : getPhotoTypeConfig(photoType).contentText);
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
    drawCenteredPrintText(ctx, "사진 불러오기 실패", photoX, photoY, photoW, photoH, 13, PRINT_BODY_FONT_FAMILY);
  } else {
    const entry = printContext ? printContext.entries?.[day] : undefined;
    const sourceEntry = printContext ? entry : getEntry(day);
    if (normalizePhotoType(photoType) === PHOTO_TYPES.CURING && isRainHoldEntry(sourceEntry)) {
      // Only the hold text is printed (사용자 지시 2026-12-11 “문구 찍지 말라고”): until 20261211-3 the cell also printed
      // the weather check state (‘우천 현장확인’, ‘우천 자료없음’, ‘우천예정·미집계’, ‘우천 확인중’) and an older-data note.
      drawCenteredPrintText(ctx, RAIN_HOLD_TEXT, photoX, photoY, photoW, photoH, 13, PRINT_BODY_FONT_FAMILY);
    } else {
      drawCenteredPrintText(
        ctx,
        printContext?.dayPlaceholder?.[day] ?? getPrintMissingPhotoText(day, photoType, entry, Boolean(printContext)),
        photoX,
        photoY,
        photoW,
        photoH,
        13,
        PRINT_BODY_FONT_FAMILY
      );
    }
  }

  ctx.restore();
}

// The whole photo is stretched to its 120×80 box, as when a photo is given the size 120×80 in the 한글 photo sheet:
// nothing is cut and nothing is added, so a portrait photo looks wider (사용자 결정 2026-12-11 “한글에서 사진대지에 사진
// 넣었을 때 120x80” → ‘자르지 않고 늘리기’). The photo card on screen shows the same (styles.css: object-fit: fill).
function drawCuringPrintPhoto(ctx, image, x, y, width, height) {
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  if (!(sourceWidth > 0 && sourceHeight > 0)) throw new Error("출력 사진 크기를 확인하지 못했습니다.");
  ctx.drawImage(image, 0, 0, sourceWidth, sourceHeight, x, y, width, height);
}

function drawCenteredPrintText(ctx, text, x, y, width, height, fontPt, fontFamily) {
  const horizontalInset = printMm(0.6);
  const verticalInset = printMm(0.2);
  const measureCtx = getPrintTextMeasureContext(fontPt, fontFamily);
  const measureWidth = ((width - horizontalInset * 2) / printMmScale) * PRINT_MM_SCALE_EXPORT;
  // A "\n" starts another line, centred around the middle of the cell (the photo box's 기온 상승 hold).
  const lines = String(text || "").split("\n").map((line) => {
    const isTooWide = measureCtx.measureText(line).width > measureWidth;
    return fitPrintCanvasText(measureCtx, line, measureWidth, isTooWide ? "…" : "");
  });
  const fontPx = printPt(fontPt);
  const lineHeight = fontPx * 1.5;
  const startY = y + height / 2 - ((lines.length - 1) * lineHeight) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + horizontalInset, y + verticalInset, width - horizontalInset * 2, height - verticalInset * 2);
  ctx.clip();
  ctx.fillStyle = "#000000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, index) => fillPrintBodyText(ctx, line, x + width / 2, startY + index * lineHeight, fontPx, fontFamily));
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
  // 줄을 나눠 쓴 2·3줄은 넘치는 줄만 자간(-5%까지) → 장평(80%까지) 순으로 좁혀 글자 높이를 지킵니다(사용자 결정
  // 2026-12-15 시안 ‘다’, 2026-12-17 자간 시안 가·나·다를 단계로). 크기 고르기·말줄임·그리기가 모두 getPrintLineFit을 씁니다.
  const fitLines = explicitLineCount >= 2;

  ctx.save();
  const clipInsetX = printMm(0.15);
  const clipInsetY = printMm(0.2);
  ctx.beginPath();
  ctx.rect(x + clipInsetX, y + clipInsetY, width - clipInsetX * 2, height - clipInsetY * 2);
  ctx.clip();
  ctx.fillStyle = "#000000";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const lines = getPrintCanvasLines(measureCtx, text, measureWidth, maxLines, fitLines);
  const startY = y + height / 2 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, index) => {
    const fit = fitLines ? getPrintLineFit(measureCtx, line, measureWidth) : null;
    fillPrintBodyText(ctx, line, textX, startY + index * lineHeight, fontPx, PRINT_BODY_FONT_FAMILY,
      fit?.scaleX ?? 1, fit?.offsets ?? null);
  });

  ctx.restore();
}

// Windows 바탕체는 약 25px 이하에서 작은 크기용 글자(획이 굵고 영문·기호 폭이 좁은 다른 모양)로 그려집니다. 그래서 PDF에서
// 13pt(27.6px)만 원래 모양이고 11.5·10·9pt 타설부위와 11pt 현장명은 다른 글꼴처럼 보였습니다(사용자 지적 2026-12-14).
// 작은 글자도 이 크기 이상으로 재고 그린 뒤 줄여, 모든 크기를 같은 모양으로 씁니다. 고운바탕(휴대폰)에는 영향이 없습니다.
const PRINT_TEXT_OUTLINE_MIN_PX = 32;
const PRINT_TEXT_MIN_CONDENSE = 0.8;
// 자간 하한: 글자 크기의 -5%(한글 문서의 자간 좁히기와 같은 뜻, 글자 사이마다).
const PRINT_TEXT_MIN_TRACKING = -0.05;

function getPrintTextRenderFactor(fontPx) {
  return fontPx > 0 && fontPx < PRINT_TEXT_OUTLINE_MIN_PX ? PRINT_TEXT_OUTLINE_MIN_PX / fontPx : 1;
}

// 바탕체 '+'는 글자 칸(0.83em) 왼쪽에 붙어 있어(왼쪽 여백 0.05em, 오른쪽 0.26em) ‘10+660’이 ‘10+ 660’처럼 벌어져
// 보였습니다(사용자 지적 2026-12-21). 글자 칸·잰 폭·줄 맞춤은 그대로 두고 '+'만 칸 가운데로 옮겨 그립니다. 잉크가 이미
// 가운데인 글꼴(고운바탕 등)은 옮길 양이 0이라 예전과 같습니다. 반환값은 지금 글꼴에서 '+'를 오른쪽으로 옮길 양입니다.
function getPrintPlusNudge(ctx) {
  const align = ctx.textAlign;
  ctx.textAlign = "left";
  try {
    const metrics = ctx.measureText("+");
    const nudge = (metrics.width - metrics.actualBoundingBoxRight + metrics.actualBoundingBoxLeft) / 2;
    return Number.isFinite(nudge) && Math.abs(nudge) > metrics.width * 0.02 ? nudge : 0;
  } finally {
    ctx.textAlign = align;
  }
}

// ctx.fillText와 같되(정렬·기준선 그대로) '+'만 칸 가운데로 그립니다.
function fillPrintTextRun(ctx, text, x, y) {
  const value = String(text ?? "");
  const nudge = value.includes("+") ? getPrintPlusNudge(ctx) : 0;
  if (!nudge) return ctx.fillText(value, x, y);
  const align = ctx.textAlign;
  const width = ctx.measureText(value).width;
  let position = align === "right" || align === "end" ? x - width : align === "center" ? x - width / 2 : x;
  ctx.textAlign = "left";
  try {
    for (const run of value.split(/(\+)/)) {
      if (!run) continue;
      ctx.fillText(run, run === "+" ? position + nudge : position, y);
      position += ctx.measureText(run).width;
    }
  } finally {
    ctx.textAlign = align;
  }
}

// offsets: 자간을 준 줄의 글자별 시작 위치(글자 크기 배수, getPrintLineFit). 사파리의 letterSpacing 지원 차이를 피해
// 글자를 하나씩 그립니다. 없으면 예전처럼 한 번에 그립니다.
function fillPrintBodyText(ctx, text, x, y, fontPx, fontFamily = PRINT_BODY_FONT_FAMILY, scaleX = 1, offsets = null) {
  const factor = getPrintTextRenderFactor(fontPx);
  // 작은 크기용 모양이 따로 있는 것은 설치된 바탕체뿐이라, 바탕체가 없는 기기(고운바탕)는 예전처럼 변환으로 그립니다.
  if (factor !== 1 && printBodyFontIsLocal() && fillPrintBodyTextLayer(ctx, text, x, y, fontPx, fontFamily, scaleX, offsets, factor)) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX / factor, 1 / factor);
  ctx.font = `${fontPx * factor}px ${fontFamily}`;
  if (offsets) {
    const nudge = String(text).includes("+") ? getPrintPlusNudge(ctx) : 0;
    splitPrintTextChars(text).forEach((char, index) =>
      ctx.fillText(char, offsets[index] * fontPx * factor + (char === "+" ? nudge : 0), 0));
  } else {
    fillPrintTextRun(ctx, text, 0, 0);
  }
  ctx.restore();
}

// 캔버스 변환으로 줄여 그리면 Chrome은 줄인 뒤의 화소 크기로 글자 모양을 골라 작은 크기용 바탕체가 그대로 나왔습니다
// (Chrome 159, 2026-12-21 확인: 서중 미리보기(4~6px/mm)와 타설일 덧그림의 현장명이 PDF와 다른 모양). 그래서 큰 글자를
// 따로 그린 뒤 그림으로 줄여 붙입니다. 배치(정렬·기준선·장평·글자별 위치)는 위의 변환 방식과 같습니다.
// PDF·인쇄(12px/mm)는 9pt도 32px 이상이라 이 길로 오지 않습니다. 그리지 못하면 false(예전 방식으로 그림).
let printTextLayerCanvas = null;
function fillPrintBodyTextLayer(ctx, text, x, y, fontPx, fontFamily, scaleX, offsets, factor) {
  const value = String(text ?? "");
  if (!value || typeof document === "undefined") return !value;
  const align = ctx.textAlign;
  if (offsets && !["left", "start"].includes(align)) return false;
  const big = fontPx * factor;
  const font = `${big}px ${fontFamily}`;
  const layer = printTextLayerCanvas ||= document.createElement("canvas");
  let layerCtx;
  try { layerCtx = getExportCanvasContext(layer); } catch { return false; }
  layerCtx.font = font;
  const chars = offsets ? splitPrintTextChars(value) : null;
  const width = chars
    ? chars.reduce((end, char, index) => Math.max(end, offsets[index] * big + layerCtx.measureText(char).width), 0)
    : layerCtx.measureText(value).width;
  const pad = Math.ceil(big / 2);
  const layerW = Math.ceil(width) + pad * 2;
  const layerH = Math.ceil(big * 2) + pad * 2;
  if (!(layerW > 0 && layerH > 0) || layerW * layerH > 16e6) return false;
  layer.width = layerW;
  layer.height = layerH;
  layerCtx = layer.getContext("2d");
  layerCtx.clearRect(0, 0, layerW, layerH);
  layerCtx.font = font;
  layerCtx.fillStyle = ctx.fillStyle;
  layerCtx.textAlign = "left";
  layerCtx.textBaseline = ctx.textBaseline;
  const originY = pad + big;
  if (chars) {
    const nudge = value.includes("+") ? getPrintPlusNudge(layerCtx) : 0;
    chars.forEach((char, index) => layerCtx.fillText(char, pad + offsets[index] * big + (char === "+" ? nudge : 0), originY));
  } else fillPrintTextRun(layerCtx, value, pad, originY);
  const shift = align === "right" || align === "end" ? -width : align === "center" ? -width / 2 : 0;
  const sx = scaleX / factor;
  const sy = 1 / factor;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(layer, x + (shift - pad) * sx, y - originY * sy, layerW * sx, layerH * sy);
  ctx.restore();
  return true;
}

// 글자 단위(서로게이트 쌍·결합 문자를 깨지 않음).
let printTextSegmenter;
function splitPrintTextChars(text) {
  const value = String(text || "");
  if (printTextSegmenter === undefined) {
    printTextSegmenter = typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("ko", { granularity: "grapheme" }) : null;
  }
  return printTextSegmenter ? Array.from(printTextSegmenter.segment(value), (part) => part.segment) : Array.from(value);
}

// 한 줄이 maxWidth(측정 폭)에 들어가는 방법: 들어가면 그대로, 넘치면 넘치는 만큼만 ① 자간(글자 크기의 -5%까지)
// ② 장평(80%까지). fits가 false면 80%로도 넘칩니다(그 줄은 더 작은 글자나 말줄임). 폭은 글자별로 잰 합에 자간을 더한
// 값이고, 그리기는 같은 글자별 위치(offsets, 글자 크기 배수)를 씁니다.
function getPrintLineFit(measurer, text, maxWidth) {
  const natural = measurer.measureText(text).width;
  if (natural <= maxWidth) return { fits: true, tracking: 0, scaleX: 1, offsets: null, width: natural };
  const fontPx = measurer.fontPx;
  const chars = splitPrintTextChars(text);
  const advances = chars.map((char) => measurer.measureText(char).width);
  const sum = advances.reduce((total, value) => total + value, 0);
  const gaps = chars.length - 1;
  const need = sum - maxWidth;
  if (!(fontPx > 0) || gaps < 1 || need <= 0) {
    // 글자 사이가 없거나(한 글자) 글자별 합은 들어가는 드문 경우: 장평만 씁니다.
    const scaleX = maxWidth / natural;
    return { fits: scaleX >= PRINT_TEXT_MIN_CONDENSE - 1e-9, tracking: 0, scaleX, offsets: null, width: natural };
  }
  const tracking = -Math.min(need / gaps / fontPx, -PRINT_TEXT_MIN_TRACKING);
  const spacing = tracking * fontPx;
  const width = sum + gaps * spacing;
  const scaleX = width > maxWidth ? maxWidth / width : 1;
  const offsets = [];
  let position = 0;
  advances.forEach((advance) => {
    offsets.push(position / fontPx);
    position += advance + spacing;
  });
  return { fits: scaleX >= PRINT_TEXT_MIN_CONDENSE - 1e-9, tracking, scaleX, offsets, width };
}

function getPrintTextMeasurer(ctx, fontPx, fontFamily = PRINT_BODY_FONT_FAMILY) {
  const factor = getPrintTextRenderFactor(fontPx);
  const font = `${fontPx * factor}px ${fontFamily}`;
  return {
    fontPx,
    measureText(text) {
      // 측정 캔버스는 여럿이 함께 쓰므로 잴 때마다 글꼴을 다시 맞춥니다.
      ctx.font = font;
      return { width: ctx.measureText(text).width / factor };
    },
  };
}

function getPrintTextMeasureContext(fontPt, fontFamily = PRINT_BODY_FONT_FAMILY) {
  if (!printTextMeasureContext) {
    printTextMeasureContext = getExportCanvasContext(document.createElement("canvas"));
  }
  printTextMeasureContext.textAlign = "left";
  printTextMeasureContext.textBaseline = "middle";
  return getPrintTextMeasurer(printTextMeasureContext, printPtAtScale(fontPt, PRINT_MM_SCALE_EXPORT), fontFamily);
}

function getPrintCanvasFontPt(text, maxWidth = Infinity) {
  const segments = getExplicitPrintCanvasSegments(text);
  if (segments.length >= 3) return 9;
  if (segments.length === 2 && Number.isFinite(maxWidth)) {
    // 자간(-5%)·장평(80%)까지 좁혀 들어가면 그 크기를 씁니다. 더 긴 줄일 때만 글자 크기를 줄입니다.
    const candidates = [13, 11.5, 10, 9];
    return candidates.find((fontPt) => {
      const measureCtx = getPrintTextMeasureContext(fontPt);
      return segments.every((segment) => getPrintLineFit(measureCtx, segment, maxWidth).fits);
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

// fitLines: 줄을 나눠 쓴 줄은 getPrintLineFit으로 좁혀서도 넘칠 때만 말줄임합니다(위치·내용 칸).
function getPrintCanvasLines(ctx, value, maxWidth, maxLines, fitLines = false) {
  const segments = getExplicitPrintCanvasSegments(value);
  if (!segments.length) return [""];

  // 사용자가 줄바꿈 위치를 지정했으면 각 입력 줄을 출력 한 줄에 그대로 대응시킵니다.
  // 한 부위가 길더라도 다음 부위의 줄을 밀어내지 않고 해당 줄 안에서만 말줄임합니다.
  if (segments.length > 1) {
    const hasHiddenSegments = segments.length > maxLines;
    return segments.slice(0, maxLines).map((segment, index, visibleSegments) => {
      const isLastVisibleLine = index === visibleSegments.length - 1;
      if (fitLines) {
        const suffix = !getPrintLineFit(ctx, segment, maxWidth).fits || (hasHiddenSegments && isLastVisibleLine) ? "…" : "";
        return suffix ? fitPrintLineWithSuffix(ctx, segment, maxWidth, suffix) : segment;
      }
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

function fitPrintLineWithSuffix(measurer, text, maxWidth, suffix) {
  const chars = splitPrintTextChars(text);
  while (chars.length && !getPrintLineFit(measurer, `${chars.join("")}${suffix}`, maxWidth).fits) {
    chars.pop();
  }
  return `${chars.join("")}${suffix}`;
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

function hasRequiredSummerPrintInfo() {
  return Boolean(state.projectName?.trim() && state.pourPart?.trim() && isValidDateKey(state.pourDate));
}

function confirmPreparedOutput(signature) {
  if (showPrintDialogBlock() || showCurrentBoardActionBlock()) return false;
  if (printImageSignaturesMatch(signature, getPrintImageSignature(null, true)) && !isMetaInputDirty()) return true;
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
    if (!hasRequiredSummerPrintInfo()) {
      showToast("현장, 타설부위, 타설일을 입력한 뒤 출력해 주세요.");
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
    state.shareCode && hasRequiredSummerPrintInfo() && !getCurrentBoardActionBlockReason() &&
    !activePhotoMutationCount && !boardSettingsSaveCount &&
    !isMetaSaveInProgress && !metaSavePromise &&
    !countObservedPrintPhotoFailures() &&
    !isMetaInputDirty() && printImageSignaturesMatch(printImageCache.signature, getPrintImageSignature()) &&
    !printImageCache.failedCount && printImageCache.images.length &&
    displayedPrintImages === printImageCache.images && !elements.printArea.hasAttribute("aria-busy") &&
    previewImages.length === printImageCache.images.length &&
    previewImages.every((image) => image.complete && image.naturalWidth > 0));
  document.body.classList.toggle("print-blocked", !ready);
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

function photoPdfFilename(pourPart, suffix, projectName = "") {
  const clean = value => getExplicitPrintCanvasSegments(value).join("_")
    .replace(/[\u0000-\u001f\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim()
    .replace(/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?=\.)/i, "_$&");
  const site = clean(projectName);
  const part = clean(pourPart);
  const end = `_${suffix}.pdf`;
  const encoder = new TextEncoder();
  // Leave room for the browser's duplicate-download counter on 255-byte filesystems.
  const budget = 240 - encoder.encode(end).length;
  const fit = (label, bytes) => {
    const { read } = encoder.encodeInto(label, new Uint8Array(bytes));
    return label.slice(0, read).trimEnd();
  };
  if (!site || !part) return fit(site || part || "사진대지", budget) + end;
  const pairBudget = budget - 1;
  const siteBudget = Math.max(Math.floor(pairBudget / 2), pairBudget - encoder.encode(part).length);
  const siteLabel = fit(site, siteBudget);
  return siteLabel + "_" + fit(part, pairBudget - encoder.encode(siteLabel).length) + end;
}

function buildPdfFilename(printContext = null) {
  const pourPart = printContext?.pourPart ?? state.pourPart;
  const photoType = printContext?.photoType || activePhotoType;
  const pourDate = printContext?.pourDate ?? state.pourDate;
  const typeLabel = getPhotoTypeConfig(photoType).label || "";
  const date = isValidDateKey(pourDate) ? `_${pourDate}` : "";
  return photoPdfFilename(pourPart, typeLabel + date);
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

function prependCreatedSummerBoard(board, view) {
  if (!view || view !== renderedSummerBoardList || board !== boardList[0] || workspaceFolder.year || workspaceFolder.season || boardSearchQuery || isAdminMode ||
      !hasCurrentSummerBoardListWeather(view) || view.photoAvailabilityRevision !== photoAvailabilityRevision ||
      view.winterStatus !== otherSeasonListStatus) return false;
  const target = elements.boardList;
  const first = target.firstElementChild;
  if (!first?.classList.contains("board-list-item") || first.dataset.pourDate > board.pourDate ||
      (first.dataset.pourDate === board.pourDate && first.dataset.listKey.startsWith("hanjung:"))) return false;
  const scroll = target.scrollTop;
  const [item] = getWorkspaceBoardRowNodes([getSummerBoardListRow(board)]);
  target.prepend(item);
  if (scroll && target.scrollTop !== scroll) target.scrollTop = scroll;
  view.inventory = view.visible = boardList;
  renderWorkspaceFolders(boardList);
  renderWorkspaceBoardSelection("seojung", board);
  return true;
}

// 서중 boards are made on the server at the 추가 press (a blank part is refused before this, in bindEvents). Until
// 20261213-2 nothing checked for one already there; none was doubled on 2026-12-13, but nothing stopped it. As for
// 한중 (20261210-4), a live board of the same site, pour date and part (spaces ignored) is opened instead of a second one. A failed read does not
// stop the new board: making it needs the same connection, and a refused board would lose what was typed.
async function findSameSummerBoard(meta) {
  const part = normalizePourPartValue(meta.pourPart).replace(/\s+/gu, "");
  if (!dbClient || !part || !isValidDateKey(meta.pourDate)) return "";
  try {
    const { data, error } = await readSharedBoardQuery(dbClient.from("photo_boards")
      .select("share_code, project_name, pour_part").eq("pour_date", meta.pourDate).is("deleted_at", null).limit(500));
    if (error || !Array.isArray(data)) return "";
    const hidden = loadHiddenBoardCodes();
    const match = data.find(row => row?.share_code && !hidden.has(String(row.share_code)) &&
      normalizeProjectName(row.project_name) === meta.projectName &&
      normalizePourPartValue(row.pour_part).replace(/\s+/gu, "") === part);
    return match ? String(match.share_code) : "";
  } catch (error) {
    console.warn(error);
    return "";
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
    if (metaSavePromise || isMetaInputDirty()) await saveMeta();
    if (token !== boardLoadToken) return;
  }
  await boardSettingsSaveChain;
  if (token !== boardLoadToken) return;
  if (activePhotoMutationCount > 0) {
    showToast("현재 저장 작업이 끝난 뒤 새 사진대지를 만들어 주세요.");
    return;
  }
  if (hasCurrentBoard && !preserveMetaBeforeBoardChange()) return;
  activePhotoType = DEFAULT_PHOTO_TYPE;

  if (hasCurrentBoard) {
    clearBoardUrlParam();
    resetCurrentBoard();
    closePhotoViewer();
    renderWorkspaceBoardSelection("seojung", null);
    renderAll({ refreshList: false });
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

  if (dbClient && pendingCloudBoardDraft?.state !== state) {
    isCreatingBoard = true;
    elements.newBoardButton.setAttribute("aria-busy", "true");
    let existing = "";
    try {
      existing = await findSameSummerBoard(newBoardMeta);
    } finally {
      isCreatingBoard = false;
      elements.newBoardButton.removeAttribute("aria-busy");
    }
    if (token !== boardLoadToken) return;
    if (existing) {
      showToast("같은 타설일·타설부위 사진대지가 있어 그 대지를 엽니다.");
      await openBoard(existing);
      return;
    }
  }

  const draftState = state;
  const draftSyncedMeta = lastSyncedMeta;
  const retry = dbClient && pendingCloudBoardDraft?.state === draftState;
  const shareCode = retry ? pendingCloudBoardDraft.shareCode : createShareCode();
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
        await loadCloudBoard({ createIfMissing: true, freshShareCode: !retry });
        if (token !== boardLoadToken) return;
        if (!state.boardId) throw new Error("New board creation was not confirmed.");
      } catch (error) {
        console.warn(error);
        if (token !== boardLoadToken) return;
        if (!state.boardId) {
          if (error?.code === "23505" && !retry) {
            pendingCloudBoardDraft = null;
            restoreDraft("공유 저장이 기존 기록과 충돌했습니다. 입력을 유지했습니다. 새 대지를 다시 누르면 새 코드로 저장합니다.");
            return;
          }
          restoreDraft("공유 저장을 확인하지 못했습니다. 입력을 유지했습니다. 새 대지를 다시 누르면 같은 대지를 먼저 확인합니다.");
          return;
        }
        syncInputsFromState();
        warnings.push("새 대지를 만들었습니다. 등록 사진을 읽지 못했습니다.");
      }
      pendingCloudBoardDraft = null;
      publishSharedSummerBoardChange(shareCode);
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
    let inserted = false;
    try {
      const view = getCurrentSummerBoardListView();
      // A confirmed detail already contains every field used by the list. Keep a
      // full read for partial details, a pending inventory, or concurrent edits.
      if (dbClient && !warnings.length && !boardListUnavailable && !initialCloudListLoading &&
          appliedCloudBoardListRequest && appliedCloudBoardListRequest === cloudBoardListRequest &&
          !loadHiddenBoardCodes().has(shareCode) && !boardList.some(board => board.shareCode === shareCode)) {
        boardList.push({ shareCode });
        const { board } = updateCurrentBoardSummaryFromState();
        sortBoardListInPlace();
        inserted = prependCreatedSummerBoard(board, view);
      } else {
        const previous = boardList;
        await loadBoardList();
        if (!dbClient && token === boardLoadToken && boardList.length === previous.length + 1 &&
            boardList[0].shareCode === shareCode && previous.every((row, index) => row === boardList[index + 1])) {
          inserted = prependCreatedSummerBoard(boardList[0], view);
        }
      }
    } catch (error) {
      console.warn(error);
      warnings.push("새 대지는 저장됐습니다. 목록을 갱신하지 못했습니다. 연결을 확인해 주세요.");
    }
    if (token !== boardLoadToken) return;
    renderAll({ refreshList: !inserted });
    if (warnings.length) setSyncStatus(warnings.join("\n"));
    else if (dbClient) setSyncStatus("");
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

  if (requestedClient) {
    saveHiddenBoardCode(deletedShareCode);
    publishSharedSummerBoardChange(deletedShareCode);
  }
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
    setDeletedBoardCleanupPending(target, true);
    return { deleted: false, cleanupPending: false, status: "unknown" };
  }
  if (markStatus === "missing") {
    setDeletedBoardCleanupPending(target, false);
    return { deleted: true, cleanupPending: false, status: "deleted" };
  }

  setDeletedBoardCleanupPending(target, true);
  return finishDeletedBoardCleanup(target, false);
}

function finishDeletedBoardCleanup(target, verify) {
  const key = deletedBoardCleanupKey(target.boardId);
  const current = activeDeletedBoardCleanups.get(key);
  if (current) return current;
  const job = cleanMarkedCloudBoard(target, verify).finally(() => activeDeletedBoardCleanups.delete(key));
  activeDeletedBoardCleanups.set(key, job);
  return job;
}

async function cleanMarkedCloudBoard(target, verify) {
  if (verify) {
    // A catalog snapshot can be stale. Only the device that requested this deletion may resume it.
    const board = await fetchCloudBoardDeleteRecord(target.boardId);
    if (!board || board.share_code !== target.shareCode || !isDeletedBoardRecord(board)) {
      setDeletedBoardCleanupPending(target, false);
      return { deleted: !board, cleanupPending: false, status: board ? "active" : "deleted" };
    }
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
    if (!remaining || !deleted) setDeletedBoardCleanupPending(target, false);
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
  if (state.shareCode && shareCode !== state.shareCode && !preserveMetaBeforeBoardChange()) return;
  activePhotoType = DEFAULT_PHOTO_TYPE;

  const selectedBoard = boardList.find((board) => board.shareCode === shareCode);
  const cachedEntries = dbClient && selectedBoard?.entries ? cloneBoardData(selectedBoard.entries) : {};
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
    if (selectedBoard) renderWorkspaceBoardSelection("seojung", selectedBoard);
    renderAll({ refreshList: !selectedBoard });
    const cachedState = { ...state };
    const cachedSyncedMeta = { ...lastSyncedMeta };
    try {
      const loaded = await loadCloudBoard({ preserveCurrentOnUnavailable: true, updateListSummary: false });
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
  renderAll({ listSelection: updateCurrentBoardSummaryFromState() });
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

async function drawResizedPhoto(context, image, file, ratio) {
  const canvas = context.canvas;
  const jpeg = file.type === "image/jpeg" || (!file.type && /\.jpe?g$/i.test(file.name || ""));
  if (ratio <= 0.5 && jpeg && !isHeicFile(file) && typeof ImageDecoder === "function") {
    let decoder;
    let frame;
    try {
      // JPEG decoders round to supported sizes. Leave room for a final downsample.
      decoder = new ImageDecoder({
        data: file.stream(), type: "image/jpeg",
        desiredWidth: Math.ceil(canvas.width * 1.5), desiredHeight: Math.ceil(canvas.height * 1.5),
      });
      frame = (await decoder.decode()).image;
      if (frame.displayWidth >= canvas.width && frame.displayHeight >= canvas.height &&
          Math.abs(frame.displayHeight - frame.displayWidth * image.naturalHeight / image.naturalWidth) <= 2) {
        context.drawImage(frame, 0, 0, canvas.width, canvas.height);
        return;
      }
    } catch { /* Fall back when the decoder or the canvas cannot use this frame. */ }
    finally {
      frame?.close();
      decoder?.close();
    }
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
}

async function resizePhotoToJpeg(file, maxWidth = IMAGE_MAX_WIDTH, maxHeight = IMAGE_MAX_HEIGHT) {
  const image = await loadAttachedPhotoImage(file, IMAGE_QUALITY);
  const ratio = Math.min(1, maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  await drawResizedPhoto(getExportCanvasContext(canvas), image, file, ratio);
  return encodePhotoJpeg(canvas, IMAGE_QUALITY);
}

function decodeBase64Bytes(base64) {
  if (typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(base64);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < bytes.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function canvasReadDenied(error) {
  return ["SecurityError", "NotAllowedError", "PermissionDeniedError"].includes(error?.name) ||
    /permission denied|access denied|not permitted|not allowed|blocked by (?:a )?(?:permission|security|privacy)/i.test(error?.message || "");
}

function probeExportCanvas(readFrequently) {
  try {
    const sample = document.createElement("canvas");
    sample.width = sample.height = 4;
    const ctx = readFrequently ? sample.getContext("2d", { willReadFrequently: true }) : sample.getContext("2d");
    if (!ctx) return "unavailable";
    ctx.fillStyle = "#f40008";
    ctx.fillRect(0, 0, 4, 4);
    const pixel = ctx.getImageData(1, 1, 1, 1).data;
    return pixel[0] === 244 && pixel[1] === 0 && pixel[2] === 8 && pixel[3] === 255 ? "ready" : "unverified";
  } catch (error) {
    return error?.name === "InvalidStateError" && !canvasReadDenied(error) ? "unavailable" : "unverified";
  }
}

function getExportCanvasContext(canvas, options) {
  if (exportCanvasReadHint === undefined) {
    // Some Safari renderers cannot read back their default bitmap. Confirm the alternative on a clean canvas.
    exportCanvasReadHint = probeExportCanvas(false) === "unavailable" && probeExportCanvas(true) === "ready";
  }
  const ctx = canvas.getContext("2d", exportCanvasReadHint ? { ...options, willReadFrequently: true } : options);
  if (!ctx) throw new Error("이 브라우저에서 사진대지를 그릴 수 없습니다. 다른 브라우저에서 다시 시도해 주세요.");
  return ctx;
}

async function encodePhotoJpeg(canvas, quality) {
  try {
    const blob = await canvasToJpegBlob(canvas, quality);
    if (blob.type === "image/jpeg" && blob.size > 0) return blob;
  } catch (error) {
    if (canvasReadDenied(error)) throw new Error("브라우저가 사진 변환을 허용하지 않았습니다. 사이트 권한을 확인해 주세요.");
  }

  try {
    const prefix = "data:image/jpeg;base64,";
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.startsWith(prefix)) {
      const bytes = decodeBase64Bytes(url.slice(prefix.length));
      if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
          bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9) {
        const jpeg = new Blob([bytes], { type: "image/jpeg" });
        const image = await loadPhotoImage(jpeg);
        if (image.naturalWidth === canvas.width && image.naturalHeight === canvas.height) return jpeg;
      }
    }
  } catch { /* The browser can also deny or return an unreadable data URL. */ }
  throw new Error("이 브라우저에서 사진을 변환할 수 없습니다. 다른 브라우저에서 사진을 다시 등록해 주세요.");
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
  return /\.(jpe?g|png|webp|heic|heif|gif|avif|bmp)$/i.test(file.name || "");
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
    if (!document.hidden) timer = window.setTimeout(update, nextUpdate - now + 100);
  }
  const syncClock = () => {
    if (document.hidden) window.clearTimeout(timer);
    else update();
  };
  document.addEventListener("visibilitychange", syncClock);
  window.addEventListener("pagehide", () => window.clearTimeout(timer));
  window.addEventListener("pageshow", event => { if (event.persisted) syncClock(); });
  update();
})();

if (document.documentElement.dataset.season === "hanjung") {
  /* 한중 화면 초기화 */
  document.getElementById("standardButton").title = "한중 콘크리트 기준 보기";
  document.getElementById("standardPanel").setAttribute("aria-label", "한중 콘크리트 시방서 요약");
  const failedOutputPhotos = new WeakMap();
  const verifiedForecastPngHashes = new WeakMap();

  function curingHoldLabel(photo) {
    // Same words as the screen and as 서중's "우천으로 인한 양생 대기".
    if (photo?.warmHold === true) return "기온 상승으로 인한 양생 대기";
    return photo?.snow === true ? "강설·현장 대기" : "";
  }

  function winterPhotoHoldDisplay(photo) {
    return photo?.warmHold === true ? "기온 상승으로 인한\n양생 대기" : curingHoldLabel(photo);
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
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(value)) return null;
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
        if (!time || value === null || point.quality === "invalid") continue;
        const instant = typeof time === "string" && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(time)
          ? parseLocal(time.replace(" ", "T").replace(/(\.\d{3})0+$/, "$1"))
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

    function windowHours(start, duration = 24) {
      if (start === null) return [];
      const times = [];
      for (let time = Math.ceil(start / HOUR) * HOUR; time <= start + duration * HOUR; time += HOUR) times.push(time);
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

    function fieldForecastAssessment(pourDate, forecast) {
      const nextDay = addDate(pourDate, 1);
      const dayHours = [3, 6, 9, 12, 15, 18, 21, 24];
      const nextHours = dayHours.slice(0, 6);
      const days = forecast?.intervalHours === 3 && Array.isArray(forecast.days) ? forecast.days : [];
      const pointsByDay = [];
      for (const [index, day] of days.entries()) {
        if (index > 1 || day?.date !== (index ? nextDay : pourDate) || !Array.isArray(day.points)) return null;
        const points = new Map();
        for (const point of day.points) {
          if (!dayHours.includes(point?.hour) || points.has(point.hour) ||
              typeof point.temp !== "number" || temperature(point.temp) === null) return null;
          points.set(point.hour, point.temp);
        }
        pointsByDay.push(points);
      }
      const [first = new Map(), next = new Map()] = pointsByDay;
      const values = dayHours.map(hour => first.get(hour));
      const average = values.every(Number.isFinite) ? values.reduce((sum, value) => sum + value, 0) / 8 : null;
      const windowValues = [...values.slice(5), ...nextHours.map(hour => next.get(hour))];
      const full = windowValues.every(Number.isFinite);
      const through15 = !full && !next.has(18) && windowValues.slice(0, -1).every(Number.isFinite);
      const observed = windowValues.filter(Number.isFinite);
      const knownMin = observed.length ? Math.min(...observed) : null;
      const cold = knownMin !== null && knownMin < 0;
      const minimum24 = full || through15 || cold ? knownMin : null;
      const status = (average !== null && average <= 4) || cold ? "applies" :
        average !== null && (full || through15) ? "review" : "insufficient";
      const windowScope = full ? "full" : through15 ? "through15" : "incomplete";
      const endAt = full || through15 ? nextDay + (full ? "T18:00:00+09:00" : "T15:00:00+09:00") : "";
      const after = [next.get(21), next.get(24)];
      const afterWindowMinimum = after.every(Number.isFinite) ? Math.min(...after) : null;
      const midnight = forecast?.intervalHours === 3 && typeof forecast.targetMidnightC === "number"
        ? temperature(forecast.targetMidnightC) : null;
      const minimum48 = midnight !== null && average !== null && full && afterWindowMinimum !== null
        ? Math.min(midnight, ...values, ...next.values()) : null;
      const notes = [];
      if (minimum24 === 0) notes.push("0℃ 경계값 · 시방서 적용 여부 현장 확인");
      else if (minimum24 !== null && Math.abs(minimum24) < 0.05) notes.push(`최저 원값 ${minimum24}℃`);
      if (after.some(value => Number.isFinite(value) && value < 0)) notes.push("완료 후 24시간 이후 영하 · 초기동해 현장 확인");
      return {
        sampledThreeHour: true, windowScope, status, average, minimum24, minimum48, afterWindowMinimum,
        forecastIssuedAt: forecast?.issuedAt || "", windowSourceUrl: forecast?.sourceUrl || "",
        windowRawSha256: forecast?.rawSha256 || "", basis: "타설일 03~24시 기상청 3시간 예보 8개",
        minimumBasis: `18시 완료 가정 · 3시간 예보 ${observed.length}개`,
        startAt: pourDate + "T18:00:00+09:00", endAt,
        note: notes.join(" · "),
      };
    }

    function selectFieldForecast(candidates) {
      const issued = candidate => Date.parse(candidate.chartAssessment?.forecastIssuedAt ||
        candidate.images.find(image => image.section === "hourly48")?.issuedAt || candidate.images[0].issuedAt);
      const [latest, previous] = [...candidates].sort((a, b) => issued(b) - issued(a));
      if (!previous) return latest;
      const current = latest.chartAssessment;
      const older = previous.chartAssessment;
      if ((older?.status === "applies" && (!current || current.status === "insufficient" || current.windowScope !== "full")) ||
          (current && older && current.status !== "insufficient" && older.status !== "insufficient" && current.status !== older.status)) {
        const note = [current?.note, "오전·오후 예보 차이 · 현장 확인"].filter(Boolean).join(" · ");
        return { ...latest, selectionNote: note, chartAssessment: current && { ...current, note } };
      }
      if (!current || !older || current.status !== older.status || current.status === "insufficient" ||
          ![current, older].every(value => value.windowScope === "full" && Number.isFinite(value.minimum24) &&
            Number.isFinite(value.average) && Number.isFinite(value.afterWindowMinimum) && value.afterWindowMinimum >= 0)) return latest;
      for (const key of ["minimum24", "average", "minimum48"]) {
        if (Number.isFinite(current[key]) && Number.isFinite(older[key]) && current[key] !== older[key]) {
          return older[key] > current[key] ? previous : latest;
        }
      }
      return latest;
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
      temperature, evaluate, assessmentText, fieldForecastAssessment, selectFieldForecast, gridKey, forecastMatches, observationMatches,
    };
  })(globalThis);

// 압축 없는(stored) ZIP. 한글 파일(hwpx)은 첫 항목이 압축 없는 mimetype인 ZIP입니다. 새 라이브러리 없이 만듭니다.
const storedZipCrcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function storedZipCrc32(bytes) {
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index++) crc = storedZipCrcTable[(crc ^ bytes[index]) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function storedZipBlob(entries, type = "application/zip", date = new Date()) {
  const encoder = new TextEncoder();
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((Math.max(1980, date.getFullYear()) - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    const nameBytes = encoder.encode(name);
    const crc = storedZipCrc32(bytes);
    const utf8 = /[^\x20-\x7e]/.test(name) ? 0x0800 : 0;
    const header = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 10, 2], [6, utf8, 2], [8, 0, 2], [10, time, 2], [12, day, 2], [14, crc, 4],
      [18, bytes.length, 4], [22, bytes.length, 4], [26, nameBytes.length, 2], [28, 0, 2]]
      .forEach(([at, value, size]) => size === 4 ? header.setUint32(at, value, true) : header.setUint16(at, value, true));
    const record = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 10, 2], [8, utf8, 2], [10, 0, 2], [12, time, 2], [14, day, 2], [16, crc, 4],
      [20, bytes.length, 4], [24, bytes.length, 4], [28, nameBytes.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2],
      [36, 0, 2], [38, 0, 4], [42, offset, 4]]
      .forEach(([at, value, size]) => size === 4 ? record.setUint32(at, value, true) : record.setUint16(at, value, true));
    parts.push(header, nameBytes, bytes);
    central.push(record, nameBytes);
    offset += 30 + nameBytes.length + bytes.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, entries.length, 2], [10, entries.length, 2], [12, centralSize, 4],
    [16, offset, 4], [20, 0, 2]]
    .forEach(([at, value, size]) => size === 4 ? end.setUint32(at, value, true) : end.setUint16(at, value, true));
  return new Blob([...parts, ...central, end], { type });
}

// 한중 표준양식(붙임 4 ‘한중콘크리트 양생관리 현황’, 사용자 제공 한글 양식 2026-12-17)의 채울 내용. 사진대지 뒤 출력 쪽과
// 한글 파일(hwpx)이 같은 값을 씁니다. 내부온도·특이사항은 사용자가 한글에서 직접 쓰므로 빈칸입니다.
const HANJUNG_FORM_HEATERS = new Map([["보온양생", "고체연료"], ["증기양생", "증기양생"]]);
// 현장대리인 이름(사용자 결정 2026-12-17, 공개 사이트에 그대로 보임). 바꿀 때는 이 한 줄만 고칩니다.
const HANJUNG_FORM_AGENT = "이 상 윤";
const HANJUNG_FORM_FOOTER = `세종~포천(세종~천안) 건설공사 제2공구 현장대리인 ${HANJUNG_FORM_AGENT} (인)`;
const HANJUNG_FORM_TEMPERATURE = "□ 내부온도 확인결과 : 최저온도 :      ℃ / 최고온도 :      ℃";

function hanjungFormContent({ pourDate = "", pourPart = "", curingMethod = "" } = {}) {
  // 날짜는 사진대지·기상증빙과 같은 ‘2026. 12. 18. (금)’(사용자 지시 2026-12-21 ‘다 고쳐’, 전에는 양식 예시의 ‘26.12.18’).
  const date = isValidDateKey(pourDate) ? formatPrintDate(pourDate) : "";
  const parts = getExplicitPrintCanvasSegments(pourPart).filter(Boolean).slice(0, 3);
  const heater = HANJUNG_FORM_HEATERS.get(curingMethod);
  return { date, parts, install: "비닐 + 양생포 + 천막" + (heater ? " + " + heater : "") };
}

// ── 한중콘크리트 관리대장(붙임 3, 2026-12-22) ──
// 사용자 타설 엑셀(시트 이름 = 타설일의 연도)의 한 행과 앱 대지로 관리대장 한 쪽을 채웁니다. 계산은 모두 정해진 규칙이고
// 예보는 앱이 증빙에 쓰는 회차의 3시간 기온입니다(서버에 없으면 10년 표). 값은 board.ledger에 글자로 둡니다.
// 대기 최고 대체 표: 12·1·2월 ‘시작 정시(0~23) × 경과(0~12시간)’의 평균 상승폭(℃). 프로그램/도구/대기상승폭-10년표.cjs가
// Open-Meteo archive(현장 좌표 시간별 기온, 2016-12 ~ 2026-02)로 만든 값입니다.
const LEDGER_AIR_RISE_10Y = [[0,0.1,0.2,0.2,0.3,0.3,0.4,0.4,0.5,1,2.3,3.9,5.1],[0,0.1,0.2,0.2,0.3,0.3,0.4,0.5,1.1,2.5,4,5.3,6.1],[0,0.1,0.2,0.2,0.3,0.4,0.5,1.1,2.6,4.2,5.5,6.3,6.8],[0,0.1,0.2,0.3,0.3,0.4,1.2,2.8,4.4,5.7,6.5,6.9,7.1],[0,0.1,0.2,0.3,0.4,1.3,2.9,4.6,5.8,6.7,7.1,7.2,7.3],[0,0.1,0.2,0.4,1.4,3.1,4.7,6,6.8,7.3,7.4,7.4,7.4],[0,0.1,0.4,1.5,3.2,4.8,6.1,6.9,7.4,7.5,7.5,7.5,7.5],[0,0.3,1.5,3.2,4.9,6.2,7,7.5,7.6,7.6,7.6,7.6,7.6],[0,1.3,3.1,4.7,6,6.9,7.3,7.4,7.5,7.5,7.5,7.5,7.5],[0,1.8,3.4,4.7,5.6,6,6.2,6.2,6.2,6.2,6.2,6.2,6.2],[0,1.7,3,3.8,4.3,4.4,4.4,4.4,4.4,4.4,4.4,4.4,4.4],[0,1.3,2.2,2.6,2.7,2.7,2.7,2.7,2.7,2.7,2.8,2.8,2.8],[0,0.9,1.3,1.4,1.4,1.4,1.4,1.4,1.5,1.5,1.5,1.5,1.5],[0,0.5,0.6,0.6,0.6,0.6,0.6,0.6,0.6,0.6,0.6,0.6,0.6],[0,0.1,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.2],[0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0.1,0.1,0.1],[0,0,0,0.1,0.1,0.1,0.2,0.2,0.2,0.2,0.2,0.2,0.2],[0,0.1,0.2,0.3,0.3,0.3,0.4,0.4,0.4,0.4,0.4,0.5,0.5],[0,0.3,0.4,0.5,0.5,0.5,0.6,0.6,0.6,0.6,0.7,0.7,0.7],[0,0.3,0.4,0.4,0.5,0.5,0.6,0.6,0.6,0.6,0.7,0.7,1],[0,0.1,0.1,0.2,0.2,0.3,0.3,0.3,0.4,0.4,0.5,0.8,1.9],[0,0.1,0.2,0.2,0.3,0.3,0.3,0.4,0.4,0.5,0.9,2.1,3.6]];
// board.ledger의 칸(모두 글자). manual[칸]이 true면 엑셀을 다시 읽어도 그 칸을 덮지 않습니다.
const LEDGER_FIELDS = ["spec", "volume", "pourStart", "pourEnd", "airMin", "airMax", "prodMin", "prodMax", "pourMin", "pourMax", "demoldStrength"];
// 콘크리트 온도는 엑셀의 값 하나(X)에서 고정 폭으로 네 칸(사용자 결정 2026-12-22 ‘예시에 맞춘 고정 폭’).
const LEDGER_CONCRETE_OFFSETS = { pourMin: 0, pourMax: 1.3, prodMin: 1.8, prodMax: 4.3 };

// 소수 첫째 자리 반올림 글자(14.7 + 1.3 → "16.0", -0 → "0.0"). 숫자가 아니면 "".
function ledgerDecimal(value) {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(number)) return "";
  const rounded = Math.round(number * 10 + Math.sign(number) * 1e-7) / 10;
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(1).replace(/^-0\.0$/, "0.0");
}

// 수량은 엑셀 그대로(소수가 있으면 둘째 자리까지).
function ledgerQuantity(value) {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(number) || number <= 0) return "";
  return String(Math.round(number * 100) / 100);
}

// 엑셀 Z 타설시간: 숫자 HHMMHHMM(앞 0이 빠짐, 8151550 → 08:15~15:50). 틀리면 null.
function parseLedgerPourTime(value) {
  const digits = String(value ?? "").trim();
  // 숫자라 앞 0이 빠집니다: 08:15~15:50 → 8151550, 00:30~01:20 → 300120.
  if (!/^\d{5,8}$/.test(digits)) return null;
  const full = digits.padStart(8, "0");
  const times = [full.slice(0, 4), full.slice(4)].map(part => [Number(part.slice(0, 2)), Number(part.slice(2))]);
  // 24:00은 끝 시각으로만 받습니다(시작이 24:00이면 엑셀 오입력).
  if (times.some(([hour, minute], index) => hour > 24 || minute > 59 || (hour === 24 && (minute || !index)))) return null;
  const [start, end] = times.map(([hour, minute]) => String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0"));
  return { start, end };
}

function ledgerMinutes(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(value || ""));
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

// 위치 비교 글자: 공백·줄바꿈·쉼표를 모두 지움.
function ledgerPartKey(value) {
  return String(value || "").normalize("NFC").replace(/[\s,，]+/g, "");
}

// 같은 타설일 행 중에서 위치가 같은 행, 없으면 서로 포함하는 행. 후보가 정확히 하나일 때만 고릅니다(후보 자동 연결 금지).
// 엑셀 행이 대지보다 넓으면(한 행이 대지 둘을 덮음) partial: 수량은 나눌 수 없어 비웁니다.
function matchLedgerRow(rows, pourDate, part) {
  const key = ledgerPartKey(part);
  if (!key || !pourDate) return null;
  const sameDay = (rows || []).filter(row => row?.date === pourDate && ledgerPartKey(row.part));
  const exact = sameDay.filter(row => ledgerPartKey(row.part) === key);
  if (exact.length) return exact.length === 1 ? { row: exact[0], partial: false } : null;
  const loose = sameDay.filter(row => {
    const other = ledgerPartKey(row.part);
    return other.includes(key) || key.includes(other);
  });
  return loose.length === 1 ? { row: loose[0], partial: ledgerPartKey(loose[0].part).length > key.length } : null;
}

// 예보 상승폭: 타설 시작~종료 사이 3시간 예보(점 사이 직선)의 최고 − 시작 시각 값, 0보다 작으면 0. 구간을 덮지 못하면 null.
function ledgerForecastRise(points, start, end) {
  const from = ledgerMinutes(start), to = ledgerMinutes(end);
  if (from === null || to === null || to < from) return null;
  const known = (Array.isArray(points) ? points : [])
    .map(point => ({ at: Number(point?.hour) * 60,
      temp: typeof point?.temp === "number" ? point.temp : typeof point?.temp === "string" && point.temp.trim() ? Number(point.temp) : NaN }))
    .filter(point => Number.isFinite(point.at) && Number.isFinite(point.temp))
    .sort((a, b) => a.at - b.at);
  if (known.length < 2 || from < known[0].at || to > known[known.length - 1].at) return null;
  const at = minute => {
    const next = known.findIndex(point => point.at >= minute);
    if (known[next].at === minute) return known[next].temp;
    const before = known[next - 1], after = known[next];
    return before.temp + (after.temp - before.temp) * (minute - before.at) / (after.at - before.at);
  };
  const startTemp = at(from);
  const high = Math.max(at(to), ...known.filter(point => point.at > from && point.at < to).map(point => point.temp));
  return Math.max(0, high - startTemp);
}

// 10년 표: 시작 시각을 가까운 정시로, 경과를 가까운 시간(0~12)으로 반올림해 찾습니다.
function ledgerTableRise(start, end) {
  const from = ledgerMinutes(start), to = ledgerMinutes(end);
  if (from === null || to === null) return null;
  // 자정을 넘으면 하루를 더합니다(00:00~24:00은 24시간 → 12시간 칸).
  const elapsed = Math.min(12, Math.round((to >= from ? to - from : to - from + 1440) / 60));
  return LEDGER_AIR_RISE_10Y[Math.round(from / 60) % 24][elapsed];
}

// 엑셀 한 행 → 관리대장 칸(대기 최고는 rise가 있을 때만). partial이면 수량을 비웁니다.
// 병합된 아래 행의 측정(row.measures)이 있으면: 대기 최저 = 잰 값 중 최저, 대기 최고 = (첫 측정 + 상승폭)과 잰 값 최고 중 큰 것.
// 콘크리트는 타설 최저 = 잰 값 최저, 타설 최고 = max(잰 값 최고, 최저 + 1.3), 생산은 그 둘에 +1.8 / +3.0
// (측정이 하나면 예전과 같은 X~X+1.3, X+1.8~X+4.3). 규격이 다르면 ‘, ’로 잇습니다.
function ledgerFromRow(row, { partial = false, rise = null } = {}) {
  const time = parseLedgerPourTime(row?.time);
  const measures = [row, ...(Array.isArray(row?.measures) ? row.measures : [])];
  const numbers = name => measures.map(item => ledgerDecimal(item?.[name])).filter(Boolean).map(Number);
  const airs = numbers("air");
  const concretes = numbers("concrete");
  // 첫 측정(위 행 Y, 비었으면 병합된 아래 행의 첫 값)에 상승폭을 더합니다.
  const risen = airs.length && time && Number.isFinite(rise) ? airs[0] + rise : null;
  // 예보를 읽지 못했으면(rise가 NaN) 측정이 여럿이어도 대기 최고를 비웁니다(빈 칸만 채우므로 나중에 예보로 채워지게).
  const airTop = Number.isNaN(rise) ? null : airs.length > 1 ? Math.max(...airs, risen ?? -Infinity) : risen;
  const specs = [...new Set(measures.map(item => String(item?.spec || "").trim()).filter(Boolean))];
  const values = {
    spec: specs.join(", "), volume: partial ? "" : ledgerQuantity(row?.volume),
    pourStart: time?.start || "", pourEnd: time?.end || "",
    airMin: airs.length ? ledgerDecimal(Math.min(...airs)) : "",
    airMax: airs.length && airTop !== null ? ledgerDecimal(airTop) : "",
    demoldStrength: "",
  };
  if (concretes.length) {
    const low = Math.min(...concretes);
    const high = Math.max(Math.max(...concretes), low + LEDGER_CONCRETE_OFFSETS.pourMax);
    values.pourMin = ledgerDecimal(low + LEDGER_CONCRETE_OFFSETS.pourMin);
    values.pourMax = ledgerDecimal(high);
    values.prodMin = ledgerDecimal(low + LEDGER_CONCRETE_OFFSETS.prodMin);
    values.prodMax = ledgerDecimal(high + LEDGER_CONCRETE_OFFSETS.prodMax - LEDGER_CONCRETE_OFFSETS.pourMax);
  } else for (const name of Object.keys(LEDGER_CONCRETE_OFFSETS)) values[name] = "";
  return values;
}

// 엑셀 값을 대지 관리대장에 합칩니다: 손으로 고친 칸(manual)과 엑셀에 없는 탈형 강도는 그대로. 바뀐 것이 없으면 null.
// 엑셀은 빈 칸만 채웁니다(사용자 결정 2026-12-22 ‘빈 칸만 채워’): 한 번 채운 칸은 엑셀이 바뀌거나 비어도 그대로이고,
// 고치려면 대지 카드에서 손으로 고치거나 칸을 비운 뒤 엑셀을 다시 넣습니다. 채운 칸이 없으면 저장하지 않습니다.
function mergeLedgerValues(previous, values, source) {
  const ledger = normalizeLedgerRecord(previous);
  // 엑셀 값도 저장과 같은 규칙(제어 문자 빼고 40자)으로 정리한 뒤 비교합니다(같은 엑셀을 다시 넣으면 바뀐 것 없음).
  values = normalizeLedgerRecord(values);
  const next = { ...ledger, manual: { ...ledger.manual } };
  let filled = false;
  // 대지의 타설일·위치를 고쳐 맞는 엑셀 행이 바뀌었으면, 예전 행에서 채운 칸(손으로 적지 않은 칸)은 새 행 값으로 바꿉니다
  // (빈 칸만 채움은 같은 대지 글자일 때의 규칙, 2026-12-22 사용자 ‘전부 고쳐’). 바뀜은 엑셀 행 번호가 아니라 채울 때의
  // 대지 타설일·위치 글자(source.board)로 봅니다: 엑셀에 행을 넣거나 정렬해 번호만 바뀐 것은 빈 칸만 채웁니다.
  // source.board가 없는 예전 기록은 빈 칸만 채웁니다.
  const moved = Boolean(source?.board && ledger.source?.board && ledger.source.board !== source.board);
  for (const name of LEDGER_FIELDS) {
    if (name === "demoldStrength" || ledger.manual[name]) continue;
    if (moved) {
      if ((values[name] || "") === ledger[name]) continue;
      next[name] = values[name] || "";
      filled = true;
      continue;
    }
    if (ledger[name] || !values[name]) continue;
    next[name] = values[name];
    filled = true;
  }
  // 바뀐 대지는 값이 모두 같아도 새 대지 글자를 적어 둡니다(다음에 그 행 값이 바뀌어도 빈 칸만 채우게).
  if (!filled && !moved) return null;
  next.source = source;
  return next;
}

function normalizeLedgerRecord(value) {
  const input = value && typeof value === "object" ? value : {};
  const result = {};
  for (const name of LEDGER_FIELDS) result[name] = typeof input[name] === "string" ? input[name].replace(/[\u0000-\u001f]/g, "").trim().slice(0, 40).trim() : "";
  result.manual = {};
  for (const name of LEDGER_FIELDS) if (input.manual?.[name] === true) result.manual[name] = true;
  const source = input.source;
  result.source = source && typeof source === "object" && typeof source.sheet === "string" && Number.isSafeInteger(source.row)
    ? { sheet: source.sheet, row: source.row, ...(typeof source.board === "string" && source.board ? { board: source.board.slice(0, 400) } : {}) } : null;
  return result;
}

// 채울 때의 대지 글자(타설일|위치, 공백·쉼표 무시): 이것이 바뀌어야 예전에 채운 칸을 새 행 값으로 바꿉니다.
function ledgerBoardKey(pourDate, part) {
  return (String(pourDate || "") + "|" + ledgerPartKey(part)).slice(0, 400);
}

// 점검일지: 야간은 타설일 ~ 마지막 전날 18:00, 주간은 다음 날 ~ 마지막 날 08:00, 같은 날짜끼리 한 줄.
// 3일이면 1줄(주간 빈칸, 야간 타설일), 2·3줄(둘 다), 4줄(주간만). 날짜는 ‘25.12.30’.
// days: 양생한 일차 수(1일차부터 이어짐) 또는 양생한 일차의 0부터 센 번호 목록(기온 상승 대기 일차는 빠짐, 2026-12-22).
// 일차 i(타설일 + i일)는 그날 18:00 야간 점검과 다음 날 08:00 주간 점검이고, 같은 날짜끼리 한 줄입니다.
function ledgerCheckRows(pourDate, days) {
  const offsets = Array.isArray(days) ? [...new Set(days.filter(day => Number.isSafeInteger(day) && day >= 0))].sort((a, b) => a - b)
    : Number.isSafeInteger(days) && days > 0 ? Array.from({ length: days }, (_, index) => index) : [];
  if (!isValidDateKey(pourDate) || !offsets.length) return [];
  const short = key => key.slice(2).replaceAll("-", ".");
  const at = offset => {
    const date = new Date(Date.UTC(Number(pourDate.slice(0, 4)), Number(pourDate.slice(5, 7)) - 1, Number(pourDate.slice(8, 10)) + offset));
    return short(date.toISOString().slice(0, 10));
  };
  const cured = new Set(offsets);
  const rows = [];
  for (let offset = offsets[0]; offset <= offsets[offsets.length - 1] + 1; offset++) {
    const morning = cured.has(offset - 1), night = cured.has(offset);
    if (!morning && !night) continue;
    rows.push({ dayDate: morning ? at(offset) : "", dayTime: morning ? "08:00" : "",
      nightDate: night ? at(offset) : "", nightTime: night ? "18:00" : "" });
  }
  return rows;
}

// 양식의 빈칸(공백 7칸) 자리에 값을 가운데로 넣습니다. 값이 없으면 공백 그대로.
function ledgerBlank(value, width = 7) {
  const text = String(value || "");
  if (!text) return " ".repeat(width);
  const left = Math.max(1, Math.floor((width - text.length) / 2));
  return " ".repeat(left) + text + " ".repeat(Math.max(1, width - text.length - left));
}

// 관리대장 쪽과 한글 파일이 같은 글자를 씁니다. 빈 값은 빈칸이고 안내 문구는 넣지 않습니다.
// 칸에 단위까지 적어도(‘60 m3’, ‘6.1MPa’, ‘9℃’) 양식의 단위와 겹치지 않게 끝의 단위를 떼고 찍습니다.
const LEDGER_UNITS = {
  volume: /\s*(?:m3|m\^3|m³|㎥|루베)\s*$/iu,
  demoldStrength: /\s*(?:mpa|㎫)\s*$/iu,
  temperature: /\s*(?:℃|°\s*c|도)\s*$/iu,
};
function ledgerUnitless(values) {
  const result = { ...values };
  for (const name of ["airMin", "airMax", "prodMin", "prodMax", "pourMin", "pourMax"]) result[name] = result[name].replace(LEDGER_UNITS.temperature, "");
  result.volume = result.volume.replace(LEDGER_UNITS.volume, "");
  result.demoldStrength = result.demoldStrength.replace(LEDGER_UNITS.demoldStrength, "");
  return result;
}
// 관리대장 타설 위치(2026-12-22 사용자 ‘자동 줄나눔이랑 띄어쓰기 정리’): 대지 부위 글자를 관리대장 쪽에서만 정리합니다
// (대지·사진대지 글자는 그대로). 겹친 공백은 하나, 괄호 밖 쉼표 뒤는 한 칸, ‘)’ 바로 뒤에 글자가 붙으면 한 칸.
function ledgerTidyPart(text) {
  return getExplicitPrintCanvasSegments(text).map(line => {
    let depth = 0, out = "";
    const chars = [...line.replace(/\s+/g, " ").trim()];
    // 짝이 맞는 괄호만 괄호로 봅니다(‘(세종 A1,A2’처럼 닫지 않은 괄호 뒤도 정리되게).
    const paired = new Set(), open = [];
    chars.forEach((char, index) => {
      if (char === "(") open.push(index);
      else if (char === ")" && open.length) { paired.add(open.pop()); paired.add(index); }
    });
    chars.forEach((char, index) => {
      if (char === "(" && paired.has(index)) depth++;
      if (char === ")" && paired.has(index)) depth = Math.max(0, depth - 1);
      if (char === " " && !depth && out.endsWith(" ")) return;
      if (char === " " && !depth && chars[index - 1] === "," ) { out += " "; return; }
      out += char;
      const next = chars[index + 1];
      if (char === "," && !depth && next && next !== " ") out += " ";
      if (char === ")" && !depth && next && /[0-9A-Za-z\uac00-\ud7a3]/.test(next)) out += " ";
    });
    return out.replace(/ ,/g, ",").replace(/ +/g, " ").trim();
  }).filter(Boolean);
}
// 칸(글자 폭 LEDGER_PART_TEXT_WIDTH, 11pt 기준)에 맞게 줄을 나눕니다. 쉼표 뒤를 먼저, 그다음 띄어쓰기에서 나누고 괄호 안은
// 나누지 않습니다. 줄마다 자간·장평을 조금(90%까지) 줄여 들어가고 4줄 안이면 11pt, 아니면 10pt·9pt로 다시 나눕니다
// (사진대지 글자 규칙과 같은 순서). 9pt에서도 넘치는 줄은 쪽 그림이 장평 80%까지 줄이고, 줄 수는 5줄까지(남는 것은 마지막 줄).
// 나눈 줄과 크기를 쪽 그림과 한글 파일이 똑같이 씁니다(한글은 이 문단이 ‘자간 줄여 한 줄’이라 다시 나누지 않음).
const LEDGER_PART_TEXT_WIDTH = 24107 - 10772 - 282;
const LEDGER_PART_MAX_LINES = 5;
const LEDGER_PART_SIZES = [1100, 1000, 900];
function ledgerWordsOf(text) {
  return String(text).match(/(?:[^\s(]*\([^)]*\))+[^\s(]*|\S+/g) || [];
}
function ledgerWrapPart(lines, measure, width = LEDGER_PART_TEXT_WIDTH) {
  if (typeof measure !== "function") return { lines: lines.slice(0, LEDGER_PART_MAX_LINES), size: 1100 };
  const wrap = (size, cutParen) => {
    const room = width * 1100 / size;
    const fits = text => measure(text) <= room;
    const out = [];
    // 낱말 가운데서 자른 다음 줄의 번호(5줄 넘어 다시 이을 때 띄어쓰기 없이 붙이려고).
    const glued = new Set();
    let glueNext = false;
    for (const line of lines) {
      if (fits(line)) { out.push(line); continue; }
      let current = "";
      const place = piece => {
        // 혼자서도 칸을 넘는 낱말은 마지막 수단으로 ‘(’ 앞에서 나눕니다(예: ‘STA.10+180~10+290’ / ‘(세종,포천 진입로)’).
        const cut = piece.indexOf("(");
        if (cutParen && measure(piece) * 0.9 > room && cut > 0) { place(piece.slice(0, cut)); place(piece.slice(cut)); return; }
        // 띄어쓰기 없이 긴 낱말(예: ‘세종휴게소U형측구덮개및STA.7+691…’)은 칸에 들어가는 데까지 자르되, 그 뒤쪽 절반 안에
        // 영문·숫자와 한글이 바뀌는 자리가 있으면 거기서 자릅니다(‘STA.10+180~10+290’ / ‘연속배수시설기초’).
        if (cutParen && measure(piece) * 0.9 > room) {
          const chars = splitPrintTextChars(piece);
          let end = 1;
          while (end < chars.length && measure(chars.slice(0, end + 1).join("")) <= room) end++;
          const hangul = char => /[\uac00-\ud7a3]/.test(char);
          for (let index = end; index > Math.ceil(end * 0.5); index--) {
            if (hangul(chars[index - 1]) !== hangul(chars[index])) { end = index; break; }
          }
          if (end < chars.length) {
            const head = chars.slice(0, end).join(""), tail = chars.slice(end).join("");
            if (head.trim()) place(head.trim());
            glueNext = !/\s$/.test(head) && !/^\s/.test(tail);
            if (tail.trim()) place(tail.trim());
            glueNext = false;
            return;
          }
        }
        const next = current ? current + " " + piece : piece;
        if (!current || fits(next)) current = next;
        else { out.push(current); if (glueNext) glued.add(out.length); current = piece; }
      };
      for (const unit of line.split(/(?<=,) (?![^(]*\))/)) {
        const joined = current ? current + " " + unit : unit;
        if (!current && fits(unit) || current && fits(joined)) { current = joined; continue; }
        if (fits(unit)) { if (current) out.push(current); current = unit; continue; }
        for (const word of ledgerWordsOf(unit)) place(word);
      }
      if (current) out.push(current);
    }
    const squeeze = Math.min(1, ...out.map(text => room / measure(text)));
    return { lines: out, size, glued, ok: out.length <= 4 && squeeze >= 0.9 };
  };
  // 괄호를 떼지 않고 11·10·9pt를 먼저 보고, 어느 크기도 안 되면 괄호 앞 나눔을 허락해 11pt부터 다시 봅니다.
  let best = null;
  for (const cutParen of [false, true]) {
    for (const size of LEDGER_PART_SIZES) {
      best = wrap(size, cutParen);
      if (best.ok) break;
    }
    if (best.ok) break;
  }
  const out = best.lines;
  if (out.length > LEDGER_PART_MAX_LINES) {
    // 5줄을 넘는 아주 긴 위치(약 110자 이상)는 마지막 줄을 장평 80%까지 줄여 들어가는 데서 ‘…’로 끊습니다. 쪽 그림과
    // 한글 파일이 같은 글자를 쓰게 여기서 끊습니다(예전에는 쪽 그림만 끊고 한글 파일은 전부 넣어 서로 달랐음).
    const room = width * 1100 / best.size / 0.8;
    const tail = out.slice(LEDGER_PART_MAX_LINES - 1).reduce((text, line, index) =>
      text + (index && !best.glued.has(LEDGER_PART_MAX_LINES - 1 + index) ? " " : "") + line, "");
    const chars = splitPrintTextChars(tail);
    let end = chars.length;
    while (end > 1 && measure(chars.slice(0, end).join("").trimEnd() + "…") > room) end--;
    out.splice(LEDGER_PART_MAX_LINES - 1, Infinity, chars.slice(0, end).join("").trimEnd() + "…");
  }
  return { lines: out, size: best.size };
}
// 쪽 그림·한글 파일에서 자리만 차지하고 보이지 않는 글자(한글 파일은 흰 글자). 온도의 ℃와 첨부 번호를 줄끼리 맞춥니다
// (사용자 2026-12-23 ‘온도들 단위 기준으로 정렬’·‘첨부에 숫자 정렬’). 띄어쓰기는 글꼴마다 폭이 달라 맞출 수 없어서입니다.
const LEDGER_HIDE = "\ue000", LEDGER_SHOW = "\ue001";
const ledgerHidden = text => text ? LEDGER_HIDE + text + LEDGER_SHOW : "";
const ledgerPlain = text => String(text || "").replace(/[\ue000\ue001]/gu, "");
const LEDGER_ATTACHMENT_LEAD = "▣ 첨 부 : ";
// 점검일지 아래 안내(양식 원문 ‘최소 5일간’을 사용자 2026-12-23 ‘최소 3일간’으로).
const LEDGER_CHECK_NOTE = "※ 최소 3일간, 일 2회 이상(주, 야간) 감독원 및 양생관리 책임자 점검․확인";
function hanjungLedgerContent({ pourDate = "", pourPart = "", ledger = null, ledgerMethod = "", days = 0, measure = null } = {}) {
  const values = Object.fromEntries(Object.entries(ledgerUnitless(normalizeLedgerRecord(ledger))).map(([key, value]) =>
    [key, typeof value === "string" ? ledgerPlain(value) : value]));
  // 온도 여섯 칸 중 가장 긴 값(최소 ‘00.0’)의 폭에 맞춰 짧은 값 앞을 보이지 않는 글자로 채워 ℃가 한 줄로 섭니다.
  const temperatures = ["airMin", "airMax", "prodMin", "prodMax", "pourMin", "pourMax"].map(name => values[name]);
  const widest = temperatures.reduce((long, value) => value.length > long.length ? value : long, "00.0");
  const temperature = value => ledgerHidden(widest.slice(0, widest.length - value.length)) + value;
  const pair = (low, high) => `․최저온도 : ${temperature(low)}  ℃        ․ 최고온도 : ${temperature(high)}  ℃`;
  const count = Array.isArray(days) ? new Set(days.filter(day => Number.isSafeInteger(day) && day >= 0)).size
    : Number.isSafeInteger(days) && days > 0 ? days : 0;
  return {
    ...(({ lines, size }) => ({ parts: lines, partSize: size }))(ledgerWrapPart(ledgerTidyPart(pourPart), measure)),
    // 타설 일자는 사진대지·양생관리 현황·기상증빙과 같은 ‘2026. 12. 18. (금)’(사용자 2026-12-22 ‘요일 붙여 맞춰’).
    date: isValidDateKey(pourDate) ? formatPrintDate(pourDate) : "",
    method: String(ledgerMethod || ""),
    time: values.pourStart || values.pourEnd ? `${values.pourStart}~${values.pourEnd}` : "",
    spec: values.spec,
    volume: values.volume ? values.volume + " m3" : "",
    air: pair(values.airMin, values.airMax),
    production: pair(values.prodMin, values.prodMax),
    placing: pair(values.pourMin, values.pourMax),
    // ‘총 3 일 (’ 괄호 앞 띄어쓰기, MPa 앞 두 칸 더(사용자 2026-12-23).
    curing: `․총${ledgerBlank(count || "")}일 (10℃이상 유지일수)`,
    demold: `․ 거푸집 및 동바리 탈형시 :${ledgerBlank(values.demoldStrength)}  MPa`,
    checks: ledgerCheckRows(pourDate, Array.isArray(days) ? days : count),
    attachment: `${LEDGER_ATTACHMENT_LEAD}1. 자동온도기록 Data(${count || 5}일)`,
    attachments: ["2. 양생사진첩", "3. 양생관련 도면", "4. 압축강도시험 결과치"].map(text => ledgerHidden(LEDGER_ATTACHMENT_LEAD) + text),
  };
}

// 관리대장 표의 줄 높이(HWPUNIT, 원본 hwpx 값). 타설 위치가 두세 줄이면 그 줄이 높아지고, 점검일지 줄(기본 5줄, 날이 많으면
// 늘어남)이 원본 점검일지 높이(16580)에서 그만큼을 나눠 써 표 전체 높이(58732)는 그대로 한 쪽에 들어갑니다.
const LEDGER_PART_ROW = 1982;
const LEDGER_CHECK_BLOCK = 16580;
function ledgerLayout(content) {
  const lines = Math.max(1, content?.parts?.length || 0);
  // 줄 간격은 글자 크기의 160%(한글 문단 모양과 같음).
  const size = LEDGER_PART_SIZES.includes(content?.partSize) ? content.partSize : 1100;
  const partHeight = Math.max(LEDGER_PART_ROW, (lines - 1) * size * 1.6 + size + 282);
  const count = Math.max(5, content?.checks?.length || 0);
  const block = LEDGER_CHECK_BLOCK - (partHeight - LEDGER_PART_ROW);
  const each = Math.floor(block / count);
  const checkHeights = Array.from({ length: count }, (_, index) => index === count - 1 ? block - each * (count - 1) : each);
  // 점검일지 글자(기본 10pt, 줄 간격 130%, 위아래 여백 141씩)가 줄 높이에 안 들어가면(양생 약 9일 이상, 부위가 여러 줄이면
  // 더 일찍) 들어갈 만큼만 0.5pt씩 줄입니다(5pt까지). 한글 파일도 같은 크기라 칸이 늘어 쪽을 넘지 않습니다.
  // 아주 긴 양생(약 17일 이상)은 5pt로도 줄을 넘으므로, 넘치지 않게 더 줄입니다(1pt까지, 2026-12-23 검사 7).
  const checkSize = Math.min(1000, Math.max(100, Math.floor((Math.min(...checkHeights) - 282) / 1.3 / 50) * 50));
  return { partHeight, checkHeights, block, checkSize };
}

// ── 타설 엑셀(xlsx) 읽기: 라이브러리 없이 ZIP 중앙 디렉터리 → deflate-raw 풀기 → XML. 시트 하나만 읽습니다. ──
// 풀린 크기는 파일 하나당 64MB까지(지금 엑셀은 가장 큰 시트가 1.25MB). 적힌 크기를 믿지 않고 푸는 중에 셉니다
// (작은 파일이 수 GB로 풀려 탭이 멈추는 일을 막음, 2026-12-23 검사 5).
const XLSX_ENTRY_LIMIT = 64 * 1024 * 1024;
const XLSX_FILE_LIMIT = 50 * 1024 * 1024;
async function inflateXlsxEntry(data) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > XLSX_ENTRY_LIMIT) {
      await reader.cancel().catch(() => {});
      throw new Error("엑셀 파일이 너무 커서 읽지 않았습니다.");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
  return out;
}
async function readXlsxEntries(buffer, wanted) {
  if (buffer.byteLength > XLSX_FILE_LIMIT) throw new Error("엑셀 파일이 너무 커서 읽지 않았습니다.");
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 65557); at--) {
    if (view.getUint32(at, true) === 0x06054b50) { end = at; break; }
  }
  if (end < 0) throw new Error("엑셀 파일(xlsx)을 읽지 못했습니다.");
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  const result = new Map();
  for (let index = 0; index < count; index++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error("엑셀 파일(xlsx)을 읽지 못했습니다.");
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true), extraLength = view.getUint16(at + 30, true), commentLength = view.getUint16(at + 32, true);
    const offset = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + extraLength + commentLength;
    if (!wanted(name)) continue;
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    const data = bytes.subarray(start, start + size);
    if (method === 0) result.set(name, decoder.decode(data));
    else if (method === 8) result.set(name, decoder.decode(await inflateXlsxEntry(data)));
    else throw new Error("엑셀 파일(xlsx)을 읽지 못했습니다.");
  }
  return result;
}

function xlsxXml(text) {
  const document = new DOMParser().parseFromString(text, "application/xml");
  if (document.getElementsByTagName("parsererror").length) throw new Error("엑셀 파일(xlsx)을 읽지 못했습니다.");
  return document;
}

// 엑셀 날짜 일련번호(1899-12-30 기준) → "YYYY-MM-DD".
function xlsxDateKey(value) {
  const serial = Number(value);
  if (!Number.isFinite(serial) || serial < 1) return "";
  return new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86_400_000).toISOString().slice(0, 10);
}

// 열은 위치(글자)가 아니라 제목 줄의 글자로 찾습니다(사용자 2026-12-23 ‘제목으로 찾게 바꿔’: 열을 넣거나 빼도 맞게).
// 띄어쓰기·따옴표·대소문자는 보지 않습니다. 지금 엑셀의 제목은 각 목록의 첫 글자(2025·2026 탭 1행 C·F·J·M·X·Y·Z,
// 2024 탭은 열 배치가 달라 C·F·I·J·R·S·T).
const LEDGER_TITLES = {
  date: ["타설일자", "타설일"],
  part: ["위치", "타설위치"],
  volume: ["타설량", "타설수량"],
  spec: ["타설규격", "규격"], // ‘설계규격’은 아님(2024 탭은 ‘규격’ 하나)
  concrete: ["conc온도", "콘크리트온도"],
  air: ["대기온도", "외기온도"],
  time: ["타설시간", "타설시각"],
};
const LEDGER_TITLE_LABELS = { volume: "타설량", spec: "타설규격", concrete: "CON'C온도", air: "대기온도", time: "타설시간" };
const ledgerTitleKey = text => String(text || "").normalize("NFC").replace(/[\s'’‘`".·]/gu, "").toLowerCase();

// 타설 연도 시트(이름 ‘2026’, 또는 ‘2026년’, 앞뒤 띄어쓰기 무시)의 제목 줄에서 찾은 타설일·위치·타설량·규격·
// 콘크리트 온도·대기온도·타설시간. 시트가 없으면 null. 타설일·위치 제목이 없으면 오류, 나머지 제목이 없으면
// 그 칸만 비우고 rows.missingTitles에 적습니다.
async function readLedgerWorkbook(buffer, sheetName) {
  const base = await readXlsxEntries(buffer, name => ["xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/sharedStrings.xml"].includes(name));
  const workbook = xlsxXml(base.get("xl/workbook.xml") || "");
  const sheets = [...workbook.getElementsByTagName("sheet")];
  const sheetTitle = node => (node.getAttribute("name") || "").replace(/\s+/gu, "");
  const sheet = sheets.find(node => sheetTitle(node) === sheetName) || sheets.find(node => sheetTitle(node) === sheetName + "년");
  if (!sheet) return null;
  const relation = sheet.getAttribute("r:id") ||
    sheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const target = [...xlsxXml(base.get("xl/_rels/workbook.xml.rels") || "").getElementsByTagName("Relationship")]
    .find(node => node.getAttribute("Id") === relation)?.getAttribute("Target") || "";
  const path = target.startsWith("/") ? target.slice(1) : "xl/" + target.replace(/^\.\//, "");
  const strings = base.has("xl/sharedStrings.xml")
    ? [...xlsxXml(base.get("xl/sharedStrings.xml")).getElementsByTagName("si")].map(item =>
      [...item.getElementsByTagName("t")].filter(node => node.parentNode?.localName !== "rPh").map(node => node.textContent).join(""))
    : [];
  const sheetText = (await readXlsxEntries(buffer, name => name === path)).get(path);
  if (!sheetText) throw new Error("엑셀 시트를 읽지 못했습니다.");
  const sheetXml = xlsxXml(sheetText);
  const cellText = cell => {
    const type = cell.getAttribute("t");
    const raw = type === "inlineStr" ? [...cell.getElementsByTagName("t")].map(node => node.textContent).join("")
      : cell.getElementsByTagName("v")[0]?.textContent ?? "";
    return type === "s" ? strings[Number(raw)] ?? "" : raw;
  };
  const columnOf = cell => /^([A-Z]+)\d+$/.exec(cell.getAttribute("r") || "")?.[1];
  // 제목 줄: 위에서 20행 안에 타설일과 위치 제목이 함께 있는 첫 행.
  const rowNodes = [...sheetXml.getElementsByTagName("row")];
  let wantedColumns = null, headerRow = 0;
  for (const rowNode of rowNodes) {
    const line = Number(rowNode.getAttribute("r"));
    if (line > 20) break;
    const found = {};
    for (const cell of rowNode.getElementsByTagName("c")) {
      const key = ledgerTitleKey(cellText(cell)), column = columnOf(cell);
      if (!column || !key) continue;
      for (const [name, titles] of Object.entries(LEDGER_TITLES)) {
        if (!(name in found) && titles.some(title => ledgerTitleKey(title) === key)) found[name] = column;
      }
    }
    if (found.date && found.part) {
      wantedColumns = Object.fromEntries(Object.entries(found).map(([name, column]) => [column, name]));
      headerRow = line;
      break;
    }
  }
  if (!wantedColumns) throw new Error(`엑셀 ${sheet.getAttribute("name")} 시트에서 ‘타설일자’·‘위치’ 제목 줄을 찾지 못했습니다.`);
  const partColumn = Object.keys(wantedColumns).find(column => wantedColumns[column] === "part");
  // 위치(F) 칸이 아래 행과 병합된 타설은 아래 행에 두 번째 측정(콘크리트·대기 온도, 다른 규격)이 있습니다
  // (예: 2026 탭 590~591행, 같은 타설에 17.8℃·5℃와 15.2℃·8℃). 그 행은 위 행의 measures에 붙입니다.
  const mergedPartRows = new Map();
  for (const merge of sheetXml.getElementsByTagName("mergeCell")) {
    const [, fromColumn, from, toColumn, to] = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(merge.getAttribute("ref") || "") || [];
    if (fromColumn !== partColumn || toColumn !== partColumn) continue;
    for (let line = Number(from) + 1; line <= Number(to); line++) mergedPartRows.set(line, Number(from));
  }
  const rows = [];
  const byLine = new Map();
  for (const rowNode of rowNodes) {
    const row = { row: Number(rowNode.getAttribute("r")) };
    if (row.row <= headerRow) continue;
    for (const cell of rowNode.getElementsByTagName("c")) {
      const name = wantedColumns[columnOf(cell)];
      if (name) row[name] = cellText(cell);
    }
    row.date = xlsxDateKey(row.date);
    const head = byLine.get(mergedPartRows.get(row.row));
    // 병합 아래 칸에 엑셀이 옛 위치 글자를 남겨 두는 일이 있어(2026 탭 F494) 위치 글자는 보지 않습니다.
    if (head && (!row.date || row.date === head.date)) {
      head.measures.push({ concrete: row.concrete, air: row.air, spec: row.spec });
      continue;
    }
    if (row.date && String(row.part || "").trim()) {
      row.measures = [];
      rows.push(row);
      byLine.set(row.row, row);
    }
  }
  const present = new Set(Object.values(wantedColumns));
  rows.missingTitles = Object.keys(LEDGER_TITLE_LABELS).filter(name => !present.has(name)).map(name => LEDGER_TITLE_LABELS[name]);
  return rows;
}

// 시험·점검용(서버에 닿지 않는 계산만).
window.HanjungLedger = Object.freeze({ parseLedgerPourTime, matchLedgerRow, ledgerForecastRise, ledgerTableRise, ledgerFromRow,
  mergeLedgerValues, normalizeLedgerRecord, ledgerBoardKey, ledgerCheckRows, ledgerDecimal, hanjungLedgerContent, ledgerLayout, readLedgerWorkbook,
  ledgerTidyPart, ledgerWrapPart });

  /* 한중 PDF 출력 */
  /* 한중 출력: 외부 라이브러리 없이 같은 스냅샷을 A4 PDF와 시스템 인쇄에 사용한다. */
  (function (global) {
    "use strict";

    const WIDTH = Math.round(PRINT_PAGE_WIDTH_MM * PRINT_MM_SCALE_EXPORT);
    const HEIGHT = Math.round(PRINT_PAGE_HEIGHT_MM * PRINT_MM_SCALE_EXPORT);
    const buildCache = new Map();
    const photoPageCache = new Map();
    const photoPageCacheLimit = 8;
    // A 12px/mm page with a photo is about 0.9MB (1.2M characters as a data URL).
    const photoPageCacheImageLengthLimit = 3_000_000;
    const forecastPageCache = new Map();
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

    function imageSignature(value, useVerifiedForecastHashes = false) {
      return JSON.stringify(value, (_key, image) => {
        if (Object.is(image, -0)) return { negativeZero: true };
        if (!(image instanceof Blob)) return image;
        const hash = useVerifiedForecastHashes && verifiedForecastPngHashes.get(image);
        if (hash) return { verifiedPngSha256: hash };
        if (!imageIds.has(image)) imageIds.set(image, ++nextImageId);
        return { imageId: imageIds.get(image) };
      });
    }

    function normalizeForecastAssessment(value) {
      const assessment = value || {};
      return {
        sampledThreeHour: assessment.sampledThreeHour === true,
        windowScope: text(assessment.windowScope),
        status: text(assessment.status),
        forecastIssuedAt: text(assessment.forecastIssuedAt),
        windowSourceUrl: text(assessment.windowSourceUrl),
        windowRawSha256: text(assessment.windowRawSha256),
        average: Number.isFinite(assessment.average) ? assessment.average : null,
        minimum24: Number.isFinite(assessment.minimum24) ? assessment.minimum24 : null,
        minimum48: Number.isFinite(assessment.minimum48) ? assessment.minimum48 : null,
        basis: text(assessment.basis).trim(),
        startAt: text(assessment.startAt),
        endAt: text(assessment.endAt),
        minimumBasis: text(assessment.minimumBasis).trim(),
        note: text(assessment.note).trim(),
        freezeNotice: text(assessment.freezeNotice).trim(),
      };
    }

    function normalizeForecastCrop(crop) {
      if (!crop || ![crop.x, crop.y, crop.width, crop.height].every(Number.isSafeInteger) ||
          crop.x < 0 || crop.y < 0 || crop.width < 1 || crop.height < 1) return null;
      const { x, y, width, height } = crop;
      return { x, y, width, height };
    }

    function normalizeSnapshot(input) {
      if (!input || typeof input !== "object") throw new Error("출력할 대지 자료가 없습니다.");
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
          section: text(image?.section), rangeEnd: text(image?.rangeEnd),
          area: text(image?.area).trim(), sourceUrl: text(image?.sourceUrl).trim(),
          issuedAt: text(image?.issuedAt), recordedAt: text(image?.recordedAt),
          timeKind: text(image?.timeKind),
          imageSha256: /^[0-9a-f]{64}$/i.test(image?.imageSha256) ? image.imageSha256.toLowerCase() : "",
          fullImageSha256: /^[0-9a-f]{64}$/i.test(image?.fullImageSha256) ? image.fullImageSha256.toLowerCase() : "",
          startHour: [6, 9, 12, 15, 18].includes(image?.startHour) ? image.startHour : null,
          hourlyDirectMissing: image?.hourlyDirectMissing === true,
          crop: normalizeForecastCrop(image?.crop),
        })),
        forecastAssessment: normalizeForecastAssessment(input.forecastAssessment),
        facility: Object.fromEntries(["near", "far"].flatMap(key =>
          input.facility?.[key] instanceof Blob ? [[key, input.facility[key]]] : [])),
        ledger: normalizeLedgerRecord(input.ledger),
        withLedger: input.withLedger === true,
        // 양생관리 현황(붙임 4): 보이는 일차가 모두 기온 상승 대기인 대지는 붙이지 않습니다(사용자 2026-12-22 ‘현황도 빼’).
        withForm: input.withForm !== false,
        ledgerMethod: text(input.ledgerMethod),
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

    function forecastImageSections(snapshot) {
      const [range, day, ...additional] = snapshot.forecastImages;
      if (range?.section === "past-obs") return snapshot.forecastImages.filter(image => image.section === "past-obs");
      if (range?.section === "three-hour") return day?.section === "weekly" ? [range, day] : [range];
      if (range?.section !== "range" || day?.section !== "day") return [];
      if (day.hourlyDirectMissing) return [range, day];
      const continuous = additional.find(item => item.section === "hourly48");
      if (continuous) return [range, day, continuous];
      const fromStart = additional.find(item => item.section === "hourly-prefix");
      const later = additional.find(item => item.section === "hourly-window");
      return [range, day, fromStart, later].filter(Boolean);
    }

    // A4 coordinates in millimetres, shared by the photo board and the evidence PDF.
    const forecastFrameWidth = 177.25;
    const forecastFrameLeft = (210 - forecastFrameWidth) / 2;
    const forecastHeaderTop = 35;
    const forecastAssessmentBottom = 86;
    const weeklyTitleTop = forecastAssessmentBottom + 20;
    const weeklyFrameTop = weeklyTitleTop + 7;
    const weeklyFrameHeight = 51.25;
    const hourlyTitleTop = weeklyFrameTop + weeklyFrameHeight + 15;
    const forecastContentBottom = 297 - 20;
    const forecastTemperature = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const forecastTemperatureText = value => value === null ? "—" : `${forecastTemperature.format(value)} ℃`;

    // Every line on the evidence page is drawn half a point above its base size (사용자 지시 2026-12-08).
    const forecastTextBump = 0.5;

    function setForecastFont(ctx, size, weight = 400, family = '"Malgun Gothic", sans-serif') {
      ctx.font = `${weight} ${printPtAtScale(size + forecastTextBump, PRINT_MM_SCALE_EXPORT)}px ${family}`;
    }

    // One line in several colours; the font steps down only if the line would not fit its column.
    function putForecastParts(ctx, parts, x, y, available, size) {
      const scale = PRINT_MM_SCALE_EXPORT;
      const lineWidth = () => parts.reduce((sum, [text]) => sum + ctx.measureText(text).width, 0);
      let step = size;
      setForecastFont(ctx, step);
      while (lineWidth() > available * scale && step > size - 2) setForecastFont(ctx, step -= 0.25);
      let left = x * scale;
      for (const [text, color] of parts) {
        ctx.fillStyle = color;
        ctx.fillText(text, left, y * scale);
        left += ctx.measureText(text).width;
      }
    }

    function putForecastText(ctx, label, x, y, available = forecastFrameWidth) {
      const scale = PRINT_MM_SCALE_EXPORT;
      const maxWidth = available * scale;
      const text = String(label ?? "");
      if (text.includes(PRINT_DATE_TIME_GAP) && printCanvasTextWidth(ctx, text) <= maxWidth) {
        return fillPrintCanvasText(ctx, text, x * scale, y * scale);
      }
      const plain = text.replaceAll(PRINT_DATE_TIME_GAP, " ");
      const caption = fitPrintCanvasText(ctx, plain, maxWidth, ctx.measureText(plain).width > maxWidth ? "…" : "");
      ctx.fillText(caption, x * scale, y * scale);
    }

    // "2026. 12. 08. (화)", a 1.5-space gap, then "05:20".
    function forecastPrintDateTime(value) {
      const time = global.HanjungWeather.localTime(value);
      return time ? `${formatPrintDate(time.slice(0, 10))}${PRINT_DATE_TIME_GAP}${time.slice(11, 16)}` : "";
    }

    function forecastLookupLabel(issuedAt) {
      const time = forecastPrintDateTime(issuedAt);
      return time ? `(조회일 : ${time} 예보)` : "";
    }

    // 3시간 형식 증빙 쪽도 사진대지 쪽과 같은 12px/mm로 그립니다(2026-12-21 ‘다 고쳐’: 전에는 6px/mm라 글자와 기상청
    // 그림(시간별 원본 1606px이 약 1063px로)이 사진대지보다 거칠었음). 배치는 예전 단위 그대로, 화소만 늘립니다.
    function createForecastCanvas(pourDate, issuedAt, area, title) {
      const canvas = document.createElement("canvas");
      canvas.width = WIDTH * FORECAST_PAGE_DENSITY;
      canvas.height = HEIGHT * FORECAST_PAGE_DENSITY;
      const ctx = getExportCanvasContext(canvas);
      ctx.scale(FORECAST_PAGE_DENSITY, FORECAST_PAGE_DENSITY);
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      drawForecastHeader(ctx, pourDate, area, title, forecastLookupLabel(issuedAt));
      return { canvas, ctx };
    }

    function drawForecastHeader(ctx, pourDate, area, title, lookupLabel) {
      ctx.fillStyle = "#191919";
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      setForecastFont(ctx, 21, 700);
      putForecastText(ctx, title, forecastFrameLeft, forecastHeaderTop, 98);
      ctx.fillStyle = "#555";
      setForecastFont(ctx, 10);
      putForecastText(ctx, area, forecastFrameLeft, forecastHeaderTop + 8.5, 98);
      ctx.fillStyle = "#282828";
      setForecastFont(ctx, 10, 700);
      ctx.textAlign = "right";
      const right = forecastFrameLeft + forecastFrameWidth;
      putForecastText(ctx, `타설일 ${formatPrintDate(pourDate)}`, right, forecastHeaderTop + 1, 76);
      ctx.fillStyle = "#646464";
      setForecastFont(ctx, 9);
      putForecastText(ctx, lookupLabel, right, forecastHeaderTop + 8.5, 76);
      ctx.textAlign = "left";
    }

    function forecastMetrics({ status, average, minimum24 }) {
      const result = status === "applies" ? "적용" : status === "review" ? "제외" : "—";
      return [
        ["한중 적용여부 판정", result],
        ["예상 일평균기온", forecastTemperatureText(average)],
        ["타설 완료 후 24시간", forecastTemperatureText(minimum24)],
      ];
    }

    function renderForecastAssessment(ctx, assessment) {
      const metrics = forecastMetrics(assessment);
      const windowLabel = assessment.windowScope === "through15" ? "18시~익일 15시" :
        assessment.windowScope === "full" ? "18시~익일 18시" : "";
      const subtitleColor = "#626262";
      // The checked window is printed lighter than the rule it qualifies.
      const subtitles = [
        [["(보온ㆍ증기 양생 적용여부)", subtitleColor]],
        [["(기준 : 4℃ 이하)", subtitleColor]],
        windowLabel ? [["(최저기온 0℃ 이하, ", subtitleColor], [windowLabel, "#9a9a9a"], [")", subtitleColor]]
          : [["(최저기온 0℃ 이하)", subtitleColor]],
      ];
      drawForecastMetrics(ctx, metrics, subtitles);
      const notes = [];
      const { minimum24 } = assessment;
      if (assessment.sampledThreeHour && Number.isFinite(minimum24) && minimum24 !== 0 && Math.abs(minimum24) < 0.05) {
        notes.push(`최저 원값 ${minimum24}℃`);
      }
      if (Number.isFinite(assessment.minimum48)) notes.push(`48시간 참고 최저 ${forecastTemperatureText(assessment.minimum48)}`);
      if (notes.length) {
        ctx.fillStyle = "#555";
        setForecastFont(ctx, 10);
        putForecastText(ctx, notes.join(" · "), forecastFrameLeft, 79);
      }
      drawForecastRule(ctx, forecastAssessmentBottom);
    }

    // The verdict and two values in three columns under the strong rule: title, bracketed rule line, then the value.
    function drawForecastMetrics(ctx, metrics, subtitles) {
      const metricWidth = forecastFrameWidth / metrics.length;
      const scale = PRINT_MM_SCALE_EXPORT;
      drawForecastRule(ctx, 52, true);
      metrics.forEach(([label, value], index) => {
        const left = forecastFrameLeft + index * metricWidth;
        const x = index ? left + 3 : left;
        if (index) {
          ctx.strokeStyle = "#dadada";
          ctx.lineWidth = 0.2 * scale;
          ctx.beginPath();
          ctx.moveTo(left * scale, 55 * scale);
          ctx.lineTo(left * scale, 77 * scale);
          ctx.stroke();
        }
        ctx.fillStyle = "#2a2a2a";
        setForecastFont(ctx, 12, 700);
        putForecastText(ctx, label, x, 55, metricWidth - 5);
        // The last column has no divider on its right, so its line may run to the frame edge.
        const room = index === metrics.length - 1 ? forecastFrameLeft + forecastFrameWidth - x : metricWidth - 5;
        putForecastParts(ctx, subtitles[index], x, 61, room, 9);
        ctx.fillStyle = index ? "#303030" : "#191919";
        setForecastFont(ctx, index ? 16 : 20, 700);
        putForecastText(ctx, value, x, 70, metricWidth - 5);
      });
    }

    function drawForecastRule(ctx, y, strong = false) {
      const scale = PRINT_MM_SCALE_EXPORT;
      ctx.strokeStyle = strong ? "#404040" : "#c4c4c4";
      ctx.lineWidth = (strong ? 0.58 : 0.22) * scale;
      ctx.beginPath();
      ctx.moveTo(forecastFrameLeft * scale, y * scale);
      ctx.lineTo((forecastFrameLeft + forecastFrameWidth) * scale, y * scale);
      ctx.stroke();
    }

    function drawForecastCaption(ctx, title, titleY, detail = "") {
      ctx.fillStyle = "#292929";
      setForecastFont(ctx, 11, 700);
      putForecastText(ctx, title, forecastFrameLeft, titleY, 60);
      if (detail) {
        ctx.fillStyle = "#555";
        ctx.textAlign = "right";
        setForecastFont(ctx, 9);
        putForecastText(ctx, detail, forecastFrameLeft + forecastFrameWidth, titleY, forecastFrameWidth - 62);
        ctx.textAlign = "left";
      }
    }

    function drawForecastFrame(ctx, image, top, height, crop, fill = false, alignTop = false) {
      const scale = PRINT_MM_SCALE_EXPORT;
      const left = forecastFrameLeft;
      const width = forecastFrameWidth;
      // A narrowed 7-day screen arrives as a canvas, which has no natural size.
      const sourceWidth = image.naturalWidth || image.width;
      const sourceHeight = image.naturalHeight || image.height;
      const { x, y, width: cropWidth, height: cropHeight } = crop || { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
      if (x + cropWidth > sourceWidth || y + cropHeight > sourceHeight) {
        throw new Error("예보 원본의 표시 범위를 확인할 수 없습니다.");
      }
      const ratio = Math.min(width / cropWidth, height / cropHeight);
      const drawWidth = fill ? width : cropWidth * ratio;
      const drawHeight = fill ? height : cropHeight * ratio;
      ctx.drawImage(image, x, y, cropWidth, cropHeight, (left + (width - drawWidth) / 2) * scale,
        (alignTop ? top : top + height - drawHeight) * scale, drawWidth * scale, drawHeight * scale);
    }

    // The 3-hour screen begins with the site's own "시간별 예보" title, tabs and buttons, which repeat the page caption.
    // The table is shown from the thick rule under that row; the whole PNG stays attached to the PDF.
    function forecastHourlyTableCrop(image) {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      const whole = { x: 0, y: 0, width, height };
      const scan = Math.round(height * 0.2);
      if (width < 200 || scan < 20) return whole;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = scan;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0, width, scan, 0, 0, width, scan);
        const { data } = context.getImageData(0, 0, width, scan);
        const from = Math.round(width * 0.05);
        const to = Math.round(width * 0.95);
        for (let y = 8; y < scan; y++) {
          let dark = 0;
          for (let x = from; x < to; x++) {
            const at = (y * width + x) * 4;
            if (data[at] * 0.299 + data[at + 1] * 0.587 + data[at + 2] * 0.114 < 96) dark++;
          }
          if (dark >= (to - from) * 0.9) return { x: 0, y, width, height: height - y };
        }
      } catch { /* Keep the whole verified screen when its pixels cannot be read. */ }
      return whole;
    }

    // 3-hour screens collected before 2026-12-10 15:00 were taken while the site's hourly table was still sliding to
    // the pour date, so 2–52 px of the day before show between the label column and the pour date (12 of the first 24
    // originals). The user chose the look of a screen taken at rest for every page, earlier ones included (2026-12-10
    // “시안 가운데처럼 한다는거지? 이전 파일들도 이렇게 고쳐”): the pour date's dotted line sits on the label column's
    // rule, and the table ends inside the next day's 18시 column, before the 21시 column's icon. Three lines are the
    // only columns dark in at least a third of the table rows (0.49–0.99 against at most 0.19 in those 24): the label
    // rule L (solid), the next day's dotted line B2, and the pour date's B1, always B2 − 865 (eight 3-hour columns of
    // the 1.5x capture). The page keeps [0, L + 2) and [B1 + 2, B2 + 618), ending 31 px before the 21시 column,
    // between the 18시 text (−36) and the 21시 icon (−26). The blank rows under the table are left out so the table
    // still prints at the full frame width. Anything unexpected keeps the screen as drawn before, and the whole
    // original PNG is still attached to the PDF.
    const forecastHourlyDaySpan = 865;

    function forecastHourlyRested(image, crop) {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      const top = crop.y;
      const rows = height - top;
      if (!(top > 0) || crop.x !== 0 || crop.width !== width || rows < 100) return null;
      try {
        const source = document.createElement("canvas");
        source.width = width;
        source.height = height;
        const context = source.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, width, height);
        const light = (x, y, limit) => {
          const at = (y * width + x) * 4;
          return data[at] * 0.299 + data[at + 1] * 0.587 + data[at + 2] * 0.114 >= limit;
        };
        const dark = Array.from({ length: width }, (_, x) => {
          let count = 0;
          for (let y = top; y < height; y++) if (!light(x, y, 200)) count++;
          return count;
        });
        const isLine = x => dark[x] * 3 >= rows;
        const rule = dark.findIndex((_, x) => isLine(x));
        const nextLine = dark.findIndex((_, x) => x >= rule + forecastHourlyDaySpan && isLine(x));
        const pourLine = nextLine - forecastHourlyDaySpan;
        const end = Math.round(nextLine + forecastHourlyDaySpan * 6 / 8 - 31);
        const lines = [rule, rule + 1, pourLine, pourLine + 1, nextLine, nextLine + 1];
        if (rule < 0 || rule > width / 4 || dark[rule] < rows * 0.9 || dark[rule + 1] < rows * 0.9 || nextLine < 0 ||
            pourLine >= rule + forecastHourlyDaySpan / 8 || end > width ||
            dark.some((_, x) => x < end && isLine(x) !== lines.includes(x))) return null;
        // Blank rows under the table's bottom rule (11 in every original so far).
        const blankRow = y => {
          for (let x = 0; x < end; x++) if (!light(x, y, 250)) return false;
          return true;
        };
        let bottom = height;
        while (bottom > top + 1 && blankRow(bottom - 1)) bottom--;
        const keep = rule + 2;
        const from = pourLine + 2;
        const canvas = document.createElement("canvas");
        canvas.width = keep + end - from;
        canvas.height = bottom;
        const output = canvas.getContext("2d");
        output.drawImage(source, 0, 0, keep, bottom, 0, 0, keep, bottom);
        output.drawImage(source, from, 0, end - from, bottom, keep, 0, end - from, bottom);
        return { image: canvas, crop: { x: 0, y: top, width: canvas.width, height: bottom - top } };
      } catch {
        return null; // Keep the verified screen as captured when its pixels cannot be read.
      }
    }

    // 7-day screens captured wide (before the 2026-12-08 width pin) print far smaller than the 2026-12-02 page.
    // They are narrowed to the frame by removing blank spacing only (사용자 지시 2026-12-09): inside each of the seven
    // day columns, pixel columns equal to their left neighbour are dropped, the same number in every day, band by band
    // (bands are split at rows with nothing drawn inside any day). Every drawn pixel is kept, and the whole original
    // PNG is still attached to the PDF. Pixels are 32-bit RGBA words; null means nothing can be removed.
    function narrowForecastWeeklyPixels(pixels, width, height, targetWidth) {
      const margin = 8;
      const edges = Array.from({ length: 8 }, (_, day) => Math.round(day * width / 7));
      const inner = edges.slice(0, 7).map((left, day) => [left + margin, edges[day + 1] - margin]);
      const same = (row, column) => pixels[row * width + column] === pixels[row * width + column - 1];
      const plain = Array.from({ length: height }, (_, row) => inner.every(([left, right]) => {
        for (let column = left + 1; column < right; column++) if (!same(row, column)) return false;
        return true;
      }));
      const bands = [];
      for (let row = 0; row < height;) {
        if (plain[row]) { row++; continue; }
        const top = row;
        while (row < height && !plain[row]) row++;
        bands.push([top, row]);
      }
      const blanks = bands.map(([top, bottom]) => inner.map(([left, right]) => {
        const columns = [];
        for (let column = left; column < right; column++) {
          let blank = true;
          for (let row = top; row < bottom && blank; row++) blank = same(row, column);
          if (blank) columns.push(column);
        }
        return columns;
      }));
      const need = width - targetWidth;
      const cap = Math.min(...blanks.flat().map(columns => columns.length));
      const counts = inner.map((_, day) => Math.min(Math.floor(need / 7) + (day < need % 7 ? 1 : 0), cap));
      const removed = counts.reduce((sum, count) => sum + count, 0);
      if (removed <= 0) return null;
      // Each blank run gives up columns in proportion to its length, so the spacing shrinks evenly.
      const removeShare = (columns, count, keep) => {
        if (!count) return;
        const runs = [];
        for (const column of columns) {
          const run = runs.at(-1);
          if (run && column === run.at(-1) + 1) run.push(column);
          else runs.push([column]);
        }
        const exact = runs.map(run => run.length * count / columns.length);
        const take = exact.map(value => Math.floor(value));
        let rest = count - take.reduce((sum, value) => sum + value, 0);
        const order = runs.map((_, index) => index).sort((a, b) => (exact[b] - take[b]) - (exact[a] - take[a]));
        for (const index of order) {
          if (rest <= 0) break;
          take[index]++;
          rest--;
        }
        runs.forEach((run, index) => { for (let at = run.length - take[index]; at < run.length; at++) keep[run[at]] = 0; });
      };
      const outWidth = width - removed;
      const output = new Uint32Array(outWidth * height);
      const copyRows = (top, bottom, keep) => {
        const kept = [];
        for (let column = 0; column < width; column++) if (keep[column]) kept.push(column);
        for (let row = top; row < bottom; row++) {
          const from = row * width;
          const to = row * outWidth;
          kept.forEach((column, index) => { output[to + index] = pixels[from + column]; });
        }
      };
      // Rows with nothing drawn inside the days are the same colour there, so any interior columns may go.
      const plainKeep = new Uint8Array(width).fill(1);
      inner.forEach(([left], day) => plainKeep.fill(0, left + 1, left + 1 + counts[day]));
      for (let row = 0; row < height; row++) if (plain[row]) copyRows(row, row + 1, plainKeep);
      bands.forEach(([top, bottom], band) => {
        const keep = new Uint8Array(width).fill(1);
        inner.forEach((_, day) => removeShare(blanks[band][day], counts[day], keep));
        copyRows(top, bottom, keep);
      });
      return { pixels: output, width: outWidth };
    }

    function forecastWeeklyNarrowed(image, crop) {
      const { x, y, width, height } = crop || { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
      const targetWidth = Math.round(height * forecastFrameWidth / weeklyFrameHeight);
      // Screens at the pinned width (1032 px, about 50.8 mm tall) are left exactly as captured.
      if (!(width > targetWidth * 1.05)) return null;
      try {
        const source = document.createElement("canvas");
        source.width = width;
        source.height = height;
        const sourceContext = source.getContext("2d", { willReadFrequently: true });
        sourceContext.drawImage(image, x, y, width, height, 0, 0, width, height);
        const pixels = new Uint32Array(sourceContext.getImageData(0, 0, width, height).data.buffer);
        const narrowed = narrowForecastWeeklyPixels(pixels, width, height, targetWidth);
        if (!narrowed) return null;
        const canvas = document.createElement("canvas");
        canvas.width = narrowed.width;
        canvas.height = height;
        canvas.getContext("2d").putImageData(
          new ImageData(new Uint8ClampedArray(narrowed.pixels.buffer), narrowed.width, height), 0, 0);
        return { image: canvas, crop: { x: 0, y: 0, width: narrowed.width, height } };
      } catch {
        return null; // Keep the verified screen as captured when its pixels cannot be read.
      }
    }

    function forecastSourceLine({ issuedAt, recordedAt, timeKind }, label) {
      const { labelTime, localTime } = global.HanjungWeather;
      const issued = issuedAt ? labelTime(issuedAt) : "";
      const recorded = localTime(recordedAt, true).replace("T", " ").slice(0, 19);
      const recordedLabel = issued.slice(0, 10) === recorded.slice(0, 10) ? recorded.slice(11) : recorded;
      const timeKindLabel = ["attached", "첨부"].includes(timeKind) ? "첨부" : "수집";
      return [label, issued && `발표 ${issued}`,
        recordedLabel && `${timeKindLabel} ${recordedLabel}`, (issued || recordedLabel) && "KST"].filter(Boolean).join(" · ");
    }

    // 11-30·12-01 대체 증빙 (PAST_OBSERVATION_EVIDENCE). The page follows the approved PDF (6판, 2026-12-10): the header
    // sits 20 mm and the verdict block 17.25 mm higher than on the forecast page, the rule under them 21 mm higher, and
    // the screens run down to a 12 mm bottom margin, so the calendar cells print at the approved size (6.4 pt on 11-30,
    // 5.8 pt for the whole December screen on 12-01). That small text comes from 3x screens, so this page is drawn at
    // twice the usual density; at 6 px/mm it printed soft next to the approved PDF.
    const pastObservationHeaderShift = -20;
    const pastObservationMetricsShift = -17.25;
    const pastObservationRuleShift = -21;
    const pastObservationDensity = 2;
    const FORECAST_PAGE_DENSITY = 2;
    const pastObservationBottom = 297 - 12;
    const pastObservationGap = 8;

    function pastObservationMetrics(evidence) {
      return [
        ["한중 적용여부 판정", evidence.verdict],
        ["일평균기온", forecastTemperatureText(evidence.average)],
        ["타설일·익일 최저기온", forecastTemperatureText(evidence.minimum)],
      ];
    }

    function pastObservationLookupLabel() {
      return `(조회일 : ${formatPrintDate(PAST_OBSERVATION_LOOKUP_DATE)}${PRINT_DATE_TIME_GAP}과거관측)`;
    }

    async function renderPastObservationPage(snapshot, sections, shouldAbort) {
      const { pourDate } = snapshot;
      const evidence = PAST_OBSERVATION_EVIDENCE[pourDate];
      const screens = sections.map(({ imageSha256 }) =>
        Object.values(PAST_OBSERVATION_SCREENS).find(screen => screen.sha256 === imageSha256));
      if (!evidence || sections.length !== evidence.pieces.length || sections.some(({ src }) => !(src instanceof Blob)) ||
          evidence.pieces.some((piece, index) => PAST_OBSERVATION_SCREENS[piece.screen] !== screens[index])) {
        throw new Error("기상청 과거관측 화면 원본을 확인해 주세요.");
      }
      const images = await Promise.all(sections.map(({ src, label }) => loadImage(src, label)));
      if (shouldAbort()) return null;
      const canvas = document.createElement("canvas");
      canvas.width = WIDTH * pastObservationDensity;
      canvas.height = HEIGHT * pastObservationDensity;
      const ctx = getExportCanvasContext(canvas);
      // Everything below is laid out in the usual page units; the scale only adds pixels.
      ctx.scale(pastObservationDensity, pastObservationDensity);
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      const scale = PRINT_MM_SCALE_EXPORT;
      ctx.save();
      ctx.translate(0, pastObservationHeaderShift * scale);
      drawForecastHeader(ctx, pourDate, `${sections[0].area} · 관측 지점 ${PAST_OBSERVATION_STATION}`, "한중 기상증빙",
        pastObservationLookupLabel());
      // Move on down to the verdict block without restoring: the header leaves the text set to the top line.
      ctx.translate(0, (pastObservationMetricsShift - pastObservationHeaderShift) * scale);
      const subtitleColor = "#626262";
      drawForecastMetrics(ctx, pastObservationMetrics(evidence), [
        [["(보온ㆍ증기 양생 적용여부)", subtitleColor]],
        [["(기준 : 4℃ 이하)", subtitleColor]],
        [["(최저기온 0℃ 이하)", subtitleColor]],
      ]);
      ctx.restore();
      drawForecastRule(ctx, forecastAssessmentBottom + pastObservationRuleShift);
      // Each screen keeps its proportions at the full frame width, one under another; a screen taller than the room
      // left is drawn narrower and centred (the whole December screen on 12-01).
      let top = forecastAssessmentBottom + pastObservationRuleShift + pastObservationGap;
      // 과거관측 원본은 3240×4008이라 통째로 그리면 화면 스레드에서 약 0.6초(CPU 4배) 멈췄습니다(2026-12-14).
      // 12-02와 같이 원본 파일에서 쓰는 범위만 화면 뒤에서 풀고 잘라 그립니다.
      for (const [index, image] of images.entries()) {
        const crop = evidence.pieces[index].crop || { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
        const height = Math.min(forecastFrameWidth * crop.height / crop.width, pastObservationBottom - top);
        const source = await forecastDrawSource(image, crop, sections[index].src);
        if (shouldAbort()) { source.image.close?.(); return null; }
        drawForecastFrame(ctx, source.image, top, height, source.crop, false, true);
        source.image.close?.();
        top += height + pastObservationGap;
      }
      await yieldForecastWork();
      return [await canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY)];
    }

    function yieldForecastWork() {
      return new Promise(resolve => setTimeout(resolve, 0));
    }

    // 12-02·12-03 수동 증빙의 시간별 화면은 2160×5294처럼 커서, 통째로 그리면 그 큰 그림을 화면 스레드에서 올리느라
    // 휴대폰 조건 약 1초 멈췄습니다(2026-12-14 측정). 큰 원본은 쓰는 범위만 화면 뒤에서 잘라(크기는 그대로) 그립니다.
    // 자를 수 없으면 원본 그대로 그립니다.
    async function forecastDrawSource(image, crop, source = null) {
      const width = image?.naturalWidth || 0;
      const height = image?.naturalHeight || 0;
      if (!crop || width * height < 4000000 || typeof createImageBitmap !== "function") return { image, crop };
      try {
        // 가장자리 보간이 원본 그대로 이웃 픽셀을 읽도록 둘레를 조금 남겨 자릅니다.
        const pad = 4;
        const x = Math.max(0, crop.x - pad);
        const y = Math.max(0, crop.y - pad);
        const right = Math.min(width, crop.x + crop.width + pad);
        const bottom = Math.min(height, crop.y + crop.height + pad);
        // 원본 파일(Blob)에서 자르면 풀기까지 화면 스레드 밖에서 합니다. 그림 요소에서 자르면 화면 스레드에서 풉니다.
        const bitmap = await createImageBitmap(source instanceof Blob ? source : image, x, y, right - x, bottom - y);
        return { image: bitmap, crop: { x: crop.x - x, y: crop.y - y, width: crop.width, height: crop.height } };
      } catch {
        return { image, crop };
      }
    }

    async function renderForecastPages(snapshot, sections, shouldAbort) {
      const [range, day, continuous] = sections;
      const { pourDate } = snapshot;
      const assessment = snapshot.forecastAssessment;
      const { addDate } = global.HanjungWeather;
      if (range.section === "past-obs") return renderPastObservationPage(snapshot, sections, shouldAbort);
      if (range.section === "three-hour") {
        const [image, weekly] = await Promise.all(sections.map(item => loadImage(item.src, item.label)));
        if (shouldAbort()) return null;
        // 원본 그림의 픽셀을 읽는 세 계산은 그림만 보고 정해지므로 그리기 전에 하고, 사이마다 화면에 차례를 넘겨
        // 한 번에 길게 멈추지 않게 합니다(2026-12-14). 그리는 순서와 결과는 그대로입니다.
        const narrowed = weekly ? forecastWeeklyNarrowed(weekly, day.crop) : null;
        await yieldForecastWork();
        if (shouldAbort()) return null;
        const tableCrop = range.crop || forecastHourlyTableCrop(image);
        await yieldForecastWork();
        if (shouldAbort()) return null;
        const rested = range.crop ? null : forecastHourlyRested(image, tableCrop);
        await yieldForecastWork();
        if (shouldAbort()) return null;
        const { canvas, ctx } = createForecastCanvas(pourDate, range.issuedAt, range.area, "한중 기상증빙");
        if (assessment.sampledThreeHour) renderForecastAssessment(ctx, assessment);
        // Both screens keep their proportions at the full frame width, each right under its caption.
        // The 7-day table follows the 20 mm gap under the verdict; the hourly table ends at the 20 mm bottom margin.
        if (weekly) {
          drawForecastCaption(ctx, "7일 예보", weeklyTitleTop);
          drawForecastFrame(ctx, narrowed?.image ?? weekly, weeklyFrameTop, weeklyFrameHeight,
            narrowed?.crop ?? day.crop, false, true);
        }
        const crop = rested?.crop ?? tableCrop;
        const room = forecastContentBottom - (weekly ? hourlyTitleTop : weeklyTitleTop) - 7;
        const tableHeight = Math.min(room, forecastFrameWidth * crop.height / crop.width);
        const tableTop = weekly ? forecastContentBottom - tableHeight : weeklyFrameTop;
        const lastDate = formatPrintDate(addDate(pourDate, 1));
        drawForecastCaption(ctx, "시간별 예보", tableTop - 7, `${lastDate}${PRINT_DATE_TIME_GAP}18시까지`);
        drawForecastFrame(ctx, rested?.image ?? image, tableTop, tableHeight, crop, false, true);
        await yieldForecastWork();
        return [await canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY)];
      }
      if (!isValidDateKey(pourDate) || range.rangeEnd !== addDate(pourDate, 6) || sections.some(({ src }) => !src)) {
        throw new Error("기상청 증빙의 기간 화면과 타설일 화면을 확인해 주세요.");
      }

      const hourly = continuous || day;
      const [rangeImage, hourlyImage] = await Promise.all((day.hourlyDirectMissing ? [range] : [range, hourly])
        .map(({ src, label }) => loadImage(src, label)));
      if (shouldAbort()) return null;
      const { canvas, ctx } = createForecastCanvas(pourDate, assessment.forecastIssuedAt || range.issuedAt, range.area, "한중 기상증빙");
      renderForecastAssessment(ctx, assessment);
      const separateIssue = range.issuedAt && assessment.forecastIssuedAt && range.issuedAt !== assessment.forecastIssuedAt;
      const rangeIssue = separateIssue ? `예보 ${forecastPrintDateTime(range.issuedAt)} 발표` : "";
      drawForecastCaption(ctx, "7일 예보", weeklyTitleTop, rangeIssue);
      drawForecastFrame(ctx, rangeImage, weeklyFrameTop, weeklyFrameHeight, range.crop);
      if (day.hourlyDirectMissing) return [await canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY)];
      const nextDate = formatPrintDate(addDate(pourDate, 1));
      const targetDate = formatPrintDate(pourDate);
      const gap = PRINT_DATE_TIME_GAP;
      let dateRange = `${targetDate}${gap}24시까지`;
      if (hourly.section === "hourly-window") {
        dateRange = `${targetDate}${gap}${String(hourly.startHour).padStart(2, "0")}시~${nextDate}${gap}18시까지`;
      } else if (hourly.section === "hourly-prefix") {
        dateRange = `${nextDate}${gap}15시까지`;
      } else if (hourly.section === "hourly48") {
        dateRange = `${nextDate}${gap}${hourly.crop ? 18 : 24}시까지`;
      }
      drawForecastCaption(ctx, "시간별 예보", hourlyTitleTop, dateRange);
      if (hourly.issuedAt && (separateIssue || hourly.issuedAt !== (assessment.forecastIssuedAt || range.issuedAt))) {
        ctx.fillStyle = "#626262";
        setForecastFont(ctx, 8);
        putForecastText(ctx, `예보 ${forecastPrintDateTime(hourly.issuedAt)} 발표`,
          forecastFrameLeft + 33, hourlyTitleTop, 69);
      }
      const top = hourlyTitleTop + 7;
      const hourlySource = await forecastDrawSource(hourlyImage, hourly.crop, hourly.src);
      if (shouldAbort()) { hourlySource.image.close?.(); return null; }
      drawForecastFrame(ctx, hourlySource.image, top, forecastContentBottom - top, hourlySource.crop, true);
      hourlySource.image.close?.();
      await yieldForecastWork();
      return [await canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY)];
    }

    // 그린 증빙 쪽을 기기에도 둡니다(2026-12-14): 앱을 다시 열어 같은 대지를 볼 때 원본 그림을 다시 그리지 않아,
    // 휴대폰 조건에서 약 1.5초·멈춤 0.3초이던 것을 줄입니다. 열쇠는 앱 판 번호와, 원본 SHA-256으로 적은 그리기 입력
    // 전체(타설일·판정·각 그림의 범위·지역·발표 시각)입니다. 해시를 모르는 그림이 있으면 두지 않습니다.
    const forecastPageDeviceCache = (() => {
      const build = (document.querySelector('script[src*="app.js"]')?.getAttribute("src") || "").split("v=")[1] || "";
      const name = "hanjung-forecast-pages";
      const limit = 12;
      let opening = null;
      const open = () => {
        if (!build || typeof indexedDB === "undefined") return Promise.resolve(null);
        opening ??= new Promise(resolve => {
          try {
            const request = indexedDB.open(name, 1);
            request.onupgradeneeded = () => request.result.createObjectStore("pages", { keyPath: "key" });
            request.onsuccess = () => {
              const db = request.result;
              db.onversionchange = () => { db.close(); opening = null; };
              resolve(db);
            };
            request.onerror = () => resolve(null);
            request.onblocked = () => resolve(null);
          } catch { resolve(null); }
        });
        return opening;
      };
      const run = async (mode, work) => {
        const db = await open();
        if (!db) return null;
        return new Promise(resolve => {
          try {
            const transaction = db.transaction("pages", mode);
            let result = null;
            work(transaction.objectStore("pages"), value => { result = value; });
            transaction.oncomplete = () => resolve(result);
            transaction.onerror = transaction.onabort = () => resolve(null);
          } catch { resolve(null); }
        });
      };
      const keyOf = async signature => {
        if (!build || signature.includes('"imageId"')) return "";
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(build + "\n" + signature));
        return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
      };
      return {
        async read(signature) {
          const key = await keyOf(signature).catch(() => "");
          if (!key) return null;
          const entry = await run("readonly", (store, done) => {
            const request = store.get(key);
            request.onsuccess = () => done(request.result ?? null);
          });
          const pages = Array.isArray(entry?.pages) && entry.pages.length &&
            entry.pages.every(page => typeof page === "string" && page.startsWith("data:image/jpeg;base64,")) ? entry.pages : null;
          if (pages) void run("readwrite", store => store.put({ ...entry, usedAt: Date.now() }));
          return pages;
        },
        async store(signature, pages) {
          const key = await keyOf(signature).catch(() => "");
          if (!key) return;
          await run("readwrite", store => store.put({ key, pages, usedAt: Date.now() }));
          await run("readwrite", store => {
            const request = store.getAll();
            request.onsuccess = () => {
              const entries = request.result.sort((left, right) => right.usedAt - left.usedAt);
              entries.slice(limit).forEach(entry => store.delete(entry.key));
            };
          });
        },
      };
    })();

    async function getForecastPages(snapshot, sections, shouldAbort) {
      if (!sections.every(section => section.src instanceof Blob)) return renderForecastPages(snapshot, sections, shouldAbort);
      // 배율을 열쇠에 넣어, 이 기기에 둔 예전 6px/mm 쪽을 다시 쓰지 않습니다(앱 판 번호는 배포 때만 바뀜).
      const key = imageSignature([snapshot.pourDate, snapshot.forecastAssessment, sections, { density: FORECAST_PAGE_DENSITY }], true);
      let pages = forecastPageCache.get(key) ?? await forecastPageDeviceCache.read(key);
      if (!pages) {
        pages = await renderForecastPages(snapshot, sections, shouldAbort);
        if (pages) void forecastPageDeviceCache.store(key, pages);
      }
      if (pages) {
        forecastPageCache.delete(key);
        forecastPageCache.set(key, pages);
        if (forecastPageCache.size > 3) forecastPageCache.delete(forecastPageCache.keys().next().value);
      }
      return pages;
    }

    async function getPhotoPage(snapshot, group, printContext, shouldAbort, cachedPages) {
      const { projectName, pourPart, pourDate, showPourDate, photoType, settings, dayContent, dayPlaceholder } = printContext;
      const rows = group.map(day => day ? {
        day, src: snapshot.photos[day - 1].src, content: dayContent[day], placeholder: dayPlaceholder[day],
      } : null);
      const key = rows.every(row => !row?.src || row.src instanceof Blob)
        ? imageSignature([projectName, pourPart, pourDate, showPourDate, photoType, settings, rows]) : "";
      let page = photoPageCache.get(key) ?? cachedPages.get(key);
      if (!page) {
        const photos = Object.fromEntries(await Promise.all(rows.filter(Boolean).map(async ({ day, src }) =>
          [day, { image: src ? await loadImage(src, day + "일차 사진", true) : null }])));
        if (shouldAbort()) return null;
        // 한중은 미리보기와 PDF·인쇄가 같은 쪽 그림을 씁니다.
        page = await createPrintPageImage(group, photos, photoType, { printContext, scale: PRINT_MM_SCALE_OUTPUT });
      }
      if (key && page.length <= photoPageCacheImageLengthLimit && page.startsWith("data:image/jpeg;base64,")) {
        photoPageCache.delete(key);
        photoPageCache.set(key, page);
        if (photoPageCache.size > photoPageCacheLimit) photoPageCache.delete(photoPageCache.keys().next().value);
      }
      return page;
    }


    // 한중 표준양식 쪽(사진대지 바로 뒤, 기상증빙 앞). 근경·전경을 등록하지 않아도 늘 붙고, 사진이 없는 칸은 빈칸입니다
    // (사용자 지시 2026-12-17 ‘근경 전경 사진 등록 안해도 양식은 보이게’).
    // 자리·크기·선·글자 크기는 양식 hwpx의 수치(HWPUNIT, 1mm = 7200/25.4)를 그대로 씁니다: 본문은 왼쪽 20mm,
    // 위 15+15mm(머리말)에서 시작하고 폭은 48188, 줄의 위치는 양식의 줄 배치(linesegarray) 값입니다.
    const FORM_HU_PER_MM = 7200 / 25.4;
    const FORM_BODY_LEFT_MM = 5669 / FORM_HU_PER_MM;
    const FORM_BODY_TOP_MM = (4252 + 4252) / FORM_HU_PER_MM;
    const FORM_BODY_WIDTH = 48188;
    const FORM_PART_LINE = 2080;
    const formPageCache = new Map();
    let formHeadline = null;

    // 제목 글꼴은 사진대지 제목과 같은 것을 씁니다(ensurePrintTitleFont). 없는 기기는 맑은 고딕 굵게.
    function loadFormHeadline() {
      formHeadline ??= ensurePrintTitleFont().then(() => printTitleFontLoaded
        ? { head: `"${PRINT_TITLE_FONT_ALIAS}", "Malgun Gothic", sans-serif`, headWeight: "" }
        : { head: '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif', headWeight: "bold" });
      return formHeadline;
    }

    async function renderFormPage(snapshot, shouldAbort) {
      const content = hanjungFormContent(snapshot);
      const key = imageSignature(["form", content, snapshot.facility]);
      const cached = formPageCache.get(key);
      if (cached) return cached;
      const images = {};
      for (const name of ["near", "far"]) {
        if (snapshot.facility[name]) images[name] = await loadImage(snapshot.facility[name], `보온시설 ${name === "near" ? "근경" : "전경"} 사진`, true);
      }
      if (shouldAbort()) return null;
      const [headline] = await Promise.all([loadFormHeadline(), ensurePrintBodyFont()]);
      const scale = PRINT_MM_SCALE_OUTPUT;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(PRINT_PAGE_WIDTH_MM * scale);
      canvas.height = Math.round(PRINT_PAGE_HEIGHT_MM * scale);
      const ctx = getExportCanvasContext(canvas, { alpha: false });
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      // 본문은 사진대지와 같은 글꼴(2026-12-21: 전에는 휴먼명조가 먼저라 한글이 깔린 PC만 휴먼명조, 나머지는 바탕체였음).
      drawFormPage(ctx, scale, content, images, { body: PRINT_BODY_FONT_FAMILY, ...headline });
      const page = await canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY);
      formPageCache.set(key, page);
      if (formPageCache.size > 3) formPageCache.delete(formPageCache.keys().next().value);
      return page;
    }

    // 양식 쪽 그리기 도구(현황·관리대장 공용): HWPUNIT 좌표 → 쪽 그림 픽셀, 선·칸·글자.
    function formDrawTools(ctx, scale, fonts) {
      const px = hu => hu / FORM_HU_PER_MM * scale;
      const X = hu => FORM_BODY_LEFT_MM * scale + px(hu);
      const Y = hu => FORM_BODY_TOP_MM * scale + px(hu);
      const line = (width, x1, y1, x2, y2) => {
        ctx.lineWidth = width * scale;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      };
      const box = (width, left, top, right, bottom, sides = "trbl") => {
        const [x1, y1, x2, y2] = [X(left), Y(top), X(right), Y(bottom)];
        if (sides.includes("t")) line(width, x1, y1, x2, y1);
        if (sides.includes("b")) line(width, x1, y2, x2, y2);
        if (sides.includes("l")) line(width, x1, y1, x1, y2);
        if (sides.includes("r")) line(width, x2, y1, x2, y2);
      };
      const setFont = (size, head = false, bold = false, family = "") => {
        const weight = head ? (bold ? "bold" : fonts.headWeight || "normal") : bold ? "bold" : "normal";
        ctx.font = `${weight} ${px(size)}px ${family || (head ? fonts.head : fonts.body)}`;
      };
      // 앞 공백은 글자 크기의 반(한글 양식의 공백 폭)으로 들여 씁니다.
      // 관리대장의 보이지 않는 글자(LEDGER_HIDE~LEDGER_SHOW)는 자리만 차지하고 그리지 않습니다. 그런 글자가 있거나
      // chars면 한 글자씩 재어 그려, 같은 앞글자를 숨긴 줄과 보이는 줄의 위치가 정확히 같습니다.
      const write = (raw, left, baseline, size, { head = false, bold = false, align = "left", tracking = 0, maxRight = 0, family = "", chars: perChar = false } = {}) => {
        setFont(size, head, bold, family);
        const hiddenAt = new Set();
        let value = "";
        if (raw.includes(LEDGER_HIDE)) {
          let hiding = false;
          for (const char of splitPrintTextChars(raw)) {
            if (char === LEDGER_HIDE || char === LEDGER_SHOW) { hiding = char === LEDGER_HIDE; continue; }
            if (hiding) hiddenAt.add(splitPrintTextChars(value).length);
            value += char;
          }
          perChar = true;
        } else value = raw;
        const lead = hiddenAt.size ? 0 : value.length - value.trimStart().length;
        const body = hiddenAt.size ? value : value.trimStart();
        const chars = splitPrintTextChars(body);
        const spacing = tracking * px(size);
        const advances = chars.map(char => ctx.measureText(char).width);
        let width = tracking || perChar ? advances.reduce((sum, value) => sum + value, 0) + spacing * Math.max(0, chars.length - 1)
          : ctx.measureText(body).width;
        let x = X(left) + lead * px(size) / 2;
        if (align === "center") x = X(left) - width / 2;
        if (align === "right") x = X(left) - width;
        let scaleX = 1;
        let offsets = null;
        if (maxRight && x + width > X(maxRight)) {
          // 긴 부위: 자간(-5%까지) → 장평(80%까지), 그래도 넘치면 말줄임.
          const measurer = { fontPx: px(size), measureText: text => ctx.measureText(text) };
          let text = body;
          let fit = getPrintLineFit(measurer, text, X(maxRight) - x);
          while (!fit.fits && splitPrintTextChars(text).length > 1) {
            text = splitPrintTextChars(text).slice(0, -2).join("") + "…";
            fit = getPrintLineFit(measurer, text, X(maxRight) - x);
          }
          ctx.save();
          ctx.translate(x, Y(baseline));
          ctx.scale(fit.scaleX, 1);
          const nudge = text.includes("+") ? getPrintPlusNudge(ctx) : 0;
          if (fit.offsets) splitPrintTextChars(text).forEach((char, index) =>
            ctx.fillText(char, fit.offsets[index] * px(size) + (char === "+" ? nudge : 0), 0));
          else fillPrintTextRun(ctx, text, 0, 0);
          ctx.restore();
          return { x, width: fit.width * fit.scaleX };
        }
        if (tracking || perChar) {
          let position = x;
          const nudge = body.includes("+") ? getPrintPlusNudge(ctx) : 0;
          chars.forEach((char, index) => {
            if (!hiddenAt.has(index)) ctx.fillText(char, position + (char === "+" ? nudge : 0), Y(baseline));
            position += advances[index] + spacing;
          });
        } else fillPrintTextRun(ctx, body, x, Y(baseline));
        return { x, width: width * scaleX, offsets };
      };
      return { px, X, Y, line, box, setFont, write };
    }

    function drawFormPage(ctx, scale, content, images, fonts) {
      const { px, X, Y, line, box, setFont, write } = formDrawTools(ctx, scale, fonts);
      ctx.save();
      ctx.fillStyle = "#000";
      ctx.strokeStyle = "#000";
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      // 붙임 4 머리표: 파란 칸(6252) · 사이(565) · 제목 칸(41088), 높이 2731, 가운데 정렬 줄에 바깥 여백 140.
      const tableLeft = (FORM_BODY_WIDTH - 47905 - 280) / 2 + 140;
      const tableTop = 140;
      const tableBottom = tableTop + 2731;
      const blueRight = tableLeft + 6252;
      const titleLeft = blueRight + 565;
      const titleRight = tableLeft + 47905;
      ctx.fillStyle = "#000080";
      ctx.fillRect(X(tableLeft), Y(tableTop), X(blueRight) - X(tableLeft), Y(tableBottom) - Y(tableTop));
      ctx.fillStyle = "#000";
      box(0.12, tableLeft, tableTop, blueRight, tableBottom);
      box(0.3, blueRight, tableTop, titleLeft, tableBottom, "lr");
      box(0.3, titleLeft, tableTop, titleRight, tableBottom);
      const headBaseline = tableTop + 141 + (2731 - 282 - 1600) / 2 + 1360;
      ctx.fillStyle = "#fff";
      write("붙임 4", (tableLeft + blueRight) / 2, headBaseline, 1600, { head: true, align: "center" });
      ctx.fillStyle = "#000";
      write("한중콘크리트 양생관리 현황", titleLeft + 141 + 400, headBaseline, 1600, { head: true });
      // 큰 제목(24pt, 자간 -5%, 밑줄).
      const title = write("한중콘크리트 양생관리 현황", FORM_BODY_WIDTH / 2, 5011 + 2040, 2400, { head: true, bold: true, align: "center", tracking: -0.05 });
      line(0.4, title.x, Y(5011 + 2040 + 260), title.x + title.width, Y(5011 + 2040 + 260));
      // 주감독 칸(오른쪽 정렬, 8008 × 2131+4112).
      const signRight = FORM_BODY_WIDTH - 140;
      const signLeft = signRight - 8008;
      const signTop = 12691 + 140;
      box(0.12, signLeft, signTop, signRight, signTop + 6243);
      box(0.12, signLeft, signTop + 2131, signRight, signTop + 2131, "t");
      write("주감독", (signLeft + signRight) / 2, signTop + 141 + (2131 - 282 - 1300) / 2 + 1105, 1300, { align: "center" });
      // 본문 줄(14pt 굵게 제목 줄의 기준선 1190, 13pt 줄 1105).
      const heading = (text, top) => write(text, 0, top + 1190, 1400, { bold: true });
      const text = (value, top, options) => write(value, 0, top + 1105, 1300, options);
      heading("□ 한중콘크리트 타설현황", 19994);
      text("    o 타설일 : " + content.date, 22234);
      const label = "    o 타설부위 : ";
      setFont(1300);
      const valueLeft = 1300 / 2 * 4 + ctx.measureText(label.trimStart()).width / scale * FORM_HU_PER_MM;
      text(label, 24314);
      content.parts.forEach((part, index) => {
        write(part, valueLeft, 24314 + index * FORM_PART_LINE + 1105, 1300, { maxRight: FORM_BODY_WIDTH });
      });
      // 부위가 두세 줄이면 그만큼 아래가 내려가고, 특이사항 아래 빈 줄이 그만큼 줄어 한 쪽에 들어갑니다(사용자 샘플 2줄 화면과 같음).
      const shift = Math.max(0, content.parts.length - 1) * FORM_PART_LINE;
      heading("□ 보온시설 설치 전경", 28474 + shift);
      text("   o 설치 : " + content.install, 30714 + shift);
      const photoTop = 32794 + shift + 140;
      const photoLeft = 140;
      const split = photoLeft + 23955;
      const photoRight = split + 23956;
      for (const [name, left] of [["near", photoLeft], ["far", split]]) {
        const image = images[name];
        if (!image) continue;
        ctx.drawImage(image, X(left + 141), Y(photoTop + 141), px(23673), px(17131));
      }
      box(0.12, photoLeft, photoTop, photoRight, photoTop + 17413);
      box(0.12, split, photoTop, split, photoTop + 17413, "l");
      heading(HANJUNG_FORM_TEMPERATURE, 51267 + shift);
      heading("□ 특이사항", 55587 + shift);
      text("   o ", 57827 + shift);
      text("   o ", 59907 + shift);
      write(HANJUNG_FORM_FOOTER, FORM_BODY_WIDTH / 2, 66147 + 1360, 1600, { head: true, align: "center" });
      ctx.restore();
    }

    // 한중콘크리트 관리대장 쪽(맨 앞, 2026-12-22). 자리·크기·선·글자 크기는 붙임 3 원본 hwpx의 수치(HWPUNIT)입니다: 표는 18줄 ×
    // 15칸(점검일지 두 칸도 같은 표의 칸), 왼쪽 140·위 9351+140에서 시작합니다. 글꼴은 현황 쪽과 같은 규칙(본문 바탕체,
    // 제목 HY헤드라인M, 원본의 한양중고딕 줄은 맑은 고딕).
    const LEDGER_COLUMNS = [0, 1405, 6418, 6984, 10772, 14211, 19535, 24107, 24859, 25705, 30271, 34683, 37667, 42780, 47893, 49414];
    const LEDGER_TABLE_TOP = 9351 + 140;
    // 원본 테두리(borderFill)별 선 굵기(mm, 0은 없음): 왼쪽·오른쪽·위·아래.
    const LEDGER_BORDERS = { 4: [0.12, 0.12, 0.12, 0.12], 6: [0.12, 0.12, 0, 0], 7: [0.12, 0.3, 0.12, 0.12], 8: [0.3, 0.12, 0.12, 0.12],
      9: [0.3, 0.3, 0.3, 0.12], 10: [0.3, 0.3, 0.12, 0], 11: [0.3, 0.12, 0, 0], 12: [0.12, 0.3, 0, 0], 13: [0.3, 0.3, 0, 0.3] };
    const LEDGER_GOTHIC = '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    const ledgerPageCache = new Map();

    async function renderLedgerPage(snapshot, shouldAbort) {
      // 줄나눔이 글자 폭을 재므로 본문 글꼴을 먼저 받습니다.
      const [headline] = await Promise.all([loadFormHeadline(), ensurePrintBodyFont()]);
      if (shouldAbort()) return null;
      const content = ledgerContentOf(snapshot);
      const key = JSON.stringify(content);
      const cached = ledgerPageCache.get(key);
      if (cached) return cached;
      const scale = PRINT_MM_SCALE_OUTPUT;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(PRINT_PAGE_WIDTH_MM * scale);
      canvas.height = Math.round(PRINT_PAGE_HEIGHT_MM * scale);
      const ctx = getExportCanvasContext(canvas, { alpha: false });
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawLedgerPage(ctx, scale, content, { body: PRINT_BODY_FONT_FAMILY, ...headline });
      const page = await canvasToJpegDataUrl(canvas, PRINT_EXPORT_JPEG_QUALITY);
      ledgerPageCache.set(key, page);
      if (ledgerPageCache.size > 3) ledgerPageCache.delete(ledgerPageCache.keys().next().value);
      return page;
    }

    function drawLedgerPage(ctx, scale, content, fonts) {
      const tools = formDrawTools(ctx, scale, fonts);
      const { px, X, Y, line, box, setFont } = tools;
      // 양식의 ‘․’(한 점 이끌기표)는 한글에서 가운데 점으로 보이지만 바탕체 그림에서는 바닥 점이라 쪽 그림만 ‘·’로 씁니다.
      const write = (value, ...rest) => tools.write(String(value).replaceAll("\u2024", "\u00b7"), ...rest);
      ctx.save();
      ctx.fillStyle = "#000";
      ctx.strokeStyle = "#000";
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      // 붙임 3 머리표(왼쪽 정렬 줄, 바깥 여백 140): 파란 칸 6252 · 사이 565 · 제목 칸 41088, 높이 2731.
      const tableLeft = 140, tableTop = 140, tableBottom = tableTop + 2731;
      const blueRight = tableLeft + 6252, titleLeft = blueRight + 565, titleRight = tableLeft + 47905;
      ctx.fillStyle = "#000080";
      ctx.fillRect(X(tableLeft), Y(tableTop), X(blueRight) - X(tableLeft), Y(tableBottom) - Y(tableTop));
      ctx.fillStyle = "#000";
      box(0.12, tableLeft, tableTop, blueRight, tableBottom);
      box(0.3, blueRight, tableTop, titleLeft, tableBottom, "lr");
      box(0.3, titleLeft, tableTop, titleRight, tableBottom);
      const headBaseline = tableTop + 141 + (2731 - 282 - 1600) / 2 + 1360;
      ctx.fillStyle = "#fff";
      write("붙임 3", (tableLeft + blueRight) / 2, headBaseline, 1600, { head: true, align: "center" });
      ctx.fillStyle = "#000";
      write("한중콘크리트 관리대장", titleLeft + 141 + 400, headBaseline, 1600, { head: true });
      // 큰 제목(24pt 굵게, 밑줄).
      const title = write("한중콘크리트 관리대장", FORM_BODY_WIDTH / 2, 5511 + 2040, 2400, { head: true, bold: true, align: "center" });
      line(0.4, title.x, Y(5511 + 2040 + 260), title.x + title.width, Y(5511 + 2040 + 260));

      const { partHeight, checkHeights, checkSize } = ledgerLayout(content);
      const heights = [3657, partHeight, 1982, 1982, 2199, 2215, 2161, 2281, 3864, 3476, 2158, 2158, ...checkHeights, 12037];
      const tops = [LEDGER_TABLE_TOP];
      for (const height of heights) tops.push(tops[tops.length - 1] + height);
      const label = (t, size = 1100) => ({ t, size, bold: true, track: -0.05 });
      const value = (t, extra = {}) => ({ t, size: 1100, bold: true, track: -0.05, ...extra });
      const indented = t => value(t, { left: 748 });
      const cells = [
        [0, 0, 15, 1, 9, [{ t: "한중콘크리트 관리대장", size: 2000, bold: true }]],
        [1, 0, 4, 1, 8, [label("타  설  위  치")]], [1, 4, 3, 1, 4, "part"], [1, 7, 4, 1, 4, [label("양 생 방 법")]],
        [1, 11, 4, 1, 7, [{ t: content.method, size: 1100, bold: true, track: -0.05 }]],
        [2, 0, 4, 1, 8, [label("타  설  일  자")]], [2, 4, 3, 1, 4, [value(content.date)]],
        [2, 7, 4, 1, 4, [label("타설시작 및 종료시각", 1000)]], [2, 11, 4, 1, 7, [value(content.time || "～")]],
        [3, 0, 4, 1, 8, [label("콘크리트 종류")]], [3, 4, 3, 1, 4, [value(content.spec)]], [3, 7, 4, 1, 4, [label("타 설 수 량")]],
        [3, 11, 4, 1, 7, [value(content.volume)]],
        [4, 0, 4, 1, 8, [label("타설시 대기온도")]], [4, 4, 11, 1, 7, [indented(content.air)]],
        [5, 0, 3, 2, 8, [label("콘크리트"), { ...label("온   도"), v: 1760 }]], [5, 3, 1, 1, 4, [label("생 산")]],
        [5, 4, 11, 1, 7, [indented(content.production)]],
        [6, 3, 1, 1, 4, [label("타 설")]], [6, 4, 11, 1, 7, [indented(content.placing)]],
        [7, 0, 4, 1, 8, [label("양  생  기  간")]], [7, 4, 11, 1, 7, [indented(content.curing)]],
        [8, 0, 4, 1, 8, [label("양생종료 후"), { ...label("압축강도"), v: 1760 }]],
        [8, 4, 11, 1, 7, [indented(content.demold),
          { t: "  ※ 현장 양생조건과 동일하게 양생한 공시체의 압축강도", size: 1000, left: 748, v: 1760, family: LEDGER_GOTHIC, track: -0.01 }]],
        [9, 0, 15, 1, 10, [{ t: "양생관리 점검일지", size: 1300, bold: true, track: -0.05 }]],
        [10, 0, 1, 2, 11, []], [10, 1, 1, 2, 4, [label("일 자")]], [10, 2, 3, 2, 4, [label("시 간(주간)")]], [10, 5, 3, 1, 4, [label("확 인")]],
        [10, 8, 1, 2, 6, []], [10, 9, 1, 2, 4, [label("일 자")]], [10, 10, 2, 2, 4, [label("시 간(야간)")]], [10, 12, 2, 1, 4, [label("확 인")]],
        [10, 14, 1, 2, 12, []],
        [11, 5, 1, 1, 4, [label("책임자")]], [11, 6, 2, 1, 4, [label("감독원")]], [11, 12, 1, 1, 4, [label("책임자")]], [11, 13, 1, 1, 4, [label("감독원")]],
      ];
      const first = 12, count = checkHeights.length;
      cells.push([first, 0, 1, count, 11, []], [first, 8, 1, count, 6, []], [first, 14, 1, count, 12, []]);
      for (let index = 0; index < count; index++) {
        const row = content.checks[index] || {};
        // 점검일지 날짜·시각도 다른 값 칸처럼 굵게(사용자 2026-12-23 ‘볼드 처리가 빠져있네’).
        const small = t => [{ t: t || "", size: checkSize, bold: true }];
        cells.push([first + index, 1, 1, 1, 4, small(row.dayDate)], [first + index, 2, 3, 1, 4, small(row.dayTime)],
          [first + index, 5, 1, 1, 4, []], [first + index, 6, 2, 1, 4, []],
          [first + index, 9, 1, 1, 4, small(row.nightDate)], [first + index, 10, 2, 1, 4, small(row.nightTime)],
          [first + index, 12, 1, 1, 4, []], [first + index, 13, 1, 1, 4, []]);
      }
      const note = { size: 1100, left: 1124 };
      cells.push([first + count, 0, 15, 1, 13, [
        { ...note, t: LEDGER_CHECK_NOTE, bold: true, family: LEDGER_GOTHIC },
        ...[content.attachment, ...content.attachments].map((t, index) => ({ ...note, t, bold: true, v: 4400 + 1760 * index, chars: true })),
      ]]);
      const strokes = [];
      for (const [row, column, columns, rows, border, lines] of cells) {
        const left = 140 + LEDGER_COLUMNS[column], right = 140 + LEDGER_COLUMNS[column + columns];
        const top = tops[row], bottom = tops[row + rows];
        const [l, r, t, b] = LEDGER_BORDERS[border];
        if (l) strokes.push([l, left, top, left, bottom]);
        if (r) strokes.push([r, right, top, right, bottom]);
        if (t) strokes.push([t, left, top, right, top]);
        if (b) strokes.push([b, left, bottom, right, bottom]);
        if (lines === "part") {
          // 타설 위치: 줄마다 가운데. 칸보다 길면 칸 안에서 자간·장평을 줄이고 그래도 넘치면 말줄임(현황 쪽과 같은 규칙).
          const parts = content.parts;
          const size = LEDGER_PART_SIZES.includes(content.partSize) ? content.partSize : 1100;
          const contentHeight = (Math.max(1, parts.length) - 1) * size * 1.6 + size;
          const start = top + 141 + (bottom - top - 282 - contentHeight) / 2;
          parts.forEach((part, index) => {
            const baseline = start + index * size * 1.6 + size * 0.85;
            setFont(size, false, true);
            const width = splitPrintTextChars(part).reduce((sum, char) => sum + ctx.measureText(char).width, 0) * 0.95;
            if (width <= px(right - left - 282)) write(part, (left + right) / 2, baseline, size, { bold: true, align: "center", tracking: -0.05 });
            else write(part, left + 141, baseline, size, { bold: true, maxRight: right - 141 });
          });
          continue;
        }
        if (!lines.length) continue;
        const contentHeight = Math.max(...lines.map(item => (item.v || 0) + item.size));
        const start = top + 141 + (bottom - top - 282 - contentHeight) / 2;
        for (const item of lines) {
          if (!item.t) continue;
          const baseline = start + (item.v || 0) + item.size * 0.85;
          const options = { bold: Boolean(item.bold), tracking: item.track || 0, family: item.family || "", chars: Boolean(item.chars) };
          if (item.left !== undefined) write(item.t, left + 141 + item.left, baseline, item.size, options);
          else write(item.t, (left + right) / 2, baseline, item.size, { ...options, align: "center" });
        }
      }
      // 가는 선을 먼저, 굵은 선(0.3mm)을 나중에 그려 겹치는 곳은 굵은 선이 보입니다.
      strokes.sort((a, b) => a[0] - b[0]).forEach(([width, x1, y1, x2, y2]) => line(width, X(x1), Y(y1), X(x2), Y(y2)));
      ctx.restore();
    }

    async function renderPages(snapshot, shouldAbort, onPhotoPages) {
      if (document.fonts?.ready) await document.fonts.ready;
      const slots = snapshot.photos.map((_, index) => index + 1);
      if (!slots.length) throw new Error("출력할 양생사진 일차가 없습니다.");
      const content = snapshot.curingMethod || "양생";
      const dayContent = {}, dayPlaceholder = {};
      for (const [index, photo] of snapshot.photos.entries()) {
        const day = index + 1;
        const hold = curingHoldLabel(photo);
        // A warm-weather hold means the day is not cured at all, so no curing method belongs beside it.
        dayContent[day] = photo.warmHold === true ? hold : photo.src && hold ? content + " · " + hold : content;
        // The photo box breaks it after "인한" as on the screen card (사용자 지시 2026-12-14); 내용 stays one line.
        if (hold) dayPlaceholder[day] = winterPhotoHoldDisplay(photo);
      }
      const photoType = PHOTO_TYPES.CURING;
      const printContext = freeze({
        projectName: snapshot.projectName, pourPart: snapshot.pourPart, pourDate: snapshot.pourDate, showPourDate: snapshot.showPourDate,
        photoType, slots, entries: {}, settings: createDefaultBoardSettings(),
        dayContent, dayPlaceholder,
      });
      // Earlier misses on a long board must not evict pages this render can still reuse.
      const cachedPages = new Map(photoPageCache);
      // 관리대장(붙임 3)이 맨 앞: 관리대장 → 사진대지 → 양생관리 현황 → 기상증빙(관리대장의 첨부 순서, 2026-12-22).
      const pages = [];
      if (snapshot.withLedger) {
        const ledger = await renderLedgerPage(snapshot, shouldAbort);
        if (!ledger) return null;
        pages.push(ledger);
      }
      for (const group of getPrintPageGroups(photoType, printContext)) {
        if (shouldAbort()) return null;
        const page = await getPhotoPage(snapshot, group, printContext, shouldAbort, cachedPages);
        if (!page) return null;
        pages.push(page);
        // 사진대지 쪽은 기상증빙을 기다리지 않고 그려지는 대로 보여 줍니다. 20261214-1까지는 첫 쪽만 먼저 보이고 2쪽부터는
        // 증빙 원본(약 0.4~1MB)을 받을 때까지 비어 있어, 휴대폰 조건에서 대지를 바꾸면 5~7초 기다렸습니다(2026-12-14 측정).
        if (onPhotoPages && !shouldAbort()) onPhotoPages(pages.slice());
      }
      if (shouldAbort()) return null;
      if (snapshot.withForm) {
        const form = await renderFormPage(snapshot, shouldAbort);
        if (!form) return null;
        pages.push(form);
        if (onPhotoPages && !shouldAbort()) onPhotoPages(pages.slice(), 1);
      }
      const evidence = forecastImageSections(snapshot);
      if (evidence.length) {
        if (shouldAbort()) return null;
        const forecastPages = await getForecastPages(snapshot, evidence, shouldAbort);
        if (!forecastPages) return null;
        pages.push(...forecastPages);
      }
      return pages;
    }

    function ascii(value) { return Uint8Array.from(value, (character) => character.charCodeAt(0) & 255); }
    function jpegBytes(dataUrl) {
      const bytes = decodeBase64Bytes(dataUrl.slice(dataUrl.indexOf(",") + 1));
      if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216) throw new Error("출력 이미지가 올바르지 않습니다.");
      return bytes;
    }

    // The pixel size written in the JPEG frame header (SOFn). Pages are not all one size: the 11-30·12-01
    // past-observation page is drawn at twice the density, and a PDF image must declare the size it really has.
    function jpegSize(bytes) {
      let index = 2;
      while (index + 9 < bytes.length && bytes[index] === 255) {
        const marker = bytes[index + 1];
        if (marker === 255) { index += 1; continue; }
        if (marker === 1 || (marker >= 0xd0 && marker <= 0xd8)) { index += 2; continue; }
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { height: (bytes[index + 5] << 8) | bytes[index + 6], width: (bytes[index + 7] << 8) | bytes[index + 8] };
        }
        const length = (bytes[index + 2] << 8) | bytes[index + 3];
        if (marker === 0xda || length < 2) break;
        index += 2 + length;
      }
      throw new Error("출력 이미지가 올바르지 않습니다.");
    }

    function pdfBlob(pages, attachments, provenance) {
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
      // A PDF name tree lists its keys in byte order; the embedded objects keep their original order.
      const nameBytes = name => new TextEncoder().encode(name);
      const byteOrder = (left, right) => {
        const a = nameBytes(left.name), b = nameBytes(right.name);
        for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
        return a.length - b.length;
      };
      const embeddedNames = attachments.map(({ name }, index) => ({ name, id: attachmentStart + index * 2 }))
        .sort(byteOrder).map(({ name, id }) => `(${name}) ${id} 0 R`);
      const embeddedFiles = embeddedNames.length ? ` /Names << /EmbeddedFiles << /Names [${embeddedNames.join(" ")}] >> >>` : "";
      object(1, `<< /Type /Catalog /Pages 2 0 R${embeddedFiles} >>`);
      object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${3 + index * 3} 0 R`).join(" ")}] >>`);
      pages.forEach((page, index) => {
        const id = 3 + index * 3, image = jpegBytes(page), { width, height } = jpegSize(image);
        object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.2756 841.8898] /Resources << /XObject << /Im0 ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`);
        object(id + 1, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>`, image);
        const content = ascii("q\n595.2756 0 0 841.8898 0 0 cm\n/Im0 Do\nQ\n");
        object(id + 2, `<< /Length ${content.length} >>`, content);
      });
      attachments.forEach(({ name, source }, index) => {
        const id = attachmentStart + index * 2;
        object(id, `<< /Type /Filespec /F (${name}) /EF << /F ${id + 1} 0 R >> >>`);
        object(id + 1, `<< /Type /EmbeddedFile /Subtype /image#2Fpng /Length ${source.size} /Params << /Size ${source.size} >> >>`, source);
      });
      const infoId = attachmentStart + attachments.length * 2;
      if (provenance) {
        const subject = provenance.split("").map(unit => unit.charCodeAt(0).toString(16).padStart(4, "0")).join("");
        object(infoId, `<< /Subject <FEFF${subject}> >>`);
      }
      const xref = position, count = infoId + (provenance ? 1 : 0);
      const info = provenance ? ` /Info ${infoId} 0 R` : "";
      add(`xref\n0 ${count}\n0000000000 65535 f \n`);
      for (let index = 1; index < count; index += 1) add(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
      add(`trailer\n<< /Size ${count} /Root 1 0 R${info} >>\nstartxref\n${xref}\n%%EOF\n`);
      return new Blob(chunks, { type: "application/pdf" });
    }

    function filename(snapshot) {
      const date = isValidDateKey(snapshot.pourDate) ? snapshot.pourDate : "";
      const suffix = ["한중콘크리트", date].filter(Boolean).join("_");
      return photoPdfFilename(snapshot.pourPart, suffix, snapshot.projectName || "한중");
    }

    function build(input, { isPreviewCurrent = null, forecastSnapshot = null, onPhotoPages = null } = {}) {
      let snapshot;
      try { snapshot = normalizeSnapshot(input); } catch (error) { return Promise.reject(error); }
      if (forecastSnapshot) {
        const shouldAbort = () => !isPreviewCurrent();
        // Photo pages depend only on the board. The evidence page uses the independently verified forecast.
        return Promise.all([renderPages(snapshot, shouldAbort, onPhotoPages), forecastSnapshot])
          .then(async ([pages, finalInput]) => {
            if (!pages || !finalInput || shouldAbort()) return null;
            const finalSnapshot = normalizeSnapshot(finalInput);
            const evidence = forecastImageSections(finalSnapshot);
            if (evidence.length) {
              const weatherPages = await getForecastPages(finalSnapshot, evidence, shouldAbort);
              if (!weatherPages || shouldAbort()) return null;
              pages.push(...weatherPages);
            }
            return printPackage(pages, filename(finalSnapshot), finalSnapshot);
          });
      }
      // Reopening a verified archive creates fresh PNG Blobs with identical contents.
      const signature = imageSignature(snapshot, true);
      const cached = buildCache.get(signature);
      buildCache.delete(signature);
      if (cached) {
        cached.consumers?.add(isPreviewCurrent);
        buildCache.set(signature, cached);
        return cached.result;
      }
      const entry = { consumers: new Set([isPreviewCurrent]), result: null };
      buildCache.set(signature, entry);
      if (buildCache.size > 3) buildCache.delete(buildCache.keys().next().value);
      const discard = () => { if (buildCache.get(signature) === entry) buildCache.delete(signature); };
      const shouldAbort = () => {
        // A PDF or print request shares these pages and keeps the build alive.
        for (const isCurrent of entry.consumers) if (isCurrent === null || isCurrent()) return false;
        discard();
        return true;
      };
      entry.result = renderPages(snapshot, shouldAbort)
        .then(pages => pages && printPackage(pages, filename(snapshot), snapshot))
        .catch(error => { discard(); throw error; })
        .finally(() => { entry.consumers = null; });
      return entry.result;
    }

    // 11-30·12-01: each original screen is attached once under its own ASCII name, and the page labels and the PDF
    // properties describe observed values, not a forecast.
    function pastObservationPackage(snapshot, evidence) {
      const record = PAST_OBSERVATION_EVIDENCE[snapshot.pourDate];
      const screens = new Map();
      for (const { src, imageSha256 } of evidence) {
        const screen = Object.values(PAST_OBSERVATION_SCREENS).find(item => item.sha256 === imageSha256);
        if (screen && src instanceof Blob && src.type === "image/png" && !screens.has(screen.name)) screens.set(screen.name, { screen, src });
      }
      const attachments = Array.from(screens.values(), ({ screen, src }) => ({ name: screen.name, source: src }));
      const metrics = pastObservationMetrics(record).map(([label, value]) => `${label} ${value}`);
      const lookup = pastObservationLookupLabel().replaceAll(PRINT_DATE_TIME_GAP, " ");
      const evidenceLabels = [["한중 기상증빙", ...metrics, lookup, `기상청 과거관측 일별자료 ${PAST_OBSERVATION_STATION}`].join(" · ")];
      const { localTime } = global.HanjungWeather;
      const provenance = [
        `기상청 날씨누리 과거관측 일별자료 ${PAST_OBSERVATION_STATION} 239`,
        ...Array.from(screens.values(), ({ screen }) =>
          `${screen.name} · ${screen.url} · 열람 ${localTime(screen.capturedAt, true).replace("T", " ").slice(0, 19)} KST · 전체 화면 SHA-256 ${screen.sha256}`),
        ...record.pieces.map(({ screen, crop }) => `${PAST_OBSERVATION_SCREENS[screen].name} 표시 범위 ${
          crop ? `${crop.x},${crop.y},${crop.width},${crop.height}` : "전체"}`),
        `${metrics.join(" · ")} (${record.basis})`,
      ].join("\n");
      return { attachments, evidenceLabels, provenance };
    }

    function printPackage(pages, name, snapshot) {
      let pdf;
      const evidence = forecastImageSections(snapshot);
      const { attachments, evidenceLabels, provenance } = evidence[0]?.section === "past-obs"
        ? pastObservationPackage(snapshot, evidence) : forecastPackage(snapshot, evidence);
      return Object.freeze({
        snapshot, evidenceLabels: Object.freeze(evidenceLabels), pages: Object.freeze(pages), filename: name, pageCount: pages.length,
        formPageCount: snapshot.withForm ? 1 : 0, ledgerPageCount: snapshot.withLedger ? 1 : 0,
        hasEmbeddedOriginals: attachments.length > 0,
        get blob() {
          if (!pdf) pdf = pdfBlob(pages, attachments, provenance);
          return pdf;
        },
      });
    }

    function forecastPackage(snapshot, evidence) {
      const attachments = evidence.flatMap(({ section, src: source }) => {
        return source instanceof Blob && source.type === "image/png"
          ? [{ name: `weather-nuri-${snapshot.pourDate}-${section}.png`, source }]
          : [];
      });
      const assessment = snapshot.forecastAssessment;
      const source = evidence[0];
      const hourly = evidence[2];
      const hourlyLabel = evidence[1]?.hourlyDirectMissing ? "시간별 예보 직접 캡처 미확보" :
        hourly?.section === "hourly48" && !hourly.crop ? "48시간 예보" :
        hourly?.section === "hourly48" ? "시간별 예보 · 다음 날 18시까지" :
        hourly?.section === "hourly-window" ? `시간별 예보 · 타설일 ${hourly.startHour}시~다음 날 18시` :
        hourly?.section === "hourly-prefix" ? "기상청 3시간 예보 · 다음 날 15시까지" : "";
      const evidenceLabels = source?.section === "three-hour" ? [
        [evidence[1]?.label, source.label, ...(assessment.sampledThreeHour ? forecastMetrics(assessment).map(([label, value]) => `${label} ${value}`) : []),
          forecastLookupLabel(source.issuedAt)].filter(Boolean).join(" · "),
      ] : source ? [[
        "한중 기상증빙",
        ...forecastMetrics(assessment).map(([label, value]) => `${label} ${value}`),
        forecastLookupLabel(assessment.forecastIssuedAt || source.issuedAt).replaceAll(PRINT_DATE_TIME_GAP, " "),
        hourlyLabel,
      ].filter(Boolean).join(" · ")] : [];
      const { basis, minimumBasis, startAt, endAt, note } = assessment;
      const provenance = source ? [
        source.sourceUrl,
        assessment.windowSourceUrl !== source.sourceUrl && assessment.windowSourceUrl,
        assessment.windowRawSha256 && `예보 원문 SHA-256 ${assessment.windowRawSha256}`,
        ...evidence.filter(item => item.imageSha256).map(({ section, imageSha256 }) => `${section} SHA-256 ${imageSha256}`),
        ...evidence.map(item => forecastSourceLine(item, item.section)),
        ...evidence.filter(item => item.fullImageSha256).map(({ section, sourceUrl, fullImageSha256 }) =>
          `${section} 출처 ${sourceUrl} · 전체 화면 SHA-256 ${fullImageSha256}`),
        ...evidence.filter(item => item.crop && item.section !== "range").map(({ section, crop }) =>
          `${section} 표시 범위 ${crop.x},${crop.y},${crop.width},${crop.height}`),
        basis && `예상 일평균 · ${basis}`,
        minimumBasis && (assessment.sampledThreeHour ? minimumBasis : `타설일 00시 기준 24·48시간 최저 · ${minimumBasis}`),
        startAt && endAt && `${startAt} ~ ${endAt}`,
        assessment.freezeNotice,
        note.split(" · ").filter(part => !part.includes("현장 확인")).join(" · "),
      ].filter(Boolean).join("\n") : "";
      return { attachments, evidenceLabels, provenance };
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
      return downloadPackage(result);
    }

    function downloadPackage(result) {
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

    // 한글 파일(hwpx): 미리보기·PDF와 같은 쪽 순서와 쪽수(사진대지 → 양생관리 현황 → 기상증빙, 사용자 지시 2026-12-17).
    // 사진대지·기상증빙은 build가 그린 쪽 그림을 종이에 꽉 차게(글 뒤) 한 쪽씩 넣고, 양생관리 현황만 원본 양식의
    // 글자·표·사진으로 넣어 한글에서 내부온도·특이사항을 쓸 수 있게 합니다. 구역(section)을 나눠 양식 구역은 원본
    // section0.xml의 여백·모양을 그대로 씁니다.
    const HWPX_TEMPLATE_URL = "./assets/hanjung-form-template.js?v=20261217-1";
    const PAGE_HU_WIDTH = 59528;
    const PAGE_HU_HEIGHT = 84188;

    function hwpxText(value) {
      // XML 1.0에 넣을 수 없는 글자(제어 문자, U+FFFE·U+FFFF, 짝 없는 대리 문자)는 뺍니다.
      return text(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function hwpxPicture(number, ref, size, width, height, paper) {
      const ow = size.width * 75;
      const oh = size.height * 75;
      const position = paper
        ? '<hp:pos treatAsChar="0" affectLSpacing="0" flowWithText="0" allowOverlap="1" holdAnchorAndSO="0" vertRelTo="PAPER" horzRelTo="PAPER" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>'
        : '<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>';
      return `<hp:pic id="${1900000000 + number}" zOrder="${60 + number}" numberingType="PICTURE" textWrap="${paper ? "BEHIND_TEXT" : "TOP_AND_BOTTOM"}" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" href="" groupLevel="0" instid="${800000000 + number}" reverse="0">` +
        `<hp:offset x="0" y="0"/><hp:orgSz width="${ow}" height="${oh}"/><hp:curSz width="${width}" height="${height}"/><hp:flip horizontal="0" vertical="0"/>` +
        `<hp:rotationInfo angle="0" centerX="${Math.floor(width / 2)}" centerY="${Math.floor(height / 2)}" rotateimage="1"/><hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/>` +
        `<hc:scaMatrix e1="${(width / ow).toFixed(6)}" e2="0" e3="0" e4="0" e5="${(height / oh).toFixed(6)}" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo>` +
        `<hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${ow}" y="0"/><hc:pt2 x="${ow}" y="${oh}"/><hc:pt3 x="0" y="${oh}"/></hp:imgRect><hp:imgClip left="0" right="${ow}" top="0" bottom="${oh}"/><hp:inMargin left="0" right="0" top="0" bottom="0"/>` +
        `<hp:imgDim dimwidth="${ow}" dimheight="${oh}"/><hc:img binaryItemIDRef="${ref}" bright="0" contrast="0" effect="REAL_PIC" alpha="0"/><hp:effects/>` +
        `<hp:sz width="${width}" widthRelTo="ABSOLUTE" height="${height}" heightRelTo="ABSOLUTE" protect="0"/>${position}<hp:outMargin left="0" right="0" top="0" bottom="0"/></hp:pic>`;
    }

    function hwpxReplace(source, from, to) {
      if (source.split(from).length !== 2) throw new Error("한글 양식 원본이 예상과 다릅니다.");
      return source.replace(from, () => to);
    }

    // 쪽 그림 구역: 양식과 같은 용지 설정(secPr)의 빈 문단마다 그림 한 장, 둘째 쪽부터 쪽 나눔.
    function hwpxImageSection(template, pictures) {
      const open = template.match(/^[\s\S]*?<hs:sec\b[^>]*>/)[0];
      const settings = template.match(/<hp:secPr\b[\s\S]*?<\/hp:secPr>/)[0] + template.match(/<hp:ctrl><hp:colPr\b[^>]*\/><\/hp:ctrl>/)[0];
      return open + pictures.map((picture, index) =>
        `<hp:p id="0" paraPrIDRef="0" styleIDRef="0" pageBreak="${index ? 1 : 0}" columnBreak="0" merged="0">` +
        (index ? "" : `<hp:run charPrIDRef="0">${settings}</hp:run>`) +
        `<hp:run charPrIDRef="0">${picture}<hp:t/></hp:run></hp:p>`).join("") + "</hs:sec>";
    }

    // 양식의 서명 줄은 이름을 넣으면 본문 폭(48188)을 조금 넘어 ‘(인)’이 다음 쪽으로 넘어갔습니다(사용자 지적 2026-12-18).
    // 서명 줄의 자간을 -5%로 줄이고, 서명 줄과 타설부위 문단은 한글의 ‘한 줄로 입력’(줄마다 넘칠 때만 자간 자동 조절)으로 둡니다.
    const HWPX_FOOTER_PARA = "2";
    const HWPX_PART_PARA = "18";

    function hwpxHeader(source, sectionCount) {
      let header = source.replace(/(<hh:head\b[^>]*\bsecCnt=")1(")/, `$1${sectionCount}$2`);
      const footerChar = /<hh:charPr id="7" [\s\S]*?<\/hh:charPr>/.exec(header)?.[0];
      const count = Number(/<hh:paraProperties itemCnt="(\d+)"/.exec(header)?.[1]);
      const oneLine = [HWPX_FOOTER_PARA, HWPX_PART_PARA].map((id, index) => {
        const para = new RegExp(`<hh:paraPr id="${id}" [\\s\\S]*?</hh:paraPr>`).exec(header)?.[0] || "";
        return hwpxReplace(hwpxReplace(para, `<hh:paraPr id="${id}" `, `<hh:paraPr id="${count + index}" `),
          'lineWrap="BREAK"', 'lineWrap="SQUEEZE"');
      });
      if (!footerChar || !count) throw new Error("한글 양식 원본이 예상과 다릅니다.");
      header = hwpxReplace(header, footerChar, footerChar.replace(/<hh:spacing [^>]*>/, tag => tag.replaceAll('="0"', '="-5"')));
      header = hwpxReplace(header, `<hh:paraProperties itemCnt="${count}"`, `<hh:paraProperties itemCnt="${count + oneLine.length}"`);
      header = hwpxReplace(header, "</hh:paraProperties>", oneLine.join("") + "</hh:paraProperties>");
      return { header, footerPara: String(count), partPara: String(count + 1) };
    }

    function hwpxOneLinePara(section, text, from, to) {
      const start = section.lastIndexOf("<hp:p ", section.indexOf(text));
      const end = section.indexOf(">", start);
      return section.slice(0, start) + hwpxReplace(section.slice(start, end), `paraPrIDRef="${from}"`, `paraPrIDRef="${to}"`) + section.slice(end);
    }

    function hwpxFormSection(template, content, pictures, { footerPara, partPara }) {
      let section = template.replace(/<hp:linesegarray>[\s\S]*?<\/hp:linesegarray>/g, "");
      const part = content.parts.map(hwpxText).join("<hp:lineBreak/>" + " ".repeat(17));
      section = hwpxReplace(section, "<hp:t>    o 타설일 : </hp:t>", `<hp:t>    o 타설일 : ${hwpxText(content.date)}</hp:t>`);
      section = hwpxReplace(section, "설치(예) : 비닐 + 양생포 + 천막 + 보일러(규격)", "설치 : " + hwpxText(content.install));
      section = hwpxReplace(section, "<hp:t>근경</hp:t>", pictures.near ? pictures.near + "<hp:t/>" : "<hp:t/>");
      section = hwpxReplace(section, "<hp:t>전경</hp:t>", pictures.far ? pictures.far + "<hp:t/>" : "<hp:t/>");
      section = hwpxReplace(section, "□ 내부온도 확인결과 : 최저 및 최고온도 기입(온도기록지 별도 첨부)", HANJUNG_FORM_TEMPERATURE);
      section = hwpxReplace(section, "<hp:t>□ 특이사항(예) </hp:t>", "<hp:t>□ 특이사항</hp:t>");
      section = hwpxReplace(section, "<hp:t>“관리 미흡사항(천막훼손, 보일러 고장 등)에 대한 대책, 보완 사항 기입”</hp:t>", "<hp:t/>");
      section = hwpxReplace(section, "<hp:t>   o 야간 강풍에 의한 천막 훼손</hp:t>", "<hp:t>   o </hp:t>");
      section = hwpxReplace(section, "<hp:t>   o 향후 강도확인 결과에 따라 보강방안 수립 예정</hp:t>", "<hp:t>   o </hp:t>");
      // 원본 양식의 바닥글(제○공구, 이름 빈칸)을 앱의 바닥글 한 곳(HANJUNG_FORM_FOOTER)으로 채웁니다.
      section = hwpxReplace(section, "<hp:t>세종~포천(세종~천안) 건설공사 제○공구 현장대리인     (인)</hp:t>",
        `<hp:t>${hwpxText(HANJUNG_FORM_FOOTER)}</hp:t>`);
      // 부위 글자는 양식 문구를 모두 바꾼 뒤에 넣습니다(부위에 양식 예시 문구가 들어 있어도 ‘원본이 다름’으로 막히지 않게).
      section = hwpxReplace(section, "<hp:t>    o 타설부위 : 000교 P1 기초(김포)</hp:t>", `<hp:t>    o 타설부위 : ${part}</hp:t>`);
      // 부위가 두세 줄이면 바닥글 앞 빈 줄을 그만큼 빼 한 쪽에 들어가게 합니다(출력 쪽과 같음).
      const empty = '<hp:p id="0" paraPrIDRef="6" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="6"/></hp:p>';
      const footer = section.indexOf('<hp:p id="2147483648" paraPrIDRef="2" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="7">');
      let cut = footer;
      for (let line = 1; line < content.parts.length; line++) {
        if (section.slice(cut - empty.length, cut) !== empty) throw new Error("한글 양식 원본이 예상과 다릅니다.");
        cut -= empty.length;
      }
      section = section.slice(0, cut) + section.slice(footer);
      section = hwpxOneLinePara(section, "<hp:t>    o 타설부위 : ", HWPX_PART_PARA, partPara);
      return hwpxOneLinePara(section, `<hp:t>${hwpxText(HANJUNG_FORM_FOOTER)}</hp:t>`, HWPX_FOOTER_PARA, footerPara);
    }

    // 관리대장 구역(맨 앞, 2026-12-22): 원본 붙임 3의 표에 글자만 넣습니다. 틀은 프로그램/도구/한중-관리대장-틀.py가 만든
    // hanjung-ledger-template.js(번호를 바꾼 구역과 header에 덧붙일 정의). 점검일지는 날 수만큼 줄을 만들고(기본 5줄),
    // 줄 높이는 쪽 그림과 같은 ledgerLayout이라 표 전체 높이가 원본과 같아 한 쪽에 들어갑니다.
    const HWPX_LEDGER_TEMPLATE_URL = "./assets/hanjung-ledger-template.js?v=20261222-1";

    function hwpxLedgerHeader(source, ledger) {
      let header = source;
      const grow = (pattern, open, expected, added, close) => {
        const count = Number(pattern.exec(header)?.[1]);
        if (count !== expected) throw new Error("한글 양식 원본이 예상과 다릅니다.");
        const more = (added.match(new RegExp(`<hh:${open} id=`, "g")) || []).length;
        if (!more) return;
        header = hwpxReplace(header, pattern.exec(header)[0], pattern.exec(header)[0].replace(`"${count}"`, `"${count + more}"`));
        header = hwpxReplace(header, close, added + close);
      };
      for (const [lang, added] of Object.entries(ledger.fonts)) {
        const pattern = new RegExp(`<hh:fontface lang="${lang}" fontCnt="(\\d+)">`);
        const count = Number(pattern.exec(header)?.[1]);
        if (count !== ledger.base["font:" + lang]) throw new Error("한글 양식 원본이 예상과 다릅니다.");
        const more = (added.match(/<hh:font id=/g) || []).length;
        if (!more) continue;
        const open = pattern.exec(header)[0];
        const start = header.indexOf(open);
        const end = header.indexOf("</hh:fontface>", start);
        header = header.slice(0, start) + open.replace(`"${count}"`, `"${count + more}"`) +
          header.slice(start + open.length, end) + added + header.slice(end);
      }
      grow(/<hh:borderFills itemCnt="(\d+)">/, "borderFill", ledger.base.borderFill, ledger.borderFill, "</hh:borderFills>");
      grow(/<hh:charProperties itemCnt="(\d+)">/, "charPr", ledger.base.charPr, ledger.charPr, "</hh:charProperties>");
      grow(/<hh:paraProperties itemCnt="(\d+)">/, "paraPr", ledger.base.paraPr, ledger.paraPr, "</hh:paraProperties>");
      return header;
    }

    function hwpxLedgerPartSize(ledger, size) {
      if (!size || size === 1100) return ledger;
      const original = /<hh:charPr id="30" height="1100"[\s\S]*?<\/hh:charPr>/.exec(ledger.charPr)?.[0];
      const run = 'charPrIDRef="30"><hp:t>@@part@@';
      if (!original || !ledger.section.includes(run)) throw new Error("한글 양식 원본이 예상과 다릅니다.");
      const id = ledger.base.charPr + (ledger.charPr.match(/<hh:charPr id=/g) || []).length;
      return { ...ledger,
        charPr: ledger.charPr + original.replace('id="30" height="1100"', `id="${id}" height="${size}"`),
        section: hwpxReplace(ledger.section, run, `charPrIDRef="${id}"><hp:t>@@part@@`) };
    }

    // 점검일지 줄의 글자(charPr 26, 10pt)를 쪽 그림과 같은 크기로(ledgerLayout의 checkSize), 굵게(사용자 2026-12-23).
    function hwpxLedgerCheckSize(ledger, size) {
      size ||= 1000;
      const original = /<hh:charPr id="26" height="1000"[\s\S]*?<\/hh:charPr>/.exec(ledger.charPr)?.[0];
      if (!original || !ledger.row.includes('charPrIDRef="26"') || !ledger.firstRow.includes('charPrIDRef="26"')) throw new Error("한글 양식 원본이 예상과 다릅니다.");
      const id = ledger.base.charPr + (ledger.charPr.match(/<hh:charPr id=/g) || []).length;
      const swap = text => text.replaceAll('charPrIDRef="26"', `charPrIDRef="${id}"`);
      return { ...ledger, charPr: ledger.charPr + original.replace('id="26" height="1000"', `id="${id}" height="${size}"`)
        .replace(/(<hh:bold\/>)?<\/hh:charPr>$/, "<hh:bold/></hh:charPr>"),
        row: swap(ledger.row), firstRow: swap(ledger.firstRow) };
    }

    // 보이지 않는 글자용 흰 글자 모양(본문 30번·첨부 33번을 본뜸)을 붙이고, 양식의 첨부 2~4줄·점검 안내를 바꿉니다.
    function hwpxLedgerHidden(ledger) {
      let { charPr, section } = ledger;
      const hidden = {};
      for (const id of ["30", "33"]) {
        const original = new RegExp(`<hh:charPr id="${id}" height="1100" textColor="#000000"[\\s\\S]*?<\\/hh:charPr>`).exec(ledger.charPr)?.[0];
        if (!original) throw new Error("한글 양식 원본이 예상과 다릅니다.");
        const next = ledger.base.charPr + (charPr.match(/<hh:charPr id=/g) || []).length;
        charPr += original.replace(`id="${id}" height="1100" textColor="#000000"`, `id="${next}" height="1100" textColor="#FFFFFF"`);
        hidden[id] = String(next);
      }
      // 양생 방법 값은 원본에서 굵지 않은 31번이라, 다른 값 칸과 같은 굵은 30번으로(사용자 2026-12-23).
      section = hwpxReplace(section, 'charPrIDRef="31"><hp:t>@@method@@', 'charPrIDRef="30"><hp:t>@@method@@');
      section = hwpxReplace(section, "※ 최소 5일간, 일 2회 이상(주, 야간) 감독원 및 양생관리 책임자 점검․확인", hwpxText(LEDGER_CHECK_NOTE));
      ["2. 양생사진첩", "3. 양생관련 도면", "4. 압축강도시험 결과치"].forEach((text, index) => {
        section = hwpxReplace(section, `<hp:t>           ${text}</hp:t>`, `<hp:t>@@attachment${index + 2}@@</hp:t>`);
      });
      return { ...ledger, charPr, section, hidden };
    }

    // 보이지 않는 글자 구간을 흰 글자 run으로 나눕니다(토큰은 <hp:run charPrIDRef="base"><hp:t> 안에 있음).
    function hwpxLedgerRuns(value, base, hidden) {
      return String(value || "").split(/(\ue000[^\ue001]*\ue001)/u).map(part => part.startsWith(LEDGER_HIDE)
        ? `</hp:t></hp:run><hp:run charPrIDRef="${hidden}"><hp:t>${hwpxText(part.slice(1, -1))}</hp:t></hp:run><hp:run charPrIDRef="${base}"><hp:t>`
        : hwpxText(part)).join("");
    }

    function hwpxTokens(source, values) {
      return source.replace(/@@(\w+)@@/g, (_, name) => {
        if (!(name in values)) throw new Error("한글 양식 원본이 예상과 다릅니다.");
        return values[name];
      });
    }

    function hwpxLedgerSection(ledger, content) {
      const { partHeight, checkHeights, block } = ledgerLayout(content);
      const count = checkHeights.length;
      const checks = checkHeights.map((height, index) => {
        const row = content.checks[index] || {};
        return hwpxTokens(index ? ledger.row : ledger.firstRow, {
          row: String(12 + index), height: String(height), span: String(count), block: String(block),
          dayDate: hwpxText(row.dayDate), dayTime: hwpxText(row.dayTime), nightDate: hwpxText(row.nightDate), nightTime: hwpxText(row.nightTime),
        });
      }).join("");
      const tableHeight = [3657, partHeight, 1982, 1982, 2199, 2215, 2161, 2281, 3864, 3476, 2158, 2158, ...checkHeights, 12037]
        .reduce((sum, value) => sum + value, 0);
      return hwpxTokens(ledger.section, {
        part: content.parts.map(hwpxText).join("<hp:lineBreak/>"), method: hwpxText(content.method), date: hwpxText(content.date),
        time: hwpxText(content.time || "～"), spec: hwpxText(content.spec), volume: hwpxText(content.volume),
        air: hwpxLedgerRuns(content.air, "30", ledger.hidden["30"]), production: hwpxLedgerRuns(content.production, "30", ledger.hidden["30"]),
        placing: hwpxLedgerRuns(content.placing, "30", ledger.hidden["30"]),
        curing: hwpxText(content.curing), demold: hwpxText(content.demold), attachment: hwpxText(content.attachment),
        ...Object.fromEntries(content.attachments.map((text, index) => ["attachment" + (index + 2), hwpxLedgerRuns(text, "33", ledger.hidden["33"])])),
        partHeight: String(partHeight), tableHeight: String(tableHeight), rowCount: String(12 + count + 1), lastRow: String(12 + count),
        checks,
      });
    }

    // 타설 위치 줄나눔용 폭 재기: 쪽 그림과 같은 글꼴(본문 바탕체 굵게 11pt)을 1100px로 재어 HWPUNIT 그대로 씁니다.
    let ledgerMeasureContext = null;
    function ledgerMeasurePart(text) {
      ledgerMeasureContext ||= document.createElement("canvas").getContext("2d");
      ledgerMeasureContext.font = `bold 1100px ${PRINT_BODY_FONT_FAMILY}`;
      const chars = splitPrintTextChars(text);
      // 쪽 그림이 ‘가운데 한 줄로 들어가는지’ 보는 셈과 같게(글자 폭 합 × 0.95).
      return chars.reduce((sum, char) => sum + ledgerMeasureContext.measureText(char).width, 0) * 0.95;
    }
    function ledgerContentOf(snapshot) {
      return hanjungLedgerContent({ pourDate: snapshot.pourDate, pourPart: snapshot.pourPart, ledger: snapshot.ledger,
        ledgerMethod: snapshot.ledgerMethod, measure: ledgerMeasurePart,
        // 기온 상승으로 인한 양생 대기 일차는 양생 일수·점검일지·온도기록 일수에서 뺍니다(사용자 결정 2026-12-22).
        days: snapshot.photos.flatMap((photo, index) => photo.warmHold ? [] : [index]) });
    }

    async function hwpxJpeg(source, label) {
      let bytes = source instanceof Blob ? new Uint8Array(await readBlobAsArrayBuffer(source))
        : decodeBase64Bytes(source.slice(source.indexOf(",") + 1));
      if (bytes[0] !== 255 || bytes[1] !== 216) {
        const image = await loadImage(source, label, true);
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = getExportCanvasContext(canvas, { alpha: false });
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0);
        bytes = jpegBytes(await canvasToJpegDataUrl(canvas, 0.9));
      }
      return { bytes, size: jpegSize(bytes) };
    }

    async function hwpxBlob(result) {
      const template = new Map(global.HANJUNG_FORM_TEMPLATE || []);
      const formTemplate = template.get("Contents/section0.xml");
      if (!formTemplate || !template.get("Contents/header.xml")) throw new Error("한글 양식을 불러오지 못했습니다. 화면을 다시 열어 주세요.");
      const { pages, snapshot } = result;
      const evidenceCount = result.evidenceLabels.length;
      const formCount = result.formPageCount;
      const ledgerCount = result.ledgerPageCount || 0;
      const ledger = global.HANJUNG_LEDGER_TEMPLATE;
      if (ledgerCount && !ledger?.section) throw new Error("한글 양식을 불러오지 못했습니다. 화면을 다시 열어 주세요.");
      const photoCount = pages.length - evidenceCount - formCount - ledgerCount;
      const images = [];
      const addImage = async (source, label) => {
        const image = await hwpxJpeg(source, label);
        images.push(image);
        return { ref: "image" + images.length, number: images.length, size: image.size };
      };
      const pageSection = async list => {
        const pictures = [];
        for (const page of list) {
          const { ref, number, size } = await addImage(page, "출력 쪽");
          pictures.push(hwpxPicture(number, ref, size, PAGE_HU_WIDTH, PAGE_HU_HEIGHT, true));
        }
        return hwpxImageSection(formTemplate, pictures);
      };
      // 타설 위치를 10·9pt로 줄였으면 그 크기의 글자 모양(11pt 원본 30번을 본뜬 것)을 하나 더 붙여 씁니다.
      if (ledgerCount) await ensurePrintBodyFont();
      const ledgerContent = ledgerCount ? ledgerContentOf(snapshot) : null;
      const ledgerUsed = ledgerCount
        ? hwpxLedgerHidden(hwpxLedgerCheckSize(hwpxLedgerPartSize(ledger, ledgerContent.partSize), ledgerLayout(ledgerContent).checkSize)) : null;
      const baseHeader = ledgerCount ? hwpxLedgerHeader(template.get("Contents/header.xml"), ledgerUsed) : template.get("Contents/header.xml");
      const { header, ...paras } = hwpxHeader(baseHeader, (ledgerCount ? 1 : 0) + 1 + (formCount ? 1 : 0) + (evidenceCount ? 1 : 0));
      const sections = ledgerCount ? [hwpxLedgerSection(ledgerUsed, ledgerContent)] : [];
      sections.push(await pageSection(pages.slice(ledgerCount, ledgerCount + photoCount)));
      if (formCount) {
        const pictures = {};
        for (const key of ["near", "far"]) {
          const source = snapshot.facility[key];
          if (!source) continue;
          const { ref, number, size } = await addImage(source, "보온시설 사진");
          pictures[key] = hwpxPicture(number, ref, size, 23673, 17131, false);
        }
        sections.push(hwpxFormSection(formTemplate, hanjungFormContent(snapshot), pictures, paras));
      }
      if (evidenceCount) sections.push(await pageSection(pages.slice(ledgerCount + photoCount + formCount)));
      const sectionNames = sections.map((_, index) => `Contents/section${index}.xml`);
      const imageItems = images.map((_, index) =>
        `<opf:item id="image${index + 1}" href="BinData/image${index + 1}.jpg" media-type="image/jpg" isEmbeded="1"/>`).join("");
      const content = hwpxReplace(hwpxReplace(template.get("Contents/content.hpf"),
        '<opf:item id="section0" href="Contents/section0.xml" media-type="application/xml"/>',
        sectionNames.map((name, index) => `<opf:item id="section${index}" href="${name}" media-type="application/xml"/>`).join("")),
        '<opf:itemref idref="section0" linear="yes"/>',
        sectionNames.map((_, index) => `<opf:itemref idref="section${index}" linear="yes"/>`).join(""))
        .replace("</opf:manifest>", imageItems + "</opf:manifest>");
      const sectionPart = '<rdf:Description rdf:about=""><ns0:hasPart xmlns:ns0="http://www.hancom.co.kr/hwpml/2016/meta/pkg#" rdf:resource="Contents/section0.xml"/></rdf:Description><rdf:Description rdf:about="Contents/section0.xml"><rdf:type rdf:resource="http://www.hancom.co.kr/hwpml/2016/meta/pkg#SectionFile"/></rdf:Description>';
      const rdf = hwpxReplace(template.get("META-INF/container.rdf"), sectionPart,
        sectionNames.map(name => sectionPart.replaceAll("Contents/section0.xml", name)).join(""));
      // 탐색기 미리보기 글: 현황 쪽 글, 현황이 없고 관리대장이 있으면 관리대장 글(첫 쪽), 둘 다 없으면 ‘사진대지’.
      const formIndex = formCount ? (ledgerCount ? 2 : 1) : ledgerCount ? 0 : -1;
      const preview = formIndex >= 0
        ? sections[formIndex].replace(/<hp:lineBreak\/>/g, "\n").replace(/<\/hp:p>/g, "\n").replace(/<[^>]+>/g, "")
          .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim().slice(0, 1000)
        : "사진대지";
      const entries = [];
      for (const [name, data] of template) {
        if (name === "Contents/section0.xml") sectionNames.forEach((section, index) => entries.push({ name: section, data: sections[index] }));
        else if (name === "Contents/header.xml") entries.push({ name, data: header });
        else if (name === "Contents/content.hpf") entries.push({ name, data: content });
        else if (name === "META-INF/container.rdf") entries.push({ name, data: rdf });
        else if (name === "Preview/PrvText.txt") entries.push({ name, data: preview });
        else if (name === "settings.xml") entries.push({ name, data: data.replace(/<ha:CaretPosition\b[^>]*\/>/, '<ha:CaretPosition listIDRef="0" paraIDRef="0" pos="0"/>') });
        else entries.push({ name, data });
      }
      images.forEach(({ bytes }, index) => entries.push({ name: `BinData/image${index + 1}.jpg`, data: bytes }));
      return storedZipBlob(entries, "application/hwp+zip");
    }

    async function hwpx(snapshot, canDownload = () => true) {
      const generation = ++downloadGeneration;
      let result;
      try {
        [result] = await Promise.all([build(snapshot), loadScript(HWPX_TEMPLATE_URL),
          snapshot?.withLedger ? loadScript(HWPX_LEDGER_TEMPLATE_URL) : null]);
      } catch (error) {
        if (generation === downloadGeneration) throw error;
      }
      if (generation !== downloadGeneration || !canDownload()) return { mode: "canceled", pageCount: 0 };
      const blob = await hwpxBlob(result);
      if (generation !== downloadGeneration || !canDownload()) return { mode: "canceled", pageCount: 0 };
      return downloadPackage({ blob, filename: result.filename.replace(/\.pdf$/, ".hwpx"), pageCount: result.pageCount });
    }

    async function print(snapshot, canPrint = () => true) {
      if (!supportsNativePhotoPrint()) return save(snapshot, canPrint);
      if (nativePrintPages) return { mode: "canceled", pageCount: 0 };
      // Paper printing goes straight to the print dialog; the PDF with the KMA originals attached comes from the PDF button.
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
    global.HanjungPrint = Object.freeze({ save, print, hwpx, build, cancelPendingDownload, normalizeSnapshot });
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
    const cloud = config.supabaseUrl && config.supabasePublishableKey && typeof getWinterSharedRoom === "function"
      ? getWinterSharedRoom() : null;
    const weatherCaptureAreas = Array.isArray(config.weatherCaptureAreas)
      ? [...new Set(config.weatherCaptureAreas.map(normalizeWeatherCaptureArea).filter(Boolean))] : [];
    const automaticForecastEvidence = weatherCaptureAreas.length > 0;
    const forecastEvidenceArchiveUrl = String(config.forecastEvidenceArchiveUrl || "").trim();
    const localForecastEvidence = config.forecastEvidenceLocalOnHosted !== false ||
      location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    const evidenceDatabase = config.forecastEvidenceDatabase === true && window.CONCRETE_PHOTO_CONFIG;
    const endpoint = typeof config.weatherUrl === "string" ? config.weatherUrl : "";
    const configuredForecastEvidenceFrom = String(config.forecastEvidenceFrom || "").trim();
    const forecastEvidenceFrom = weather.parseLocal(configuredForecastEvidenceFrom + "T00:00") !== null
      ? configuredForecastEvidenceFrom : "";
    const forecastEvidenceCache = new Map();
    const curingEquipmentNames = new Map([
      ["solid-fuel", "고체연료"], ["hot-air", "열풍기"], ["floodlight", "투광등"], ["heating-wire", "열선"],
    ]);
    const defaultWinterSite = Object.freeze({ id: "default-sejong-cheonan-site", name: DEFAULT_PROJECT_NAME });
    const seasonPeriodKey = "winter-season-period";
    const state = {
      database: null, boards: new Map(), sites: [], captures: new Map(), active: null, recentSite: "",
      daySlotAdmin: loadAdminMode(), busy: new Set(), runtimeWeather: new Map(), forecastCache: new Map(),
      draftDateBoard: null,
      tasks: Promise.resolve(), versions: new Map(), writes: new Map(), failed: new Set(), conflicts: new Set(),
      photoUrls: new Map(), unavailablePhotoBlobs: new WeakSet(),
      previewVisible: false, previewToken: 0, previewTimer: null, previewBuilding: false, pendingPreview: null,
      pasteSlot: null, viewerTrigger: null, seasonPeriod: defaultWinterSeasonPeriod,
    };
    const winterStoredBoardSizes = new Map();
    const cloudDraftConflicts = new Map();
    // 관리대장 칸에 쳤지만 아직 저장하지 않은 대지(1.5초 뒤·칸을 떠날 때 저장). 그동안 다른 기기의 변경을 받아
    // 덮지 않게 저장 중인 대지처럼 다룹니다(2026-12-23 검사 5).
    const ledgerDirty = new WeakSet();
    let requestedDraftRecovery = null;
    const winterDayWorkspace = createDayWorkspace(byId("summaryList"), byId("journal-slots"), clearPhotoPasteSlot,
      day => renderedWinterSlots[day - 1]?.checkPhotoUrl?.(), byId("winterFacilityCard"));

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

    // A board ID that begins with its creation time (UUID version 7) keeps the list in creation order.
    function newBoardId() {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      for (let index = 5, time = Date.now(); index >= 0; index--, time = Math.floor(time / 256)) bytes[index] = time % 256;
      bytes[6] = (bytes[6] & 0x0f) | 0x70;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
      return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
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
        request.onsuccess = () => {
          try { resolve(request.result); }
          catch (error) { reject(error); }
        };
        request.onerror = () => reject(request.error);
      });
    }

    let storeWinterBlobsAsBytes = false;

    async function write(store, value, expectedRevision, attachment, photoBatch, updateStoredTitle = false, draftBackup = null) {
      if (store !== "boards") return writeTransaction(store, value, expectedRevision, attachment, photoBatch);
      let blobError;
      if (updateStoredTitle || !storeWinterBlobsAsBytes) {
        try { return await writeTransaction(store, value, expectedRevision, attachment, photoBatch, { updateStoredTitle, draftBackup }); }
        catch (error) {
          if (error?.name !== "DataCloneError" && !/prepar(?:e|ing) blob\/file data to be stored/i.test(error?.message)) throw error;
          blobError = error;
        }
      }
      // Blob reads must finish outside the transaction. The fresh transaction rechecks the revision and batch.
      const capture = attachment && !attachment.reuse ? attachment.capture : null;
      const [savedBoard, savedCapture] = await Promise.all([
        encodeWinterStoredRecord("boards", value),
        capture && encodeWinterStoredRecord("captures", capture),
      ]);
      const converted = savedBoard !== value || savedCapture !== capture;
      if (blobError && !converted) throw blobError;
      const savedAttachment = savedCapture && savedCapture !== capture ? { ...attachment, capture: savedCapture } : attachment;
      await writeTransaction(store, savedBoard, expectedRevision, savedAttachment, photoBatch, { requireExisting: updateStoredTitle, draftBackup });
      if (converted) storeWinterBlobsAsBytes = true;
    }

    function writeTransaction(store, value, expectedRevision, attachment, photoBatch,
      { updateStoredTitle = false, requireExisting = updateStoredTitle, draftBackup = null } = {}) {
      return new Promise((resolve, reject) => {
        const transaction = state.database.transaction(attachment ? [store, "captures"] : store, "readwrite");
        const table = transaction.objectStore(store);
        let failure;
        // Some engines report the Blob preparation error on the request and a generic abort on the transaction.
        transaction.onerror = event => { if (!failure) failure = event.target.error; };
        transaction.oncomplete = () => {
          photoBatch?.signal.removeEventListener("abort", cancelBatch);
          resolve();
        };
        transaction.onabort = () => {
          photoBatch?.signal.removeEventListener("abort", cancelBatch);
          reject(failure || transaction.error || new Error("저장에 실패했습니다."));
        };
        const abort = error => {
          failure = error;
          transaction.abort();
        };
        const cancelBatch = () => {
          // A transaction that has already committed can no longer be aborted.
          try { abort(new Error("대지가 바뀌었습니다. 사진 배정을 다시 확인해 주세요.")); } catch {}
        };
        if (photoBatch) {
          if (photoBatch.signal.aborted) return cancelBatch();
          photoBatch.signal.addEventListener("abort", cancelBatch, { once: true });
        }
        const put = (record = value) => {
          try {
            if (draftBackup) {
              table.add(draftBackup.board);
              if (draftBackup.capture) transaction.objectStore("captures").add(draftBackup.capture);
            }
            if (attachment && !attachment.reuse) {
              const captures = transaction.objectStore("captures");
              if (attachment.replace) captures.put(attachment.capture);
              else captures.add(attachment.capture);
            }
            table.put(record);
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
          if (photoBatch && photoBatch.exists && !before.result) {
            const missing = new Error("이 대지가 삭제됐습니다.");
            missing.name = "WinterPhotoBoardMissing";
            abort(missing);
            return;
          }
          if (photoBatch && (Boolean(before.result) !== photoBatch.exists || !photoBatch.valid())) {
            cancelBatch();
            return;
          }
          if ((before.result?.revision || 0) !== expectedRevision || (requireExisting && !before.result) ||
              (draftBackup && (before.result?.cloudPending?.id !== draftBackup.pendingId ||
                before.result.cloudScope !== draftBackup.board.cloudScope))) {
            const conflict = new Error("다른 탭에서 이 대지를 변경했습니다. 내 변경본을 별도 대지로 저장할 수 있습니다.");
            conflict.name = "BoardRevisionConflict";
            abort(conflict);
            return;
          }
          if (value.cloudPending && before.result?.cloudLink?.author === value.cloudPending.scope &&
              (!value.cloudLink || before.result.cloudLink.remoteRevision > value.cloudLink.remoteRevision)) {
            // Another tab may have acknowledged a shared write between local edits.
            value.cloudLink = before.result.cloudLink;
          }
          if (value.cloudPending && value.revision > expectedRevision) {
            value.cloudAttempt = before.result?.cloudAttempt || null;
          }
          if (updateStoredTitle) {
            // Keep the persisted attachment representation, including legacy and mixed records.
            const record = before.result;
            record.part = value.part;
            record.changedAt = value.changedAt;
            record.revision = value.revision;
            if (value.cloudPending) {
              // Only the two text fields changed since the last shared attachment snapshot.
              value.cloudPending.titleOnly = Boolean(record.cloudLink && (!record.cloudPending || record.cloudPending.titleOnly));
              record.cloudPending = value.cloudPending;
              record.cloudScope = value.cloudScope;
            }
            put(record);
            return;
          }
          if (!attachment?.reuse) {
            put();
            return;
          }
          const existing = transaction.objectStore("captures").get(attachment.capture.id);
          existing.onsuccess = () => {
            const capture = existing.result;
            if (!capture?.blob || capture.snapshotId !== attachment.capture.snapshotId ||
                capture.gridKey !== attachment.capture.gridKey) {
              abort(new Error("저장된 기상 캡처를 찾을 수 없습니다. 파일을 다시 첨부하세요."));
              return;
            }
            put();
          };
        };
      });
    }

    let pendingWinterTitleSave = null;

    function queue(action, titleSave = null) {
      // Every other queued operation seals the previous title snapshot.
      pendingWinterTitleSave = titleSave;
      const job = state.tasks.then(() => {
        if (pendingWinterTitleSave === titleSave) pendingWinterTitleSave = null;
        return action();
      });
      state.tasks = job.catch(() => {});
      return job;
    }

    function current() {
      const board = state.boards.get(state.active);
      return board && accessible(board) && !board.deletedAt ? restoreWinterStoredRecord("boards", board) : null;
    }

    function accountScope() {
      return cloud?.scope || "";
    }

    function accessible(record) {
      return !record?.cloudScope || record.cloudScope === accountScope();
    }

    async function persist(board, confirmation, { typing = false, photoBatch } = {}) {
      // A board hidden before it ever reached the room stays on this device; its photos are not uploaded.
      const shareScope = !board.recoveredFrom && !board.deletedAt && accessible(board) ? accountScope() : "";
      const titleOnly = typing && !confirmation;
      const pending = pendingWinterTitleSave;
      if (titleOnly && pending?.board === board) {
        pending.copy.part = board.part;
        pending.copy.changedAt = board.changedAt;
        return pending.job;
      }
      const queuedCopy = confirmation ? null : cloneBoardData(board);
      const titleSave = titleOnly ? { board, copy: queuedCopy, job: null } : null;
      const id = board.id;
      state.writes.set(id, (state.writes.get(id) || 0) + 1);
      const job = queue(async () => {
        try {
          if (confirmation && !confirmation.stillCurrent()) {
            if (current() === board) report("확인 중인 대지나 예보가 바뀌었습니다. 다시 확인해 주세요.", true);
            return false;
          }
          const changedAt = board.changedAt;
          const copy = queuedCopy || cloneBoardData({ ...board, lock: confirmation.lock, changedAt: new Date().toISOString() });
          if (confirmation || (!copy.lock && board.lock)) {
            // A normal edit queued during confirmation must retain the committed evidence.
            if (!confirmation) copy.lock = board.lock;
            delete copy.pendingCapture;
          }
          const revision = photoBatch?.revision ?? (state.versions.get(id) || 0);
          copy.revision = revision + 1;
          if (shareScope) {
            copy.cloudScope = shareScope;
            copy.cloudPending = { scope: shareScope, id: newId() };
          }
          // Earlier queued changes have finished. Failed drafts still need the full snapshot.
          const updateStoredTitle = titleOnly && state.versions.has(id) && !state.failed.has(id);
          await write("boards", copy, revision, confirmation, photoBatch, updateStoredTitle);
          if (shareScope) {
            board.cloudScope = shareScope;
            board.cloudPending = copy.cloudPending;
            if (copy.cloudLink) board.cloudLink = copy.cloudLink;
            enqueueCloudBoard(id, shareScope, newSharedWinterBoards.has(board) ? 0 : 450);
          }
          if (confirmation) {
            board.lock = confirmation.lock;
            delete board.pendingCapture;
            if (board.changedAt === changedAt) board.changedAt = copy.changedAt;
            if (!confirmation.reuse) state.captures.set(confirmation.capture.id, confirmation.capture);
          }
          state.versions.set(id, copy.revision);
          state.failed.delete(id);
          state.conflicts.delete(id);
          requestPersistentStorage();
          const bytes = winterBoardPhotoBytes(copy);
          if (confirmation || bytes !== (winterStoredBoardSizes.get(id) || 0)) {
            winterStoredBoardSizes.set(id, bytes);
            scheduleWinterStorage();
          }
          publishWorkspaceBoardChange(winterBoardChangeKey, id, copy.revision);
          return true;
        } catch (error) {
          if (photoBatch) throw error;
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
      }, titleSave);
      if (titleSave) titleSave.job = job;
      return job;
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
      // Catalog rows can count stored bytes before the board is opened.
      return (isStoredWinterBlob(photo.blob) && photo.blob.bytes.byteLength > 0) ||
        hasUsablePhoto(photo) || (!hasPhotoAttachment(photo) && Boolean(curingHoldLabel(photo)));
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
    let pendingWinterListBoard = null;
    let renderedWinterListView = null;
    let winterCatalogLoading = false;
    let winterCatalogUnavailable = false;
    let winterBoardListRows = new WeakMap();
    const sharedWinterCatalog = new Map();

    function winterListInventory() {
      const rows = new Map([...state.boards].filter(([, board]) => accessible(board)));
      for (const [id, summary] of sharedWinterCatalog) {
        const saved = rows.get(id);
        if (!saved || (saved.cloudLink?.author === accountScope() && !hasUnsavedWinterEdits(saved) &&
            summary.remoteRevision > saved.cloudLink.remoteRevision)) {
          rows.set(id, summary);
        }
      }
      // Hidden boards (admin delete) stay stored with their photos; the list leaves them out.
      return Array.from(rows.values()).filter(board => !board.deletedAt);
    }

    function hasUnsavedWinterEdits(board) {
      return Boolean(board && (board.cloudPending || state.writes.get(board.id) || state.failed.has(board.id) || ledgerDirty.has(board)));
    }

    function scheduleWinterList(board = null) {
      if (winterListFrame) {
        // A search or an edit to another board needs the full list on this frame.
        if (pendingWinterListBoard !== board) pendingWinterListBoard = null;
        return;
      }
      pendingWinterListBoard = board;
      winterListFrame = window.requestAnimationFrame(() => {
        const editedBoard = pendingWinterListBoard;
        winterListFrame = 0;
        pendingWinterListBoard = null;
        if (editedBoard) renderWinterListAfterEdit(editedBoard);
        else renderList({ reuseRows: true });
      });
    }

    function renderWinterBoardOverview(board) {
      const linkedId = !board && winterBoardParameter();
      const settings = window.HANJUNG_CONFIG;
      const linked = linkedId && !cloudCatalogError && cloud?.key === settings?.publicRoomKey &&
        config.supabaseUrl === settings?.supabaseUrl && config.supabasePublishableKey === settings?.supabasePublishableKey &&
        sharedWinterCatalog.get(linkedId);
      const selected = board || (linked?.total != null && !linked.deletedAt ? linked : null);
      const slots = board ? visiblePhotoSlots(board) : [];
      const completed = board ? slots.filter(isCompletedPhotoSlot).length : linked?.completed;
      const total = board ? slots.length : linked?.total;
      const count = byId("winterPhotoProgress");
      if (count) {
        const text = selected ? `${completed}/${total}` : "";
        if (count.textContent !== text) count.textContent = text;
        count.hidden = !selected;
      }
      byId("boardOverviewToggle").disabled = !selected;
      byId("print-record").disabled = byId("native-print-record").disabled = Boolean(linkedId);
      renderSelectedBoardOverview("한중", selected, {
        completed, total, dayRange: board ? describeWinterDayRange(slots) : "",
      });
    }

    const winterBoardSearchTerms = new WeakMap();

    function matchesWinterBoardSearch(board, query) {
      if (!query.text) return true;
      const fields = [board.part, board.site?.name, board.site?.area, board.concreteSpec,
        curingMethodLabel(board), curingEquipmentLabel(board)].map(value => String(value || ""));
      let terms = winterBoardSearchTerms.get(board);
      if (!terms || fields.some((field, index) => field !== terms.fields[index])) {
        const normalized = fields.map((field, index) => terms && field === terms.fields[index]
          ? terms.normalized[index] : normalizeSearchText(field));
        terms = { fields, normalized };
        winterBoardSearchTerms.set(board, terms);
      }
      return matchesBoardSearch(query, board.pourDate, ...terms.normalized);
    }

    function getWinterBoardListRow(board) {
      const cached = winterBoardListRows.get(board);
      if (cached && renderedWorkspaceRows.get(cached.key) === cached) return cached;
      const photos = board.summaryOnly ? null : visiblePhotoSlots(board);
      const method = winterCuringMethods.get(board.curingMethod);
      const row = renderWorkspaceBoardRow({
        id: board.id, season: "hanjung", pourDate: board.pourDate,
        title: getPourPartInlineText(board.part, "작성 중인 대지"),
        details: method || "", // 현장명은 안내에 쓰지 않음(사용자 지시 2026-12-14)
        method,
        // The × is drawn only in admin mode (admin-only); the click handler checks the mode again.
        canDelete: true,
        completed: photos ? photos.filter(isCompletedPhotoSlot).length : board.completed, total: photos?.length ?? board.total,
        badges: board.recoveredFrom ? [["is-pending", "복구본"]] : [],
      });
      row.deviceOnly = !(board.summaryOnly || (board.cloudLink?.author === accountScope() && !board.cloudPending && !board.recoveredFrom));
      winterBoardListRows.set(board, row);
      return row;
    }

    function renderWinterListAfterEdit(board) {
      const keyword = byId("board-filter").value;
      const { year, season } = workspaceFolder;
      const row = renderedWorkspaceRows.get(`hanjung:${board.id}`);
      const view = renderedWinterListView;
      if (winterCatalogLoading || pendingWorkspaceListView !== null || state.boards.get(board.id) !== board || !accessible(board) || board.deletedAt ||
          view?.keyword !== keyword || view.year !== year || view.season !== season || view.scope !== accountScope() ||
          row?.element?.parentElement !== elements.boardList || row.pourDate !== String(board.pourDate || "") ||
          !matchesWinterBoardSearch(board, createBoardSearch(keyword))) {
        renderList();
        return;
      }
      const activeBoard = current();
      renderWinterBoardOverview(activeBoard);
      replaceWorkspaceBoardRow(row.element, getWinterBoardListRow(board), "hanjung", activeBoard);
    }

    function renderUpdatedInactiveSummerRows(changes, { previousDate, weatherChanged = false } = {}) {
      const view = renderedWinterListView;
      const keyword = byId("board-filter").value;
      const { year, season } = workspaceFolder;
      const url = getWorkspaceBoardUrl("seojung");
      const showWeatherStatus = state.daySlotAdmin && canManageWinterDaySlots();
      const today = getSeoulTodayDateKey();
      const weatherChecking = isSummerRainCheckInProgress();
      if (winterListFrame || winterCatalogLoading || pendingWorkspaceListView !== null ||
          view?.keyword !== keyword || view.year !== year || view.season !== season || view.scope !== accountScope() ||
          view.summerLinkBase !== url.href || view.summerStatus !== "ready" || otherSeasonListStatus !== "ready" ||
          view.showWeatherStatus !== showWeatherStatus || view.today !== (previousDate || today) ||
          (previousDate && previousDate.slice(0, 4) !== today.slice(0, 4))) return false;
      const weatherIsCurrent = view.weatherChecking === weatherChecking && view.weather === weatherDailyByDate;
      if (!weatherChanged && !weatherIsCurrent) return false;
      const includeOther = !season || season === "seojung";
      if (includeOther && weatherChanged && !weatherIsCurrent) {
        for (const row of otherSeasonBoards) {
          if (!row.rainHoldDates?.some(date => date <= today)) continue;
          const rendered = renderedWorkspaceRows.get(`seojung:${row.id}`);
          if (rendered?.element?.parentElement !== elements.boardList) continue;
          const progress = resolveBoardCuringProgress(row);
          if (workspaceBoardCuringDisplayChanged(rendered, progress, showWeatherStatus)) changes.push({ previous: row, row, progress });
        }
      }

      const updated = replaceChangedOppositeBoardRows(changes, "hanjung", keyword, {
        url, activeBoard: current(), includeOther, showWeatherStatus,
      });
      if (updated) {
        view.today = today;
        view.weatherChecking = weatherChecking;
        view.weather = weatherDailyByDate;
      }
      return updated;
    }

    function renderList({ reuseRows = false, folderChange = false } = {}) {
      if (folderChange && !winterListFrame) reuseRows = true;
      if (winterListFrame) window.cancelAnimationFrame(winterListFrame);
      winterListFrame = 0;
      pendingWinterListBoard = null;
      if (!reuseRows) winterBoardListRows = new WeakMap();
      const target = byId("board-list");
      const keyword = byId("board-filter").value;
      const query = createBoardSearch(keyword);
      const inventory = winterListInventory();
      const { year, season } = workspaceFolder;
      renderWorkspaceFolders(inventory);
      const boards = (season === "seojung" ? [] : inventory).filter(board => !year || getBoardYear(board, "hanjung") === year)
        .filter(board => matchesWinterBoardSearch(board, query));
      const sharingLoading = Boolean(cloud && !sharedWinterCatalogReady && !cloudCatalogError);
      const busy = String(winterCatalogLoading || sharingLoading);
      if (target.getAttribute("aria-busy") !== busy) target.setAttribute("aria-busy", busy);
      const activeBoard = current();
      renderWinterBoardOverview(activeBoard);
      const rows = boards.map(getWinterBoardListRow);
      const showWeatherStatus = state.daySlotAdmin && canManageWinterDaySlots();
      renderWorkspaceBoardRows(rows, "hanjung", keyword, {
        inventory,
        emptyText: query.text ? "검색 결과가 없습니다." : year ? "이 폴더에 사진대지가 없습니다." : PHOTO_BOARD_LIST_EMPTY_TEXT,
        activeBoard,
        currentLoading: winterCatalogLoading || sharingLoading,
        currentUnavailable: winterCatalogUnavailable || cloudCatalogError,
        showWeatherStatus,
      });
      renderedWinterListView = {
        keyword, year, season, scope: accountScope(), showWeatherStatus, weatherChecking: isSummerRainCheckInProgress(),
        summerLinkBase: getWorkspaceBoardUrl("seojung").href, summerStatus: otherSeasonListStatus,
        weather: weatherDailyByDate, today: getSeoulTodayDateKey(),
      };
    }

    let winterStorageTimer = null;

    function scheduleWinterStorage() {
      if (winterCatalogLoading || winterCatalogUnavailable || winterStorageTimer !== null) return;
      winterStorageTimer = window.setTimeout(() => {
        winterStorageTimer = null;
        if (winterCatalogLoading || winterCatalogUnavailable) return;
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
        if (item.id !== "boardOverviewToggle") item.disabled = !board;
        if (item.name === "curingMethod") item.checked = board?.curingMethod === item.value;
      }
      applyWinterCuringMethodUi(board);
      applyWinterPourDateUi(board);
      renderLocalForecastArea(board, site);
      renderLedger();
      renderSaveRetry();
    }

    // ── 한중콘크리트 관리대장 칸(대지 카드, 2026-12-22) ──
    // 엑셀이 채우거나 손으로 적은 칸은 board.ledger에 저장돼 다른 기기와 같이 쓰입니다(서버는 payload를 그대로 보관).
    // 손으로 고친 칸은 manual로 표시해 엑셀을 다시 읽어도 덮지 않고, 칸을 비우면 다시 엑셀 값을 받습니다.
    const LEDGER_DECIMAL_FIELDS = new Set(["airMin", "airMax", "prodMin", "prodMax", "pourMin", "pourMax"]);
    const ledgerSaveTimers = new Map();

    function renderLedger() {
      const panel = byId("winterLedger");
      if (!panel) return;
      const board = current();
      const ledger = normalizeLedgerRecord(board?.ledger);
      // 관리대장 칸은 관리자 모드에서만 보이고 고칩니다(화면은 body.admin-mode). 관리대장 쪽도 관리자 모드에서만 출력에 붙습니다(withLedger).
      panel.hidden = Boolean(board) && !ledgerApplies(board);
      const editable = Boolean(board && state.daySlotAdmin);
      for (const input of panel.querySelectorAll("input[data-ledger]")) {
        input.disabled = !editable;
        const value = ledger[input.dataset.ledger] || "";
        if (input.value !== value && document.activeElement !== input) input.value = value;
      }
    }

    function handleLedgerInput(event) {
      const input = event.target.closest?.("input[data-ledger]");
      const board = current();
      if (!input || !board || !state.daySlotAdmin) return;
      const name = input.dataset.ledger;
      if (!LEDGER_FIELDS.includes(name)) return;
      let value = input.value.trim();
      // 온도 칸은 입력을 마치면 소수 첫째 자리로 맞춥니다(‘9’ → ‘9.0’).
      if (event.type === "change" && LEDGER_DECIMAL_FIELDS.has(name) && ledgerDecimal(value)) {
        value = ledgerDecimal(value);
        input.value = value;
      }
      const ledger = normalizeLedgerRecord(board.ledger);
      if (ledger[name] !== value || Boolean(ledger.manual[name]) !== Boolean(value)) {
        ledger[name] = value;
        if (value) ledger.manual[name] = true;
        else delete ledger.manual[name];
        board.ledger = ledger;
        ledgerDirty.add(board);
      }
      // 칸을 떠날 때(change) 저장하고, 치는 중에도 1.5초 멈추면 저장합니다(칸을 떠나기 전에 탭을 닫거나
      // 관리자 모드를 꺼도 남게). 제목 저장 길(typing)은 부위만 쓰므로 쓰지 않습니다.
      // 대지마다 따로 기다립니다(다른 대지에서 치기 시작해도 앞 대지의 저장이 취소되지 않게, 2026-12-23).
      window.clearTimeout(ledgerSaveTimers.get(board.id));
      ledgerSaveTimers.delete(board.id);
      if (event.type === "change") {
        if (ledgerDirty.delete(board)) void updateBoard(board);
        return;
      }
      ledgerSaveTimers.set(board.id, window.setTimeout(() => {
        ledgerSaveTimers.delete(board.id);
        if (ledgerDirty.delete(board) && state.boards.get(board.id) === board) void updateBoard(board);
      }, 1500));
    }

    // 대기 최고 = 대기온도(엑셀 Y) + 상승폭. 상승폭은 대지의 예보 지역·증빙에 쓰는 회차(온도 집계와 같은 고르기)의 3시간 예보,
    // 서버에 그 날 예보가 없으면 10년 표.
    // index: 한꺼번에 채울 때 날짜 범위로 한 번 읽은 숫자 사본(없으면 이 대지 날짜만 읽음, null이면 읽지 못한 것).
    const LEDGER_FORECAST_FAILED = Symbol("forecast read failed");
    async function ledgerAirRise(board, row, index) {
      const time = parseLedgerPourTime(row.time);
      if (!time) return null;
      // 예보를 읽지 못했으면(연결 끊김·시간 초과) 대기 최고를 비워 둡니다. 10년 표로 채우면 ‘빈 칸만 채움’이라
      // 다음에 다시 넣어도 예보 값으로 바뀌지 않기 때문입니다. 10년 표는 서버에 그날 예보가 없을 때만 씁니다.
      if (index === LEDGER_FORECAST_FAILED) return NaN;
      let rise = null;
      try {
        const area = localWeatherCaptureArea(board);
        if (index === undefined) index = area && automaticForecastEvidence ? await readTallyEvidenceNumbers(board.pourDate, board.pourDate) : null;
        else if (!area) index = null;
        const record = index ? tallyPickFromNumbers(index, area, board.pourDate)?.record : null;
        const points = record?.temperatureForecast?.days?.find?.(day => day?.date === board.pourDate)?.points;
        rise = ledgerForecastRise(points, time.start, time.end);
      } catch { return NaN; }
      return rise ?? ledgerTableRise(time.start, time.end);
    }

    function isLedgerExcel(file) {
      return /\.xlsx$/i.test(file?.name || "") || file?.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    }

    // 타설 엑셀은 관리대장 줄에 끌어다 놓거나 붙여넣어 넣습니다(버튼 없음). 한 번 넣으면 이 기기에서 보이는 살아 있는
    // 한중 대지 전부를 같은 규칙으로 채웁니다(사용자 지시 2026-12-22 ‘한꺼번에 채워’). 대지마다 타설일 연도의 시트를 읽고,
    // 맞는 행이 하나로 정해질 때만 채우며, 바뀐 것이 없는 대지는 저장하지 않습니다. 이 기기에 요약만 있는 공유 대지(또는
    // 서버보다 뒤처진 사본)는 바뀔 것이 있을 때만 목록에서 누를 때와 같은 길(refreshCloudBoards)로 받은 뒤 채웁니다.
    let ledgerImportRunning = false, ledgerImportRuns = 0;

    // 보이는 일차가 모두 ‘기온 상승으로 인한 양생 대기’인 대지(한중 미적용)는 관리대장이 없습니다:
    // 쪽을 붙이지 않고, 카드 칸을 숨기고, 엑셀로 채우지 않습니다(사용자 결정 2026-12-22 ‘기온 상승 대기 대지는 관리대장 빼’).
    function ledgerApplies(board) {
      const slots = visiblePhotoSlots(board);
      return !(slots.length && slots.every(photo => photo?.warmHold));
    }

    function ledgerImportTargets() {
      return winterListInventory().filter(board => accessible(board) && !board.deletedAt &&
        isValidDateKey(board.pourDate) && /\S/u.test(board.part || ""));
    }

    // 이 기기에 있는 최신 전체 대지(서버보다 뒤처진 동기화 사본은 아님). 없으면 null.
    function ledgerLocalBoard(id) {
      const local = state.boards.get(id);
      if (!local || !accessible(local) || local.deletedAt) return null;
      const summary = sharedWinterCatalog.get(id);
      if (summary && local.cloudLink?.author === accountScope() && !hasUnsavedWinterEdits(local) &&
          summary.remoteRevision > local.cloudLink.remoteRevision) return null;
      return restoreWinterStoredRecord("boards", local);
    }

    async function readLedgerSharedBoard(id) {
      const [row] = await winterRoomRpc(cloud, "get", { p_id: safeSegment(id) });
      return row?.id === id && row.payload?.schema === 1 && row.payload.board?.id === id ? row.payload.board : null;
    }

    async function importLedgerExcel(file) {
      if (!file || !state.daySlotAdmin) return;
      if (ledgerImportRunning) return report("타설 엑셀을 읽는 중입니다.");
      ledgerImportRunning = true;
      if (current()) byId("winterLedger").open = true;
      try {
        if (file.size > XLSX_FILE_LIMIT) throw new Error("엑셀 파일이 너무 커서 읽지 않았습니다.");
        const buffer = await file.arrayBuffer();
        const sheets = new Map();
        const sheetRows = year => {
          if (!sheets.has(year)) sheets.set(year, readLedgerWorkbook(buffer, year));
          return sheets.get(year);
        };
        let filled = 0, noRow = 0, failed = 0;
        // 1) 요약(타설일·부위)으로 먼저 맞춰, 맞는 행이 없는 대지는 받지 않습니다.
        const plans = [];
        const missingSheets = new Set();
        const ledgerMissingTitles = new Map();
        for (const target of ledgerImportTargets()) {
          const local = ledgerLocalBoard(target.id);
          if (local && !ledgerApplies(local)) continue;
          const year = target.pourDate.slice(0, 4);
          const rows = await sheetRows(year);
          if (!rows) missingSheets.add(year);
          else if (rows.missingTitles?.length) ledgerMissingTitles.set(year, `${year} 시트에 ${rows.missingTitles.map(title => "‘" + title + "’").join("·")} 제목 없음`);
          const match = rows && matchLedgerRow(rows, target.pourDate, target.part);
          if (!match) noRow++;
          else plans.push({ id: target.id, year, rows, pourDate: target.pourDate, summaryRow: match.row.row });
        }
        const dates = plans.map(plan => plan.pourDate).sort();
        const index = plans.length && automaticForecastEvidence
          ? await readTallyEvidenceNumbers(dates[0], dates[dates.length - 1]).catch(() => LEDGER_FORECAST_FAILED) : null;
        // 2) 이 기기에 최신 전체본이 없는 대지는 공유본을 읽어 둡니다(관리대장 없는 대지 거르기·행 나눠 쓰기 세기에 씀).
        for (const plan of plans) {
          if (ledgerLocalBoard(plan.id)) continue;
          try {
            plan.remote = cloud ? await readLedgerSharedBoard(plan.id) : null;
            if (!plan.remote) plan.failed = true;
          } catch {
            plan.failed = true;
          }
        }
        // 엑셀 한 행을 관리대장이 있는 대지 둘 이상이 함께 쓰면 그 행의 수량은 대지별로 나눌 수 없어 비웁니다
        // (행 글자 길이가 아니라 실제로 그 행에 맞은 대지 수로 셈, 2026-12-22 검토).
        const rowUse = new Map();
        for (const plan of plans) {
          const board = plan.failed ? null : plan.remote || ledgerLocalBoard(plan.id);
          // 공유본을 못 읽은 대지는 목록 요약으로 맞춘 행을 쓰는 것으로 셉니다(수량을 한 대지에 몰아 주지 않게).
          if (!board) { if (plan.failed) rowUse.set(plan.year + ":" + plan.summaryRow, (rowUse.get(plan.year + ":" + plan.summaryRow) || 0) + 1); continue; }
          if (!ledgerApplies(board)) { plan.skip = true; continue; }
          const match = matchLedgerRow(plan.rows, board.pourDate, board.part);
          if (!match) { plan.noRow = true; continue; }
          const key = plan.year + ":" + match.row.row;
          rowUse.set(key, (rowUse.get(key) || 0) + 1);
        }
        const valuesFor = async (board, plan) => {
          if (!ledgerApplies(board)) return "skip";
          const match = matchLedgerRow(plan.rows, board.pourDate, board.part);
          if (!match) return null;
          const shared = (rowUse.get(plan.year + ":" + match.row.row) || 0) >= 2;
          const rise = await ledgerAirRise(board, match.row, index);
          return { values: ledgerFromRow(match.row, { partial: shared, rise }), source: { sheet: plan.year, row: match.row.row, board: ledgerBoardKey(board.pourDate, board.part) } };
        };
        // 3) 공유본에 바뀔 것이 있는 대지만 전체(사진 포함)를 받습니다.
        const fetchIds = new Set();
        for (const plan of plans) {
          if (!plan.remote || plan.skip || plan.noRow || plan.failed) continue;
          const next = await valuesFor(plan.remote, plan);
          if (next === "skip") plan.skip = true;
          else if (!next) plan.noRow = true;
          else if (!mergeLedgerValues(plan.remote.ledger, next.values, next.source)) plan.same = true;
          else fetchIds.add(plan.id);
        }
        if (fetchIds.size) {
          // 다른 공유 읽기·올리기가 끝나기를 기다린 뒤 한 번에 받습니다(모두 차례로, 서버에 몰리지 않음).
          const until = Date.now() + 60_000;
          while ((state.busy.has("cloud") || cloudPollRunning) && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 150));
          if (!state.busy.has("cloud") && !cloudPollRunning) await refreshCloudBoards(undefined, true, fetchIds);
        }
        // 4) 대지마다 다시 맞춰 합치고, 바뀐 대지만 기존 저장 길로 차례로 저장합니다(올리기는 저장 대기열이 하나씩).
        for (const plan of plans) {
          if (plan.skip) continue;
          if (plan.failed) { failed++; continue; }
          if (plan.noRow) { noRow++; continue; }
          if (plan.same) continue;
          const id = plan.id;
          const busy = state.failed.has(id) || cloudImportCommit === id || pendingWinterBatchWrite?.board?.id === id ||
            [...state.busy].some(task => task.startsWith("photo:" + id + ":"));
          let board = busy ? null : ledgerLocalBoard(id);
          if (!board) { failed++; continue; }
          const next = await valuesFor(board, plan);
          board = ledgerLocalBoard(id);
          if (!board || state.failed.has(id)) { failed++; continue; }
          if (next === "skip") continue;
          if (!next) { noRow++; continue; }
          const merged = mergeLedgerValues(board.ledger, next.values, next.source);
          if (!merged) continue;
          // 대지 글자(출처)만 새로 적은 것은 ‘채움’으로 세지 않습니다.
          const before = normalizeLedgerRecord(board.ledger);
          const changed = LEDGER_FIELDS.some(name => merged[name] !== before[name]);
          board.ledger = merged;
          if (current() === board) renderLedger();
          if (await updateBoard(board)) { if (changed) filled++; }
          else failed++;
        }
        // ‘채움’은 이번에 빈 칸을 하나라도 채운 대지 수입니다(이미 채워져 바뀔 것이 없는 대지는 세지 않음).
        // 채운 수·맞는 행 없음은 알리지 않고(사용자 2026-12-23 ‘필요 없잖아’), 시트·제목이 없거나 저장하지 못한 것만 알립니다.
        const problems = [...[...missingSheets].map(year => `${year} 시트 없음`),
          ...[...sheets.keys()].map(year => ledgerMissingTitles.get(year)).filter(Boolean),
          ...(failed ? [`${failed}개 대지는 저장하지 못함`] : [])];
        if (problems.length) report("타설 엑셀: " + problems.join(", "), true);
        // 화면에 쓰지 않는 결과(시험·점검용): 회차 채움 맞는행없음 저장실패.
        document.documentElement.dataset.ledgerImport = `${++ledgerImportRuns} ${filled} ${noRow} ${failed}`;
      } catch (error) {
        report(error?.message && /엑셀/.test(error.message) ? error.message : "타설 엑셀을 읽지 못했습니다.", true);
        document.documentElement.dataset.ledgerImport = `${++ledgerImportRuns} error`;
      } finally {
        ledgerImportRunning = false;
        renderLedger();
      }
    }

    function bindLedger() {
      const panel = byId("winterLedger");
      if (!panel) return;
      panel.addEventListener("input", handleLedgerInput);
      panel.addEventListener("change", handleLedgerInput);
      const carriesFiles = event => Array.from(event.dataTransfer?.types || []).includes("Files");
      panel.addEventListener("dragover", event => {
        if (!carriesFiles(event) || !state.daySlotAdmin || !current()) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        panel.classList.add("is-drop-target");
      });
      panel.addEventListener("dragleave", event => {
        if (!panel.contains(event.relatedTarget)) panel.classList.remove("is-drop-target");
      });
      panel.addEventListener("drop", event => {
        panel.classList.remove("is-drop-target");
        if (!carriesFiles(event)) return;
        event.preventDefault();
        if (!state.daySlotAdmin || !current()) return;
        const file = Array.from(event.dataTransfer.files || []).find(isLedgerExcel);
        if (file) void importLedgerExcel(file);
        else report("타설 엑셀(.xlsx) 파일을 놓아 주세요.", true);
      });
    }

    // 관리대장 줄을 조금 벗어나 놓아도(일차 칸·빈 곳) 엑셀이면 관리대장으로 읽습니다. 사진 칸의 ‘사진 파일만’ 안내나
    // 브라우저가 파일을 내려받는 일 없이. 끌어오는 중에는 파일 형식(items[].type)으로 엑셀인지 압니다.
    const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    // 대화상자·사진 보기가 열려 있으면 받지 않되, 엑셀 끌기는 그때도 막아 브라우저가 파일을 열거나 내려받지 않게 합니다.
    const ledgerDropBlocked = () => Boolean(document.querySelector("dialog[open]") || isViewerOpen());
    const draggingExcel = event => state.daySlotAdmin && Boolean(current()) &&
      Array.from(event.dataTransfer?.items || []).some(item => item.kind === "file" && item.type === XLSX_TYPE);
    // 형식 정보가 빈 파일(일부 탐색기·압축 프로그램에서 끌어옴)은 끌어오는 중에는 엑셀인지 모르므로, 놓기를 받을 수
    // 있게만 해 둡니다(사진 칸의 처리는 그대로 두고, 놓을 때 이름이 .xlsx면 관리대장으로 읽음).
    const draggingUntyped = event => state.daySlotAdmin && Boolean(current()) &&
      Array.from(event.dataTransfer?.items || []).some(item => item.kind === "file" && !item.type);
    document.addEventListener("dragover", event => {
      if (!draggingExcel(event)) {
        if (draggingUntyped(event) && !ledgerDropBlocked()) event.preventDefault();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = ledgerDropBlocked() ? "none" : "copy";
      const panel = byId("winterLedger");
      panel?.classList.toggle("is-drop-target", Boolean(panel.contains(event.target)));
    }, true);
    document.addEventListener("drop", event => {
      if (!state.daySlotAdmin || !current()) return;
      const file = Array.from(event.dataTransfer?.files || []).find(isLedgerExcel);
      if (!file) return;
      event.preventDefault();
      event.stopPropagation();
      byId("winterLedger")?.classList.remove("is-drop-target");
      if (!ledgerDropBlocked()) void importLedgerExcel(file);
    }, true);

    // 엑셀 파일을 복사해 붙여넣으면(Ctrl+V) 관리대장으로 읽어 대지 전부를 채웁니다(관리자 모드, 입력칸 안 제외).
    function pasteLedgerExcel(event) {
      if (!state.daySlotAdmin || !current() || document.querySelector("dialog[open]") || isViewerOpen()) return false;
      if (event.target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return false;
      const file = Array.from(event.clipboardData?.files || []).find(isLedgerExcel);
      if (!file) return false;
      event.preventDefault();
      void importLedgerExcel(file);
      return true;
    }

    function renderSaveRetry() {
      const board = current();
      const retry = byId("winter-retry-save");
      const sharedConflict = hasCloudDraftConflict(board) && !state.failed.has(board.id);
      retry.hidden = !board || (!sharedConflict && !state.failed.has(board.id));
      retry.disabled = Boolean(board && (state.writes.get(board.id) || requestedDraftRecovery?.id === board.id));
      retry.textContent = sharedConflict ? "내 초안 보관하고 공유본 열기" :
        board && state.conflicts.has(board.id) ? "내 변경본 따로 저장" : "저장 다시 시도";
    }

    function hasCloudDraftConflict(board) {
      return Boolean(board?.cloudPending && board.cloudPending.scope === accountScope() &&
        cloudDraftConflicts.get(board.id) === board.cloudPending.id);
    }

    function readStoredRecord(store, id) {
      return new Promise((resolve, reject) => {
        const request = state.database.transaction(store).objectStore(store).get(id);
        request.onsuccess = () => {
          try { resolve(request.result); }
          catch (error) { reject(error); }
        };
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
        const copy = { ...board, id: newBoardId(), recoveredFrom: board.id, changedAt: new Date().toISOString(),
          photos: board.photos.map(photo => ({ ...photo, id: newId() })) };
        if (winterFacilitySlots(board).length) {
          copy.facility = Object.fromEntries(WINTER_FACILITY_KEYS.filter(key => board.facility[key])
            .map(key => [key, { ...board.facility[key], id: newId() }]));
        }
        delete copy.cloudLink;
        delete copy.revision;
        if (!await persist(copy)) {
          state.failed.delete(copy.id);
          state.conflicts.delete(copy.id);
          return;
        }
        if (capture && accessible(capture)) state.captures.set(capture.id, capture);
        state.runtimeWeather.delete(board.id);
        discardRetainedWinterPhotoView(board.id);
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
      return true;
    }

    function setWinterDaySlotAdmin(enabled) {
      if (state.daySlotAdmin === enabled) return;
      state.daySlotAdmin = enabled;
      saveAdminModePreference(enabled);
      renderAdminModeStatus(enabled);
      clearPhotoPasteSlot();
      if (current()) {
        renderForm();
        renderPhotos();
        schedulePreview();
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

    async function commitWinterPhotoDeletion(board, index, photos, label, message, facility = undefined) {
      if (hasPendingWork() || state.writes.get(board.id) || state.failed.has(board.id)) {
        report(`진행 중이거나 실패한 저장을 확인한 뒤 ${label} 삭제를 다시 시도하세요.`, true);
        return;
      }
      if (!confirm(message)) return;
      const replacement = { ...board, photos, changedAt: new Date().toISOString() };
      // 보온시설 칸을 지울 때만 넘어옵니다(null이면 두 칸 모두 비어 필드를 뺍니다).
      if (facility !== undefined) {
        if (facility) replacement.facility = facility;
        else delete replacement.facility;
      }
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
    let renderedWinterSlots = [];
    const retainedWinterPhotoViews = new Map();
    const retainedWinterPhotoSlotLimit = 8;
    const retainedWinterPhotoByteLimit = 8 * 1024 * 1024;

    function* winterPhotoViewSlots() {
      yield* renderedWinterSlots;
      for (const view of retainedWinterPhotoViews.values()) yield* view.slots;
    }

    function releaseUnusedWinterPhotoUrls() {
      const used = new Set();
      for (const slot of winterPhotoViewSlots()) if (slot.previewUrl) used.add(slot.blob);
      for (const [blob, source] of state.photoUrls) {
        if (used.has(blob)) continue;
        URL.revokeObjectURL(source.url);
        state.photoUrls.delete(blob);
      }
    }

    function discardRetainedWinterPhotoView(id) {
      if (retainedWinterPhotoViews.delete(id)) releaseUnusedWinterPhotoUrls();
    }

    function retainWinterPhotoView(board, slots) {
      const bytes = slots.reduce((total, slot) => total + (slot.blob?.size || 0), 0);
      if (slots.length > retainedWinterPhotoSlotLimit || bytes > retainedWinterPhotoByteLimit) return;
      let count = slots.length;
      let totalBytes = bytes;
      for (const view of retainedWinterPhotoViews.values()) {
        count += view.slots.length;
        totalBytes += view.bytes;
      }
      for (const [id, view] of retainedWinterPhotoViews) {
        if (count <= retainedWinterPhotoSlotLimit && totalBytes <= retainedWinterPhotoByteLimit) break;
        retainedWinterPhotoViews.delete(id);
        count -= view.slots.length;
        totalBytes -= view.bytes;
      }
      retainedWinterPhotoViews.set(board.id, { board, slots, bytes });
    }

    function describeWinterDayRange(photos) {
      const basic = `기본 ${HANJUNG_DEFAULT_DAY_COUNT}일차`;
      if (photos.length === HANJUNG_DEFAULT_DAY_COUNT) return basic;
      const finalDay = photos[photos.length - 1];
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

      function closeTouchHelp() {
        help.classList.remove("is-help-open");
      }

      function showTouchHelp() {
        clearTimer();
        if (!help.isConnected) return;
        suppressClick = true;
        help.classList.add("is-help-open");
        document.addEventListener("pointerdown", closeTouchHelp, {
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
      return () => {
        clearTimer();
        touch = undefined;
        suppressClick = false;
        if (help.classList.contains("is-help-open")) {
          document.removeEventListener("pointerdown", closeTouchHelp, true);
          closeTouchHelp();
        }
        if (help.classList.contains("is-help-dismissed")) help.classList.remove("is-help-dismissed");
      };
    }

    function renderPhotos(holdIndex) {
      renderLedger();
      clearStartupDayPlaceholders();
      const active = current();
      if (Number.isInteger(holdIndex) && active && renderedWinterBoard === active) {
        const slot = renderedWinterSlots[holdIndex];
        const photo = active.photos[holdIndex];
        // A final added day may gain or lose its remove button and day-range description.
        if ((holdIndex < HANJUNG_DEFAULT_DAY_COUNT || holdIndex < renderedWinterSlots.length - 1) &&
            slot?.photo === photo && photo && !slot.retryImage && slot.blob === photo.blob &&
            slot.attached === hasPhotoAttachment(photo) && slot.usable === hasUsablePhoto(photo)) {
          slot.updateHold(winterPhotoHoldDisplay(photo), photo.warmHold === true);
          // 모든 일차가 대기가 되거나 풀리면 근경·전경 칸이 빠지거나 돌아옵니다.
          renderFacility();
          winterDayWorkspace.sync();
          return;
        }
      }
      const container = byId("journal-slots");
      const summary = byId("summaryList");
      const board = active;
      applyWinterCuringMethodUi(board);
      const usePicker = prefersPhotoPicker();
      const focused = document.activeElement;
      const thumbFocus = summary.contains(focused);
      const switching = renderedWinterBoard !== board;
      const cards = switching ? document.createDocumentFragment() : container;
      const thumbnails = switching ? document.createDocumentFragment() : summary;
      if (switching) {
        const incoming = board && retainedWinterPhotoViews.get(board.id);
        const incomingSlots = incoming && incoming.board === board ? incoming.slots : [];
        if (board) retainedWinterPhotoViews.delete(board.id);
        else retainedWinterPhotoViews.clear();
        const outgoingBoard = renderedWinterBoard;
        const outgoingSlots = renderedWinterSlots;
        for (const slot of outgoingSlots) slot.resetHelp();
        if (board && outgoingBoard && accessible(outgoingBoard) && state.boards.get(outgoingBoard.id) === outgoingBoard) {
          retainWinterPhotoView(outgoingBoard, outgoingSlots);
        }
        renderedWinterSlots = incomingSlots;
        renderedWinterBoard = board;
        for (const slot of incomingSlots) {
          cards.append(slot.card);
          thumbnails.append(slot.thumbnail);
        }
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
      const preferred = slots.filter(day => hasUsablePhoto(photos[day - 1])).pop();
      const sameScope = winterDayWorkspace.prepare(board?.id || "", slots, preferred);
      const pourDate = board?.pourDate;
      const method = winterCuringMethods.get(board?.curingMethod) || "양생";
      const canDeletePhoto = state.daySlotAdmin && canManageWinterDaySlots();
      photos.forEach((photo, index) => {
        const hold = winterPhotoHoldDisplay(photo);
        const attached = hasPhotoAttachment(photo);
        const usable = hasUsablePhoto(photo);
        const canRemove = canRemoveWinterPhotoDay(board, index);
        const appearance = [method, attached, usable, canRemove, canDeletePhoto, usePicker];
        const existing = renderedWinterSlots[index];
        const reuse = existing?.photo === photo && existing.blob === photo.blob && !existing.retryImage &&
          appearance.every((value, offset) => value === existing.appearance[offset]);
        if (reuse && (existing.hold !== hold || existing.warmHold !== (photo.warmHold === true))) {
          existing.updateHold(hold, photo.warmHold === true);
        }
        if (reuse && existing.pourDate === pourDate) return;
        const date = pourDate ? weather.addDate(pourDate, index) : "";
        const dateText = formatCuringDayLabel(date, pourDate);
        const compactDateText = formatCuringDayLabel(date, pourDate, true);
        if (reuse) {
          existing.card.querySelector(".date-pill").textContent = dateText;
          existing.thumbnail.querySelector(".day-thumbnail-meta small").textContent = compactDateText;
          existing.pourDate = pourDate;
          return;
        }
        const card = element("article", "", "day-card");
        card.classList.toggle("rain-hold", Boolean(hold));
        card.id = `winter-photo-${index + 1}`;
        card.dataset.dayCard = String(index + 1);
        const day = `${index + 1}일차`;
        const jump = element("button", "", "summary-item day-thumbnail");
        jump.innerHTML = renderDayThumbnailContent(day, compactDateText, "");
        const media = jump.querySelector(".day-thumbnail-media");
        const summaryStatus = jump.querySelector(".day-thumbnail-status");
        const loadMessage = element("span", PHOTO_LOAD_ERROR_TEXT, "photo-load-message");
        const syncPhotoStatus = () => {
          const usable = hasUsablePhoto(photo);
          const unavailable = attached && !usable;
          const hold = winterPhotoHoldDisplay(photo);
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
        warm.setAttribute("aria-label", `${day} 기온 상승으로 인한 양생 대기`);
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
        const slot = { photo, blob: photo.blob, appearance, pourDate, card, thumbnail: thumbnailSlot,
          hold, warmHold: photo.warmHold === true, attached, usable, syncPhotoStatus,
          resetHelp: bindWarmHoldHelp(card.querySelector(".warm-hold-help")),
          updateHold(text, pressed) {
            slot.hold = text;
            slot.warmHold = pressed;
            card.classList.toggle("rain-hold", Boolean(text));
            card.querySelector('[data-action="warm-hold"]').setAttribute("aria-pressed", String(pressed));
            const empty = card.querySelector(".empty-photo");
            if (empty) {
              empty.classList.toggle("rain-hold", Boolean(text));
              empty.querySelector("span").textContent = text || PHOTO_MISSING_TEXT;
            }
            syncPhotoStatus();
          },
        };
        const preview = element("div", "", "photo-preview");
        if (usable) {
          const blob = photo.blob;
          const photoId = photo.id;
          if (!state.photoUrls.has(blob)) state.photoUrls.set(blob, { url: URL.createObjectURL(blob), renewed: false });
          const source = state.photoUrls.get(blob);
          const open = photoControl("", index, "preview", "photo-preview-button");
          open.title = `${day} 사진 크게 보기`;
          preview.append(open);
          slot.bindPhotoUrl = url => {
            slot.previewUrl = url;
            const failed = () => {
              if (source.url !== url || slot.previewUrl !== url || state.photoUrls.get(blob) !== source) return;
              if (!card.isConnected) {
                slot.retryImage = true;
                return;
              }
              if (current() !== board || renderedWinterSlots[index] !== slot || board.photos[index] !== photo ||
                  photo.id !== photoId || photo.blob !== blob || !hasUsablePhoto(photo)) return;
              if (!source.renewed) {
                source.renewed = true;
                try { source.url = URL.createObjectURL(blob); } catch { /* Use the normal unavailable message below. */ }
                if (source.url !== url) {
                  // Both images and any retained day sharing this Blob must switch before revocation.
                  for (const view of winterPhotoViewSlots()) {
                    if (view.blob === blob && view.previewUrl === url) view.bindPhotoUrl(source.url);
                  }
                  URL.revokeObjectURL(url);
                  return;
                }
              }
              rememberUnavailablePhoto(blob);
              for (const view of winterPhotoViewSlots()) {
                if (view.previewUrl === url && view.photo.blob === blob) view.syncPhotoStatus();
              }
            };
            const image = element("img");
            const thumbnail = element("img", "", "day-thumbnail-img");
            image.alt = `${day} ${method} 사진`;
            thumbnail.alt = "";
            for (const node of [image, thumbnail]) {
              node.loading = "lazy";
              node.decoding = "async";
              node.addEventListener("error", failed, { once: true });
              node.src = url;
            }
            open.replaceChildren(image);
            media.querySelector("img")?.remove();
            media.append(thumbnail);
            slot.checkPhotoUrl = () => {
              if (image.complete && image.currentSrc === url && !image.naturalWidth) failed();
            };
          };
          slot.bindPhotoUrl(source.url);
        } else if (!attached) {
          const empty = photoControl("", index, "paste", hold ? "empty-photo rain-hold" : "empty-photo");
          empty.title = usePicker ? PHOTO_PICK_SLOT_TITLE : `${PHOTO_PASTE_SLOT_TITLE} · 사진 파일을 여기에 끌어 놓기`;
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
          // Camera time is for checking only, so it shows in the day-slot admin mode alone.
          if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(photo.capturedAt || "")) {
            controls.append(element("div", `촬영 ${photo.capturedAt.slice(5, 10).replace("-", ".")} ${photo.capturedAt.slice(11, 16)}`,
              "uploaded-meta"));
          }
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
          existing.resetHelp();
          existing.card.replaceWith(card);
          existing.thumbnail.replaceWith(thumbnailSlot);
        } else {
          cards.append(card);
          thumbnails.append(thumbnailSlot);
        }
        renderedWinterSlots[index] = slot;
      });
      for (const removed of renderedWinterSlots.splice(photos.length)) {
        removed.resetHelp();
        removed.card.remove();
        removed.thumbnail.remove();
      }
      if (switching) {
        container.replaceChildren(cards);
        summary.replaceChildren(thumbnails);
      }
      releaseUnusedWinterPhotoUrls();
      renderFacility();
      winterDayWorkspace.sync();
      if (sameScope && thumbFocus && !focused.isConnected) winterDayWorkspace.focusSelected();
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

    let winterSelectionVersion = 0;
    let winterAccountVersion = 0;
    let pendingWinterBatchWrite = null;

    function updateBoard(board, { photos = false, form = false, typing = false, holdIndex } = {}) {
      if (pendingWinterBatchWrite?.board === board) pendingWinterBatchWrite.controller.abort();
      board.changedAt = new Date().toISOString();
      winterBoardListRows.delete(board);
      if (typing) scheduleWinterList(board);
      else renderWinterListAfterEdit(board);
      if (state.active === board.id) {
        if (form) renderForm();
        if (photos) {
          applyWinterCuringMethodUi(board);
          applyWinterPourDateUi(board);
          renderPhotos(holdIndex);
        }
        schedulePreview(typing ? 150 : 0);
      }
      return persist(board, undefined, { typing });
    }

    function insertNewWinterListRow(board) {
      const view = renderedWinterListView, target = elements.boardList;
      // A new draft uses today's date, whose year is already present in the folder navigation.
      if (!view || winterListFrame || pendingWorkspaceListView !== null || winterCatalogLoading ||
          byId("board-filter").value || view.keyword || workspaceFolder.year || workspaceFolder.season ||
          view.year || view.season || view.scope !== accountScope() || view.today !== board.pourDate ||
          !target.firstElementChild?.classList.contains("board-list-item") ||
          !target.lastElementChild?.classList.contains("board-list-item")) return false;
      const record = getWinterBoardListRow(board);
      const [element] = getWorkspaceBoardRowNodes([record]);
      let low = 0, high = target.children.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        const row = target.children[middle].dataset;
        const order = board.pourDate.localeCompare(row.pourDate) || compareWorkspaceRowKeys(row.listKey, record.key);
        if (order < 0) low = middle + 1;
        else high = middle;
      }
      target.insertBefore(element, target.children[low] || null);
      return true;
    }

    // A board with no part is not kept (사용자 지시 2026-12-14 ‘둘 다 막아’): one that never went up and holds nothing
    // (no photo, day mark, method, pour time or forecast) is dropped from this device when it is left, or when the
    // app opens again. One that holds something stays on this device until its part is written (winterShareHold).
    function discardBlankWinterBoard(id) {
      const board = state.boards.get(id);
      if (!board || !accessible(board) || board.deletedAt || /\S/u.test(board.part || "") || hasWinterBoardRecord(board) ||
          board.cloudLink || board.cloudAttempt || !isUnsharedWinterBoard(board) ||
          [...state.busy].some(task => task.startsWith("photo:" + id + ":"))) return false;
      board.deletedAt = new Date().toISOString();
      delete board.cloudPending;
      pendingCloudBoards.delete(id);
      newSharedWinterBoards.delete(board);
      if (state.draftDateBoard === board) state.draftDateBoard = null;
      void updateBoard(board).catch(console.warn);
      return true;
    }

    function setActive(id, explicit = true, { listSelection = false, created = false, imported = false } = {}) {
      const next = id && state.boards.has(id) && accessible(state.boards.get(id)) ? id : null;
      const left = state.active;
      if (state.active !== next) {
        winterSelectionVersion++;
        pendingWinterBatchWrite?.controller.abort();
        byId("winter-cloud-error").textContent = "";
      }
      state.active = next;
      if (next) leftWinterBoards.delete(next);
      const dropped = Boolean(left && left !== next && discardBlankWinterBoard(left));
      if (dropped) {
        listSelection = false;
        created = false;
        imported = false;
      }
      if (left && left !== next && !dropped) sendLeftWinterBoard(left);
      if (state.draftDateBoard?.id !== state.active) state.draftDateBoard = null;
      clearPhotoPasteSlot();
      const activeBoard = current();
      if (imported && activeBoard) {
        renderWinterListAfterEdit(activeBoard);
        renderWorkspaceBoardSelection("hanjung", activeBoard);
      } else if (listSelection || (created && activeBoard && insertNewWinterListRow(activeBoard))) {
        renderWorkspaceBoardSelection("hanjung", activeBoard);
        renderWinterBoardOverview(activeBoard);
      } else renderList({ reuseRows: true });
      renderForm();
      renderPhotos();
      schedulePreview(listSelection ? 100 : 0);
      if (explicit) {
        const url = new URL(location.href);
        url.searchParams.delete("board");
        if (state.active) url.searchParams.set("winterBoard", state.active);
        else url.searchParams.delete("winterBoard");
        try { history.replaceState(null, "", url); } catch { /* Some file origins restrict URL changes. */ }
      }
      if (state.active) void loadAutomatically(current());
    }

    function createWinterBoard(photos = freshSlots()) {
      return {
        id: newBoardId(), site: cloneBoardData(preferredSite()), pourDate: weather.dateKey(), part: "", expectedAt: "", pouredAt: "",
        changedAt: new Date().toISOString(), photos, cloudScope: accountScope(),
      };
    }

    function startBoard(photos, extra = null) {
      const board = createWinterBoard(photos);
      if (extra) Object.assign(board, extra);
      state.boards.set(board.id, board);
      if (cloud && !photos) newSharedWinterBoards.add(board);
      state.draftDateBoard = board;
      setActive(board.id, true, { created: true });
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

    // Admin delete marks the board deleted on the server, and every device drops it from its list.
    // The server removes the board, its history and photos 7 days later (hanjung_room_private.purge_hidden_boards),
    // after the weekly backup has had a chance to keep one copy.
    async function hideWinterBoard(id) {
      if (!state.daySlotAdmin || !canManageWinterDaySlots()) return report("관리자 모드에서만 사진대지를 삭제할 수 있습니다.", true);
      const saved = state.boards.get(id);
      const local = saved && accessible(saved) ? saved : null;
      const summary = sharedWinterCatalog.get(id);
      const board = local || summary;
      if (!board || board.deletedAt) return;
      if ((hasUnsavedWinterEdits(local) && !isUnsharedWinterBoard(local)) || cloudImportCommit === id ||
          [...state.busy].some(task => task.startsWith("photo:" + id + ":"))) {
        return report("이 대지의 저장이 끝난 뒤 삭제하세요.", true);
      }
      const confirmed = await confirmDangerousAction({
        title: "사진대지 삭제",
        message: `${formatListDate(board.pourDate)} ${getPourPartInlineText(board.part, "작성 중인 대지")} 사진대지를 삭제합니다. ` +
          "모든 기기의 목록에서 바로 빠지고, 사진과 기록은 7일 뒤 서버에서 완전히 지워집니다.",
        confirmLabel: "삭제",
      });
      if (!confirmed || !state.daySlotAdmin) return;
      const remoteRevision = Math.max(Number(summary?.remoteRevision) || 0,
        local?.cloudLink?.author === accountScope() ? Number(local.cloudLink.remoteRevision) || 0 : 0);
      if (!(cloud && remoteRevision > 0) && local?.cloudPending) {
        // A board that has not gone up yet (it waits until it is set up) is deleted on this device alone,
        // and its waiting upload with it. An upload that has started may reach the room, so the delete waits for it.
        const stored = isUnsharedWinterBoard(local) ? await readStoredRecord("boards", id) : null;
        if (!stored || stored.cloudLink || stored.cloudAttempt || !isUnsharedWinterBoard(local)) {
          return report("이 대지의 저장이 끝난 뒤 삭제하세요.", true);
        }
        delete local.cloudPending;
        pendingCloudBoards.delete(id);
      }
      if (state.active === id) setActive(null);
      if (cloud && remoteRevision > 0) {
        try {
          const [updated] = await winterRoomRpc(cloud, "set_hidden", { p_id: safeSegment(id), p_expected: remoteRevision, p_hidden: true });
          // The newer catalog revision replaces the synced copy in the list until the next refresh confirms it.
          sharedWinterCatalog.set(id, {
            ...(summary || { id, summaryOnly: true, pourDate: board.pourDate, part: board.part, photos: [] }),
            remoteRevision: Number(updated?.revision) || remoteRevision + 1, deletedAt: new Date().toISOString(),
          });
          markServerDeletedCopies();
        } catch (error) {
          report(error.status === 409 ? "다른 기기에서 이 대지가 바뀌었습니다. 목록을 다시 확인한 뒤 삭제하세요." : error.message, true);
          requestCloudRefresh();
          return;
        }
        requestCloudRefresh();
      } else if (local) {
        local.deletedAt = new Date().toISOString();
        await updateBoard(local);
      } else return;
      renderList({ reuseRows: true });
    }

    // The method is free to set or clear until a photo is in; after that only admin mode changes it, so totals stay right.
    function isWinterCuringMethodLocked(board) {
      return Boolean(board?.curingMethod && !(state.daySlotAdmin && canManageWinterDaySlots()) && board.photos.some(hasPhotoAttachment));
    }

    // 양생 대기 is set per day and the method is one per board: only when every day waits is there no curing to name.
    // Count the days the board shows: a new board keeps no record for untouched days, so its photos can be shorter.
    function isWinterCuringAllOnHold(board) {
      return Boolean(board) && visiblePhotoSlots(board).every(photo => photo?.warmHold === true);
    }

    function applyWinterCuringMethodUi(board) {
      const group = byId("winter-curing-method");
      const locked = isWinterCuringMethodLocked(board);
      const onHold = isWinterCuringAllOnHold(board);
      group.classList.toggle("is-locked", locked);
      group.classList.toggle("is-on-hold", onHold);
      // While every day waits no method shows; once a day is cured again the saved method (if any) shows again.
      for (const input of group.querySelectorAll('input[name="curingMethod"]')) {
        input.disabled = !board || locked || onHold;
        input.checked = !onHold && board?.curingMethod === input.value;
      }
    }

    // A checked radio sends no change event, so a second tap on the chosen method clears it here.
    function handleCuringMethodClick(event) {
      const board = current();
      const input = event.target.closest("label")?.querySelector('input[name="curingMethod"]');
      if (!board || !input) return;
      if (input.disabled) {
        if (isWinterCuringMethodLocked(board)) report("사진이 들어간 대지의 양생방법은 관리자 모드에서 바꿉니다.");
        else if (isWinterCuringAllOnHold(board)) report("모든 일차가 양생 대기라 양생방법을 고르지 않습니다.");
        return;
      }
      if (event.target !== input || board.curingMethod !== input.value) return;
      input.checked = false;
      board.curingMethod = "";
      void updateBoard(board, { form: true, photos: true });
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
        if (isWinterCuringMethodLocked(board) || isWinterCuringAllOnHold(board)) return renderForm();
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

    function winterPhotoFileIssue(file, original = false) {
      if (!(file instanceof Blob) || !file.size) return "읽을 수 있는 사진을 선택하세요.";
      const isHeic = isHeicFile(file);
      if (original && (isHeic || !/^image\/(jpeg|png|webp)$/i.test(file.type))) {
        return "기상청 캡처는 원본 JPG, PNG 또는 WebP로 첨부하세요.";
      }
      if (!isHeic && !/^image\/(jpeg|png|webp|gif|avif|bmp)$/i.test(file.type) &&
        !(!file.type && /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name || ""))) {
        return "사진은 JPG, PNG, WebP 또는 휴대폰 이미지 형식으로 첨부하세요.";
      }
      // 양생·근경·전경 사진은 1280×853 JPEG로 다시 그려 저장하므로 파일 크기로 막지 않습니다(서중과 같음).
      // 원본을 그대로 보관하는 기상청 캡처만 크기를 제한합니다.
      if (original && file.size > 15 * 1024 * 1024) return "캡처는 15MB 이하 원본으로 첨부하세요.";
      return "";
    }

    // Camera time from a JPEG's EXIF (DateTimeOriginal, then DateTimeDigitized, then DateTime) as "YYYY-MM-DDTHH:MM:SS".
    // The stored photo is re-encoded without EXIF, so this is only used to order a multi-photo selection and show the shot date.
    function readJpegCaptureTime(buffer) {
      const view = new DataView(buffer);
      if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return "";
      for (let offset = 2; offset + 4 <= view.byteLength;) {
        const marker = view.getUint16(offset);
        const length = view.getUint16(offset + 2);
        if ((marker & 0xff00) !== 0xff00 || marker === 0xffda || marker === 0xffd9 || length < 2) return "";
        if (marker === 0xffe1 && offset + 10 <= view.byteLength &&
            view.getUint32(offset + 4) === 0x45786966 && view.getUint16(offset + 8) === 0) {
          return readExifCaptureTime(view, offset + 10, Math.min(view.byteLength, offset + 2 + length));
        }
        offset += 2 + length;
      }
      return "";
    }

    function readExifCaptureTime(view, tiff, end) {
      if (tiff + 8 > end) return "";
      const order = view.getUint16(tiff);
      if (order !== 0x4949 && order !== 0x4d4d) return "";
      const little = order === 0x4949;
      const u16 = at => view.getUint16(at, little);
      const u32 = at => view.getUint32(at, little);
      if (u16(tiff + 2) !== 42) return "";
      const entries = pointer => {
        const at = tiff + pointer;
        if (pointer < 8 || at + 2 > end) return [];
        const list = [];
        for (let i = 0, count = u16(at); i < count && at + 14 + 12 * i <= end; i++) {
          const entry = at + 2 + 12 * i;
          list.push({ tag: u16(entry), type: u16(entry + 2), count: u32(entry + 4), value: entry + 8 });
        }
        return list;
      };
      const time = item => {
        if (!item || item.type !== 2 || item.count < 19) return "";
        const at = item.count > 4 ? tiff + u32(item.value) : item.value;
        if (at + 19 > end) return "";
        let text = "";
        for (let i = 0; i < 19; i++) text += String.fromCharCode(view.getUint8(at + i));
        const match = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(text);
        const value = match ? `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}` : "";
        return value && isValidDateKey(value.slice(0, 10)) ? value : "";
      };
      const main = entries(u32(tiff + 4));
      const pointer = main.find(item => item.tag === 0x8769 && item.type === 4);
      const exif = pointer ? entries(u32(pointer.value)) : [];
      return time(exif.find(item => item.tag === 0x9003)) || time(exif.find(item => item.tag === 0x9004)) ||
        time(main.find(item => item.tag === 0x0132));
    }

    async function photoCaptureTime(file) {
      try {
        if (!(file instanceof Blob) || !(/^image\/jpe?g$/i.test(file.type) || (!file.type && /\.jpe?g$/i.test(file.name || "")))) return "";
        return readJpegCaptureTime(await file.slice(0, 256 * 1024).arrayBuffer());
      } catch {
        return "";
      }
    }

    async function imageFile(file, original) {
      const issue = winterPhotoFileIssue(file, original);
      if (issue) throw new Error(issue);
      if (original) {
        await loadPhotoImage(file);
        return file;
      }
      try {
        const image = await loadAttachedPhotoImage(file, 0.7);
        const ratio = Math.min(1, 1280 / image.naturalWidth, 853 / image.naturalHeight);
        const canvas = element("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
        const context = getExportCanvasContext(canvas, { alpha: false });
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        await drawResizedPhoto(context, image, file, ratio);
        return await encodePhotoJpeg(canvas, 0.7);
      } catch (error) {
        // 크기 제한을 뺀 뒤, 아주 큰 사진을 이 기기가 줄이지 못하면 형식 문제가 아니라 크기 문제로 알립니다.
        if (file.size > 30 * 1024 * 1024) throw new Error("사진이 너무 커서 이 기기에서 줄이지 못했습니다. 더 작은 사진으로 넣어 주세요.");
        throw error;
      }
    }

    function availableForWinterPhotoBatch(photo) {
      const { addedDay, ...record } = photo || {};
      return !hasWinterPhotoSlotRecord(record);
    }

    function captureWinterPhotoBatchTarget(board) {
      const draft = board || createWinterBoard();
      return {
        board, draft, version: state.versions.get(draft.id) || 0, selection: winterSelectionVersion,
        changedAt: draft.changedAt, scope: accountScope(),
        accountVersion: winterAccountVersion, boardScope: draft.cloudScope || "",
        available: visiblePhotoSlots(draft).map(availableForWinterPhotoBatch),
      };
    }

    async function saveWinterPhotoAssignments(target, assignments) {
      const fail = message => {
        report(message, true);
        return false;
      };
      const { board, draft } = target;
      const id = draft.id;
      const dayCount = target.available.length;
      const items = Array.from(assignments || [], item => ({ index: item?.index, file: item?.file, shot: item?.shot || "" }));
      // Empty days, or new days right after the last one.
      const placeable = index => Number.isInteger(index) && (target.available[index] || (index >= dayCount && index < dayCount + items.length));
      if (!items.length || new Set(items.map(item => item.index)).size !== items.length ||
          new Set(items.map(item => item.file)).size !== items.length ||
          items.some(({ index, file }) => !placeable(index) || !(file instanceof Blob))) {
        return fail("사진을 넣을 빈 일차를 찾지 못했습니다.");
      }
      const controller = new AbortController();
      const valid = () => !controller.signal.aborted && current() === board && target.selection === winterSelectionVersion &&
        winterAccountVersion === target.accountVersion && accountScope() === target.scope &&
        (state.versions.get(id) || 0) === target.version && !state.failed.has(id) &&
        (state.writes.get(id) || 0) <= (pendingWinterBatchWrite?.controller === controller ? 1 : 0) &&
        draft.changedAt === target.changedAt && (!board ? !state.boards.has(id) &&
          preferredSite().id === draft.site.id && weather.dateKey() === draft.pourDate : accessible(board)) &&
        photoDayCount(draft) === dayCount &&
        items.every(({ index }) => index >= dayCount || availableForWinterPhotoBatch(draft.photos[index]));
      const stale = () => fail("대지가 바뀌었습니다. 사진을 다시 넣어 주세요.");
      if (hasPendingWork()) return fail("진행 중인 작업이 끝난 뒤 사진을 다시 넣어 주세요.");
      if (!valid()) return stale();
      const token = `photo:${id}:batch`;
      state.busy.add(token);
      try {
        const photos = draft.photos.slice();
        const takenAt = new Date().toISOString();
        for (const { index, file, shot } of items) {
          if (!valid()) return stale();
          const blob = await imageFile(file, false);
          while (photos.length <= index) photos.push(newPhotoSlot());
          const { capturedAt, ...slot } = photos[index] || newPhotoSlot();
          photos[index] = { ...slot, ...(index >= HANJUNG_DEFAULT_DAY_COUNT ? { addedDay: true } : {}),
            blob, takenAt, ...(shot ? { capturedAt: shot } : {}) };
        }
        if (!valid()) return stale();
        const replacement = { ...draft, photos, changedAt: new Date().toISOString() };
        pendingWinterBatchWrite = { board, controller };
        await persist(replacement, undefined, { photoBatch: {
          exists: Boolean(board), revision: target.version, signal: controller.signal, valid,
        } });
        pendingWinterBatchWrite = null;
        replacement.revision = target.version + 1;
        state.boards.set(id, replacement);
        if (!board || state.draftDateBoard === board) state.draftDateBoard = replacement;
        if (current()?.id === id || (!board && !current() && target.selection === winterSelectionVersion)) {
          setActive(id, !board);
        } else renderList();
        report("");
        return true;
      } catch (error) {
        if (error?.name === "BoardRevisionConflict") {
          requestStoredWinterBoardRefresh(id);
          return stale();
        }
        if (error?.name === "WinterPhotoBoardMissing") return fail(error.message);
        if (!valid()) return stale();
        return fail(error?.name === "QuotaExceededError"
          ? "저장 공간이 부족합니다. 공간을 확보한 뒤 다시 넣어 주세요." : error.message || "사진을 저장하지 못했습니다.");
      } finally {
        if (pendingWinterBatchWrite?.controller === controller) pendingWinterBatchWrite = null;
        state.busy.delete(token);
        scheduleStoredWinterBoardRefresh();
      }
    }

    async function attachPhoto(board, index, previousPhoto, file) {
      const token = photoOperationToken(board, index);
      if (state.busy.has(token)) return;
      const selection = winterSelectionVersion;
      state.busy.add(token);
      try {
        const [blob, shot] = await Promise.all([imageFile(file, false), photoCaptureTime(file)]);
        const currentPhoto = board.photos[index];
        if (selection !== winterSelectionVersion || current() !== board ||
              (previousPhoto ? previousPhoto !== currentPhoto : hasWinterPhotoSlotRecord(currentPhoto))) {
          report("대지 내용이 바뀌었습니다. 사진을 다시 선택해 주세요.", true);
          return;
        }
        const photo = usePhotoSlot(board, index);
        delete photo.asset;
        delete photo.capturedAt;
        photo.blob = blob;
        photo.takenAt = new Date().toISOString();
        if (shot) photo.capturedAt = shot;
        if (await updateBoard(board, { photos: true })) report("");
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
      const selection = winterSelectionVersion;
      state.busy.add(token);
      try {
        if (current()) throw new Error("대지가 바뀌었습니다. 사진을 다시 선택해 주세요.");
        const [blob, shot] = await Promise.all([imageFile(file, false), photoCaptureTime(file)]);
        if (current() || selection !== winterSelectionVersion) throw new Error("대지가 바뀌었습니다. 사진을 다시 선택해 주세요.");
        const photos = freshSlots();
        Object.assign(photos[index], { blob, takenAt: new Date().toISOString(), ...(shot ? { capturedAt: shot } : {}) });
        if (await startBoard(photos)) report("");
      } catch (error) {
        report(error.message, true);
      } finally {
        state.busy.delete(token);
      }
    }

    let winterPhotoPlacing = false;
    // Several photos go straight into the empty days from the chosen day on: camera-time order when every photo
    // has one (pickers and KakaoTalk do not keep the tap order), otherwise the order received. Days that hold a
    // photo or a hold are never overwritten; photos left over open new days after the last one.
    async function placeWinterPhotos(board, index, files) {
      files = Array.from(files);
      if (!files.length || winterPhotoPlacing) return;
      const issue = files.map(file => winterPhotoFileIssue(file)).find(Boolean);
      if (issue) return report(issue, true);
      winterPhotoPlacing = true;
      try {
        const shots = await Promise.all(files.map(photoCaptureTime));
        const picked = files.map((file, position) => ({ file, shot: shots[position] || "", position }));
        if (picked.every(item => item.shot)) picked.sort((a, b) => a.shot.localeCompare(b.shot) || a.position - b.position);
        for (let waited = 0; waited < 8000 && (hasPendingWork() || (board && state.writes.get(board.id))); waited += 100) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        if (board !== current()) return report("대지가 바뀌었습니다. 사진을 다시 넣어 주세요.", true);
        const target = captureWinterPhotoBatchTarget(board);
        const days = target.available.flatMap((free, day) => free && day >= index ? [day] : []);
        while (days.length < picked.length) days.push(Math.max(target.available.length, (days.length ? days[days.length - 1] : -1) + 1));
        await saveWinterPhotoAssignments(target, picked.map(({ file, shot }, order) => ({ file, shot, index: days[order] })));
      } finally {
        winterPhotoPlacing = false;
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

    function bindWinterPhotoDrop(grid) {
      let highlighted = null;
      const highlight = card => {
        if (card === highlighted) return;
        highlighted?.removeAttribute("data-photo-drop");
        highlighted = card;
        if (card) card.setAttribute("data-photo-drop", "");
      };
      grid.addEventListener("dragover", event => {
        if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
        const card = event.target.closest?.("[data-day-card]");
        event.preventDefault();
        event.dataTransfer.dropEffect = card ? "copy" : "none";
        highlight(card || null);
      });
      grid.addEventListener("dragleave", event => {
        if (!highlighted?.contains(event.relatedTarget)) highlight(null);
      });
      grid.addEventListener("drop", event => {
        highlight(null);
        const files = Array.from(event.dataTransfer?.files || []);
        if (!files.length) return;
        event.preventDefault();
        const card = event.target.closest?.("[data-day-card]");
        if (!card || document.querySelector("dialog[open]") || isViewerOpen()) return;
        if (!files.every(isImageFile)) return report("사진 파일만 선택해 주세요.", true);
        const board = current();
        const index = Number(card.dataset.dayCard) - 1;
        if (!Number.isInteger(index) || index < 0 || index >= photoDayCount(board)) return;
        clearPhotoPasteSlot();
        if (files.length > 1) void placeWinterPhotos(board, index, files);
        else if (board) void attachPhoto(board, index, board.photos[index], files[0]);
        else void attachFirstPhoto(index, files[0]);
      });
      window.addEventListener("pagehide", () => highlight(null));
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
        // The last day put on hold leaves no cured day, so the board's method goes with it.
        const clearMethod = Boolean(board.curingMethod) && isWinterCuringAllOnHold(board);
        if (clearMethod) board.curingMethod = "";
        void updateBoard(board, { photos: true, form: clearMethod, holdIndex: index });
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
        // The camera time goes with the photo, so the day is empty again for photos placed without a chosen day.
        const { blob, takenAt, asset, capturedAt, ...slot } = previousPhoto;
        photos[index] = index >= HANJUNG_DEFAULT_DAY_COUNT ? { ...slot, addedDay: true } : slot;
        void commitWinterPhotoDeletion(board, index, photos, "사진", "이 일차의 사진을 삭제할까요?");
        return;
      }
      if (action !== "take" && action !== "choose") return;
      const selection = winterSelectionVersion;
      const accountVersion = winterAccountVersion;
      const boardScope = board?.cloudScope || "";
      const input = element("input");
      input.type = "file";
      input.accept = touchPicker ? "image/*" : "image/*,.heic,.heif";
      if (action === "take") input.setAttribute("capture", "environment");
      else input.multiple = true;
      input.hidden = true;
      document.body.append(input);
      input.addEventListener("change", () => {
        const files = Array.from(input.files || []);
        input.remove();
        if (!files.length) return;
        const selected = current();
        if (selection !== winterSelectionVersion || accountVersion !== winterAccountVersion ||
            selected?.id !== board?.id || (selected?.cloudScope || "") !== boardScope ||
            (files.length === 1 && selected !== board)) {
          return report("대지가 바뀌었습니다. 사진을 다시 선택해 주세요.", true);
        }
        if (files.length > 1) return void placeWinterPhotos(selected, index, files);
        const file = files[0];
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

    // 보온시설 전경(사용자 지시 2026-12-17): 일차 카드 아래 카드 하나에 근경|전경 두 칸. 일차(photos)와 따로 board.facility에
    // 두고, 양생 x/y·일차 요약·사진대지 쪽에는 세지 않습니다. 표준양식 쪽(사진대지 뒤)과 한글 파일에만 쓰입니다.
    // 칸의 그림 주소는 일차 사진의 주소 묶음(state.photoUrls)과 따로 둡니다(일차 화면이 쓰지 않는 주소는 그쪽에서 거둡니다).
    const facilityUrls = new Map();
    const renderedFacility = new Map();

    function facilityToken(board, key) {
      return photoOperationToken(board || { id: "new-board" }, "facility-" + key);
    }

    function facilitySlot(board, key) {
      const slot = board?.facility?.[key];
      return slot && typeof slot === "object" ? slot : null;
    }

    // 근경·전경 썸네일: 일차 썸네일 줄의 마지막 일차 바로 뒤(늘 맨 끝)에 같은 모양으로 붙고, 그림 자리를 좌우로 나눠
    // 왼쪽 근경, 오른쪽 전경을 보입니다. 일차가 아니므로 data-summary-day가 없습니다.
    function facilityThumbnail() {
      const summary = byId("summaryList");
      let slot = summary.querySelector(":scope > .facility-thumbnail-slot");
      if (!slot) {
        slot = element("div", "", "day-thumbnail-slot facility-thumbnail-slot");
        slot.dataset.seasonOnly = "hanjung";
        const button = element("button", "", "summary-item day-thumbnail facility-thumbnail");
        button.type = "button";
        button.dataset.summaryExtra = "facility";
        button.setAttribute("aria-controls", "winterFacilityCard");
        button.setAttribute("aria-pressed", "false");
        button.tabIndex = -1;
        const media = element("span", "", "day-thumbnail-media facility-thumbnail-media");
        for (const key of WINTER_FACILITY_KEYS) {
          const half = element("span", "", "facility-thumbnail-half");
          half.dataset.facilityThumb = key;
          media.append(half);
        }
        const meta = element("span", "", "day-thumbnail-meta");
        meta.append(element("strong", "근경·전경"), element("small", " "));
        button.append(media, meta);
        slot.append(button);
      }
      if (summary.lastElementChild !== slot) summary.append(slot);
      return slot.firstElementChild;
    }

    function renderFacility() {
      const card = byId("winterFacilityCard");
      if (!card) return;
      const board = current();
      // 보이는 일차가 모두 기온 상승 대기인 대지는 양생관리 현황 쪽이 없으므로 근경·전경 칸도 뺍니다(사진은 대지에 그대로,
      // 일차를 하나 풀면 다시 보임, 2026-12-22). 칸이 없으면 일차 칸 고르기가 근경·전경 선택을 풉니다.
      if (board && !ledgerApplies(board)) {
        if (state.pasteSlot?.facilityKey) clearPhotoPasteSlot();
        byId("summaryList")?.querySelector(":scope > .facility-thumbnail-slot")?.remove();
        renderedFacility.clear();
        return;
      }
      const admin = state.daySlotAdmin && canManageWinterDaySlots();
      const usePicker = prefersPhotoPicker();
      const used = new Set();
      const thumbnail = facilityThumbnail();
      const states = [];
      for (const key of WINTER_FACILITY_KEYS) {
        const node = card.querySelector(`[data-facility-slot="${key}"]`);
        if (!node) continue;
        const photo = facilitySlot(board, key);
        const attached = hasPhotoAttachment(photo);
        const usable = Boolean(photo) && hasUsablePhoto(photo);
        const busy = state.busy.has(facilityToken(board, key));
        const label = WINTER_FACILITY_LABELS[key];
        if (usable) {
          used.add(photo.blob);
          if (!facilityUrls.has(photo.blob)) facilityUrls.set(photo.blob, URL.createObjectURL(photo.blob));
        }
        states.push(`${label} ${usable ? "등록" : attached ? PHOTO_UNAVAILABLE_TEXT : "미등록"}`);
        const half = thumbnail.querySelector(`[data-facility-thumb="${key}"]`);
        const url = usable ? facilityUrls.get(photo.blob) : "";
        if (half.dataset.url !== url || !half.firstChild) {
          half.dataset.url = url;
          if (url) {
            const image = element("img", "", "facility-thumbnail-img");
            image.alt = "";
            image.decoding = "async";
            image.src = url;
            half.replaceChildren(image);
          } else {
            half.replaceChildren(element("span", attached ? PHOTO_UNAVAILABLE_TEXT : "미등록", "day-thumbnail-status"));
          }
        }
        half.classList.toggle("done", usable);
        const appearance = [board, photo, photo?.blob, attached, usable, admin, usePicker, busy];
        const previous = renderedFacility.get(key);
        if (previous && appearance.every((value, index) => value === previous[index])) continue;
        renderedFacility.set(key, appearance);
        node.classList.toggle("complete", usable);
        node.classList.toggle("photo-unavailable", attached && !usable);
        const preview = element("div", "", "photo-preview facility-preview");
        if (usable) {
          const blob = photo.blob;
          const open = element("button", "", "photo-preview-button");
          open.type = "button";
          open.dataset.facilityAction = "view";
          open.title = `${label} 사진 크게 보기`;
          const image = element("img");
          image.alt = `보온시설 ${label} 사진`;
          image.decoding = "async";
          image.addEventListener("error", () => {
            if (facilitySlot(current(), key)?.blob !== blob) return;
            rememberUnavailablePhoto(blob);
            renderedFacility.delete(key);
            renderFacility();
          }, { once: true });
          image.src = facilityUrls.get(blob);
          open.append(image);
          preview.append(open);
        } else if (attached) {
          preview.append(element("span", PHOTO_LOAD_ERROR_TEXT, "photo-load-message"));
        } else {
          const empty = element("button", "", "empty-photo");
          empty.type = "button";
          empty.dataset.facilityAction = "paste";
          empty.title = usePicker ? PHOTO_PICK_SLOT_TITLE : `${PHOTO_PASTE_SLOT_TITLE} · 사진 파일을 여기에 끌어 놓기`;
          empty.setAttribute("aria-label", `${label} ${usePicker ? PHOTO_PICK_SLOT_TITLE : PHOTO_PASTE_SLOT_TITLE}`);
          empty.append(element("span", busy ? "사진 넣는 중" : PHOTO_MISSING_TEXT));
          preview.append(empty);
        }
        const body = element("div", "", "day-card-body");
        const row = element("div", "", "upload-row");
        for (const [action, text] of Object.entries(PHOTO_FILE_LABELS)) {
          const button = element("button", "", "file-control");
          button.type = "button";
          button.dataset.facilityAction = action;
          button.setAttribute("aria-label", `${label} 사진 ${text}`);
          button.innerHTML = renderPhotoFileLabel(action);
          button.disabled = busy;
          row.append(button);
        }
        if (attached && admin) {
          const remove = element("button", "", "small-button danger-button");
          remove.type = "button";
          remove.dataset.facilityAction = "delete";
          remove.setAttribute("aria-label", `${label} 사진 삭제`);
          const icon = element("span", "×", "button-icon");
          icon.setAttribute("aria-hidden", "true");
          remove.append(icon, element("span", "삭제"));
          row.append(remove);
          if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(photo.capturedAt || "")) {
            body.append(element("div", `촬영 ${photo.capturedAt.slice(5, 10).replace("-", ".")} ${photo.capturedAt.slice(11, 16)}`,
              "uploaded-meta"));
          }
        }
        body.prepend(row);
        node.querySelector(".facility-preview")?.remove();
        node.querySelector(".day-card-body")?.remove();
        node.append(preview, body);
      }
      thumbnail.setAttribute("aria-label", `근경·전경 사진 (${states.join(", ")})`);
      for (const [blob, url] of facilityUrls) {
        if (used.has(blob)) continue;
        URL.revokeObjectURL(url);
        facilityUrls.delete(blob);
      }
    }

    // 사진을 칸에 배정: 고른 칸이 있고 한 장이면 그 칸(교체 포함), 아니면 근경→전경 순의 빈 칸에 두 장까지, 덮어쓰지 않음.
    function facilityAssignments(board, files, key = "") {
      if (key && files.length === 1) return [{ key, file: files[0] }];
      const order = WINTER_FACILITY_KEYS.filter(name => !hasPhotoAttachment(facilitySlot(board, name)));
      if (!order.length) {
        report("근경·전경 사진이 모두 있습니다. 바꿀 칸의 첨부를 눌러 주세요.", true);
        return [];
      }
      if (files.length > order.length) report(`빈 칸이 ${order.length}개라 ${order.length}장만 넣었습니다.`);
      return files.slice(0, order.length).map((file, index) => ({ key: order[index], file }));
    }

    async function attachFacilityPhotos(board, assignments) {
      if (!assignments.length) return;
      const tokens = assignments.map(({ key }) => facilityToken(board, key));
      if (tokens.some(token => state.busy.has(token)) || (!board && state.busy.has("photo:new-board"))) return;
      const previous = new Map(assignments.map(({ key }) => [key, facilitySlot(board, key)]));
      const selection = winterSelectionVersion;
      tokens.forEach(token => state.busy.add(token));
      if (!board) state.busy.add("photo:new-board");
      renderFacility();
      try {
        const made = await Promise.all(assignments.map(async ({ key, file }) => {
          const [blob, shot] = await Promise.all([imageFile(file, false), photoCaptureTime(file)]);
          return [key, { id: newId(), blob, takenAt: new Date().toISOString(), ...(shot ? { capturedAt: shot } : {}) }];
        }));
        if (selection !== winterSelectionVersion || current() !== board ||
            [...previous].some(([key, slot]) => facilitySlot(board, key) !== slot)) {
          throw new Error("대지 내용이 바뀌었습니다. 사진을 다시 선택해 주세요.");
        }
        if (!board) {
          // 대지가 없을 때 첫 사진이면 일차 첫 사진(attachFirstPhoto)처럼 새 대지를 만듭니다.
          if (await startBoard(freshSlots(), { facility: Object.fromEntries(made) })) report("");
          return;
        }
        board.facility = { ...(board.facility || {}), ...Object.fromEntries(made) };
        if (await updateBoard(board, { photos: true })) report("");
      } catch (error) {
        report(error.message, true);
      } finally {
        tokens.forEach(token => state.busy.delete(token));
        if (!board) state.busy.delete("photo:new-board");
        renderFacility();
      }
    }

    function placeFacilityFiles(files, key = "") {
      if (!files.every(isImageFile)) return report("사진 파일만 선택해 주세요.", true);
      const board = current();
      clearPhotoPasteSlot();
      void attachFacilityPhotos(board, facilityAssignments(board, files, key));
    }

    function deleteFacilityPhoto(board, key) {
      const previous = facilitySlot(board, key);
      if (!board || !state.daySlotAdmin || !canManageWinterDaySlots() || !hasPhotoAttachment(previous)) return;
      const facility = { ...board.facility };
      delete facility[key];
      void commitWinterPhotoDeletion(board, "facility-" + key, board.photos.slice(), "사진",
        `${WINTER_FACILITY_LABELS[key]} 사진을 삭제할까요?`, winterFacilitySlots({ facility }).length ? facility : null);
    }

    function facilityClick(event) {
      const button = event.target.closest("button[data-facility-action]");
      const key = button?.closest("[data-facility-slot]")?.dataset.facilitySlot;
      if (!button || !WINTER_FACILITY_KEYS.includes(key)) return;
      const board = current();
      // 일차의 빈 칸과 같음: PC는 누르면 붙여넣기 대기, 휴대폰은 사진 고르기.
      const action = button.dataset.facilityAction === "paste" && prefersPhotoPicker(event)
        ? "choose"
        : button.dataset.facilityAction;
      if (state.busy.has(facilityToken(board, key))) return;
      const wasArmed = state.pasteSlot?.button === button;
      clearPhotoPasteSlot();
      if (action === "paste") {
        if (wasArmed) return;
        const label = button.querySelector("span");
        state.pasteSlot = { board, facilityKey: key, button, label, text: label.textContent };
        button.classList.add("paste-armed");
        button.setAttribute("aria-pressed", "true");
        label.textContent = "Ctrl+V로 사진 붙여넣기";
        return;
      }
      if (action === "view") {
        const image = button.querySelector("img");
        if (image) openPhotoViewer(image.src, image.alt, "사진 크게 보기", button);
        return;
      }
      if (action === "delete") return deleteFacilityPhoto(board, key);
      if (action !== "take" && action !== "choose") return;
      const selection = winterSelectionVersion;
      const input = element("input");
      input.type = "file";
      input.accept = prefersPhotoPicker(event) ? "image/*" : "image/*,.heic,.heif";
      if (action === "take") input.setAttribute("capture", "environment");
      else input.multiple = true;
      input.hidden = true;
      document.body.append(input);
      input.addEventListener("change", () => {
        const files = Array.from(input.files || []);
        input.remove();
        if (!files.length) return;
        if (selection !== winterSelectionVersion || current() !== board) return report("대지가 바뀌었습니다. 사진을 다시 선택해 주세요.", true);
        placeFacilityFiles(files, key);
      }, { once: true });
      input.addEventListener("cancel", () => input.remove(), { once: true });
      input.click();
    }

    let facilityPointerKey = "";
    function facilityOpen() {
      return winterDayWorkspace.isExtraActive() && Boolean(byId("winterFacilityCard")?.getClientRects().length);
    }

    // 근경·전경 카드를 연 동안의 Ctrl+V: 눌러 둔 칸, 마우스가 있는(또는 초점이 든) 빈 칸, 없으면 근경→전경 순의 빈 칸.
    // 이어서 붙여도 먼저 넣은 사진을 덮어쓰지 않고(바꾸기는 첨부), 일차에는 넣지 않습니다.
    function pasteFacility(event) {
      if (!facilityOpen() || document.querySelector("dialog[open]") || isViewerOpen()) return false;
      if (event.target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return false;
      const files = Array.from(event.clipboardData?.files || []);
      if (!files.some(isImageFile)) return false;
      event.preventDefault();
      const focusedKey = document.activeElement?.closest?.("#winterFacilityCard [data-facility-slot]")?.dataset.facilitySlot;
      const board = current();
      const slot = state.pasteSlot;
      const armedKey = slot?.button.isConnected && slot.board === board ? slot.facilityKey : "";
      placeFacilityFiles(files, [armedKey, facilityPointerKey, focusedKey]
        .find(key => key && !hasPhotoAttachment(facilitySlot(board, key))) || "");
      return true;
    }

    function bindFacilityCard(card) {
      card.addEventListener("click", facilityClick);
      card.addEventListener("keydown", event => {
        if (event.key === "Escape") clearPhotoPasteSlot();
      });
      card.addEventListener("pointerover", event => {
        if (event.pointerType === "mouse") facilityPointerKey = event.target.closest?.("[data-facility-slot]")?.dataset.facilitySlot || "";
      });
      card.addEventListener("pointerleave", () => { facilityPointerKey = ""; });
      let highlighted = null;
      const highlight = node => {
        if (node === highlighted) return;
        highlighted?.removeAttribute("data-photo-drop");
        highlighted = node;
        node?.setAttribute("data-photo-drop", "");
      };
      card.addEventListener("dragover", event => {
        if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        highlight(event.target.closest?.("[data-facility-slot]") || null);
      });
      card.addEventListener("dragleave", event => {
        if (!highlighted?.contains(event.relatedTarget)) highlight(null);
      });
      card.addEventListener("drop", event => {
        highlight(null);
        const files = Array.from(event.dataTransfer?.files || []);
        if (!files.length) return;
        event.preventDefault();
        if (document.querySelector("dialog[open]") || isViewerOpen()) return;
        const key = event.target.closest?.("[data-facility-slot]")?.dataset.facilitySlot || "";
        const board = current();
        if (WINTER_FACILITY_KEYS.some(name => state.busy.has(facilityToken(board, name)))) return;
        placeFacilityFiles(files, key);
      });
      window.addEventListener("pagehide", () => highlight(null));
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
          ? { pourDate, firstHour: data.rows[0].time, lastHour: data.rows[data.rows.length - 1].time } : null;
      }
      return data.average !== null ? { pourDate, firstHour: null, lastHour: null } : null;
    }

    function lockedCapture(board) {
      const record = state.captures.get(board?.lock?.captureId);
      return record && accessible(record) ? restoreWinterStoredRecord("captures", record) : null;
    }

    function forecastPlan(board) {
      if (!isValidDateKey(board?.pourDate)) return null;
      return forecastPlanForDay(weather.addDate(board.pourDate, -1));
    }

    function forecastPlanForDay(day) {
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
      const options = {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: requestTimeoutSignal(25_000),
      };
      const response = await fetch(endpoint, { ...options, credentials: "omit" });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        const fallback = response.status === 401
          ? "기상 서버 연결 설정을 확인하세요."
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
      if (automaticForecastEvidence || !endpoint) return;
      const plan = forecastPlan(board);
      if (!plan || !board.part?.trim() || board.recoveredFrom || board.lock ||
          !weather.gridKey(board.site)) return;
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
      return weatherCaptureAreas.find(value => value.split(" ").pop() === "장군면") ||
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
      const shortNames = weatherCaptureAreas.map(area => area.split(" ").pop());
      const distinct = new Set(shortNames).size === weatherCaptureAreas.length;
      const label = distinct ? selectedArea.split(" ").pop() : selectedArea;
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
      if (location.protocol !== "file:") {
        const url = new URL(`./결과/기상증빙/${targetDate}/${areaKey}/${slot}.js`, location.href);
        return fetch(url, { credentials: "omit", redirect: "error", signal: requestTimeoutSignal(4500) })
          .then(response => readForecastResponse(response, 20 * 1024 * 1024 + 4096))
          .then(data => data ? parseForecastRecord(data, true) : null);
      }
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

    async function loadSharedForecastRecord(targetDate, areaKey, slot, threeHour = false) {
      const file = threeHour ? `${slot}-three-hour.json` : `${slot}.js`;
      const data = await readSharedForecastFile(targetDate, areaKey, file, threeHour ? 16 * 1024 : 20 * 1024 * 1024 + 4096);
      if (!data) return null;

      // 공유 보관본은 로컬 파일과 형식이 같아도 실행하지 않고 데이터만 읽습니다.
      return parseForecastRecord(data, !threeHour);
    }

    function parseForecastRecord(data, allowWrapper) {
      const prefix = "document.currentScript.hanjungWeatherEvidence = ";
      const decoder = new TextDecoder("utf-8", { fatal: true });
      const contents = (data.chunks.map(chunk => decoder.decode(chunk, { stream: true })).join("") + decoder.decode()).trim();
      const wrapped = contents.startsWith(prefix) && contents.endsWith(";");
      const record = JSON.parse(allowWrapper && wrapped ? contents.slice(prefix.length, -1) : contents);
      if (!record || typeof record !== "object") throw new Error("공유 기상증빙의 형식을 확인해 주세요.");
      return record;
    }

    async function readSharedForecastFile(targetDate, areaKey, file, byteLimit) {
      const base = new URL(forecastEvidenceArchiveUrl);
      if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) {
        throw new Error("공유 기상증빙 주소를 확인해 주세요.");
      }
      if (!base.pathname.endsWith("/")) base.pathname += "/";
      const response = await fetch(new URL(`${targetDate}/${areaKey}/${file}`, base), {
        credentials: "omit", redirect: "error", signal: requestTimeoutSignal(4500),
      });
      return readForecastResponse(response, byteLimit);
    }

    async function readForecastResponse(response, byteLimit) {
      if (response.status === 404) return null;
      if (!response.ok || !response.body) throw new Error("공유 기상증빙을 읽지 못했습니다.");

      const reader = response.body.getReader();
      const chunks = [];
      let byteLength = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          byteLength += value.byteLength;
          if (byteLength > byteLimit) throw new Error("기상증빙 파일 크기를 확인해 주세요.");
          chunks.push(value);
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
      return { chunks, byteLength };
    }

    const verifiedForecastRecords = new Map();
    let verifiedForecastRecordBytes = 0;
    // Allowed device clock lead over the capture time of an evidence screen.
    const FORECAST_CLOCK_SKEW_MS = 10 * 60_000;

    // Device copy of verified evidence records, in its own small database. A copy is used only for a row of the
    // freshly fetched inventory with the same size and SHA-256; any storage failure falls back to the network.
    const forecastDeviceCache = (() => {
      const name = "hanjung-forecast-evidence-cache";
      const limits = { records: 8, bytes: 12 * 1024 * 1024, days: 30 };
      let opening = null;
      const open = () => {
        opening ??= new Promise(resolve => {
          try {
            if (location.protocol === "file:" || !window.indexedDB) return resolve(null);
            const request = indexedDB.open(name, 1);
            request.onupgradeneeded = () => request.result.createObjectStore("records", { keyPath: "sha256" });
            request.onsuccess = () => {
              const db = request.result;
              db.onversionchange = () => { db.close(); opening = null; };
              resolve(db);
            };
            request.onerror = () => resolve(null);
            request.onblocked = () => resolve(null);
          } catch { resolve(null); }
        });
        return opening;
      };
      const run = (mode, work) => open().then(db => db && new Promise(resolve => {
        let value = null;
        try {
          const tx = db.transaction("records", mode);
          work(tx.objectStore("records"), result => { value = result; });
          tx.oncomplete = () => resolve(value);
          tx.onerror = tx.onabort = () => resolve(null);
        } catch { resolve(null); }
      })).catch(() => null);
      const remove = sha256 => run("readwrite", store => store.delete(sha256));
      const prune = () => run("readwrite", store => {
        const request = store.getAll();
        request.onsuccess = () => {
          const oldest = weather.addDate(weather.dateKey(), -limits.days);
          const kept = [];
          for (const entry of request.result) {
            if (!(entry?.size > 0) || !(entry.targetDate >= oldest)) store.delete(entry?.sha256);
            else kept.push(entry);
          }
          kept.sort((left, right) => right.usedAt - left.usedAt);
          let bytes = 0;
          kept.forEach((entry, index) => {
            bytes += entry.size;
            if (index >= limits.records || bytes > limits.bytes) store.delete(entry.sha256);
          });
        };
      });
      return {
        // Returns the verified JSON text, or null after removing a copy that does not match the inventory row.
        async read(meta) {
          const entry = await run("readonly", (store, done) => {
            const request = store.get(meta.sha256);
            request.onsuccess = () => done(request.result ?? null);
          });
          if (!entry) return null;
          const bytes = entry.bytes instanceof Uint8Array ? entry.bytes
            : entry.bytes instanceof ArrayBuffer ? new Uint8Array(entry.bytes) : null;
          let json = null;
          try {
            if (bytes && entry.size === meta.bytes && bytes.byteLength === meta.bytes &&
                await digestHex(bytes) === meta.sha256) json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
          } catch { json = null; }
          if (json === null) {
            void remove(meta.sha256);
            return null;
          }
          void run("readwrite", store => store.put({ ...entry, usedAt: Date.now() }));
          return json;
        },
        store(meta, bytes, targetDate) {
          if (bytes.byteLength !== meta.bytes || meta.bytes > limits.bytes) return;
          void run("readwrite", store => store.put({ sha256: meta.sha256, bytes, size: meta.bytes, targetDate, usedAt: Date.now() }))
            .then(prune);
        },
      };
    })();

    function forecastInventorySignature(rows) {
      return rows.map(row => `${row.slot}:${row.sha256}:${row.bytes}`).sort().join("\n");
    }

    // hooks.inventoryRows: rows of a listing fetched moments ago for this date and area (reused once, not refetched).
    function databaseForecastReader(targetDate, area, localRecords, hooks = null) {
      const areaCode = forecastArchiveAreaCodes.get(area);
      if (!areaCode || !evidenceDatabase?.supabaseUrl || !evidenceDatabase.supabaseAnonKey) return null;
      const url = new URL("/rest/v1/hanjung_weather_evidence", evidenceDatabase.supabaseUrl);
      if (url.protocol !== "https:" || url.username || url.password) return null;
      url.searchParams.set("target_date", "eq." + targetDate);
      url.searchParams.set("area_code", "eq." + areaCode);
      let inventory;
      async function rows(query, limit, timeoutMs = 6000) {
        const response = await fetch(query, { credentials: "omit", redirect: "error",
          headers: { apikey: evidenceDatabase.supabaseAnonKey }, signal: requestTimeoutSignal(timeoutMs) });
        if (!response.ok) throw new Error("공유 기상증빙 저장소에 연결하지 못했습니다.");
        const data = await readForecastResponse(response, limit);
        const records = parseForecastRecord(data, false);
        if (!Array.isArray(records)) throw new Error("공유 기상증빙 조회 응답을 확인해 주세요.");
        return records;
      }
      const listInventory = () => {
        if (!inventory) {
          const listing = new URL(url);
          listing.searchParams.set("select", "slot,sha256,bytes");
          inventory = Array.isArray(hooks?.inventoryRows) ? Promise.resolve(hooks.inventoryRows) : rows(listing, 4096);
          if (hooks?.onInventory) inventory.then(hooks.onInventory, () => {});
        }
        return inventory;
      };
      const read = async (_date, _areaKey, slot) => {
        const meta = (await listInventory()).find(row => row.slot === slot);
        if (!meta) return null;
        if (!/^[a-f0-9]{64}$/.test(meta.sha256) || !Number.isSafeInteger(meta.bytes) ||
            meta.bytes < 2 || meta.bytes > 20 * 1024 * 1024) throw new Error("공유 기상증빙 크기를 확인해 주세요.");
        // The freshly fetched inventory is authoritative, including removals and replacements.
        const cacheKey = JSON.stringify([url.href, slot, meta.sha256, meta.bytes]);
        const cached = verifiedForecastRecords.get(cacheKey);
        if (cached) {
          verifiedForecastRecords.delete(cacheKey);
          verifiedForecastRecords.set(cacheKey, cached);
          return cached.record;
        }
        const matchingBytes = async json => {
          if (json.length > meta.bytes) return null;
          const bytes = new TextEncoder().encode(json);
          return bytes.length === meta.bytes && await digestHex(bytes) === meta.sha256 ? bytes : null;
        };
        let json = localRecords?.has(slot) ? JSON.stringify(localRecords.get(slot)) : null;
        if (json == null || !await matchingBytes(json)) json = await forecastDeviceCache.read(meta);
        if (json == null) {
          const query = new URL(url);
          query.searchParams.set("slot", "eq." + slot);
          query.searchParams.set("sha256", "eq." + meta.sha256);
          query.searchParams.set("select", "record_json");
          // 원본 크기에 맞춰 기다립니다(6초 + 50KB당 1초). 20261214-1까지는 6초 고정이라 느린 망(약 1.6Mbps)에서
          // 2MB인 12-02·03 수동 증빙을 끝까지 받지 못해 증빙 쪽이 빠졌습니다(2026-12-14 측정).
          const records = await rows(query, meta.bytes * 2 + 256, 6000 + Math.ceil(meta.bytes / 51200) * 1000);
          json = records.length === 1 && records[0].record_json;
          if (typeof json !== "string") throw new Error("공유 기상증빙이 갱신되었습니다.");
          const verified = await matchingBytes(json);
          if (!verified) throw new Error("공유 기상증빙 원본 해시를 확인해 주세요.");
          forecastDeviceCache.store(meta, verified, targetDate);
        }
        const record = JSON.parse(json);
        if (!verifiedForecastRecords.has(cacheKey)) {
          verifiedForecastRecords.set(cacheKey, { record, bytes: meta.bytes });
          verifiedForecastRecordBytes += meta.bytes;
          while (verifiedForecastRecordBytes > 16 * 1024 * 1024 || verifiedForecastRecords.size > 24) {
            const oldestKey = verifiedForecastRecords.keys().next().value;
            verifiedForecastRecordBytes -= verifiedForecastRecords.get(oldestKey).bytes;
            verifiedForecastRecords.delete(oldestKey);
          }
        }
        return record;
      };
      read.inventory = listInventory;
      read.listed = () => Boolean(inventory);
      return read;
    }

    async function forecastPng(record, limit = 20 * 1024 * 1024, crop) {
      const pngHeader = "data:image/png;base64,";
      if (!/^[a-f0-9]{64}$/i.test(record?.imageSha256 || "") ||
          typeof record.image !== "string" || !record.image.startsWith(pngHeader) ||
          record.image.length > pngHeader.length + limit) {
        throw new Error("보관한 기상청 화면 파일의 형식을 확인할 수 없습니다.");
      }
      const bytes = decodeBase64Bytes(record.image.slice(pngHeader.length));
      const signature = [137, 80, 78, 71, 13, 10, 26, 10];
      const contentHash = record.imageSha256.toLowerCase();
      if (bytes.length < 33 || !signature.every((value, index) => bytes[index] === value) ||
          await digestHex(bytes) !== contentHash) {
        throw new Error("보관한 기상청 화면 파일의 원본을 확인할 수 없습니다.");
      }
      if (crop !== undefined) {
        const { x, y, width, height } = crop || {};
        const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1 ||
            x + width > header.getUint32(16) || y + height > header.getUint32(20)) {
          throw new Error("보관한 기상청 화면의 표시 범위를 확인할 수 없습니다.");
        }
      }
      const blob = new Blob([bytes], { type: "image/png" });
      await loadPhotoImage(blob);
      verifiedForecastPngHashes.set(blob, contentHash);
      return blob;
    }

    const forecastArchiveAreaCodes = new Map([
      ["세종특별자치시 장군면", "3611035000"],
      ["세종특별자치시 연서면", "3611036000"],
    ]);

    function forecastDigitalSourceUrl(areaCode) {
      return `https://www.weather.go.kr/w/wnuri-fct2021/main/digital-forecast.do?code=${areaCode}&hr1=Y&unit=m%2Fs`;
    }

    function independentForecastProvenance(record, area, sourceDate, timestamp) {
      const { sourceUrl, issuedAt, capturedAt, fullImageSha256 } = record?.provenance || {};
      const captureTime = Date.parse(capturedAt);
      const issueTime = Date.parse(issuedAt);
      const overview = "https://www.weather.go.kr/w/forecast/overall/short-term.do";
      if (!forecastArchiveAreaCodes.has(area) || sourceUrl !== overview ||
          !timestamp.test(capturedAt || "") || !timestamp.test(issuedAt || "") ||
          !Number.isFinite(captureTime) || !Number.isFinite(issueTime) || issueTime > captureTime || captureTime > Date.now() + FORECAST_CLOCK_SKEW_MS ||
          weather.dateKey(issuedAt) !== sourceDate || weather.dateKey(capturedAt) !== sourceDate ||
          (fullImageSha256 !== undefined && (!/^[0-9a-f]{64}$/i.test(fullImageSha256) ||
            fullImageSha256.toLowerCase() === String(record.imageSha256).toLowerCase()))) {
        throw new Error("시간별 예보 화면의 별도 원본 출처를 확인할 수 없습니다.");
      }
      return { area, sourceUrl, issuedAt, recordedAt: capturedAt, timeKind: "captured",
        fullImageSha256: fullImageSha256?.toLowerCase() };
    }

    // 회차는 타설 전날(KST) 화면의 발표시각으로 정합니다: am07은 05:00 이상 14:00 미만, pm13은 14:00 이상 다음 날 00:00 미만.
    // 수집은 같은 전날 안에서 발표시각 이후이면 됩니다.
    function forecastRoundAccepts(slot, sourceDate, issuedAt, capturedAt) {
      const day = weather.parseLocal(`${sourceDate}T00:00`);
      const issued = Date.parse(issuedAt);
      const captured = Date.parse(capturedAt);
      if ((slot !== "am07" && slot !== "pm13") || day === null || !Number.isFinite(issued) || !Number.isFinite(captured)) return false;
      const from = day + (slot === "pm13" ? 14 : 5) * 3_600_000;
      const until = day + (slot === "pm13" ? 24 : 14) * 3_600_000;
      return issued >= from && issued < until && issued <= captured && weather.dateKey(captured) === sourceDate;
    }

    // 이전 07:00·13:00 수집창으로 모은 기록용입니다(12월 2~5일 보관본과 기존 수집기의 행).
    // 수집 시각이 해당 회차 시각부터 1시간 안이어야 하며, checkIssue이면 발표시각이 05:00·11:00부터 3시간 안이어야 합니다.
    // 새 수집기만 쓰고 이 형식의 기록이 더 이상 쓰이지 않으면 제거합니다.
    function legacyCollectionWindowAccepts(slot, slotTime, sourceDate, capturedAt, issuedAt, checkIssue = false) {
      const start = weather.parseLocal(`${sourceDate}T${slotTime}`);
      const captured = Date.parse(capturedAt);
      if (start === null || !(captured >= start && captured < start + 3_600_000)) return false;
      if (!checkIssue) return true;
      const earliestIssue = weather.parseLocal(sourceDate + (slot === "pm13" ? "T11:00" : "T05:00"));
      const issued = Date.parse(issuedAt);
      return Number.isFinite(issued) && issued >= earliestIssue && issued - earliestIssue < 3 * 3_600_000;
    }

    async function loadSharedForecastThreeHour(area, areaKey, targetDate, slot, slotTime, primary, images) {
      const record = await loadSharedForecastRecord(targetDate, areaKey, slot, true);
      if (!record) return null;
      const { image, fullPage, issuedAt, capturedAt, sourceUrl } = record;
      const sourceDate = weather.addDate(targetDate, -1);
      const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
      const validFile = (item, name, limit) => /^[a-f0-9]{64}$/.test(item?.sha256 || "") &&
        item.file === `${slot}-three-hour-${name}-${item.sha256}.png` &&
        Number.isSafeInteger(item.bytes) && item.bytes >= 57 && item.bytes <= limit;
      if (record.schema !== 1 || record.kind !== "weather-nuri-three-hour" || record.area !== area ||
          record.slot !== slot || record.targetDate !== targetDate || record.startDate !== targetDate ||
          record.endDate !== weather.addDate(targetDate, 1) || record.intervalHours !== 3 ||
          record.startHour !== 3 || record.endHour !== 18 ||
          !(forecastRoundAccepts(slot, sourceDate, issuedAt, capturedAt) ||
            legacyCollectionWindowAccepts(slot, slotTime, sourceDate, capturedAt, issuedAt, true)) ||
          !validFile(image, "through-18", 7 * 1024 * 1024) ||
          !validFile(fullPage, "full", 16 * 1024 * 1024) || image.sha256 === primary.fullPage?.imageSha256 ||
          images.some(item => item.imageSha256 === image.sha256)) throw new Error("공유 3시간 예보의 범위와 원본을 확인할 수 없습니다.");
      const provenance = independentForecastProvenance({ imageSha256: image.sha256,
        provenance: { sourceUrl, issuedAt, capturedAt, fullImageSha256: fullPage.sha256 } }, area, sourceDate, timestamp);
      const data = await readSharedForecastFile(targetDate, areaKey, image.file, image.bytes);
      if (!data || data.byteLength !== image.bytes) throw new Error("공유 3시간 예보 원본의 크기가 일치하지 않습니다.");
      const bytes = new Uint8Array(data.byteLength);
      let offset = 0;
      for (const chunk of data.chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      const header = new DataView(bytes.buffer);
      const width = header.getUint32(16);
      const height = header.getUint32(20);
      if (![137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value) ||
          header.getUint32(8) !== 13 || header.getUint32(12) !== 0x49484452 ||
          width < 320 || height < 120 || width > 8192 || height > 8192 || width * height > 20_000_000 ||
          await digestHex(bytes) !== image.sha256) throw new Error("공유 3시간 예보 PNG 원본이 일치하지 않습니다.");
      const src = new Blob([bytes], { type: "image/png" });
      await loadPhotoImage(src);
      verifiedForecastPngHashes.set(src, image.sha256);
      return { src, label: "기상청 3시간 간격 예보 화면", section: "hourly48", rangeEnd: images[0].rangeEnd,
        imageSha256: image.sha256, crop: { x: 0, y: 0, width, height }, ...provenance };
    }

    async function forecastEvidenceImages(record, area, targetDate, slot, slotTime) {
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
      const inExtendedWindow = !manual && recordedAt >= windowStart + 30 * 60_000;
      const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
      // 새 회차 규칙의 기록은 7일·타설일 화면을 각각 담은 schema 3이어야 합니다.
      const newRound = !manual && record.schema === 3 && timestamp.test(record.issuedAt || "") &&
        forecastRoundAccepts(slot, previousDay, record.issuedAt, evidenceTime);
      if (!timestamp.test(evidenceTime || "") ||
          !Number.isFinite(recordedAt) || recordedAt > Date.now() + FORECAST_CLOCK_SKEW_MS ||
          (manual ? record.schema !== 3 || record.kind !== "manual-weather-nuri-screenshots" :
            !newRound && (windowStart === null || !legacyCollectionWindowAccepts(slot, slotTime, previousDay, evidenceTime) ||
              (inExtendedWindow && record.schema !== 3)))) {
        throw new Error("기상청 화면 증빙의 수집 또는 첨부 시각을 확인할 수 없습니다.");
      }
      if (!manual && !newRound && (inExtendedWindow || record.issuedAt !== undefined)) {
        const issuedAt = Date.parse(record.issuedAt);
        if (!timestamp.test(record.issuedAt) || issuedAt > recordedAt ||
            !legacyCollectionWindowAccepts(slot, slotTime, previousDay, evidenceTime, record.issuedAt, true)) {
          throw new Error("기상청 화면 증빙의 발표 시각을 확인할 수 없습니다.");
        }
      }
      const capturedAt = timestamp.test(record.capturedAt || "") && Date.parse(record.capturedAt) <= recordedAt &&
        weather.dateKey(record.capturedAt) === previousDay ? record.capturedAt : "";
      const issuedAt = timestamp.test(record.issuedAt || "") && capturedAt &&
        Date.parse(record.issuedAt) <= Date.parse(capturedAt) ? record.issuedAt : "";
      const provenance = { area, sourceUrl, issuedAt, recordedAt: capturedAt || evidenceTime,
        timeKind: manual && !capturedAt ? "attached" : "captured" };
      if (record.schema === 1) {
        return [{ src: await forecastPng(record),
          label: `기상청 날씨누리 · ${targetDate} 예보 · ${weather.labelTime(recordedAt)} KST 수집 · ${area}` }];
      }
      const rangeEnd = weather.addDate(targetDate, 6);
      const sections = record.sections;
      if (record.schema !== 3 || record.rangeEnd !== rangeEnd || !Array.isArray(sections) ||
          sections.length !== 2 || sections[0]?.kind !== "range" || sections[1]?.kind !== "day" ||
          String(sections[0].imageSha256).toLowerCase() === String(sections[1].imageSha256).toLowerCase()) {
        throw new Error("7일 예보와 타설일 24시간 예보의 화면 원본을 각각 확인해 주세요.");
      }
      const images = await Promise.all(sections.map(async entry => {
        const crop = entry.kind === "range" ? entry.displayCrop : null;
        return {
          src: await forecastPng(entry, 10 * 1024 * 1024, crop ?? undefined),
          label: entry.kind === "range" ? "기상청 7일 예보 화면" : "기상청 타설일 24시간 예보 화면",
          section: entry.kind, rangeEnd, imageSha256: entry.imageSha256.toLowerCase(),
          crop,
          hourlyDirectMissing: entry.kind === "day" && manual && record.hourlyDirectMissing === true,
          ...provenance,
        };
      }));
      if (images[1].hourlyDirectMissing) return images;
      const hourly48 = record.hourly48;
      if (hourly48?.startDate === targetDate && hourly48.endDate === weather.addDate(targetDate, 1) &&
          typeof hourly48.imageSha256 === "string" &&
          !images.some(image => image.imageSha256 === hourly48.imageSha256.toLowerCase()) &&
          String(record.fullPage?.imageSha256).toLowerCase() !== hourly48.imageSha256.toLowerCase()) {
        try {
          let hourlyProvenance = provenance;
          if (hourly48.provenance !== undefined) {
            // The 48-hour screen can be attached later while the daily originals keep their own receipt.
            if (!manual || !hourly48.provenance?.fullImageSha256) {
              throw new Error("48시간 예보 화면의 별도 원본 출처를 확인할 수 없습니다.");
            }
            hourlyProvenance = independentForecastProvenance(hourly48, area, previousDay, timestamp);
          }
          const src = await forecastPng(hourly48, 20 * 1024 * 1024, hourly48.displayCrop);
          images.push({ src, label: "기상청 48시간 연속 예보 화면", section: "hourly48",
            rangeEnd, imageSha256: hourly48.imageSha256.toLowerCase(), crop: hourly48.displayCrop, ...hourlyProvenance });
        } catch { /* Keep the official daily originals if the continuous image is invalid. */ }
      }
      const hourlyWindow = record.hourlyWindow;
      if (manual && !images.some(item => item.section === "hourly48") &&
          hourlyWindow?.startDate === targetDate && hourlyWindow.endDate === weather.addDate(targetDate, 1) &&
          [6, 9, 12, 15, 18].includes(hourlyWindow.startHour) && hourlyWindow.endHour === 18 &&
          hourlyWindow.provenance?.fullImageSha256) {
        try {
          const source = independentForecastProvenance(hourlyWindow, area, targetDate, timestamp);
          const src = await forecastPng(hourlyWindow, 20 * 1024 * 1024, hourlyWindow.displayCrop);
          images.push({ src, label: "기상청 3시간 간격 예보 화면", section: "hourly-window", rangeEnd,
            startHour: hourlyWindow.startHour, imageSha256: hourlyWindow.imageSha256.toLowerCase(),
            crop: hourlyWindow.displayCrop, ...source });
        } catch { /* Keep the earlier verified source if the partial chart cannot be verified. */ }
      }
      const extension = record.hourlyExtension;
      const nextDate = weather.addDate(targetDate, 1);
      const direct = record.hourlyDirectPrefix;
      const prefix = direct?.startDate === targetDate && direct.endDate === nextDate && direct.endHour === 15 ? direct :
        extension?.startDate === targetDate && extension.endDate === nextDate && extension.hour === 18 ? extension.prefix : null;
      if (manual && prefix && !images.some(item => item.section === "hourly48")) {
        try {
          const parentHash = prefix?.provenance?.fullImageSha256;
          const prefixHash = parentHash || prefix?.imageSha256;
          if ((!prefix?.displayCrop && !parentHash) || (record.fullPage?.imageSha256 &&
              String(prefixHash).toLowerCase() !== String(record.fullPage.imageSha256).toLowerCase())) {
            throw new Error("타설일 전체 화면 원본의 SHA-256을 확인할 수 없습니다.");
          }
          const source = prefix === direct && prefix.provenance === undefined && issuedAt && capturedAt ? provenance :
            independentForecastProvenance(prefix, area, previousDay, timestamp);
          const src = await forecastPng(prefix, 20 * 1024 * 1024, prefix.displayCrop);
          images.push({ src, label: "기상청 15시까지 예보 원본", section: "hourly-prefix", rangeEnd,
            imageSha256: prefix.imageSha256.toLowerCase(), crop: prefix.displayCrop, ...source });
        } catch { /* Keep the verified daily originals when the displayed source cannot be verified. */ }
      }
      return images;
    }

    function forecastAfterWindowMinimum(value, targetDate) {
      if (value?.date !== weather.addDate(targetDate, 2) || typeof value.temp !== "number" ||
          weather.temperature(value.temp) === null) return null;
      return { date: value.date, temp: value.temp };
    }

    // The two original 17:30 sheets predate storage of the following day's chart readings.
    // Bind the transcription to the verified original PNG, including its last visible 15:00 column.
    const historicalNextDayReadings = new Map([
      ["fa0551197a531c20292d7b33ca7741224c85fa4d68ab80f821f17ea94ba01b45", { area: "세종특별자치시 장군면", temps: [10, 10, 12, 15, 15] }],
      ["dd1fb003bdcc920266b274d88fa0bc6c0a8e5e375bab9126473bd6fbee8f357c", { area: "세종특별자치시 연서면", temps: [10, 10, 12, 14, 14] }],
    ]);

    // Digitized cells in the two later original charts attached to the 2 December collection receipt.
    const historicalContinuousReadings = new Map([
      ["e79d7a488cf8849babd59e340b0b7e79a6b8987035acb3a258a8c7cf4f18c5fd",
        { area: "세종특별자치시 장군면", original: "e4a2f87afb792d2c7a7699bc97e9488caee951ce28c7604ff61e75191ffc4eb0",
          days: [[11, 11, 13, 13, 15, 9, 6, 3], [2, -1, 3, 10, 13, 8, 5, 3]] }],
      ["1c3536d8ed15d9dfe5436270484cdbc5db7de356d4d3a1df1bd4de84ec6c20c1",
        { area: "세종특별자치시 연서면", original: "f482b64831b81e87145b416995e34234de2322dcbfbb3407a805340ce232683d",
          days: [[11, 10, 13, 12, 14, 9, 7, 4], [3, 0, 3, 10, 13, 8, 5, 3]] }],
    ]);

    function fieldAssessmentForImages(targetDate, images, forecast) {
      const chart = images.find(image => image.section === "hourly48") ||
        images.find(image => image.section === "hourly-prefix") || images.find(image => image.section === "hourly-window") || images[1];
      const readings = targetDate === "2026-12-03" && chart && historicalContinuousReadings.get(chart.imageSha256);
      if (readings && readings.area === chart.area && chart.fullImageSha256 === readings.original &&
          Date.parse(chart.issuedAt) === Date.parse("2026-12-02T05:50:00+09:00")) {
        return weather.fieldForecastAssessment(targetDate, {
          intervalHours: 3, sourceUrl: chart.sourceUrl, issuedAt: chart.issuedAt,
          days: readings.days.map((day, index) => ({ date: weather.addDate(targetDate, index),
            points: day.map((temp, i) => ({ hour: (i + 1) * 3, temp })) })),
        });
      }
      const sameIssue = chart?.issuedAt && Date.parse(chart.issuedAt) === Date.parse(forecast?.issuedAt);
      return weather.fieldForecastAssessment(targetDate, sameIssue && forecast.intervalHours === 3 ? forecast : null);
    }

    function evidenceTemperatures(record, images, targetDate) {
      const optional = record.temperatureForecast;
      const interval = optional?.intervalHours;
      const timestamps = images[0];
      if (![1, 3].includes(interval) || !timestamps?.issuedAt || !Array.isArray(optional.days) ||
          ![1, 2].includes(optional.days.length)) return null;
      const count = 24 / interval;
      if (!optional.days.every((day, index) => {
        if (day?.date !== weather.addDate(targetDate, index) || !Array.isArray(day.points)) return false;
        const partialNextDay = index === 1 && interval === 3 && day.partial === true &&
          /^[0-9a-f]{64}$/.test(day.sourceImageSha256 || "") && day.sourceImageSha256 === record.fullPage?.imageSha256 &&
          day.points.length > 0 && day.points.length < count;
        return (day.points.length === count || partialNextDay) && day.points.every((point, i) =>
          (partialNextDay ? Number.isInteger(point?.hour) && point.hour >= 3 && point.hour <= 24 && point.hour % 3 === 0 &&
            (!i || point.hour > day.points[i - 1].hour) : point?.hour === (i + 1) * interval) &&
          typeof point.temp === "number" && weather.temperature(point.temp) !== null);
      })) return null;
      const targetMidnightC = interval === 1 && typeof optional.targetMidnightC === "number"
        ? weather.temperature(optional.targetMidnightC) : null;
      const afterWindowDailyMinimum = forecastAfterWindowMinimum(optional.afterWindowDailyMinimum, targetDate);
      const areaCode = forecastArchiveAreaCodes.get(timestamps.area);
      const numericSource = interval === 1 && areaCode && optional.sourceUrl === forecastDigitalSourceUrl(areaCode) &&
        typeof optional.rawSha256 === "string" && /^[a-f0-9]{64}$/.test(optional.rawSha256);
      if ((optional.sourceUrl !== undefined || optional.rawSha256 !== undefined ||
          record.threeHourArchiveVersion === 1) && !numericSource) return null;
      let days = optional.days;
      const original = images.find(image => image.section === "hourly-prefix" && image.issuedAt === timestamps.issuedAt &&
        image.imageSha256 === record.fullPage?.imageSha256);
      const readings = original && historicalNextDayReadings.get(original.imageSha256);
      if (targetDate === "2026-12-02" && interval === 3 && days.length === 1 && readings?.area === timestamps.area &&
          Date.parse(timestamps.issuedAt) === Date.parse("2026-12-01T17:30:00+09:00")) {
        days = [...days, { date: weather.addDate(targetDate, 1), partial: true, sourceImageSha256: original.imageSha256,
          points: readings.temps.map((temp, i) => ({ hour: (i + 1) * 3, temp })) }];
      }
      return { intervalHours: interval, days, issuedAt: timestamps.issuedAt,
        ...(interval === 3 ? { sourceUrl: timestamps.sourceUrl } : {}),
        ...(targetMidnightC !== null ? { targetMidnightC } : {}),
        ...(afterWindowDailyMinimum ? { afterWindowDailyMinimum } : {}),
        ...(numericSource ? { sourceUrl: optional.sourceUrl, rawSha256: optional.rawSha256 } : {}),
        label: `날씨누리 ${weather.labelTime(timestamps.issuedAt)} · ${interval === 3 ? "3시간 원본 화면 판독" : "시간별 예보 원자료"}` };
    }

    function supplementalTemperatures(data) {
      if (!data) return null;
      return { intervalHours: 1, issuedAt: data.issuedAt, sourceUrl: data.sourceUrl, rawSha256: data.rawSha256,
        days: [{ date: data.targetDate, points: data.points }, ...(data.followingDay ? [data.followingDay] : [])],
        ...(data.targetMidnightC !== undefined ? { targetMidnightC: data.targetMidnightC } : {}),
        ...(data.afterWindowDailyMinimum ? { afterWindowDailyMinimum: data.afterWindowDailyMinimum } : {}),
        label: `기상청 보관 예보 ${weather.labelTime(data.issuedAt)} KST` };
    }

    function forecastDataForReview(record, area, targetDate, slot, slotTime) {
      const areaCode = forecastArchiveAreaCodes.get(area);
      const advance = slot === "advance";
      const supplemental = slot === "supplement" || advance;
      const previousDay = weather.addDate(targetDate, advance ? -2 : -1);
      const recordedAt = Date.parse(supplemental ? record?.sourceSavedAt : record?.capturedAt);
      const issuedAt = Date.parse(record?.issuedAt);
      const issueMorning = weather.parseLocal(previousDay + "T05:00");
      const issueAfternoon = weather.parseLocal(previousDay + "T11:00");
      const windowStart = weather.parseLocal(previousDay + "T" + slotTime);
      const archiveHours = advance ? ["05", "11"] : ["02", "05", "08", "11", "14", "17", "20", "23"];
      const matchingTime = supplemental
        ? weather.dateKey(recordedAt) === previousDay &&
          archiveHours.some(hour => weather.parseLocal(`${previousDay}T${hour}:00`) === issuedAt)
        : record?.slot === slot && recordedAt >= windowStart && recordedAt < windowStart + 30 * 60_000 &&
          issuedAt === (slot === "pm13" ? issueAfternoon : issueMorning);
      const validTemp = value => typeof value === "number" && weather.temperature(value) !== null;
      const validHours = points => Array.isArray(points) && points.length === 24 &&
        points.every((point, index) => point?.hour === index + 1 && validTemp(point.temp));
      const kind = advance ? "weather-nuri-advance" : supplemental ? "weather-nuri-supplement" : "weather-nuri-data";
      if (record?.schema !== 2 || record.kind !== kind ||
          record.area !== area || record.targetDate !== targetDate || !areaCode || record.areaCode !== areaCode ||
          record.sourceUrl !== forecastDigitalSourceUrl(areaCode) ||
          !/^[a-f0-9]{64}$/.test(record.rawSha256 || "") ||
          !Number.isFinite(recordedAt) || !Number.isFinite(issuedAt) || issuedAt > recordedAt ||
          recordedAt > Date.now() || !matchingTime ||
          !validTemp(record.minTemp) || !validTemp(record.maxTemp) || record.minTemp > record.maxTemp ||
          !validHours(record.points)) {
        throw new Error("기상청 예보 데이터의 지역·날짜·시각과 시간별 자료를 확인해 주세요.");
      }
      const copyHours = points => points.map(({ hour, temp }) => ({ hour, temp }));
      const following = record.followingDay;
      const followingDay = following?.date === weather.addDate(targetDate, 1) && validHours(following.points)
        ? { date: following.date, points: copyHours(following.points) } : null;
      const afterWindowDailyMinimum = forecastAfterWindowMinimum(record.afterWindowDailyMinimum, targetDate);
      return {
        area, targetDate, issuedAt: new Date(issuedAt).toISOString(),
        sourceUrl: record.sourceUrl, rawSha256: record.rawSha256,
        minTemp: record.minTemp, maxTemp: record.maxTemp,
        points: copyHours(record.points), ...(followingDay ? { followingDay } : {}),
        ...(validTemp(record.targetMidnightC) ? { targetMidnightC: record.targetMidnightC } : {}),
        ...(afterWindowDailyMinimum ? { afterWindowDailyMinimum } : {}),
      };
    }

    function forecastAreaArchiveKey(area) {
      return btoa(String.fromCharCode(...new TextEncoder().encode(area)))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    async function standaloneForecastChart(record, area, targetDate, slot, slotTime) {
      const chart = standaloneForecastMeta(record, area, targetDate, slot, slotTime);
      return { src: await forecastPng(record, 10 * 1024 * 1024), ...chart };
    }

    // Every check of a three-hour screen record except the PNG itself. The temperature tally uses it on records read
    // without their image (hanjung_weather_evidence_numbers), so its verdict is the one the evidence page prints.
    function standaloneForecastMeta(record, area, targetDate, slot, slotTime) {
      const sourceUrl = officialLink(record?.sourceUrl, "");
      const code = /^https:\/\/(?:www\.)?weather\.go\.kr\/w\/forecast\/overall\/short-term\.do#dong\/(\d{10})\//.exec(sourceUrl)?.[1];
      if (record?.schema !== 1 || record.kind !== "weather-nuri-three-hour-screen" ||
          record.area !== area || record.targetDate !== targetDate || record.slot !== slot ||
          record.throughHour !== 18 || !code || code !== forecastArchiveAreaCodes.get(area)) {
        throw new Error("기상청 3시간 예보의 지역·날짜·출처를 확인할 수 없습니다.");
      }
      const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
      const previousDay = weather.addDate(targetDate, -1);
      const preview = slot === "preview";
      const windowStart = weather.parseLocal(previousDay + "T" + (preview ? "00:00" : slotTime));
      const captured = Date.parse(record.capturedAt);
      const issued = Date.parse(record.issuedAt);
      if (!timestamp.test(record.issuedAt || "") || !timestamp.test(record.capturedAt || "") ||
          !Number.isFinite(issued) || !Number.isFinite(captured) || windowStart === null ||
          (preview ? captured < windowStart || captured >= windowStart + 24 * 3_600_000 :
            !(forecastRoundAccepts(slot, previousDay, record.issuedAt, record.capturedAt) ||
              legacyCollectionWindowAccepts(slot, slotTime, previousDay, record.capturedAt))) ||
          captured > Date.now() + FORECAST_CLOCK_SKEW_MS ||
          issued > captured || weather.dateKey(issued) !== previousDay) {
        throw new Error("기상청 3시간 예보의 발표·수집 시각을 확인할 수 없습니다.");
      }
      if (!/^[a-f0-9]{64}$/i.test(record.imageSha256 || "")) {
        throw new Error("보관한 기상청 화면 파일의 형식을 확인할 수 없습니다.");
      }
      return { section: "three-hour", area, sourceUrl, issuedAt: record.issuedAt,
        recordedAt: record.capturedAt, timeKind: "captured", imageSha256: record.imageSha256.toLowerCase(),
        label: `기상청 3시간 예보${preview ? " · 추가 확인" : ""} · ${targetDate} ~ ${weather.addDate(targetDate, 1)} 18시` };
    }

    function standaloneForecastAssessment(record, chart, targetDate) {
      const data = record.temperatureForecast;
      if (data?.intervalHours !== 3 || !/^[a-f0-9]{64}$/.test(data.rawSha256 || "") ||
          data.sourceImageSha256 !== chart.imageSha256 || !Array.isArray(data.days) || data.days.length !== 2) return null;
      let source;
      try { source = new URL(data.sourceUrl); } catch { return null; }
      if (source.origin !== "https://www.weather.go.kr" || source.pathname !== "/w/wnuri-fct2021/main/digital-forecast.do" ||
          source.username || source.password || source.hash || source.searchParams.getAll("code").join() !== forecastArchiveAreaCodes.get(chart.area) ||
          source.searchParams.getAll("hr1").join() !== "N") return null;
      if (!Array.isArray(data.days[1]?.points) || data.days[1].points.some(point => point?.hour > 18)) return null;
      return weather.fieldForecastAssessment(targetDate, { ...data, sourceUrl: source.href, issuedAt: chart.issuedAt });
    }

    async function readLocalForecastSupplement(area, targetDate, areaKey = forecastAreaArchiveKey(area), read = loadLocalForecastRecord) {
      let partial = null;
      let invalid = false;
      for (const slot of ["supplement", "supplement-hourly"]) {
        const record = await read(targetDate, areaKey, slot);
        if (record === null) continue;
        try {
          const data = forecastDataForReview(record, area, targetDate, "supplement");
          if (data.followingDay && data.targetMidnightC !== undefined) return { data, invalid };
          if (slot === "supplement") partial = data;
          else invalid = true;
        } catch { invalid = true; }
      }
      return { data: partial, invalid };
    }

    function completeHourlyForecast(forecast) {
      return forecast?.intervalHours === 1 && forecast.days.length === 2 && forecast.targetMidnightC !== undefined;
    }

    // hooks.onInventory receives the database inventory rows as soon as they arrive; hooks.reader is set to the
    // database reader so the caller can sign the result with the inventory it was built from.
    // 회차를 고르는 숫자(서버의 그림 뺀 사본, hanjung_weather_evidence_numbers)를 날짜별로 한 번 읽습니다(두 지역 함께).
    // 읽지 못하면 null이고, 그때는 예전처럼 두 회차 원본을 다 받습니다.
    const evidenceNumbersByDate = new Map();
    function evidenceNumbersForDate(targetDate) {
      const cached = evidenceNumbersByDate.get(targetDate);
      if (cached && Date.now() - cached.at < 60_000) return cached.request;
      const request = (async () => {
        if (!evidenceDatabase?.supabaseUrl || !evidenceDatabase.supabaseAnonKey) return null;
        const url = new URL("/rest/v1/rpc/hanjung_weather_evidence_numbers", evidenceDatabase.supabaseUrl);
        if (url.protocol !== "https:" || url.username || url.password) return null;
        const response = await fetch(url, { method: "POST", credentials: "omit", redirect: "error",
          headers: { apikey: evidenceDatabase.supabaseAnonKey, "Content-Type": "application/json" },
          body: JSON.stringify({ p_from: targetDate, p_to: targetDate }), signal: requestTimeoutSignal(8000) });
        if (!response.ok) return null;
        const data = await readForecastResponse(response, 2 * 1024 * 1024);
        const rows = data && parseForecastRecord(data, false);
        return Array.isArray(rows) ? rows : null;
      })().catch(() => null);
      evidenceNumbersByDate.set(targetDate, { at: Date.now(), request });
      if (evidenceNumbersByDate.size > 16) evidenceNumbersByDate.delete(evidenceNumbersByDate.keys().next().value);
      return request;
    }

    // 두 정규 회차(오후·오전) 3시간 화면 행의 숫자로, 예전과 같은 선택(selectFieldForecast)을 미리 해 고를 회차를 정합니다.
    // 숫자 사본은 원본 행과 SHA-256이 같을 때만 쓰고, 하나라도 없거나 맞지 않으면 null입니다.
    async function plannedThreeHourRound(read, area, targetDate) {
      const [inventory, numbers] = await Promise.all([read.inventory(), evidenceNumbersForDate(targetDate)]);
      if (!numbers) return null;
      const code = forecastArchiveAreaCodes.get(area);
      const stubs = new Map();
      for (const [slot, slotTime] of [["pm13", "13:00"], ["am07", "07:00"]]) {
        const name = slot + "-three-hour";
        const listed = inventory.find(row => row.slot === name);
        const row = numbers.find(value => value?.target_date === targetDate && value.area_code === code && value.slot === name);
        if (!listed || !row?.record || typeof row.record !== "object" || row.sha256 !== listed.sha256) return null;
        const chart = standaloneForecastMeta(row.record, area, targetDate, slot, slotTime);
        stubs.set(slot, { images: [chart], numbersOnly: true,
          chartAssessment: standaloneForecastAssessment(row.record, chart, targetDate) || weather.fieldForecastAssessment(targetDate, null) });
      }
      const chosen = weather.selectFieldForecast([...stubs.values()]);
      const keep = [...stubs].find(([, stub]) => stub.images[0] === chosen.images[0])?.[0];
      return keep ? { keep, stubs } : null;
    }

    async function loadForecastEvidence(area, targetDate, localOnly = false, readLocal = loadLocalForecastRecord, hooks = null) {
      const areaKey = forecastAreaArchiveKey(area);
      const localRecords = !localOnly && evidenceDatabase && localForecastEvidence ? new Map() : null;
      const databaseRead = !localOnly && evidenceDatabase && databaseForecastReader(targetDate, area, localRecords, hooks);
      if (hooks && databaseRead) hooks.reader = databaseRead;
      let localFallback = null;
      if (databaseRead && localRecords) {
        localFallback = await loadForecastEvidence(area, targetDate, true, async (date, key, slot) => {
          const record = await readLocal(date, key, slot);
          if (record != null) localRecords.set(slot, record);
          return record;
        });
        if (hasOriginalForecastPair(localFallback)) return localFallback;
      }
      const readers = [];
      if (!localOnly && forecastEvidenceArchiveUrl) readers.push(loadSharedForecastRecord);
      if (databaseRead) readers.push(databaseRead);
      const extraRead = databaseRead || (localForecastEvidence && readLocal);
      if (localForecastEvidence && !databaseRead) readers.push(readLocal);
      if (!readers.length) return { images: [], error: "공개 기상증빙 보관소가 아직 연결되지 않았습니다." };
      let unavailable = false;
      // A round (or other record) that could not be read still lets the other round print as before, but the result
      // keeps the failure (2026-12-11): it is not cached, the area stays the board's own, and the line under the
      // preview says so. Until 20261211-2 such a result looked complete and was kept for later outputs.
      const marked = result => unavailable && !result.state ? { ...result, state: "unavailable" } : result;
      let invalid = false;
      let singleImage = null;
      let dailyFallback = null;
      let manualFallback = null;
      const scheduled = new Map();
      let reviewData = null;
      const sharedThreeHour = [];
      const forecastSlots = [["pm13", "13:00"], ["am07", "07:00"]];
      const readSupplement = async () => {
        if (!extraRead || (reviewData?.followingDay && reviewData.targetMidnightC !== undefined)) return reviewData;
        const local = await readLocalForecastSupplement(area, targetDate, areaKey, extraRead)
          .catch(() => { unavailable = true; return { data: null }; });
        if (local.invalid) invalid = true;
        const { data } = local;
        if (data && (!reviewData || (data.followingDay && (!reviewData.followingDay || data.targetMidnightC !== undefined)))) {
          reviewData = data;
        }
        if (!reviewData) {
          const advance = await extraRead(targetDate, areaKey, "advance").catch(() => { unavailable = true; return null; });
          if (advance !== null) {
            try { reviewData = forecastDataForReview(advance, area, targetDate, "advance"); }
            catch { invalid = true; }
          }
        }
        return reviewData;
      };
      const temperatureSources = async (record, images) => {
        const fromScreen = evidenceTemperatures(record, images, targetDate);
        const completeScreenHours = fromScreen?.intervalHours === 1 && fromScreen.days.length === 2;
        if (completeHourlyForecast(fromScreen)) {
          return { temperatureForecast: fromScreen, windowForecast: fromScreen };
        }
        const supplement = supplementalTemperatures(await readSupplement());
        return { temperatureForecast: fromScreen || supplement,
          windowForecast: completeScreenHours && !completeHourlyForecast(supplement) ? fromScreen : supplement || fromScreen };
      };
      for (const [slot, slotTime] of forecastSlots) {
        for (const read of readers) {
          let record;
          try { record = await read(targetDate, areaKey, slot); }
          catch { unavailable = true; continue; }
          if (record === null) continue;
          try {
            if (record?.schema === 2) {
              reviewData ??= forecastDataForReview(record, area, targetDate, slot, slotTime);
              continue;
            }
            const images = await forecastEvidenceImages(record, area, targetDate, slot, slotTime);
            if (images.length === 1) {
              singleImage ??= images;
              continue;
            }
            const preferred = slot === "pm13" && read !== databaseRead &&
              (!forecastEvidenceArchiveUrl || read === loadSharedForecastRecord);
            if (images.some(image => image.section === "hourly48")) {
              if (!scheduled.has(slot)) {
                const sources = await temperatureSources(record, images);
                scheduled.set(slot, { images, ...sources, preferred,
                  chartAssessment: fieldAssessmentForImages(targetDate, images, sources.temperatureForecast) });
              }
              break;
            }
            if (read === loadSharedForecastRecord && record.threeHourArchiveVersion === 1) {
              sharedThreeHour.push({ record, images, preferred, slot, slotTime });
            }
            dailyFallback ??= { record, images, preferred };
          } catch {
            invalid = true;
          }
        }
      }
      try {
        const attached = extraRead && !scheduled.size ? await extraRead(targetDate, areaKey, "manual") : null;
        if (attached !== null) {
          const images = await forecastEvidenceImages(attached, area, targetDate, "manual");
          if (!scheduled.size && images.some(image => image.section === "hourly48")) {
            return marked({ images, ...await temperatureSources(attached, images) });
          }
          if (!dailyFallback || images.some(image => image.section === "hourly-prefix")) manualFallback = { record: attached, images };
        }
      } catch {
        invalid = true;
      }
      // A failed full collection can still leave a verified chart for the other slot.
      if (sharedThreeHour.length === 1) {
        const source = sharedThreeHour[0];
        const [slot, slotTime] = forecastSlots.find(([key]) => key !== source.slot);
        sharedThreeHour.push({ ...source, alternateFor: source.slot, preferred: false, slot, slotTime });
      }
      for (const { record, images, preferred, slot, slotTime, alternateFor } of sharedThreeHour) {
        if (alternateFor && scheduled.has(alternateFor)) continue;
        try {
          const chart = await loadSharedForecastThreeHour(area, areaKey, targetDate, slot, slotTime, record, images);
          if (chart && !scheduled.has(slot)) {
            const combined = [...images, chart];
            const sources = await temperatureSources(record, images);
            scheduled.set(slot, { images: combined, ...sources, preferred,
              chartAssessment: fieldAssessmentForImages(targetDate, combined, sources.temperatureForecast) });
          }
        } catch { /* Keep the verified primary images when the shared chart is incomplete or invalid. */ }
      }
      // 두 정규 회차가 모두 3시간 화면 행이면 서버의 숫자 사본(그림 없음)으로 회차를 먼저 고르고, 고른 회차의 원본만
      // 받습니다(2026-12-14). 고르지 않은 회차는 숫자만 든 후보로 마지막 선택에 넣습니다. 받은 원본의 판정이 숫자와
      // 다르거나 받지 못하면 예전처럼 다른 회차 원본도 받습니다. 20261214-1까지는 두 회차 원본(합 약 1MB)을 다 받았습니다.
      const plan = databaseRead && !scheduled.size && !dailyFallback && !manualFallback && !sharedThreeHour.length
        ? await plannedThreeHourRound(databaseRead, area, targetDate).catch(() => null) : null;
      let planConfirmed = false;
      const roundOrder = plan ? [forecastSlots.find(([key]) => key === plan.keep), forecastSlots.find(([key]) => key !== plan.keep)]
        : forecastSlots;
      // Prefer scheduled originals. The previous-day preview retains its own capture time.
      for (const [slot, slotTime] of [...roundOrder, ["preview", null]]) {
        if (plan && slot !== "preview" && slot !== plan.keep && planConfirmed) {
          scheduled.set(slot, plan.stubs.get(slot));
          continue;
        }
        if (slot === "preview") {
          if (scheduled.size) {
            const ordered = forecastSlots.map(([key]) => scheduled.get(key)).filter(Boolean);
            const chosen = weather.selectFieldForecast(ordered);
            if (!chosen.numbersOnly) return marked(chosen);
            // 숫자 후보가 뽑히는 일은 없어야 하지만, 그때는 그 회차 원본을 받아 다시 고릅니다.
            const [skipSlot, skipTime] = forecastSlots.find(([key]) => scheduled.get(key)?.numbersOnly);
            scheduled.delete(skipSlot);
            const full = await readThreeHourCandidate(skipSlot, skipTime);
            if (full) scheduled.set(skipSlot, full);
            return marked(weather.selectFieldForecast(forecastSlots.map(([key]) => scheduled.get(key)).filter(Boolean)));
          }
          if (manualFallback) {
            const { record, images } = manualFallback;
            return marked({ images, ...await temperatureSources(record, images) });
          }
          if (dailyFallback) {
            const { record, images, preferred } = dailyFallback;
            const nativeHourly = record.threeHourArchiveVersion === 1 || record.hourlyCoverage?.intervalMinutes === 60;
            return marked({ images: nativeHourly ? [images[0], { ...images[1], hourlyDirectMissing: true }] : images,
              ...await temperatureSources(record, images), preferred });
          }
        }
        if (scheduled.get(slot)?.chartAssessment?.status && scheduled.get(slot).chartAssessment.status !== "insufficient") continue;
        const candidate = await readThreeHourCandidate(slot, slotTime);
        if (!candidate) continue;
        if (slot === "preview") return marked(candidate);
        scheduled.set(slot, candidate);
        if (plan && slot === plan.keep) {
          const expected = plan.stubs.get(slot);
          planConfirmed = candidate.images[0].issuedAt === expected.images[0].issuedAt &&
            JSON.stringify(candidate.chartAssessment) === JSON.stringify(expected.chartAssessment);
        }
      }
      async function readThreeHourCandidate(slot, slotTime) {
        for (const read of readers) {
          // This archive has separate manifest/PNG files, already verified above.
          if (read === loadSharedForecastRecord && (scheduled.size || dailyFallback || manualFallback || sharedThreeHour.length)) continue;
          let record;
          try { record = await read(targetDate, areaKey, slot + "-three-hour"); }
          catch { unavailable = true; continue; }
          if (record == null) continue;
          try {
            const chart = await standaloneForecastChart(record, area, targetDate, slot, slotTime);
            const images = [chart];
            const weekly = record.weekly;
            if (weekly?.startDate === targetDate && weekly.endDate === weather.addDate(targetDate, 6) &&
                weekly.displayCrop && weekly.imageSha256 !== chart.imageSha256) {
              try {
                const src = await forecastPng(weekly, 20 * 1024 * 1024, weekly.displayCrop);
                images.push({ ...chart, src, section: "weekly", crop: weekly.displayCrop, imageSha256: weekly.imageSha256,
                  rangeEnd: weekly.endDate, label: `7일 예보 · ${targetDate} ~ ${weekly.endDate}` });
              } catch { /* Keep the verified hourly chart if the weekly screen cannot be verified. */ }
            }
            return { images, chartAssessment: standaloneForecastAssessment(record, chart, targetDate) ||
              weather.fieldForecastAssessment(targetDate, null) };
          } catch { invalid = true; }
        }
        return null;
      }
      await readSupplement();
      if (reviewData) return { images: [], reviewData,
        error: "7일·타설일 기상청 화면 원본 2장을 확인해 주세요." };
      if (singleImage) return { images: singleImage, error: "7일 예보와 타설일 24시간 예보 화면이 모두 필요합니다." };
      if (localFallback?.images.length || localFallback?.reviewData) return localFallback;
      return { images: [], state: invalid ? "invalid" : unavailable ? "unavailable" : "missing",
        error: invalid ? "보관한 기상청 화면과 예보 데이터의 지역·날짜·시각 및 원본을 확인해 주세요."
        : unavailable ? "공유 기상청 화면을 읽지 못했습니다. 보관소 연결과 이미지 파일을 확인해 주세요."
        : "선택한 지역과 타설일에 보관된 기상청 화면이 없습니다." };
    }

    function hasOriginalForecastPair(forecast) {
      const { images, error } = forecast;
      return !error && images[0]?.section === "range" && images[1]?.section === "day";
    }

    // Resolved database results signed with their inventory: {result, signature, checkedAt, check}.
    const forecastResultCache = new Map();
    const FORECAST_RESULT_FRESH_MS = 60_000;

    function forecastWithLegacyFallback(board, forecast) {
      if (hasOriginalForecastPair(forecast) || forecast.images[0]?.section === "three-hour" || forecast.reviewData) return forecast;
      try {
        const images = forecastImagesForOutput(board);
        if (images.length > forecast.images.length) return { ...forecast, images };
      } catch (error) {
        return { ...forecast, error: forecast.error || error.message };
      }
      return forecast;
    }

    function forecastAssessmentForOutput(board, forecast) {
      return forecast.chartAssessment || (hasOriginalForecastPair(forecast)
        ? fieldAssessmentForImages(board.pourDate, forecast.images, forecast.temperatureForecast) : null);
    }

    // The verdict the evidence page would print: "applies" (적용), "review" (제외), or "" without a page or verdict.
    function forecastVerdict(board, forecast) {
      if (!hasOriginalForecastPair(forecast) && forecast.images[0]?.section !== "three-hour") return "";
      return forecastAssessmentForOutput(board, forecast)?.status || "";
    }

    // revalidate: always compare the database inventory before reusing a resolved result (PDF/print).
    // onInventory: called with the inventory rows of a new database lookup, before any record body arrives.
    // The board's own area is read first. When its evidence would print 적용 or no verdict, the other collected areas
    // are read in order and the first whose evidence prints 제외 is used; the page names that area (사용자 결정
    // 2026-12-09 '자동 선택'). A failed or unverified read of the own area is returned as it is, so the choice never
    // depends on the connection.
    function forecastForOutput(board, options = {}) {
      const { pourDate } = board;
      if (!automaticForecastEvidence || (forecastEvidenceFrom && pourDate < forecastEvidenceFrom)) {
        return forecastWithLegacyFallback(board, { images: [] });
      }
      if (pourDate > weather.addDate(weather.dateKey(), 1)) {
        return forecastWithLegacyFallback(board, { images: [], error: "타설 전날부터 기상청 예보 증빙을 출력할 수 있습니다." });
      }
      const area = localWeatherCaptureArea(board);
      if (!area) {
        const stored = normalizeWeatherCaptureArea(board.forecastArea);
        const error = stored ? "저장된 예보 지역이 수집 대상에 없습니다. 예보 지역을 다시 선택해 주세요."
          : weatherCaptureAreas.length > 1 ? "예보 지역을 선택해 주세요."
            : "현장 설정의 지역을 기상청 증빙 수집 지역과 동일하게 입력해 주세요.";
        return forecastWithLegacyFallback(board, { images: [], error });
      }
      const own = forecastForArea(board, area, options);
      const others = weatherCaptureAreas.filter(value => value !== area);
      if (!others.length) return own;
      return own.then(async forecast => {
        if (forecast.state === "unavailable" || forecast.state === "invalid" ||
            forecastVerdict(board, forecast) === "review") return forecast;
        for (const other of others) {
          const candidate = await forecastForArea(board, other, options).catch(() => null);
          if (candidate && forecastVerdict(board, candidate) === "review") return candidate;
        }
        return forecast;
      });
    }

    function forecastForArea(board, area, options) {
      const { refreshSupplement = false, revalidate = false, onInventory = null } = options;
      const withLegacyFallback = forecast => forecastWithLegacyFallback(board, forecast);
      const { pourDate } = board;
      // 전날에는 진행 중인 조회만 공유합니다. 다음 출력에서 새 보관본을 다시 확인합니다.
      const isAdvanceLookup = pourDate > weather.dateKey();
      const key = JSON.stringify([area, pourDate, isAdvanceLookup]);
      const settled = forecastResultCache.get(key);
      if (settled && !(refreshSupplement && localForecastEvidence && !completeHourlyForecast(settled.result.windowForecast))) {
        if (!revalidate && Date.now() - settled.checkedAt < FORECAST_RESULT_FRESH_MS) {
          return Promise.resolve(withLegacyFallback(settled.result));
        }
        // Only the inventory is fetched; an unchanged signature keeps the same verified result object.
        settled.check ??= databaseForecastReader(pourDate, area, null).inventory().then(rows => {
          if (forecastResultCache.get(key) !== settled) return null;
          if (forecastInventorySignature(rows) === settled.signature) {
            settled.checkedAt = Date.now();
            return { result: settled.result };
          }
          forecastResultCache.delete(key);
          return { rows };
        }, () => {
          if (forecastResultCache.get(key) === settled) forecastResultCache.delete(key);
          return null;
        }).finally(() => { settled.check = null; });
        return settled.check.then(checked => checked?.result ? withLegacyFallback(checked.result)
          : forecastForArea(board, area, { ...options, inventoryRows: checked?.rows }));
      }
      let entry = forecastEvidenceCache.get(key);
      const created = !entry;
      if (!entry) {
        entry = { request: null, supplementRefresh: null, listeners: new Set() };
        const hooks = { reader: null, inventoryRows: options.inventoryRows,
          onInventory: rows => entry.listeners.forEach(listener => listener(rows)) };
        entry.request = loadForecastEvidence(area, pourDate, false, undefined, hooks).then(async result => {
          const reader = hooks.reader;
          entry.listeners.clear();
          // A failed inventory read is a connection failure, not invalid evidence.
          if (reader?.listed() && !result.images.length && await reader.inventory().then(() => false, () => true)) {
            result = { ...result, state: "unavailable" };
          }
          // A result with a failed read is not kept: the next output reads again (2026-12-11).
          if (reader?.listed() && result.state !== "unavailable" && (result.images.length || result.state === "missing")) {
            const signature = await reader.inventory().then(forecastInventorySignature, () => null);
            if (signature !== null && forecastEvidenceCache.get(key) === entry) {
              forecastEvidenceCache.delete(key);
              result.inventorySignature = signature;
              forecastResultCache.delete(key);
              forecastResultCache.set(key, { result, signature, checkedAt: Date.now(), check: null });
              if (forecastResultCache.size > 24) forecastResultCache.delete(forecastResultCache.keys().next().value);
              return result;
            }
          }
          // Only keep the preferred afternoon record after resolving a request.
          if ((isAdvanceLookup || result.state === "unavailable" || !result.preferred ||
              !result.images.some(image => image.section === "hourly48")) &&
              forecastEvidenceCache.get(key) === entry) forecastEvidenceCache.delete(key);
          return result;
        }, error => {
          entry.listeners.clear();
          if (forecastEvidenceCache.get(key) === entry) forecastEvidenceCache.delete(key);
          throw error;
        });
        forecastEvidenceCache.set(key, entry);
        if (forecastEvidenceCache.size > 24) forecastEvidenceCache.delete(forecastEvidenceCache.keys().next().value);
      }
      if (onInventory) entry.listeners?.add(onInventory);
      if (!created && refreshSupplement && !isAdvanceLookup && localForecastEvidence) {
        entry.supplementRefresh ??= entry.request.then(async forecast => {
          if (forecastEvidenceCache.get(key) !== entry || completeHourlyForecast(forecast.windowForecast)) return forecast;
          const { data } = await readLocalForecastSupplement(area, pourDate).catch(() => ({ data: null }));
          const supplement = supplementalTemperatures(data);
          if (!completeHourlyForecast(supplement)) return forecast;
          const temperatureForecast = forecast.temperatureForecast;
          const updated = { ...forecast, windowForecast: supplement,
            temperatureForecast: temperatureForecast && !temperatureForecast.rawSha256 ? temperatureForecast : supplement };
          entry.request = Promise.resolve(updated);
          return updated;
        }).finally(() => { entry.supplementRefresh = null; });
        return entry.supplementRefresh.then(withLegacyFallback);
      }
      return (entry.supplementRefresh || entry.request).then(withLegacyFallback);
    }

    // The preview, print and PDF read their evidence here. A pour date in PAST_OBSERVATION_EVIDENCE that has no
    // printable forecast page gets the past-observation page instead; the forecast lookup itself is unchanged.
    function outputEvidence(board, options = {}) {
      const forecast = forecastForOutput(board, options);
      if (!PAST_OBSERVATION_EVIDENCE[board.pourDate]) return forecast;
      return Promise.resolve(forecast).then(result => withPastObservation(board, result),
        () => withPastObservation(board, { images: [], state: "unavailable" }));
    }

    async function withPastObservation(board, forecast) {
      if (hasOriginalForecastPair(forecast) || forecast.images[0]?.section === "three-hour") return forecast;
      const area = localWeatherCaptureArea(board);
      if (!area) return forecast;
      try {
        return { images: await pastObservationImages(board.pourDate, area) };
      } catch {
        return { images: [], state: "unavailable", error: "기상증빙을 불러오지 못했습니다 · 연결을 확인한 뒤 다시 열어 주세요." };
      }
    }

    // ── 한중 온도 집계 (2026-12-12) ──
    // One line per board of the open folder: the verdict, daily mean and post-pour minimum its evidence page prints.
    // Three-hour screen records are read without their PNGs through hanjung_weather_evidence_numbers and judged with
    // the same checks as the print path (standaloneForecastMeta, standaloneForecastAssessment, selectFieldForecast,
    // the area auto-pick of forecastForOutput). A date stored in an older format, or every date while that function
    // is missing, goes through outputEvidence itself.
    async function readTallyEvidenceNumbers(from, to) {
      if (!evidenceDatabase?.supabaseUrl || !evidenceDatabase.supabaseAnonKey) return null;
      const url = new URL("/rest/v1/rpc/hanjung_weather_evidence_numbers", evidenceDatabase.supabaseUrl);
      if (url.protocol !== "https:" || url.username || url.password) return null;
      const response = await fetch(url, { method: "POST", credentials: "omit", redirect: "error",
        headers: { apikey: evidenceDatabase.supabaseAnonKey, "Content-Type": "application/json" },
        body: JSON.stringify({ p_from: from, p_to: to }), signal: requestTimeoutSignal(8000) });
      if (response.status === 404) return null;
      const data = await readForecastResponse(response, 8 * 1024 * 1024);
      const rows = data && parseForecastRecord(data, false);
      if (!Array.isArray(rows)) throw new Error("기상증빙 집계 자료를 확인해 주세요.");
      const index = new Map();
      for (const row of rows) {
        if (typeof row?.target_date !== "string" || typeof row.area_code !== "string" || typeof row.slot !== "string") continue;
        const key = row.target_date + "|" + row.area_code;
        if (!index.has(key)) index.set(key, new Map());
        index.get(key).set(row.slot, row.record && typeof row.record === "object" ? row.record : null);
      }
      return index;
    }

    // The verdict of one area from records without images, or null when that date needs the usual reads.
    function tallyAssessmentFromNumbers(index, area, targetDate) {
      const slots = index.get(targetDate + "|" + forecastArchiveAreaCodes.get(area)) || new Map();
      if ([...slots].some(([slot, record]) => !slot.endsWith("-three-hour") || !record)) return null;
      let invalid = false;
      const candidate = (slot, slotTime) => {
        const record = slots.get(slot + "-three-hour");
        if (!record) return null;
        try {
          const chart = standaloneForecastMeta(record, area, targetDate, slot, slotTime);
          // record and slot ride along (also through selectFieldForecast's copies) for the admin two-area view.
          return { images: [chart], record, slot, chartAssessment: standaloneForecastAssessment(record, chart, targetDate) ||
            weather.fieldForecastAssessment(targetDate, null) };
        } catch {
          invalid = true;
          return null;
        }
      };
      const scheduled = [candidate("pm13", "13:00"), candidate("am07", "07:00")].filter(Boolean);
      const chosen = scheduled.length ? weather.selectFieldForecast(scheduled) : candidate("preview", null);
      if (!chosen) return { area, state: invalid ? "invalid" : "missing", assessment: null };
      return { area, state: "", assessment: chosen.chartAssessment, record: chosen.record, slot: chosen.slot };
    }

    function tallyFromForecast(board, forecast, ownArea) {
      if (forecast.images?.[0]?.section === "past-obs") return tallyPastObservation(board, ownArea);
      const verdict = forecastVerdict(board, forecast);
      return { area: forecast.images?.[0]?.area || ownArea, state: forecast.state || "",
        assessment: verdict ? forecastAssessmentForOutput(board, forecast) : null };
    }

    function tallyPastObservation(board, area) {
      const past = PAST_OBSERVATION_EVIDENCE[board.pourDate];
      return { area, state: "", past: true,
        assessment: { status: "review", average: past.average, minimum24: past.minimum, windowScope: "full" } };
    }

    async function tallyBoardEvidence(board, index) {
      const date = board.pourDate;
      if (!date || weather.parseLocal(date + "T00:00") === null) return { state: "nodate", assessment: null };
      if (date > weather.addDate(weather.dateKey(), 1)) return { state: "future", assessment: null };
      if (board.tallyUnreadable) return { state: "unavailable", assessment: null };
      const area = localWeatherCaptureArea(board);
      const usual = async () => {
        try { return tallyFromForecast(board, await outputEvidence(board), area); }
        catch { return { area, state: "unavailable", assessment: null }; }
      };
      if (!index || !area || !automaticForecastEvidence || (forecastEvidenceFrom && date < forecastEvidenceFrom)) return usual();
      const picked = tallyPickFromNumbers(index, area, date);
      if (!picked) return usual();
      // withPastObservation: a date of PAST_OBSERVATION_EVIDENCE without a three-hour page prints the past observation.
      if (!picked.assessment && PAST_OBSERVATION_EVIDENCE[date]) return tallyPastObservation(board, area);
      return picked;
    }

    // forecastForOutput: the own area first; while it prints 적용 or no verdict, the first other area that prints 제외.
    // null when a record needs the usual reads.
    function tallyPickFromNumbers(index, area, date) {
      const own = tallyAssessmentFromNumbers(index, area, date);
      if (!own) return null;
      if (own.state !== "invalid" && own.assessment?.status !== "review") {
        for (const other of weatherCaptureAreas.filter(value => value !== area)) {
          const candidate = tallyAssessmentFromNumbers(index, other, date);
          if (!candidate) return null;
          if (candidate.assessment?.status === "review") return candidate;
        }
      }
      return own;
    }

    // Pour dates from today on whose evidence is already collected, shown faint with the daily mean (사용자 지시 2026-12-14)
    // and the 타설 후 최저 (2026-12-17). A date with no board gets its own faint line; a date whose boards have no numbers
    // yet (made ahead of the collection) shows these numbers faint in its own line (사용자 2026-12-23 ‘예보 숫자 보임’).
    // A date leaves once it has passed. The area: the default 장군면, then the same auto-pick as a board's print.
    function tallyAheadDays(index) {
      if (!index || !automaticForecastEvidence || workspaceFolder.season === "seojung") return [];
      const area = weatherCaptureAreas.find(value => value.split(" ").pop() === "장군면") || weatherCaptureAreas[0];
      if (!area) return [];
      const today = weather.dateKey();
      const { year } = workspaceFolder;
      const shown = date => date >= today && (!year || workspaceYearOf(date, "hanjung") === String(year));
      const dates = [...new Set([...index.keys()].map(key => key.split("|")[0]))].filter(shown);
      const days = dates.map(date => {
        const picked = tallyPickFromNumbers(index, area, date);
        return { date, average: picked?.assessment?.average, minimum: picked?.assessment?.minimum24, area: picked?.area };
      }).filter(day => Number.isFinite(day.average));
      // A date with neither a board nor its own evidence takes the daily mean of the latest record's outlook (the
      // collector's 8 three-hour points of the next two days, 2026-12-17), so 내일·모레·글피 show after the morning
      // collection. The tally line only: never the verdict, the evidence page or the print.
      for (const outlook of tallyOutlookDays(index, area)) {
        if (shown(outlook.date) && !days.some(day => day.date === outlook.date)) days.push({ ...outlook, area });
      }
      return days;
    }

    // The outlook of the area's record with the latest issuedAt among those that pass standaloneForecastMeta; empty
    // when that record has none or its outlook is not exactly the agreed form (silently: older records have none).
    function tallyOutlookDays(index, area) {
      const code = forecastArchiveAreaCodes.get(area);
      const slotTimes = { am07: "07:00", pm13: "13:00", preview: null };
      let latest = null;
      for (const [key, slots] of index) {
        const [targetDate, areaCode] = key.split("|");
        if (areaCode !== code || !(slots instanceof Map)) continue;
        for (const [slotKey, record] of slots) {
          const slot = slotKey.replace(/-three-hour$/, "");
          if (!record || slotKey !== slot + "-three-hour" || !(slot in slotTimes)) continue;
          try { standaloneForecastMeta(record, area, targetDate, slot, slotTimes[slot]); } catch { continue; }
          const issued = Date.parse(record.issuedAt);
          if (!latest || issued > latest.issued) latest = { record, targetDate, issued };
        }
      }
      return latest ? tallyOutlookAverages(latest.record.outlook, latest.targetDate) : [];
    }

    // { days: [{ date: 타설일+1 or +2, points: [{ hour: 3…24, temp }] × 8 }] × 1~2 } in date order → daily means, with the
    // 타설 후 최저 (that day 18시 to the next day 18시, the verdict's 9 points) for a day whose next day is there too.
    function tallyOutlookAverages(outlook, targetDate) {
      const days = outlook?.days;
      if (!outlook || typeof outlook !== "object" || !Array.isArray(days) || days.length < 1 || days.length > 2) return [];
      const allowed = [weather.addDate(targetDate, 1), weather.addDate(targetDate, 2)];
      const result = [];
      for (const day of days) {
        const date = day?.date;
        if (typeof date !== "string" || !allowed.includes(date) || (result.length && date <= result[result.length - 1].date)) return [];
        const points = day.points;
        if (!Array.isArray(points) || points.length !== TALLY_DAY_HOURS.length) return [];
        const temps = new Map();
        for (const point of points) {
          const { hour, temp } = point || {};
          if (!TALLY_DAY_HOURS.includes(hour) || temps.has(hour) || typeof temp !== "number" || !Number.isFinite(temp) ||
              temp < -90 || temp > 65) return [];
          temps.set(hour, temp);
        }
        result.push({ date, temps, average: [...temps.values()].reduce((sum, value) => sum + value, 0) / temps.size });
      }
      return result.map(({ date, temps, average }, at) => {
        const next = result[at + 1];
        const minimum = next?.date === weather.addDate(date, 1)
          ? Math.min(...TALLY_DAY_HOURS.filter(hour => hour >= 18).map(hour => temps.get(hour)),
            ...TALLY_DAY_HOURS.filter(hour => hour <= 18).map(hour => next.temps.get(hour)))
          : null;
        return { date, average, minimum };
      });
    }

    // Summaries from the shared list carry no forecastArea: one hanjung_room_forecast_areas call gives every board's
    // area, and while that function is missing each board is read whole. A board whose area could not be read is
    // marked, so its line says 불러오지 못함 instead of 증빙 없음.
    async function readTallyAreas() {
      if (!cloud) return null;
      try {
        const rows = await winterRoomRpc(cloud, "forecast_areas");
        return Array.isArray(rows) ? new Map(rows.map(row => [row.id, row])) : null;
      } catch {
        return null;
      }
    }

    async function tallyFullBoard(board, areas) {
      if (!board.summaryOnly) return board;
      const known = areas?.get(board.id);
      if (known) {
        return { ...board, forecastArea: known.forecast_area || "",
          site: { ...board.site, id: known.site_id || "", area: known.site_area || board.site?.area || "" } };
      }
      if (cloud) {
        try {
          const [row] = await winterRoomRpc(cloud, "get", { p_id: board.id });
          const full = row?.id === board.id && row.payload?.schema === 1 && row.payload.board?.id === board.id ? row.payload.board : null;
          if (full) return full;
        } catch { /* marked below */ }
      }
      return { ...board, tallyUnreadable: true };
    }

    async function tallyInPool(items, limit, work) {
      const results = new Array(items.length);
      let next = 0;
      await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
          const position = next++;
          results[position] = await work(items[position], position);
        }
      }));
      return results;
    }

    function tallyBoards() {
      const { year, season } = workspaceFolder;
      if (season === "seojung") return [];
      return winterListInventory().filter(board => !year || getBoardYear(board, "hanjung") === year)
        .sort((a, b) => String(a.pourDate || "").localeCompare(String(b.pourDate || "")) ||
          String(a.part || "").localeCompare(String(b.part || ""), "ko"));
    }

    async function collectWinterTally() {
      const listed = tallyBoards();
      const areas = listed.some(board => board.summaryOnly) ? await readTallyAreas() : null;
      const boards = await tallyInPool(listed, 6, board => tallyFullBoard(board, areas));
      const dates = boards.map(board => board.pourDate).filter(date => weather.parseLocal(date + "T00:00") !== null).sort();
      // The range reaches tomorrow for the dates collected ahead of their boards.
      const today = weather.dateKey();
      const tomorrow = weather.addDate(today, 1);
      const from = dates.length && dates[0] < today ? dates[0] : today;
      const to = dates.length && dates[dates.length - 1] > tomorrow ? dates[dates.length - 1] : tomorrow;
      const index = await readTallyEvidenceNumbers(from, to).catch(() => null);
      // The usual reads download whole records; two at a time.
      const evidence = await tallyInPool(boards, index ? 6 : 2, board => tallyBoardEvidence(board, index));
      return { rows: boards.map((board, position) => ({ board, ...evidence[position] })),
        ahead: tallyAheadDays(index), index };
    }

    function tallyVerdict(row) {
      const status = row.assessment?.status;
      return status === "applies" ? "applies" : status === "review" ? "review" : "";
    }

    // A date is 적용 when any of its boards is. Its numbers are those of the coldest board (lowest 타설 후 최저) among
    // the boards of that verdict: boards of one date can read different areas. Its 양생 lists the methods of all its boards.
    function tallyDays(rows) {
      const days = new Map();
      for (const row of rows) {
        const date = row.board.pourDate || "";
        if (!days.has(date)) days.set(date, { date, rows: [] });
        days.get(date).rows.push(row);
      }
      return [...days.values()].sort((a, b) => (b.date || "").localeCompare(a.date || "")).map(day => {
        const verdict = day.rows.some(row => tallyVerdict(row) === "applies") ? "applies"
          : day.rows.some(row => tallyVerdict(row) === "review") ? "review" : "";
        const minimum = row => Number.isFinite(row.assessment?.minimum24) ? row.assessment.minimum24 : Infinity;
        const shown = verdict ? day.rows.filter(row => tallyVerdict(row) === verdict).reduce((a, b) => minimum(b) < minimum(a) ? b : a)
          : day.rows[0];
        const methods = ["insulation", "steam"].filter(method => day.rows.some(row => row.board.curingMethod === method));
        const parts = [...new Set(day.rows.flatMap(row => tallyStructures(row.board.part)))];
        return { date: day.date, row: shown, methods, parts, count: day.rows.length, boards: day.rows.map(row => row.board) };
      });
    }

    function tallyTemperature(value) {
      return Number.isFinite(value) ? `${(Math.round(value * 10) / 10).toFixed(1)}℃` : "";
    }

    // Structure and member read from the 타설부위 text, e.g. "STA.9+600~9+740(포천) 소단측구 기초" → "측구 기초".
    // Each line or comma part is read alone. The structure is the last structure word before the first member word;
    // a part with no structure word is shown as written, without its station and brackets.
    const TALLY_STRUCTURES = ["방음벽", "옹벽", "암거", "측구", "배수시설", "배수관", "도수로", "침전조", "집수정", "맨홀",
      "교대", "교각", "기둥", "날개벽", "교량"];
    const TALLY_MEMBERS = /기초|벽체|버림|덮개|관보호공|슬래브|상판|저판|코핑|거더|\d+\s*단/g;
    function tallyStructures(part) {
      const labels = [];
      // Brackets go before the split: "(세종,포천 진입로)" holds a comma and is a place, not a part (12-14 board).
      for (const piece of String(part || "").replace(/\([^)]*\)/g, " ").split(/[\n,，]+/)) {
        const text = piece.replace(/STA\.?\s*[\d+.~\s-]+/gi, " ").replace(/\s+/g, " ").trim();
        if (!text) continue;
        const members = [...text.matchAll(TALLY_MEMBERS)];
        const end = members.length ? members[0].index : text.length;
        let structure = "";
        let at = -1;
        for (const word of TALLY_STRUCTURES) {
          const index = text.lastIndexOf(word, end);
          if (index >= 0 && index < end && index > at) { structure = word; at = index; }
        }
        if (!structure && /\d*교(?![대각])/.test(text.slice(0, end))) structure = "교량";
        const member = members.map(match => match[0].replace(/\s+/g, "")).filter((value, index, all) => all.indexOf(value) === index).join(" ");
        const label = structure ? [structure, member].filter(Boolean).join(" ") : text;
        if (!labels.includes(label)) labels.push(label);
      }
      return labels;
    }

    // ── 두 지역 온도 (관리자 모드, 2026-12-17) ──
    // The collected forecasts of both areas for one pour date, side by side: for each area the round its evidence page
    // would use (tallyAssessmentFromNumbers on the numbers the tally already read), its 3-hour temperatures and its
    // original screen. Three-hour records only: a date in another format or without evidence has no entry.
    // 선택 is the area of the date's tally line (row.area), or for a date without boards the area tallyAheadDays picked.
    // View only: nothing is stored.
    let winterCompareDays = new Map();
    const TALLY_DAY_HOURS = [3, 6, 9, 12, 15, 18, 21, 24];

    function tallyCompareDays(index, lines) {
      const days = new Map();
      if (!index) return days;
      for (const { date, area } of lines) {
        if (!date || days.has(date)) continue;
        const cards = weatherCaptureAreas.map(value => tallyAssessmentFromNumbers(index, value, date)).filter(found => found?.record);
        if (cards.length) days.set(date, { date, chosen: area || "", cards });
      }
      return days;
    }

    // 타설일 03~24시 and 익일 03~18시, as the record holds them.
    function tallyComparePoints(record, date) {
      const days = Array.isArray(record?.temperatureForecast?.days) ? record.temperatureForecast.days : [];
      const read = (key, hours) => {
        const points = days.find(day => day?.date === key)?.points;
        return hours.map(hour => ({ hour,
          temp: weather.temperature((Array.isArray(points) ? points.find(point => point?.hour === hour) : null)?.temp) }));
      };
      return [read(date, TALLY_DAY_HOURS), read(weather.addDate(date, 1), TALLY_DAY_HOURS.slice(0, 6))];
    }

    function renderTallyCompare(day) {
      const points = day.cards.map(card => tallyComparePoints(card.record, day.date));
      // A cell is marked when both areas have it and their temperatures differ.
      const differs = (row, column) => points.length > 1 && points.every(value => value[row][column].temp !== null) &&
        new Set(points.map(value => value[row][column].temp)).size > 1;
      const temperature = value => tallyTemperature(value) || "-";
      return day.cards.map((card, position) => {
        const issued = weather.localTime(card.record.issuedAt);
        const when = issued ? `${Number(issued.slice(5, 7))}/${Number(issued.slice(8, 10))} ${issued.slice(11, 16)} 예보` : "";
        const status = card.assessment?.status;
        const [kind, label] = status === "applies" ? ["is-applies", "적용"] : status === "review" ? ["is-review", "제외"] : ["is-none", "-"];
        const hours = (row, name) => `<div class="winter-compare-hours"><span class="winter-compare-label">${name}</span><ol>` +
          points[position][row].map(({ hour, temp }, column) => `<li${differs(row, column) ? ' class="is-different"' : ""}>` +
            `<span>${String(hour).padStart(2, "0")}</span><b>${temp === null ? "-" : temp}</b></li>`).join("") + "</ol></div>";
        const chosen = card.area === day.chosen;
        return `<section class="winter-compare-card${chosen ? " is-chosen" : ""}" data-compare-area="${escapeHtml(card.area)}">` +
          `<div class="winter-compare-card-head"><h3>${escapeHtml(card.area.split(" ").pop())}</h3>` +
          (chosen ? '<span class="winter-compare-chosen">선택</span>' : "") +
          `<span class="winter-compare-issued">${escapeHtml(when)}</span></div>` +
          `<p class="winter-compare-numbers">일평균 ${temperature(card.assessment?.average)} · 최저 ${temperature(card.assessment?.minimum24)} · ` +
          `<span class="winter-tally-verdict ${kind}">${label}</span></p>` +
          hours(0, "타설일") + hours(1, "익일") + '<div class="winter-compare-shot"></div></section>';
      }).join("");
    }

    // The original screen of the round shown: its full record (about 0.5 MB), checked by forecastPng.
    async function tallyCompareShot(date, card) {
      const read = databaseForecastReader(date, card.area, null);
      if (!read) throw new Error("기상증빙 저장소가 없습니다.");
      const record = await read(date, null, card.slot + "-three-hour");
      if (String(record?.imageSha256 || "").toLowerCase() !== String(card.record.imageSha256).toLowerCase()) {
        throw new Error("기상증빙이 갱신되었습니다.");
      }
      return forecastPng(record, 10 * 1024 * 1024);
    }

    function renderWinterTally(rows, aheadAll = [], index = null) {
      const days = tallyDays(rows);
      const boardDates = new Set(days.map(day => day.date));
      const aheadByDate = new Map(aheadAll.map(day => [day.date, day]));
      const ahead = aheadAll.filter(day => !boardDates.has(day.date));
      winterCompareDays = tallyCompareDays(index, [...days.map(day => ({ date: day.date, area: day.row.area || aheadByDate.get(day.date)?.area })), ...ahead]);
      // In admin mode a date with collected three-hour forecasts opens the two-area view; otherwise the date is text.
      const dateCell = date => state.daySlotAdmin && winterCompareDays.has(date)
        ? `<button type="button" class="winter-tally-compare-open" data-compare-date="${escapeHtml(date)}">${escapeHtml(shortDay(date))}</button>`
        : escapeHtml(shortDay(date));
      // Two lines (사용자 결정 2026-12-21): every count but 타설 and 타설부위 is of the dates judged 적용 only. A board
      // cured on a 제외 date is in no count (its 양생 cell below is faint); 제외 itself is the rest and is not written.
      //   - 타설 8일 : 적용 1일 (타설부위 26건 中 적용 4건)
      //   - 양생 4건 : 보온 4, 증기 0
      const applied = days.filter(day => tallyVerdict(day.row) === "applies");
      const appliedBoards = applied.flatMap(day => day.boards);
      const cured = method => appliedBoards.filter(board => board.curingMethod === method).length;
      byId("winterTallySummary").innerHTML =
        `<div class="winter-tally-line"><span><span class="winter-tally-mark">-</span> <b>타설</b>${days.filter(day => day.date).length}일 ` +
        `<span class="winter-tally-sep">:</span></span><span><b>적용</b>${applied.length}일</span>` +
        `<span>(<b>타설부위</b>${rows.length}건 中 <b>적용</b>${appliedBoards.length}건)</span></div>` +
        `<div class="winter-tally-line"><span><span class="winter-tally-mark">-</span> <b>양생</b>${cured("insulation") + cured("steam")}건 ` +
        `<span class="winter-tally-sep">:</span></span><span><b>보온</b>${cured("insulation")},</span><span><b>증기</b>${cured("steam")}</span></div>`;
      fitWinterTallySummary();
      // 12/17(목) — with the weekday (사용자 지시 2026-12-17).
      const shortDay = date => date ? `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}` +
        `(${"일월화수목금토"[new Date(date + "T00:00:00Z").getUTCDay()]})` : "";
      const aheadNumber = value => `<td class="winter-tally-number">` +
        (Number.isFinite(value) ? `<span class="winter-tally-temperature">${tallyTemperature(value)}</span>` : "") + "</td>";
      const aheadRow = ({ date, average, minimum }) => `<tr class="winter-tally-day is-ahead"><td class="winter-tally-date">${dateCell(date)}</td>` +
        `<td class="winter-tally-count"></td><td class="winter-tally-verdict"></td>` +
        aheadNumber(average) + aheadNumber(minimum) +
        `<td class="winter-tally-method"></td></tr>`;
      const lines = [...days.map(day => ({ date: day.date, html: () => dayRow(day) })),
        ...ahead.map(day => ({ date: day.date, html: () => aheadRow(day) }))]
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      const dayRow = ({ date, row, methods, parts, count }) => {
        const verdict = tallyVerdict(row);
        const method = methods.map(value => winterCuringMethods.get(value).replace("양생", "")).join("·");
        // 제외 in light grey; no evidence (or not yet forecast) reads "-"; only a board that could not be read says so,
        // since that is a real failure.
        const label = verdict === "applies" ? "적용" : verdict === "review" ? "제외" : row.state === "unavailable" ? "불러오지 못함" : "-";
        const kind = verdict === "applies" ? "is-applies" : verdict === "review" ? "is-review" : label === "-" ? "is-none" : "is-failed";
        const temperature = value => Number.isFinite(value) ? `<span class="winter-tally-temperature">${tallyTemperature(value)}</span>` : "-";
        // Boards made ahead of their evidence: the collected forecast numbers, faint, never a verdict.
        const early = !verdict && row.state !== "unavailable" && !Number.isFinite(row.assessment?.average) &&
          !Number.isFinite(row.assessment?.minimum24) ? aheadByDate.get(date) : null;
        const earlyNumber = value => Number.isFinite(value)
          ? `<span class="winter-tally-temperature winter-tally-early">${tallyTemperature(value)}</span>` : "-";
        // The structures of the date stay folded; tapping the date row (or Enter on it) shows them.
        const fold = parts.length ? ' tabindex="0" aria-expanded="false"' : "";
        return `<tr class="winter-tally-day"${fold}><td class="winter-tally-date">${dateCell(date)}</td>` +
          `<td class="winter-tally-count">${count}</td>` +
          `<td class="winter-tally-verdict ${kind}">${label}</td>` +
          `<td class="winter-tally-number">${early ? earlyNumber(early.average) : temperature(row.assessment?.average)}</td>` +
          `<td class="winter-tally-number">${early ? earlyNumber(early.minimum) : temperature(row.assessment?.minimum24)}</td>` +
          `<td class="winter-tally-method ${method ? (verdict === "review" ? "is-set is-extra" : "is-set") : "is-none"}">${method ? escapeHtml(method).replaceAll("·", "·<wbr>") : "-"}</td></tr>` +
          (parts.length ? `<tr class="winter-tally-parts" hidden><td colspan="6">${escapeHtml(parts.join(", "))}</td></tr>` : "");
      };
      byId("winterTallyRows").innerHTML = lines.map(line => line.html()).join("");
      byId("winterTallyTable").hidden = !rows.length && !ahead.length;
    }

    // Each summary line stays on one line (사용자 지시 2026-12-21 '줄 넘어가는지 확인'): when one is wider than the
    // dialog, both lines shrink together, 0.5px at a time down to 11px; only past that may a line wrap.
    function fitWinterTallySummary() {
      const box = byId("winterTallySummary");
      if (!box?.firstElementChild || !box.isConnected) return;
      box.style.fontSize = "";
      box.classList.remove("is-wrapping");
      const lines = [...box.children];
      const over = () => lines.some(line => line.scrollWidth > line.clientWidth + 0.5);
      let size = parseFloat(getComputedStyle(box).fontSize) || 15;
      while (over() && size > 11) {
        size = Math.max(11, size - 0.5);
        box.style.fontSize = size + "px";
      }
      if (over()) box.classList.add("is-wrapping");
    }

    function bindWinterTally() {
      const dialog = byId("winterTallyDialog");
      const open = byId("tallyButton");
      if (!dialog || !open) return;
      let run = 0;
      open.addEventListener("click", async () => {
        const current = ++run;
        const status = byId("winterTallyStatus");
        const { year } = workspaceFolder;
        byId("winterTallyScope").textContent = year ? `${year}년` : "";
        byId("winterTallySummary").textContent = "";
        byId("winterTallyRows").textContent = "";
        byId("winterTallyTable").hidden = true;
        winterCompareDays = new Map();
        status.textContent = "불러오는 중…";
        if (!dialog.open) dialog.showModal();
        byId("winterTallyClose").focus();
        try {
          const { rows, ahead, index } = await collectWinterTally();
          if (current !== run || !dialog.open) return;
          renderWinterTally(rows, ahead, index);
          status.textContent = rows.length || ahead.length ? "" : "이 폴더에 한중 사진대지가 없습니다.";
        } catch {
          if (current === run) status.textContent = "집계를 불러오지 못했습니다. 연결을 확인한 뒤 다시 열어 주세요.";
        }
      });
      byId("winterTallyClose").addEventListener("click", () => dialog.close());
      // Folding or turning the phone changes the dialog width: fit the summary again.
      if (typeof ResizeObserver === "function") {
        let fitWidth = 0;
        new ResizeObserver(entries => {
          const width = Math.round(entries[0].contentRect.width);
          if (width === fitWidth) return;
          fitWidth = width;
          fitWinterTallySummary();
        }).observe(byId("winterTallySummary"));
      }
      const unfold = event => {
        // The admin date button opens the two-area view; it never folds or unfolds the row.
        if (event.target.closest?.(".winter-tally-compare-open")) return;
        const row = event.target.closest?.("tr.winter-tally-day[aria-expanded]");
        const parts = row?.nextElementSibling;
        if (!row || !parts?.classList.contains("winter-tally-parts")) return;
        if (event.type === "keydown") {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
        }
        parts.hidden = !parts.hidden;
        row.setAttribute("aria-expanded", String(!parts.hidden));
      };
      byId("winterTallyRows").addEventListener("click", unfold);
      byId("winterTallyRows").addEventListener("keydown", unfold);
      dialog.addEventListener("close", () => {
        run += 1;
        if (compare?.open) compare.close();
      });
      dialog.addEventListener("keydown", event => {
        if (event.key === "Tab") trapDialogFocus(dialog, event);
      });

      // 두 지역 온도: a gallery of the dates in winterCompareDays, opened from a date button (admin mode only).
      const compare = byId("winterCompareDialog");
      if (!compare) return;
      const cards = byId("winterCompareCards");
      let compareDate = "";
      let compareToken = 0;
      let compareUrls = [];
      let compareReturn = null;
      const releaseCompare = () => {
        compareToken += 1;
        for (const url of compareUrls) URL.revokeObjectURL(url);
        compareUrls = [];
      };
      const compareDates = () => [...winterCompareDays.keys()].sort();
      const showCompare = date => {
        const day = winterCompareDays.get(date);
        if (!day) return;
        releaseCompare();
        const token = compareToken;
        compareDate = date;
        const dates = compareDates();
        const at = dates.indexOf(date);
        byId("winterCompareTitle").textContent = formatPrintDate(date);
        for (const [id, target] of [["winterComparePrev", dates[at - 1]], ["winterCompareNext", dates[at + 1]]]) {
          const button = byId(id);
          button.disabled = !target;
          button.classList.toggle("is-end", !target);
        }
        cards.innerHTML = renderTallyCompare(day);
        day.cards.forEach((card, position) => {
          const box = cards.children[position]?.querySelector(".winter-compare-shot");
          if (!box) return;
          // Only the date on screen is read; an answer that arrives after a move or a close is dropped.
          tallyCompareShot(date, card).then(blob => {
            if (token !== compareToken) return;
            const url = URL.createObjectURL(blob);
            compareUrls.push(url);
            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "winter-compare-shot-toggle";
            toggle.setAttribute("aria-expanded", "false");
            const image = document.createElement("img");
            image.alt = `${card.area.split(" ").pop()} 기상청 원본 화면`;
            image.src = url;
            toggle.append(image);
            box.replaceChildren(toggle);
          }, () => {
            if (token === compareToken) box.textContent = "불러오지 못함";
          });
        });
      };
      const moveCompare = step => {
        const dates = compareDates();
        const target = dates[dates.indexOf(compareDate) + step];
        if (!target) return;
        showCompare(target);
        // A move to either end disables the button that was pressed; the focus goes to the other one.
        const active = document.activeElement;
        if (active?.disabled || !compare.contains(active)) {
          const other = byId(step < 0 ? "winterCompareNext" : "winterComparePrev");
          (other.disabled ? byId("winterCompareClose") : other).focus();
        }
      };
      byId("winterTallyRows").addEventListener("click", event => {
        const button = event.target.closest?.(".winter-tally-compare-open");
        if (!button || !state.daySlotAdmin || !winterCompareDays.has(button.dataset.compareDate)) return;
        compareReturn = button;
        showCompare(button.dataset.compareDate);
        if (!compare.open) compare.showModal();
        byId("winterCompareClose").focus();
      });
      byId("winterComparePrev").addEventListener("click", () => moveCompare(-1));
      byId("winterCompareNext").addEventListener("click", () => moveCompare(1));
      byId("winterCompareClose").addEventListener("click", () => compare.close());
      cards.addEventListener("click", event => {
        const toggle = event.target.closest?.(".winter-compare-shot-toggle");
        if (!toggle) return;
        const large = toggle.parentElement.classList.toggle("is-large");
        toggle.setAttribute("aria-expanded", String(large));
        toggle.parentElement.scrollIntoView({ block: "nearest" });
        toggle.parentElement.scrollLeft = 0;
      });
      compare.addEventListener("close", () => {
        releaseCompare();
        cards.textContent = "";
        compareDate = "";
        if (compareReturn?.isConnected && dialog.open) compareReturn.focus();
        compareReturn = null;
      });
      compare.addEventListener("keydown", event => {
        if (event.key === "Tab") trapDialogFocus(compare, event);
        else if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && !event.altKey && !event.ctrlKey && !event.metaKey) {
          event.preventDefault();
          moveCompare(event.key === "ArrowLeft" ? -1 : 1);
        }
      });
    }

    // The two original screens arrive as bytes in a script (pages opened from file:// cannot export a canvas that drew
    // an image read from a path), are checked against their recorded size and SHA-256, and become PNG Blobs.
    const pastObservationBlobs = new Map();

    function pastObservationScreen(key) {
      let request = pastObservationBlobs.get(key);
      if (request) return request;
      const screen = PAST_OBSERVATION_SCREENS[key];
      request = loadScript(PAST_OBSERVATION_SCREENS_URL, PAST_OBSERVATION_SCREEN_LOAD_TIMEOUT_MS).then(async () => {
        const base64 = window.HANJUNG_PAST_OBSERVATION_SCREENS?.[key];
        if (!screen || typeof base64 !== "string") throw new Error("기상청 과거관측 화면 원본이 없습니다.");
        const bytes = decodeBase64Bytes(base64);
        const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        const hash = Array.from(digest, value => value.toString(16).padStart(2, "0")).join("");
        if (bytes.length !== screen.bytes || hash !== screen.sha256) throw new Error("기상청 과거관측 화면 원본이 기록과 다릅니다.");
        return new Blob([bytes], { type: "image/png" });
      });
      // A failed read is tried again on the next output.
      request.catch(() => { if (pastObservationBlobs.get(key) === request) pastObservationBlobs.delete(key); });
      pastObservationBlobs.set(key, request);
      return request;
    }

    function pastObservationImages(pourDate, area) {
      return Promise.all(PAST_OBSERVATION_EVIDENCE[pourDate].pieces.map(async ({ screen: key, crop, label }) => {
        const screen = PAST_OBSERVATION_SCREENS[key];
        return { src: await pastObservationScreen(key), section: "past-obs", label, area, sourceUrl: screen.url,
          recordedAt: screen.capturedAt, timeKind: "observed", imageSha256: screen.sha256, crop };
      }));
    }

    // 표준양식 쪽은 늘 붙고, 등록한 근경·전경만 그 칸에 들어갑니다. 공유본의 사진을 아직 못 받은 칸은 일차 사진처럼 출력을 막습니다.
    function facilityOutput(board) {
      const result = {};
      // 현황 쪽이 없는 대지(보이는 일차가 모두 기온 상승 대기)는 숨긴 근경·전경을 출력에 쓰지 않습니다(못 불러와도 막지 않음).
      if (!ledgerApplies(board)) return result;
      for (const key of WINTER_FACILITY_KEYS) {
        const photo = facilitySlot(board, key);
        if (!hasPhotoAttachment(photo)) continue;
        if (!hasUsablePhoto(photo)) throw new Error(`보온시설 ${WINTER_FACILITY_LABELS[key]} ${PHOTO_UNAVAILABLE_TEXT}`);
        result[key] = photo.blob;
      }
      return result;
    }

    function facilityBusy(board) {
      return ledgerApplies(board) && WINTER_FACILITY_KEYS.some(key => state.busy.has(facilityToken(board, key)));
    }

    function outputData(board, forecast) {
      const photos = visiblePhotoSlots(board);
      const missingSharedPhoto = photos.findIndex(photo => photo.asset && !photo.blob);
      if (missingSharedPhoto >= 0) throw new Error(`${missingSharedPhoto + 1}일차 ${PHOTO_UNAVAILABLE_TEXT}`);
      const originalForecast = hasOriginalForecastPair(forecast);
      const standalone = ["three-hour", "past-obs"].includes(forecast.images[0]?.section);
      const forecastAssessment = forecastAssessmentForOutput(board, forecast);
      const pourPart = board.part?.trim() || "";
      return {
        projectName: board.site?.name, pourPart, pourDate: board.pourDate,
        showPourDate: printPourDateVisible,
        curingMethod: winterCuringMethods.get(board.curingMethod) || "",
        photos: photos.map((photo, index) => ({
          day: index + 1, src: photo.blob, takenAt: photo.takenAt, snow: photo.snow, warmHold: photo.warmHold,
        })),
        facility: facilityOutput(board),
        // 관리대장(붙임 3): 엑셀·카드에서 받은 칸과 양생 방법(보온 설비 이름, 없으면 보온/증기 이름).
        ledger: board.ledger || null,
        // 관리대장 쪽은 관리자 모드에서만 미리보기·PDF·인쇄·한글 파일에 붙습니다(사용자 지시 2026-12-22).
        withLedger: Boolean(state.daySlotAdmin) && ledgerApplies(board),
        withForm: ledgerApplies(board),
        // 양생관리 현황 쪽과 같은 이름(보온양생 → 고체연료). 보온 기구를 골랐으면 그 이름.
        ledgerMethod: curingEquipmentLabel(board) || HANJUNG_FORM_HEATERS.get(winterCuringMethods.get(board.curingMethod))
          || winterCuringMethods.get(board.curingMethod) || "",
        forecastImages: originalForecast || standalone ? forecast.images : [],
        forecastAssessment,
      };
    }

    const FORECAST_HINTS_KEY = "hanjung-forecast-evidence-hints";

    function forecastLookupKey(board) {
      const area = automaticForecastEvidence && board?.pourDate ? localWeatherCaptureArea(board) : "";
      return area ? JSON.stringify([area, board.pourDate, board.pourDate > weather.dateKey()]) : "";
    }

    function readForecastHints() {
      try {
        const hints = JSON.parse(localStorage.getItem(FORECAST_HINTS_KEY) || "{}");
        return hints && typeof hints === "object" && !Array.isArray(hints) ? hints : {};
      } catch { return {}; }
    }

    // Whether the last known result for this area and pour date had an evidence page (memory first, then device hint).
    function forecastEvidenceExpected(board) {
      const key = board?.part?.trim() ? forecastLookupKey(board) : "";
      if (!key || board.pourDate > weather.addDate(weather.dateKey(), 1)) return false;
      if (PAST_OBSERVATION_EVIDENCE[board.pourDate]) return true;
      const settled = forecastResultCache.get(key);
      if (settled) return settled.result.images.length > 0;
      return readForecastHints()[key] === 1;
    }

    function rememberForecastEvidence(board, present) {
      const key = forecastLookupKey(board);
      if (!key) return;
      try {
        const hints = readForecastHints();
        delete hints[key];
        if (present) hints[key] = 1;
        const keys = Object.keys(hints);
        keys.slice(0, Math.max(0, keys.length - 20)).forEach(old => delete hints[old]);
        localStorage.setItem(FORECAST_HINTS_KEY, JSON.stringify(hints));
      } catch { /* The hint only reserves preview space. */ }
    }

    function usableForecastInventory(rows) {
      return Array.isArray(rows) && rows.some(row => /^(?:am07|pm13|preview)(?:-three-hour)?$|^manual$/.test(row?.slot));
    }

    function forecastEvidenceKey(forecast) {
      return forecast?.inventorySignature ?? (forecast?.images || []).map(image => image.imageSha256 || "").join("|");
    }

    // A quiet screen-only line under the preview pages: shown only when the evidence could not be loaded, or when
    // the morning and afternoon verdicts differed.
    // It sits right after the preview body, so the reserved page frames keep their height while it changes.
    function setPreviewEvidenceStatus(area, text) {
      const body = area.parentElement;
      let line = body.nextElementSibling?.classList.contains("preview-evidence-status") ? body.nextElementSibling : null;
      if (!line) {
        if (!text) return;
        line = document.createElement("p");
        line.className = "preview-evidence-status";
        line.dataset.seasonOnly = "hanjung";
        line.setAttribute("role", "status");
        line.setAttribute("aria-live", "polite");
        body.after(line);
      }
      if (line.textContent !== text) line.textContent = text;
      line.hidden = !text;
    }

    // A shown result names its own area, which can be another collected area than the board's (자동 선택).
    function forecastStatusLabels(board, forecast = null) {
      const shortDate = date => date.slice(5).replace("-", ".");
      const area = forecast?.images.find(image => image.area)?.area || localWeatherCaptureArea(board);
      return { D: shortDate(board.pourDate), S: shortDate(weather.addDate(board.pourDate, -1)), A: area.split(" ").pop() };
    }

    // Nothing is shown while the lookup runs (사용자 지시 2026-12-10: no in-between text); "" clears the line of the
    // board shown before, null keeps it for a result that is already cached and is applied at once.
    function forecastStatusBefore(board) {
      if (!automaticForecastEvidence || (forecastEvidenceFrom && board.pourDate < forecastEvidenceFrom)) return "";
      if (!board.part?.trim() || board.pourDate > weather.addDate(weather.dateKey(), 1) || !localWeatherCaptureArea(board)) return "";
      return forecastResultCache.has(forecastLookupKey(board)) ? null : "";
    }

    // Only a real problem is shown (사용자 지시 2026-12-08·12-10): the lookup failed, or the morning and afternoon
    // releases disagreed. Any other date without usable evidence (none collected, numbers without the screens, a
    // record that fails its checks) simply has no evidence page, with no text.
    function forecastStatusAfter(board, forecast) {
      if (!automaticForecastEvidence || (forecastEvidenceFrom && board.pourDate < forecastEvidenceFrom)) return "";
      // Two or more days ahead the evidence cannot exist yet; tomorrow's stored records are still checked.
      if (board.pourDate > weather.addDate(weather.dateKey(), 1)) return "";
      // A stored area that is not collected can never print evidence until another area is chosen.
      if (!localWeatherCaptureArea(board)) return forecast.error || "";
      if (forecast.state === "unavailable") return "기상증빙을 불러오지 못했습니다 · 연결을 확인한 뒤 다시 열어 주세요.";
      if (!forecast.selectionNote || !(hasOriginalForecastPair(forecast) || forecast.images[0]?.section === "three-hour")) return "";
      const { A, S } = forecastStatusLabels(board, forecast);
      const issued = Date.parse(forecast.images.find(image => image.issuedAt)?.issuedAt);
      const time = Number.isFinite(issued) ? new Date(issued + 9 * 3_600_000).toISOString().slice(11, 16) + " " : "";
      return `기상증빙 · ${S} ${time}발표 (${A}) · 오전·오후 발표의 판정이 달라 최신 발표를 적용했습니다`;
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
      const message = available ? "미리보기를 준비하는 중입니다."
        : board ? "현장과 타설일을 입력하면 미리보기를 볼 수 있습니다." : PHOTO_PREVIEW_EMPTY_TEXT;
      // The evidence page keeps its slot from the first paint when the last result for this date and area had one.
      const evidenceSlot = available && forecastEvidenceExpected(board);
      if (state.pendingPreview) state.pendingPreview.evidenceSlot = evidenceSlot;
      // 관리대장 1쪽(관리자 모드) + 사진대지 쪽 + 양생관리 현황 1쪽(모든 일차가 기온 상승 대기면 없음) + 기상증빙 쪽.
      setWorkspacePreviewMessage(area, message, { pending: Boolean(available), visible: state.previewVisible,
        pages: available ? (state.daySlotAdmin && ledgerApplies(board) ? 1 : 0) + Math.ceil(visiblePhotoSlots(board).length / PRINT_PAGE_GROUP_SIZE) +
          (ledgerApplies(board) ? 1 : 0) + (evidenceSlot ? 1 : 0) : 0 });
      if (!available) setPreviewEvidenceStatus(area, "");
      area.toggleAttribute("aria-busy", Boolean(available));
      renderVisiblePreview();
      scheduleEvidencePrefetch(board);
      if (available) schedulePrintBodyFontPrefetch();
    }

    // On a phone the preview sits below the editor and is drawn only when it comes into view, so the evidence (two
    // original records of about 0.5 MB each) was first requested when PDF was pressed: 2.7 s on a slow line
    // (2026-12-11 측정). An opened board now reads it shortly after opening, through the same caches the preview and
    // PDF use (사용자 결정 2026-12-11 ‘한중 PDF 미리 받기’: about 1 MB more data per opened date with evidence).
    let evidencePrefetchTimer = 0;
    function scheduleEvidencePrefetch(board) {
      window.clearTimeout(evidencePrefetchTimer);
      if (!board?.part?.trim() || !forecastLookupKey(board) || board.pourDate > weather.addDate(weather.dateKey(), 1) ||
          navigator.connection?.saveData) return;
      evidencePrefetchTimer = window.setTimeout(() => {
        // The opened board's record object is replaced as its shared copy arrives; the date and area decide the read.
        const now = current();
        if (now?.id !== board.id || forecastLookupKey(now) !== forecastLookupKey(board) || !now.part?.trim() ||
            document.hidden || navigator.onLine === false) return;
        Promise.resolve(outputEvidence(now)).catch(() => {});
      }, 800);
    }

    function renderVisiblePreview() {
      if (isSeasonNavigationPending || !state.previewVisible || !state.pendingPreview ||
          state.previewTimer !== null || state.previewBuilding === state.pendingPreview.token) return;
      const delay = Math.max(0, state.pendingPreview.readyAt - performance.now());
      state.previewTimer = window.setTimeout(async () => {
        state.previewTimer = null;
        if (isSeasonNavigationPending || !state.previewVisible || !state.pendingPreview) return;
        const pending = state.pendingPreview;
        const { board, token } = pending;
        state.pendingPreview = null;
        const area = byId("print-preview");
        const isCurrent = () => state.previewToken === token && current() === board &&
          state.previewVisible && !isSeasonNavigationPending;
        state.previewBuilding = token;
        try {
          const photos = { ...outputData(board, { images: [] }), showPourDate: false };
          // A blank 타설부위 keeps the gate: no evidence request, only the status line explains it.
          const before = forecastStatusBefore(board);
          if (before !== null) setPreviewEvidenceStatus(area, before);
          let evidenceSlot = pending.evidenceSlot;
          const reserveEvidence = rows => {
            if (evidenceSlot || !isCurrent() || !usableForecastInventory(rows) || area.querySelector("[data-forecast-page]")) return;
            evidenceSlot = true;
            area.append(createWorkspacePreviewSlot());
          };
          const proof = board.part?.trim()
            ? outputEvidence(board, { onInventory: reserveEvidence })
            : { images: forecastImagesForOutput(board) };
          Promise.resolve(proof).then(forecast => {
            if (!isCurrent()) return;
            state.previewForecast = { board, forecast };
            state.previewForecastAt = Date.now();
            if (board.part?.trim()) setPreviewEvidenceStatus(area, forecastStatusAfter(board, forecast));
          }, () => {
            if (isCurrent()) setPreviewEvidenceStatus(area, "기상증빙을 불러오지 못했습니다 · 연결을 확인한 뒤 다시 열어 주세요.");
          });
          const result = await window.HanjungPrint.build(photos, {
            isPreviewCurrent: isCurrent,
            forecastSnapshot: Promise.resolve(proof).then(forecast => isCurrent() &&
              { ...outputData(board, forecast), showPourDate: false }),
            onPhotoPages: (pages, formPages = 0) => {
              if (isCurrent()) renderWorkspacePreviewPages(area, pages, photos, [], true, formPages, photos.withLedger ? 1 : 0);
            },
          });
          if (state.previewToken !== token || current() !== board) return;
          if (!result || !state.previewVisible || isSeasonNavigationPending) {
            state.pendingPreview = pending;
            return;
          }
          renderWorkspacePreviewPages(area, result.pages, photos, result.evidenceLabels, false, result.formPageCount, result.ledgerPageCount);
          if (board.part?.trim()) rememberForecastEvidence(board, Boolean(result.evidenceLabels?.length));
        } catch (error) {
          if (state.previewToken !== token || current() !== board) return;
          rememberOutputPhotoFailure(error);
          setWorkspacePreviewMessage(area, error.message);
        } finally {
          if (state.previewToken === token && !state.pendingPreview) area.removeAttribute("aria-busy");
          if (state.previewBuilding === token) state.previewBuilding = false;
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
      // Evidence for today's or tomorrow's pour can arrive while the board stays open.
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && missingEvidenceRetryDue(60_000)) schedulePreview();
      });
      window.setInterval(() => {
        if (!document.hidden && missingEvidenceRetryDue(300_000)) schedulePreview();
      }, 60_000);
    }

    function missingEvidenceRetryDue(minimumAge) {
      const board = current();
      const shown = state.previewForecast;
      if (!board || shown?.board !== board || !["missing", "unavailable"].includes(shown.forecast?.state)) return false;
      if (state.pendingPreview || state.previewBuilding || Date.now() - (state.previewForecastAt || 0) < minimumAge) return false;
      const today = getSeoulTodayDateKey();
      const tomorrow = new Date(today + "T00:00:00Z");
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      return board.pourDate === today || board.pourDate === tomorrow.toISOString().slice(0, 10);
    }

    async function output(kind) {
      if (state.busy.has("output") || showPrintDialogBlock()) return;
      window.HanjungPrint?.cancelPendingDownload();
      const board = current();
      if (!board?.part?.trim() || !board.site?.name || weather.parseLocal(board.pourDate + "T00:00") === null) {
        report("현장, 타설부위, 타설일을 입력한 뒤 출력하세요.", true);
        return;
      }
      if (state.writes.get(board.id) || state.failed.has(board.id) || facilityBusy(board) ||
          visiblePhotoSlots(board).some((_, index) => state.busy.has(photoOperationToken(board, index)))) {
        report("대지와 사진 저장이 끝난 뒤 출력하세요. 저장 오류가 있으면 다시 저장하세요.", true);
        return;
      }
      const unavailablePhoto = board.photos.findIndex(hasUnavailablePhoto);
      if (unavailablePhoto >= 0) {
        report(`${unavailablePhoto + 1}일차 ${PHOTO_UNAVAILABLE_TEXT}`, true);
        return;
      }
      const unavailableFacility = WINTER_FACILITY_KEYS.find(key => hasUnavailablePhoto(facilitySlot(board, key)));
      if (unavailableFacility) {
        report(`보온시설 ${WINTER_FACILITY_LABELS[unavailableFacility]} ${PHOTO_UNAVAILABLE_TEXT}`, true);
        return;
      }
      state.busy.add("output");
      try {
        const token = state.previewToken;
        const proof = outputEvidence(board, { refreshSupplement: true, revalidate: true });
        const forecast = proof instanceof Promise ? await proof : proof;
        if (current() !== board || state.previewToken !== token || showPrintDialogBlock()) return;
        if (state.writes.get(board.id) || state.failed.has(board.id) || facilityBusy(board) ||
            visiblePhotoSlots(board).some((_, index) => state.busy.has(photoOperationToken(board, index)))) {
          throw new Error("대지와 사진 저장이 끝난 뒤 출력하세요.");
        }
        const snapshot = outputData(board, forecast);
        if (!window.HanjungPrint?.[kind]) throw new Error("출력 도구를 불러오지 못했습니다. 화면을 다시 열어 주세요.");
        report("");
        const result = await window.HanjungPrint[kind](snapshot, () =>
          current() === board && state.previewToken === token && !showPrintDialogBlock());
        if (result?.mode === "unavailable") showToast("브라우저에서 인쇄 창을 열지 못했습니다. PDF로 저장해 인쇄해 주세요.");
        // The output revalidated the evidence; refresh the preview once (after the output) when it showed other evidence.
        const shown = state.previewForecast?.board === board ? state.previewForecast.forecast : null;
        if (shown && current() === board && state.previewToken === token && shown !== forecast &&
            forecastEvidenceKey(shown) !== forecastEvidenceKey(forecast)) schedulePreview();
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
      const hwpx = byId("hwpxButton");
      save.disabled = print.disabled = false;
      if (hwpx) {
        hwpx.disabled = false;
        hwpx.addEventListener("click", () => void output("hwpx"));
      }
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
      const dialog = prepareAppDialog(byId("winter-season-dialog"));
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
        if (Object.prototype.hasOwnProperty.call(daySteps, event.key)) date = weather.addDate(button.dataset.date, daySteps[event.key]);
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
      bindWinterTally();
      bindLedger();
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
          renderList({ reuseRows: true });
        }
      });
      on("clearSearchButton", "click", () => {
        byId("board-filter").value = "";
        renderList({ reuseRows: true });
        byId("board-filter").focus();
      });
      on("board-list", "click", event => {
        const hideButton = event.target.closest("button[data-delete-board-code]");
        if (hideButton) {
          event.preventDefault();
          event.stopPropagation();
          void hideWinterBoard(hideButton.dataset.deleteBoardCode);
          return;
        }
        const id = event.target.closest("button[data-board-code]")?.dataset.boardCode;
        if (!id || id === state.active) return;
        if (cloudImportCommit === id) return report("이 대지의 공유 변경사항을 반영하는 중입니다.");
        if (state.active && state.failed.has(state.active)) return report("현재 대지를 다시 저장한 뒤 이동하세요.", true);
        if (!state.boards.has(id) && sharedWinterCatalog.has(id)) {
          const url = new URL(location.href);
          url.searchParams.delete("board");
          url.searchParams.set("winterBoard", id);
          history.replaceState(null, "", url);
          if (state.active) setActive(null, false, { listSelection: true });
          else renderWinterBoardOverview(null);
          report("");
          prioritizeSharedSelection = true;
          nextCloudRead = 0;
          skippedCloudRevisions.delete(id);
          requestCloudRefresh();
          return;
        }
        setActive(id, true, { listSelection: true });
        requestStoredWinterBoardRefresh(id);
        requestCloudRefresh();
      });
      on("board-form", "input", handleBoardInput);
      on("board-form", "change", handleBoardInput);
      // Leaving the app sends the open new board, unless its part is still being typed (a word copied from another app).
      document.addEventListener("visibilitychange", () => {
        const focused = document.activeElement;
        if (!document.hidden || !state.active || focused === field(byId("board-form"), "part") ||
            focused === byId("pourPartLineBreakButton")) return;
        sendLeftWinterBoard(state.active);
      });
      on("forecastAreaInput", "change", handleBoardInput);
      on("winter-curing-method", "change", handleBoardInput);
      on("winter-curing-method", "click", handleCuringMethodClick);
      bindPourDateControl({
        getDate: () => current()?.pourDate,
        commit: commitWinterPourDate,
        commitDraftOnInput: () => Boolean(state.draftDateBoard && !state.draftDateBoard.photos.some(hasWinterPhotoSlotRecord)),
        reportInvalid: message => report(message, true),
      });
      on("pourPartLineBreakButton", "click", () => {
        const part = field(byId("board-form"), "part");
        if (!canAddPourPartLine(part)) return part.focus();
        part.setRangeText("\n", part.selectionStart, part.selectionEnd, "end");
        part.dispatchEvent(new Event("input", { bubbles: true }));
        part.focus();
      });
      on("board-form", "submit", event => event.preventDefault());
      on("winter-retry-save", "click", async () => {
        const board = current();
        if (!board) return;
        if (!state.failed.has(board.id) && hasCloudDraftConflict(board)) {
          if (navigator.onLine === false) return report("온라인 연결 후 공유본을 열 수 있습니다. 내 초안은 이 기기에 보관돼 있습니다.", true);
          if (requestedDraftRecovery || state.writes.get(board.id)) return;
          requestedDraftRecovery = { id: board.id, pendingId: board.cloudPending.id, scope: accountScope(), revision: state.versions.get(board.id) };
          nextCloudRead = 0;
          requestCloudRefresh();
          renderSaveRetry();
          return;
        }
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
      bindWinterPhotoDrop(byId("journal-slots"));
      if (byId("winterFacilityCard")) bindFacilityCard(byId("winterFacilityCard"));
      on("summaryList", "click", photoClick);
      winterDayWorkspace.bind();
      on("journal-slots", "keydown", event => {
        if (event.key === "Escape") clearPhotoPasteSlot();
      });
      document.addEventListener("paste", event => {
        if (event.defaultPrevented || pasteLedgerExcel(event) || pasteFacility(event)) return;
        const slot = state.pasteSlot;
        if (slot && (!slot.button.isConnected || slot.board !== current() || slot.board?.photos[slot.index] !== slot.photo) ||
            document.querySelector("dialog[open]") || !byId("photoViewer").hidden) {
          clearPhotoPasteSlot();
          return;
        }
        if (event.target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return;
        // Without a chosen day, a pasted photo (a KakaoTalk copy on a PC) fills the first empty day of the open board.
        const board = slot ? slot.board : current();
        if (!slot && (!board || !byId("journal-slots").getClientRects().length)) return;
        const files = Array.from(event.clipboardData?.files || []);
        if (!files.some(isImageFile)) return;
        event.preventDefault();
        clearPhotoPasteSlot();
        if (!files.every(isImageFile)) return report("사진 파일만 선택해 주세요.", true);
        if (!slot) void placeWinterPhotos(board, 0, files);
        else if (files.length > 1) void placeWinterPhotos(slot.board, slot.index, files);
        else if (slot.board) void attachPhoto(slot.board, slot.index, slot.photo, files[0]);
        else void attachFirstPhoto(slot.index, files[0]);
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
        if (!event.repeat && !isViewerOpen() && !document.querySelector("dialog[open]")) void output("print");
      });
      window.addEventListener("beforeunload", event => {
        if (!state.failed.size && !Array.from(state.writes.values()).some(Boolean) &&
            !hasNavigationWork()) return;
        event.preventDefault();
        event.returnValue = true;
      });
      bindForecastPlanChecks();
      bindWorkspaceBoardChanges(winterBoardChangeKey, requestStoredWinterBoardRefresh);
      bindWorkspaceResume(() => {
        pendingStoredWinterCatalog = true;
        scheduleStoredWinterBoardRefresh();
      });
    }

    function bindForecastPlanChecks() {
      if (automaticForecastEvidence || !endpoint) return;
      let interval = null;
      const checkForecastPlans = () => {
        if (document.hidden) return;
        const now = Date.now();
        const today = weather.dateKey(now);
        const plan = forecastPlanForDay(today);
        if (now < plan.collectAt || now >= plan.nextReleaseAvailableAt) return;
        const pourDate = weather.addDate(today, 1);
        for (const board of state.boards.values()) {
          if (board.pourDate === pourDate && accessible(board)) void loadAutomatically(board);
        }
      };
      const stop = () => {
        if (interval !== null) window.clearInterval(interval);
        interval = null;
      };
      const start = () => {
        if (document.hidden || interval !== null) return;
        interval = window.setInterval(checkForecastPlans, 30_000);
        checkForecastPlans();
        void loadAutomatically(current());
      };
      document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
      window.addEventListener("pagehide", stop);
      window.addEventListener("pageshow", event => { if (event.persisted) start(); });
      start();
    }

    function hasPendingWork() {
      return [...state.busy].some(task => task !== "cloud" || !backgroundCloudTransfer);
    }

    let startupCloudRefresh = false;
    let cloudImportCommit = null;
    function hasNavigationWork() {
      return [...state.busy].some(task => task !== "cloud" || (!startupCloudRefresh && !backgroundCloudTransfer));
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
        if (hasWorkspaceHandoff) releasePreviewControls();
        elements.mainLayout.inert = false;
      };
      try {
        state.database = await openDatabase();
        const [sites, preferences, linkedBoard] = await Promise.all([
          readAll("sites"), readAll("preferences"), deepLink ? readStoredRecord("boards", deepLink) : null,
        ]);
        // The selected local record can be edited while the catalog and shared changes load.
        winterCatalogLoading = true;
        if (linkedBoard && accessible(linkedBoard)) {
          rememberStoredWinterBoard(linkedBoard);
          const captureId = linkedBoard.lock?.captureId;
          if (captureId) {
            const capture = await readStoredRecord("captures", captureId);
            if (capture) state.captures.set(capture.id, capture);
          }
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
        bindWorkspaceLibrary("hanjung", renderList, newBoard, navigateFromWinter, initialInventory, renderUpdatedInactiveSummerRows);
        observePreview();
        workspaceReady = true;
        scheduleWinterStorage();
        const cachedBoard = state.boards.get(deepLink);
        setActive(cachedBoard && accessible(cachedBoard) ? deepLink : null, false);
        if (!deepLink || current()) report("");
        if (cloud || !deepLink || (cachedBoard && accessible(cachedBoard))) enableWorkspace();
        if (takeWorkspaceNewBoardRequest("hanjung") && !deepLink) newBoard();
        if (winterCatalogLoading) {
          try {
            await loadWinterCatalog();
            // A blank board left from an earlier visit holds nothing and is dropped (discardBlankWinterBoard).
            // The board the address opened goes too (a reload); one 추가 made in this visit (draftDateBoard) stays, and
            // so does another blank board changed in the last two minutes: it may be open in another tab.
            let dropped = false;
            for (const [id, board] of [...state.boards]) {
              const recent = Date.now() - Date.parse(board.changedAt || "") < 120_000;
              if (state.draftDateBoard?.id !== id && (id === deepLink || !recent) && discardBlankWinterBoard(id)) dropped = true;
            }
            if (dropped && state.active && state.boards.get(state.active)?.deletedAt) setActive(null, true);
            else if (dropped) renderList({ reuseRows: true });
            // Another tab may have inserted the linked board after our first keyed read.
            const requested = winterBoardParameter();
            if (!state.active && requested && state.boards.has(requested) && accessible(state.boards.get(requested))) {
              setActive(requested, false);
            }
          } catch (error) {
            winterCatalogUnavailable = true;
            throw error;
          } finally {
            winterCatalogLoading = false;
            renderList();
          }
          scheduleWinterStorage();
        }
        await initializeCloud(enableWorkspace);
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
        } else if (!winterCatalogUnavailable) report(error.message || "기기에서 한중 대지 목록을 읽지 못했습니다.", true);
      } finally {
        enableWorkspace();
      }
    }

    function rememberStoredWinterBoard(board) {
      if (state.boards.has(board.id)) return;
      discardRetainedWinterPhotoView(board.id);
      state.boards.set(board.id, board);
      winterStoredBoardSizes.set(board.id, winterBoardPhotoBytes(board));
      state.versions.set(board.id, board.revision || 0);
    }

    function replaceStoredWinterBoard(board) {
      const id = board.id;
      state.boards.delete(id);
      rememberStoredWinterBoard(board);
      if (state.draftDateBoard?.id === id) state.draftDateBoard = null;
      state.runtimeWeather.delete(id);
    }

    const pendingStoredWinterBoards = new Set();
    let pendingStoredWinterCatalog = false;
    let winterBoardRefreshScheduled = false;

    function requestStoredWinterBoardRefresh(id) {
      if (!id) return;
      pendingStoredWinterBoards.add(id);
      scheduleStoredWinterBoardRefresh();
    }

    function scheduleStoredWinterBoardRefresh() {
      if (document.hidden || !state.database || cloudImportCommit || winterBoardRefreshScheduled ||
          (!pendingStoredWinterCatalog && ![...pendingStoredWinterBoards].some(id => !state.writes.get(id)))) return;
      winterBoardRefreshScheduled = true;
      window.setTimeout(() => void refreshStoredWinterBoards(), 0);
    }

    async function refreshStoredWinterBoards() {
      if (document.hidden) {
        winterBoardRefreshScheduled = false;
        return;
      }
      const updatedBoards = new Set();
      const scanCatalog = pendingStoredWinterCatalog;
      const recoverCatalog = scanCatalog && winterCatalogUnavailable;
      const notifiedIds = new Set([...pendingStoredWinterBoards].filter(id => !state.writes.get(id)));
      pendingStoredWinterCatalog = false;
      notifiedIds.forEach(id => pendingStoredWinterBoards.delete(id));
      try {
        const catalog = new Map();
        if (scanCatalog) {
          const [rows, captures] = await Promise.all([readAll("boards"), recoverCatalog ? readAll("captures") : null]);
          if (captures) {
            rememberStoredWinterCaptures(captures);
            winterCatalogUnavailable = false;
          }
          for (const board of rows) {
            // Keep explicit notifications, but don't defer a second read of an unchanged catalog row.
            if (!notifiedIds.has(board.id) && (board.revision || 0) <= (state.versions.get(board.id) ?? -1)) continue;
            catalog.set(board.id, board);
          }
        }
        for (const id of new Set([...notifiedIds, ...catalog.keys()])) {
          if (cloudImportCommit === id || state.writes.get(id)) {
            pendingStoredWinterBoards.add(id);
            continue;
          }
          if (state.failed.has(id)) continue;
          const board = catalog.get(id) ?? await readStoredRecord("boards", id);
          if (!board || !accessible(board) || (board.revision || 0) <= (state.versions.get(id) ?? -1)) continue;
          const captureId = board.lock?.captureId;
          const capture = captureId && !state.captures.has(captureId) ? await readStoredRecord("captures", captureId) : null;
          if (cloudImportCommit === id || state.writes.get(id)) {
            pendingStoredWinterBoards.add(id);
            continue;
          }
          if (state.failed.has(id) || !accessible(board) ||
              (board.revision || 0) <= (state.versions.get(id) ?? -1)) continue;
          if (capture && accessible(capture)) state.captures.set(capture.id, capture);
          replaceStoredWinterBoard(board);
          updatedBoards.add(id);
        }
      } catch (error) {
        console.warn("Could not refresh a photo board from storage", error);
      } finally {
        winterBoardRefreshScheduled = false;
        scheduleStoredWinterBoardRefresh();
      }
      if (!updatedBoards.size && !(recoverCatalog && !winterCatalogUnavailable)) return;
      const linkedBoard = state.active ? null : winterBoardParameter();
      if (linkedBoard && updatedBoards.has(linkedBoard)) {
        setActive(linkedBoard, false);
      } else if (updatedBoards.has(state.active)) {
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
      rememberStoredWinterCaptures(captures);
    }

    function rememberStoredWinterCaptures(captures) {
      for (const capture of captures) if (!state.captures.has(capture.id)) state.captures.set(capture.id, capture);
    }

    function winterBoardParameter() {
      const query = new URL(location.href).searchParams;
      return query.get("winterBoard") || query.get("board");
    }

    const pendingCloudBoards = new Map();
    const newSharedWinterBoards = new WeakSet();
    // New boards left in this tab before their first upload (sendLeftWinterBoard).
    const leftWinterBoards = new Set();
    // The board whose upload is running (one at a time), so deleting it waits for the upload.
    let syncingWinterBoardId = null;
    let backgroundCloudTransfer = false;
    let cloudWorkTimer = null;
    let cloudRefreshDue = false;
    let cloudReadFailures = 0;
    let nextCloudRead = 0;
    const skippedCloudRevisions = new Map();
    // Quick retries first, then a capped backoff for as long as the failure is retryable.
    const cloudWriteRetryDelays = [1000, 4000, 12000, 30000, 60000, 120000, 300000];
    // Pending mutation IDs that stopped on a non-retryable result (conflict, forbidden, quota).
    const haltedCloudWrites = new Map();
    // When this tab first saw each pending mutation. Another tab gets time to send its own edit.
    const observedCloudPending = new Map();
    // Startup reads the full list directly. Later tab returns, reconnections and selections set this flag.
    let cloudRefreshFull = false;
    let cloudProbeSupported = true;
    let cloudProbeSeen = null;
    let lastCloudCatalogRead = 0;
    let lastCloudCatalogStarted = 0;
    let lastCloudActivity = Date.now();
    let cloudPollTimer = null;
    let cloudPollRunning = false;

    function enqueueCloudBoard(id, scope, delay = 450) {
      if (!scope || scope !== accountScope()) return;
      skippedCloudRevisions.delete(id);
      pendingCloudBoards.set(id, { readyAt: Date.now() + delay, attempts: 0 });
      scheduleCloudWork();
    }

    // Leaving a new board that waits out its quiet minute (opening another board, or leaving the app) sends it now:
    // its part and date are set. It stays marked as left in this tab until it is opened again, so a write still
    // finishing does not hold it back. An upload that stopped (refused, or a conflict to resolve) is not tried again
    // by leaving, as by polling.
    function sendLeftWinterBoard(id) {
      const board = state.boards.get(id);
      const scope = accountScope();
      const pendingId = board?.cloudPending?.scope === scope && !board.recoveredFrom ? board.cloudPending.id : null;
      if (!pendingId || state.failed.has(id) || haltedCloudWrites.get(id) === pendingId || cloudDraftConflicts.get(id) === pendingId) return;
      const heldUntil = winterShareHold(board);
      if (!Number.isFinite(heldUntil) || heldUntil <= Date.now()) return;
      leftWinterBoards.add(id);
      enqueueCloudBoard(id, scope, 0);
    }

    function resumeCloudWrites() {
      const scope = accountScope();
      if (!scope) return;
      for (const board of state.boards.values()) {
        if (board.cloudPending?.scope === scope && !board.recoveredFrom) enqueueCloudBoard(board.id, scope);
      }
    }

    function scheduleCloudWork() {
      clearTimeout(cloudWorkTimer);
      if (!cloud || navigator.onLine === false || state.busy.has("cloud") || cloudPollRunning) return;
      let next = (cloudRefreshDue || requestedDraftRecovery) && !document.hidden ? Date.now() : Infinity;
      for (const job of pendingCloudBoards.values()) next = Math.min(next, job.readyAt);
      if (Number.isFinite(next)) cloudWorkTimer = setTimeout(runCloudWork, Math.max(0, next - Date.now()));
    }

    async function runCloudWork() {
      if (!cloud || state.busy.has("cloud") || cloudPollRunning || navigator.onLine === false) return;
      const entry = [...pendingCloudBoards].find(([, job]) => job.readyAt <= Date.now());
      if (entry) {
        const [id, job] = entry;
        pendingCloudBoards.delete(id);
        const scope = accountScope();
        if (state.writes.get(id)) {
          job.readyAt = Date.now() + 200;
          pendingCloudBoards.set(id, job);
        } else if (!state.failed.has(id)) {
          const retry = await syncBoard(id, scope);
          if (retry && scope === accountScope() && !pendingCloudBoards.has(id)) {
            job.readyAt = Date.now() + cloudWriteRetryDelays[Math.min(job.attempts++, cloudWriteRetryDelays.length - 1)];
            pendingCloudBoards.set(id, job);
          }
        }
      } else if ((cloudRefreshDue || requestedDraftRecovery) && !document.hidden) {
        cloudRefreshDue = false;
        const full = cloudRefreshFull || Boolean(requestedDraftRecovery);
        cloudRefreshFull = false;
        cloudPollRunning = true;
        try {
          await pollCloudBoards(full);
        } finally {
          cloudPollRunning = false;
        }
      }
      scheduleCloudWork();
    }

    function readCloudProbe(value) {
      return typeof value === "string" && /^\d{1,18}:\d{1,18}$/.test(value) ? value : null;
    }

    function cloudReadFailed(error) {
      cloudRefreshDue = false;
      nextCloudRead = error?.terminal ? Infinity : Date.now() + Math.min(60000, 5000 * 2 ** Math.min(++cloudReadFailures, 4));
    }

    // A poll first reads a short room version. The board list is read only when the version
    // differs from the one read before the last list, or once every five minutes.
    async function pollCloudBoards(full) {
      let probe = null;
      const probeStarted = Date.now();
      if (!full && cloudProbeSupported && sharedWinterCatalogReady && !cloudCatalogError) {
        try {
          probe = readCloudProbe(await winterRoomRpc(cloud, "version"));
          if (probe === null) cloudProbeSupported = false;
        } catch (error) {
          // The version only saves a list read. Whether the room can be read is decided by the list below,
          // so a failed version read never ends the poll. A refusal (4xx) turns the version off for this page.
          if (error?.terminal || error?.name === "SyntaxError") cloudProbeSupported = false;
        }
        if (probe !== null && cloudProbeSeen !== null && probe !== cloudProbeSeen) noteCloudActivity(false);
        if (probe !== null && probe === cloudProbeSeen && Date.now() - lastCloudCatalogRead < 300_000 && !selectedCloudBoardBehind()) {
          cloudReadFailures = 0;
          nextCloudRead = 0;
          resumeStalledCloudWrites();
          return;
        }
      }
      const catalogRead = lastCloudCatalogRead;
      if (!await refreshCloudBoards(undefined, true)) return;
      // Record only a version read before the list that just completed.
      if (probe !== null && lastCloudCatalogRead !== catalogRead && lastCloudCatalogStarted >= probeStarted) cloudProbeSeen = probe;
      resumeStalledCloudWrites();
    }

    // Retry shared writes that no job is carrying, after a successful read shows the server is reachable.
    function resumeStalledCloudWrites() {
      const scope = accountScope();
      if (!scope) return;
      const now = Date.now();
      const seen = new Set();
      for (const board of state.boards.values()) {
        const pendingId = board.cloudPending?.scope === scope && !board.recoveredFrom ? board.cloudPending.id : null;
        if (!pendingId) continue;
        seen.add(board.id);
        const observed = observedCloudPending.get(board.id);
        if (observed?.pendingId !== pendingId) {
          observedCloudPending.set(board.id, { pendingId, since: now });
          continue;
        }
        if (now - observed.since < 30_000 || pendingCloudBoards.has(board.id) || state.failed.has(board.id) ||
            state.writes.get(board.id) || haltedCloudWrites.get(board.id) === pendingId ||
            cloudDraftConflicts.get(board.id) === pendingId || winterShareHold(board) > now) continue;
        enqueueCloudBoard(board.id, scope);
      }
      for (const id of observedCloudPending.keys()) if (!seen.has(id)) observedCloudPending.delete(id);
    }

    function cloudPollDelay() {
      const idle = Date.now() - lastCloudActivity;
      return idle < 120_000 ? 5000 : idle < 600_000 ? 15000 : 30000;
    }

    function scheduleCloudPoll() {
      clearTimeout(cloudPollTimer);
      cloudPollTimer = setTimeout(() => {
        requestCloudRefresh(false);
        scheduleCloudPoll();
      }, cloudPollDelay());
    }

    // User input or a remote change keeps the five-second interval for two minutes.
    function noteCloudActivity(input) {
      const now = Date.now();
      const wasIdle = now - lastCloudActivity >= 120_000;
      lastCloudActivity = now;
      if (!wasIdle || !cloud) return;
      if (input) requestCloudRefresh(false);
      scheduleCloudPoll();
    }

    function requestCloudRefresh(full = true) {
      if (!cloud || document.hidden) return;
      if (Date.now() < nextCloudRead && !requestedDraftRecovery) return;
      if (full !== false) cloudRefreshFull = true;
      cloudRefreshDue = true;
      scheduleCloudWork();
    }

    function retryCloudConnection() {
      cloudReadFailures = 0;
      nextCloudRead = 0;
      skippedCloudRevisions.clear();
      resumeCloudWrites();
      requestCloudRefresh();
    }

    function safeSegment(value) {
      if (!/^[a-f0-9-]{36}$/i.test(value || "")) throw new Error("공유 자료의 식별자가 올바르지 않습니다.");
      return value;
    }

    function digestHex(buffer) {
      return crypto.subtle.digest("SHA-256", buffer).then(hash =>
        Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join(""));
    }

    function sharedBoardConflict(message) {
      const error = new Error(message);
      error.name = "CloudBoardConflict";
      return error;
    }

    const roomChunkBytes = 256 * 1024;
    const verifiedRoomBlobs = new WeakMap();

    function encodeRoomChunk(bytes) {
      if (typeof bytes.toBase64 === "function") return bytes.toBase64();
      let binary = "";
      for (let start = 0; start < bytes.length; start += 8192) {
        binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
      }
      return btoa(binary);
    }

    async function uploadAsset(board, blob, kind, previousAsset) {
      const scope = accountScope();
      const bytes = new Uint8Array(await readBlobAsArrayBuffer(blob));
      const hash = await digestHex(bytes);
      const mixed = await digestHex(new TextEncoder().encode(board.id + ":" + kind + ":" + hash));
      const id = mixed.slice(0, 8) + "-" + mixed.slice(8, 12) + "-4" + mixed.slice(13, 16) +
        "-8" + mixed.slice(17, 20) + "-" + mixed.slice(20, 32);
      const asset = { id, path: ["room", safeSegment(board.id), id].join("/"), sha256: hash };
      // The already committed revision and the final save both require a complete
      // asset in this room. Reuse it only after hashing the current local bytes.
      if (previousAsset?.id === id && previousAsset.path === asset.path && previousAsset.sha256 === hash) return asset;
      const [found] = await winterRoomRpc(cloud, "asset_info", { p_id: id });
      if (found) {
        if (found.board_id !== board.id || found.sha256 !== hash || Number(found.byte_size) !== bytes.length) {
          throw sharedBoardConflict("공유 사진 원본의 식별 정보가 일치하지 않습니다.");
        }
        return asset;
      }
      const metadata = { p_id: id, p_board: board.id, p_sha256: hash,
        p_mime: blob.type || "image/jpeg", p_size: bytes.length };
      let complete = false;
      const transferred = await runRoomTransfers(Math.ceil(bytes.length / roomChunkBytes), 3, () => scope === accountScope(), async index => {
        const start = index * roomChunkBytes;
        const confirmed = await winterRoomRpc(cloud, "put_chunk", { ...metadata, p_index: index,
          p_data: encodeRoomChunk(bytes.subarray(start, start + roomChunkBytes)) });
        if (confirmed === true) complete = true;
      });
      if (!transferred || !complete) throw new Error("공유 사진의 원본 저장이 완료되지 않았습니다.");
      return asset;
    }

    // Selected field photos share a single budget of eight reads. Drain outstanding
    // reads on error or navigation before the next board starts its transfer.
    const roomReadLimit = 8;
    async function runRoomTransfers(count, limit, active, transfer) {
      let next = 0, failure = null;
      const keepReading = () => !failure && active();
      async function worker(slot) {
        while (next < count && keepReading()) {
          const index = next++;
          try {
            await transfer(index, slot, keepReading);
          } catch (error) {
            if (!failure) failure = error;
          }
        }
      }
      await Promise.all(Array.from({ length: Math.min(count, limit) }, (_, slot) => worker(slot)));
      if (failure) throw failure;
      return active();
    }

    async function loadAsset(boardId, asset, cached, limit, active) {
      const id = safeSegment(asset?.id);
      if (asset.path !== ["room", safeSegment(boardId), id].join("/")) {
        throw sharedBoardConflict("공유 첨부자료 경로가 대지와 일치하지 않습니다.");
      }
      if (cached?.blob && cached.asset?.path === asset.path && cached.asset?.sha256 === asset.sha256) {
        const stored = cached.blob;
        const portable = isStoredWinterBlob(stored);
        if (!portable && verifiedRoomBlobs.get(stored) === asset.sha256) return stored;
        const bytes = portable ? stored.bytes : await readBlobAsArrayBuffer(stored);
        if (await digestHex(bytes) === asset.sha256) {
          const blob = portable ? restoreWinterStoredBlob(stored) : stored;
          verifiedRoomBlobs.set(blob, asset.sha256);
          return blob;
        }
      }
      const early = prefetchedAssets.get(id);
      if (early) {
        // 미리 받는 중이면 이어서 기다리고, 내용(경로·sha256)이 바뀐 사진이면 버리고 새로 받습니다.
        const same = early.path === asset.path && early.sha256 === asset.sha256;
        early.claimed = same;
        const blob = same ? await early.promise : null;
        releasePrefetchedAsset(id, early);
        if (blob) return blob;
      }
      return fetchRoomAsset(boardId, id, asset, limit, active);
    }

    async function fetchRoomAsset(boardId, id, asset, limit, active) {
      if (!active()) return null;
      const [info] = await winterRoomRpc(cloud, "asset_info", { p_id: id });
      const size = Number(info?.byte_size);
      if (info?.board_id !== boardId || info.sha256 !== asset.sha256 || !Number.isSafeInteger(size) ||
          size <= 0 || size > 30 * 1024 * 1024) throw new Error("공유 첨부자료의 원본 정보를 확인할 수 없습니다.");
      const bytes = new Uint8Array(size);
      const complete = await runRoomTransfers(Math.ceil(size / roomChunkBytes), limit, active, async index => {
        const start = index * roomChunkBytes;
        const chunk = decodeBase64Bytes(await winterRoomRpc(cloud, "get_chunk", { p_id: id, p_index: index }));
        if (chunk.length !== Math.min(roomChunkBytes, size - start)) throw new Error("공유 첨부자료의 일부가 누락됐습니다.");
        bytes.set(chunk, start);
      });
      if (!complete) return null;
      if (await digestHex(bytes) !== asset.sha256) throw new Error("공유 첨부자료의 원본이 일치하지 않습니다.");
      const blob = new Blob([bytes], { type: info.media_type });
      verifiedRoomBlobs.set(blob, asset.sha256);
      return blob;
    }

    // 사본 없는 공유 대지를 처음 열면 사진 받기에 휴대폰 조건 약 1.5초가 걸려(2026-12-17 측정), 누르기 전에 그 대지의
    // 사진을 메모리에만 받아 둡니다: 목록과 열린 대지가 끝난 뒤 한가할 때 사본 없는 최근 대지 3개. 해시를 확인한
    // 내용 고정 자료라 loadAsset이 같은 id·경로·sha256일 때만 쓰고, DB·목록에는 쓰지 않습니다. 데이터 절약·오프라인·숨은 탭·저장 중에는 하지 않고, 실패는 버리고 원래 길로 받습니다.
    const prefetchedAssets = new Map();
    const prefetchedBoards = new Set();
    const PREFETCH_BYTE_LIMIT = 3 * 1024 * 1024;
    let prefetchedBytes = 0, prefetchChain = Promise.resolve(), idlePrefetchStopped = false, idlePrefetchTimer = 0;

    function releasePrefetchedAsset(id, entry) {
      if (prefetchedAssets.get(id) !== entry) return;
      prefetchedAssets.delete(id);
      prefetchedBytes -= entry.size;
    }

    function prefetchAllowed() {
      return Boolean(cloud) && !navigator.connection?.saveData && navigator.onLine !== false && !document.hidden &&
        !state.busy.size && !pendingCloudBoards.size && ![...state.writes.values()].some(Boolean);
    }

    function prefetchWinterBoard(id) {
      if (!id || state.boards.has(id) || prefetchedBoards.has(id) || !sharedWinterCatalog.has(id) || !prefetchAllowed()) return;
      prefetchedBoards.add(id);
      const stopped = () => idlePrefetchStopped || document.hidden;
      prefetchChain = prefetchChain.then(async () => {
        if (stopped() || state.boards.has(id) || !prefetchAllowed()) return;
        const [row] = await winterRoomRpc(cloud, "get", { p_id: id });
        const board = row?.id === id && row.payload?.schema === 1 ? row.payload.board : null;
        if (board?.id !== id || !Array.isArray(board.photos)) return;
        const facility = sharedFacilityRecord(id, board.facility);
        const assets = [...board.photos.map(photo => photo.asset), ...WINTER_FACILITY_KEYS.map(key => facility?.[key]?.asset)];
        for (const asset of assets) {
          if (!asset || stopped() || !prefetchAllowed() || prefetchedBytes >= PREFETCH_BYTE_LIMIT || prefetchedAssets.has(asset.id) ||
              asset.path !== ["room", safeSegment(id), safeSegment(asset.id)].join("/")) continue;
          const entry = { path: asset.path, sha256: asset.sha256, claimed: false, size: 0 };
          // 받기 시작한 사진은 대지를 눌러도 끝까지 받아 둡니다(누른 대지의 사진이면 그대로 씀). 멈춤은 다음 사진부터입니다.
          entry.promise = fetchRoomAsset(id, asset.id, asset, roomReadLimit, () => entry.claimed || !document.hidden)
            .catch(() => null).then(blob => {
              if (prefetchedAssets.get(asset.id) === entry) {
                entry.size = blob?.size || 0;
                prefetchedBytes += entry.size;
                if (!blob) prefetchedAssets.delete(asset.id);
              }
              return blob;
            });
          prefetchedAssets.set(asset.id, entry);
          await entry.promise;
        }
      }).catch(() => {});
    }

    // 목록이 확정된 뒤 한 번, 열린 대지의 사진·미리보기가 끝나고 한가할 때 시작합니다. 대지를 누르면 멈춥니다.
    function scheduleIdlePrefetch(attempt = 0) {
      clearTimeout(idlePrefetchTimer);
      if (idlePrefetchStopped || attempt > 20) return;
      idlePrefetchTimer = setTimeout(() => {
        if (state.previewBuilding || state.pendingPreview || cloudPollRunning || !prefetchAllowed()) {
          scheduleIdlePrefetch(attempt + 1);
          return;
        }
        [...sharedWinterCatalog.values()]
          .filter(item => !item.deletedAt && item.completed > 0 && item.id !== state.active && !state.boards.has(item.id))
          .sort((a, b) => b.pourDate.localeCompare(a.pourDate)).slice(0, 3)
          .forEach(item => prefetchWinterBoard(item.id));
      }, 1500);
    }

    // 마우스를 올리거나 누르기 시작할 때 받는 안은 뺐습니다: 휴대폰 조건에서 0.06초(1.88→1.82초)만 줄었습니다(2026-12-17).
    function bindWinterPrefetch() {
      const stop = () => { idlePrefetchStopped = true; };
      elements.boardList.addEventListener("pointerdown", stop);
      elements.boardList.addEventListener("keydown", stop);
    }

    async function acknowledgeCloudBoard(id, pending, localRevision, remoteRevision) {
      // Link the exact version that reached the server without replacing a newer draft.
      return queue(async () => {
        const saved = await readStoredRecord("boards", id);
        if (!saved || saved.cloudScope !== pending.scope || saved.cloudLink?.remoteRevision > remoteRevision) return;
        const link = { author: pending.scope, remoteRevision, localRevision };
        saved.cloudLink = link;
        if (saved.cloudPending?.id === pending.id) delete saved.cloudPending;
        if (saved.cloudAttempt?.id === pending.id) delete saved.cloudAttempt;
        await write("boards", saved, saved.revision);
        const opened = state.boards.get(id);
        if (opened && opened.cloudScope === pending.scope) {
          opened.cloudLink = link;
          if (opened.cloudPending?.id === pending.id) {
            delete opened.cloudPending;
            if (state.active === id) byId("winter-cloud-error").textContent = "";
          }
        }
        if (cloudDraftConflicts.get(id) === pending.id) {
          cloudDraftConflicts.delete(id);
          if (state.active === id) renderSaveRetry();
        }
      });
    }

    // Site name, pour date and part with all whitespace removed. Empty while the part is blank.
    function winterPourKey(pourDate, part, siteName) {
      const compact = value => String(value ?? "").replace(/\s+/gu, "");
      const partKey = compact(part);
      return partKey && pourDate ? [compact(siteName), String(pourDate), partKey].join("\n") : "";
    }

    // The room tells boards apart only by ID. On 2026-12-04 the same pours, entered separately in two browsers before
    // sharing existed, went up twice. A board that has never reached the room is therefore not added while an active
    // shared board has its site, pour date and part. A blank part (every new board starts blank) is not checked.
    async function sharedPourExists(board) {
      const key = winterPourKey(board.pourDate, board.part, board.site?.name);
      if (!key) return false;
      let found = false;
      await visitSharedCatalog("summaries", rows => {
        found ||= rows.some(row => !row.deleted_at && String(row.id) !== board.id &&
          winterPourKey(row.pour_date, row.part, row.site_name) === key);
      });
      return found;
    }

    // A new board joins the shared list once it is set up (2026-12-11). Until 20261210-6 the 추가 button sent a blank board
    // at once and every keystroke of its part followed: a blank board left behind showed on every device (타설일 12-11),
    // and the check above never saw a new board's part. A board that has never reached the room now waits on this device
    // while its part is blank, and for a minute after its last edit (the stored changedAt, so every tab agrees), so the
    // first upload carries the finished part and date and meets that check. Opening another board or leaving the app
    // (unless the part is still being typed) sends it at once, and so does anything recorded on it once its part is
    // written: a photo or day mark, the curing method, the pour time or a confirmed forecast (with no part they wait,
    // 20261214-1). A board deleted before it went up never goes up.
    const winterShareQuietMs = 60_000;

    // An added day alone is no record (it only keeps the day count), so a blank board with one stays on this device.
    function hasWinterBoardRecord(board) {
      return Boolean(board.lock || board.pendingCapture || board.pouredAt || board.curingMethod ||
        (board.photos || []).some(photo => !availableForWinterPhotoBatch(photo)) ||
        winterFacilitySlots(board).some(hasPhotoAttachment));
    }

    // 0 when the board may go up now; otherwise when it may (Infinity until its part is written).
    // No part, no upload (사용자 지시 2026-12-14 ‘둘 다 막아’). A shared board whose part is cleared keeps its last part
    // in the room until one is written again. A new board waits for its part and the quiet minute (or leaving) even with
    // a photo or day mark in: until 20261214-1 anything recorded sent it at once, blank or with a half-typed part that
    // the same-pour check could not match. Those photos stay on this device meanwhile.
    function winterShareHold(board, leaving = false) {
      const written = Boolean(winterPourKey(board.pourDate, board.part, board.site?.name));
      if (board.cloudLink || board.cloudAttempt) return written || board.deletedAt ? 0 : Infinity;
      if (board.deletedAt || !written) return Infinity;
      const quietAt = Date.parse(board.changedAt) + winterShareQuietMs;
      return !leaving && quietAt > Date.now() ? quietAt : 0;
    }

    // A board that never reached the room, with no upload running, can be deleted on this device alone.
    function isUnsharedWinterBoard(board) {
      return Boolean(board && !board.cloudLink && !board.cloudAttempt && syncingWinterBoardId !== board.id &&
        !state.writes.get(board.id) && !state.failed.has(board.id));
    }

    // The refused board stays a copy on this device with no upload waiting, so admin delete can remove it here.
    // Its next edit asks the room again.
    function keepWinterBoardOnDevice(id, pending) {
      return queue(async () => {
        const saved = await readStoredRecord("boards", id);
        if (saved?.cloudPending?.id !== pending.id) return;
        delete saved.cloudPending;
        delete saved.cloudAttempt;
        await write("boards", saved, saved.revision);
        const opened = state.boards.get(id);
        if (opened?.cloudPending?.id === pending.id) {
          delete opened.cloudPending;
          delete opened.cloudAttempt;
        }
      });
    }

    async function syncBoard(id, author) {
      backgroundCloudTransfer = true;
      state.busy.add("cloud");
      syncingWinterBoardId = id;
      let sentMutation = null;
      let pendingId = null;
      try {
        const copy = restoreWinterStoredRecord("boards", await readStoredRecord("boards", id));
        const pending = copy?.cloudPending;
        if (!copy || pending?.scope !== author || author !== accountScope() || copy.recoveredFrom) return false;
        pendingId = pending.id;
        const heldUntil = winterShareHold(copy, leftWinterBoards.has(id));
        if (heldUntil) {
          // It waits on this device: the next edit, leaving the board, reopening the app or this timer asks again.
          if (Number.isFinite(heldUntil) && !pendingCloudBoards.has(id)) enqueueCloudBoard(id, author, heldUntil - Date.now());
          return false;
        }
        if (copy.photos.some(hasUnavailablePhoto) || winterFacilitySlots(copy).some(hasUnavailablePhoto)) {
          throw sharedBoardConflict("공유 사진의 원본을 확인한 뒤 저장하세요.");
        }
        const localRevision = copy.revision;
        const rowId = safeSegment(id);
        const known = copy.cloudLink;
        // A board made in this tab is created with expected revision zero without asking for it first.
        // The server rejects an ID collision. A retry must query the recorded mutation.
        const firstCreate = newSharedWinterBoards.delete(state.boards.get(id)) && !known && !copy.cloudAttempt &&
          !copy.lock && !copy.photos.some(hasPhotoAttachment) && !winterFacilitySlots(copy).some(hasPhotoAttachment);
        const [remote] = firstCreate ? [] : await winterRoomRpc(cloud, "get", { p_id: rowId });
        if (!remote && known) throw sharedBoardConflict("연결했던 공유 대지를 찾을 수 없습니다. 이 기기의 변경본을 보관했습니다.");
        if (!remote && await sharedPourExists(copy)) {
          await keepWinterBoardOnDevice(id, pending);
          throw sharedBoardConflict("같은 현장·타설일·부위의 대지가 이미 있어 이 대지는 이 기기에만 저장했습니다.");
        }
        if (remote?.mutation_id === pending.id) {
          await acknowledgeCloudBoard(id, pending, localRevision, remote.revision);
          return false;
        }
        const previousAttemptCommitted = copy.cloudAttempt?.scope === author && copy.cloudAttempt.id === remote?.mutation_id;
        if (remote && !previousAttemptCommitted && (known?.author !== author || Number(known.remoteRevision) !== Number(remote.revision))) {
          cloudDraftConflicts.set(id, pending.id);
          if (state.active === id) renderSaveRetry();
          throw sharedBoardConflict("공유본이 다른 기기에서 바뀌었습니다. 현재 초안은 기기에 보관돼 있습니다.");
        }
        const reuseAttachments = pending.titleOnly && remote?.payload?.board?.id === id;
        const photos = reuseAttachments ? remote.payload.board.photos : [];
        if (!reuseAttachments) {
          const previousPhotos = new Map((remote?.payload?.board?.photos || []).map(photo => [photo.id, photo.asset]));
          for (const { blob, ...photo } of copy.photos) {
            photos.push(blob ? { ...photo, asset: await uploadAsset(copy, blob, "photo", previousPhotos.get(photo.id)) } : photo);
          }
        }
        // 보온시설 전경 사진도 일차 사진처럼 원본을 먼저 올리고 asset만 보냅니다. 서버는 photos[]만 검사하므로 올리기가
        // 끝난 뒤에 저장합니다. 제목만 고친 저장은 서버에 있는 것을 그대로 씁니다.
        let facility = reuseAttachments ? remote.payload.board.facility : undefined;
        if (!reuseAttachments && winterFacilitySlots(copy).length) {
          const previousFacility = remote?.payload?.board?.facility || {};
          facility = {};
          for (const key of WINTER_FACILITY_KEYS) {
            const slot = copy.facility[key];
            if (!slot || typeof slot !== "object") continue;
            const { blob, ...photo } = slot;
            const previous = previousFacility[key]?.id === photo.id ? previousFacility[key].asset : undefined;
            facility[key] = blob ? { ...photo, asset: await uploadAsset(copy, blob, "photo", previous) } : photo;
          }
        }
        let capture = reuseAttachments ? remote.payload.capture : undefined;
        const locked = lockedCapture(copy);
        if (copy.lock && !reuseAttachments) {
          if (!locked?.blob) throw new Error("보관된 기상청 캡처를 확인할 수 없습니다.");
          const { blob, detailBlob, asset, detailAsset, cloudScope, ...metadata } = locked;
          const previous = remote?.payload?.capture;
          capture = { ...metadata, asset: await uploadAsset(copy, blob, "screenshot", previous?.asset) };
          if (detailBlob) capture.detailAsset = await uploadAsset(copy, detailBlob, "screenshot", previous?.detailAsset);
        }
        const { pendingCapture, cloudLink, cloudPending, cloudAttempt, revision, cloudScope, facility: _localFacility, ...metadata } = copy;
        if (author !== accountScope()) return false;
        // Keep the mutation identity through a lost reply, tab closure, and subsequent edits.
        // Writing only metadata at the same revision preserves all committed photo and form contents.
        const stillCurrent = await queue(async () => {
          const saved = await readStoredRecord("boards", id);
          if (saved?.cloudPending?.id !== pending.id) return false;
          // The earlier attempt reached the server though its reply was lost. Record that revision before the attempt
          // is replaced, or a failed send of this edit makes the retry read the board as changed on another device
          // (2026-12-11). The local revision of that attempt is unknown; the old one never matches a newer draft.
          if (previousAttemptCommitted && (!saved.cloudLink || Number(saved.cloudLink.remoteRevision) < Number(remote.revision))) {
            const link = { author, remoteRevision: remote.revision, localRevision: saved.cloudLink?.localRevision ?? 0 };
            saved.cloudLink = link;
            const opened = state.boards.get(id);
            if (opened && opened.cloudScope === author) opened.cloudLink = link;
          }
          saved.cloudAttempt = { scope: author, id: pending.id };
          await write("boards", saved, saved.revision);
          return true;
        });
        if (!stillCurrent) return false;
        sentMutation = pending.id;
        const [updated] = await winterRoomRpc(cloud, "save", {
          p_id: rowId, p_expected: remote?.revision || 0, p_mutation: pending.id,
          p_payload: { schema: 1, mutationId: pending.id, board: { ...metadata, photos, ...(facility ? { facility } : {}) }, capture },
        });
        if (!updated) throw sharedBoardConflict("다른 기기에서 먼저 공유 저장했습니다. 이 기기의 내용은 보관돼 있습니다.");
        await acknowledgeCloudBoard(id, pending, localRevision, updated.revision);
      } catch (error) {
        if (author === accountScope()) {
          if (sentMutation && error.status === 409) {
            cloudDraftConflicts.set(id, sentMutation);
            if (state.active === id) renderSaveRetry();
          }
          if (state.active === id) {
            byId("winter-cloud-error").textContent = hasCloudDraftConflict(current())
              ? "같은 대지가 다른 기기에서 바뀌었습니다. 내 초안을 따로 보관하고 공유본을 열 수 있습니다."
              : error.message;
          }
        }
        if (error.name === "CloudBoardConflict" && pendingId) haltedCloudWrites.set(id, pendingId);
        return error.name !== "CloudBoardConflict";
      } finally {
        syncingWinterBoardId = null;
        state.busy.delete("cloud");
        backgroundCloudTransfer = false;
        scheduleStoredWinterBoardRefresh();
      }
      return false;
    }

    let sharedWinterCatalogReady = false;
    let cloudCatalogError = false;
    let prioritizeSharedSelection = false;
    let linkedCatalogRead = null;

    async function visitSharedCatalog(operation, visitPage) {
      let after = "";
      for (;;) {
        const parameters = { p_after: after, p_limit: 100 };
        const page = operation === "summaries" ? await readWinterRoomSummaryPage(cloud, parameters)
          : await winterRoomRpc(cloud, operation, parameters);
        visitPage(page);
        if (page.length < 100) return;
        const next = safeSegment(page[page.length - 1].id);
        if (next <= after) throw new Error("공유 대지 목록의 다음 페이지를 확인할 수 없습니다.");
        after = next;
      }
    }

    async function refreshSharedWinterCatalog() {
      const started = Date.now();
      if (sharedWinterCatalogReady) {
        let count = 0, changed = false;
        await visitSharedCatalog("list", rows => {
          count += rows.length;
          if (rows.some(row => sharedWinterCatalog.get(row.id)?.remoteRevision !== row.revision)) changed = true;
        });
        if (!changed && count === sharedWinterCatalog.size) {
          markServerDeletedCopies();
          if (cloudCatalogError) scheduleWinterList();
          settleWorkspaceHandoffSeason("hanjung", true);
          cloudCatalogError = false;
          lastCloudCatalogStarted = started;
          lastCloudCatalogRead = Date.now();
          await markServerMissingCopies();
          return;
        }
        noteCloudActivity(false);
      }
      const seen = new Set();
      let catalogChanged = false;
      await visitSharedCatalog("summaries", rows => {
        let changed = false;
        for (const row of rows) {
          seen.add(row.id);
          if (sharedWinterCatalog.get(row.id)?.remoteRevision === row.revision) continue;
          changed = true;
          sharedWinterCatalog.set(safeSegment(row.id), {
            id: row.id, summaryOnly: true, remoteRevision: row.revision, pourDate: row.pour_date || "",
            part: row.part || "", site: { name: row.site_name || "", area: row.site_area || "" },
            concreteSpec: row.concrete_spec || "", curingMethod: row.curing_method || "", photos: [],
            ...readWinterSummaryCounts(row), deletedAt: row.deleted_at || "",
          });
        }
        if (changed && !catalogChanged) scheduleWinterList();
        catalogChanged ||= changed;
      });
      // Another device hid the open board: close it here too.
      if (state.active && sharedWinterCatalog.get(state.active)?.deletedAt && !hasUnsavedWinterEdits(state.boards.get(state.active))) {
        setActive(null);
      }
      markServerDeletedCopies();
      for (const id of sharedWinterCatalog.keys()) {
        if (!seen.has(id)) {
          sharedWinterCatalog.delete(id);
          scheduleWinterList();
        }
      }
      if (catalogChanged || !sharedWinterCatalogReady || cloudCatalogError) scheduleWinterList();
      sharedWinterCatalogReady = true;
      scheduleIdlePrefetch();
      settleWorkspaceHandoffSeason("hanjung", true);
      cloudCatalogError = false;
      lastCloudCatalogStarted = started;
      lastCloudCatalogRead = Date.now();
      await markServerMissingCopies();
    }

    // The server removes a board 7 days after the delete mark (hanjung_room_private.purge_hidden_boards).
    // A synced copy on this device takes the mark now, so it does not come back once the server row is gone.
    // A copy with unsaved edits keeps them; its upload then meets the conflict path and is saved as a recovered copy.
    function markServerDeletedCopies() {
      const scope = accountScope();
      for (const [id, summary] of sharedWinterCatalog) {
        if (!summary.deletedAt) continue;
        const local = state.boards.get(id);
        if (!local || local.deletedAt || !accessible(local) || local.recoveredFrom || local.cloudLink?.author !== scope ||
            hasUnsavedWinterEdits(local) || cloudImportCommit === id ||
            [...state.busy].some(task => task.startsWith("photo:" + id + ":"))) continue;
        local.deletedAt = summary.deletedAt;
        updateBoard(local).catch(error => report(error.message, true));
      }
    }

    // The purge keeps nothing of the board (user decision 2026-12-10: no marker is left on the server).
    // A device that did not open the app during those 7 days still holds a synced copy. When the full list lacks it
    // and the server returns no row for it, the copy is taken as deleted as well: the list drops it, its data stays in
    // this browser. Server rows lost by accident would drop the copies the same way (accepted with that decision).
    const missingCopyChecks = new Map();

    function copyMayLeave(board, scope) {
      const id = board.id;
      return Boolean(scope && accessible(board) && !board.deletedAt && !board.recoveredFrom &&
        board.cloudLink?.author === scope && Number(board.cloudLink.remoteRevision) > 0 &&
        !sharedWinterCatalog.has(id) && !state.writes.get(id) && !state.failed.has(id) && !pendingCloudBoards.has(id) &&
        cloudImportCommit !== id && ![...state.busy].some(task => task.startsWith("photo:" + id + ":")) &&
        // An upload waiting to run goes first. One that stopped because the shared board was gone does not hold the copy.
        (!board.cloudPending || haltedCloudWrites.get(id) === board.cloudPending.id));
    }

    async function markServerMissingCopies() {
      const scope = accountScope();
      const now = Date.now();
      for (const board of [...state.boards.values()]) {
        if (!copyMayLeave(board, scope) || now - (missingCopyChecks.get(board.id) || 0) < 60_000) continue;
        missingCopyChecks.set(board.id, now);
        let row;
        try {
          [row] = await winterRoomRpc(cloud, "get", { p_id: safeSegment(board.id) });
        } catch {
          return; // The next list read asks again.
        }
        const local = state.boards.get(board.id);
        if (row || scope !== accountScope() || !local || !copyMayLeave(local, scope)) continue;
        local.deletedAt = new Date().toISOString();
        delete local.cloudPending;
        if (state.active === local.id) setActive(null);
        await updateBoard(local).catch(error => report(error.message, true));
        scheduleWinterList();
      }
    }

    async function readChangedCloudBoards() {
      const fastSelection = prioritizeSharedSelection;
      prioritizeSharedSelection = false;
      if (!fastSelection || !sharedWinterCatalog.has(state.active || winterBoardParameter())) {
        if (linkedCatalogRead) {
          const catalog = linkedCatalogRead;
          linkedCatalogRead = null;
          const error = await catalog;
          if (error) throw error;
        } else await refreshSharedWinterCatalog();
      }
      return selectedCloudBoardBehind() ? [state.active || winterBoardParameter()] : [];
    }

    // The open board differs from the shared list and this tab has not set that revision aside.
    // An import that failed part-way leaves it so. The next poll then reads the list and the board again.
    function selectedCloudBoardBehind() {
      const id = state.active || winterBoardParameter();
      const summary = sharedWinterCatalog.get(id);
      const local = state.boards.get(id);
      return Boolean(summary) && skippedCloudRevisions.get(id) !== summary.remoteRevision &&
        (!(local?.cloudLink?.author === accountScope() && local.cloudLink.remoteRevision === summary.remoteRevision) ||
          retryMissingFacilityPhotos(local, summary.remoteRevision));
    }

    // A copy taken by an app before 보온시설 전경 (20261217-3 and older) keeps the facility record without its photos.
    // Its revision is current, so the open board reads that revision once more in this tab to fetch them.
    const facilityPhotoReads = new Map();

    function retryMissingFacilityPhotos(board, remoteRevision) {
      return Boolean(board && !board.cloudPending && board.cloudLink?.author === accountScope() &&
        facilityPhotoReads.get(board.id) !== remoteRevision &&
        winterFacilitySlots(board).some(slot => slot.asset && !slot.blob));
    }

    function sharedFacilityRecord(boardId, value) {
      if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
      const facility = {};
      for (const key of WINTER_FACILITY_KEYS) {
        const slot = value[key];
        const asset = slot?.asset;
        // A slot whose photo is not this board's own complete asset is left out (an old copy could carry another board's).
        if (!slot || typeof slot !== "object" || Array.isArray(slot) || typeof slot.id !== "string" || !asset ||
            !/^[a-f0-9-]{36}$/i.test(asset.id || "") || asset.path !== ["room", boardId, asset.id].join("/") ||
            !/^[a-f0-9]{64}$/.test(asset.sha256 || "")) continue;
        const { blob, ...record } = slot;
        facility[key] = record;
      }
      return Object.keys(facility).length ? facility : undefined;
    }

    async function prepareCloudDraftBackup(local, incomingCapture, pendingId) {
      const saved = await readStoredRecord("boards", local.id);
      if (saved?.cloudPending?.id !== pendingId || saved.cloudScope !== accountScope()) {
        throw Object.assign(new Error("기기에 저장한 초안이 바뀌었습니다."), { name: "BoardRevisionConflict" });
      }
      const draft = { ...saved, id: newBoardId(), recoveredFrom: local.id, revision: 1, changedAt: new Date().toISOString() };
      delete draft.cloudLink;
      delete draft.cloudPending;
      delete draft.cloudAttempt;
      // A remote capture may replace a record with the same ID. Give the local draft its original bytes.
      let capture = null;
      const captureId = incomingCapture?.id;
      if (captureId && (draft.lock?.captureId === captureId || draft.pendingCapture?.reuseId === captureId)) {
        const stored = await readStoredRecord("captures", captureId);
        if (!stored?.blob || !accessible(stored)) throw new Error("기기에 저장한 기상 캡처를 확인할 수 없습니다.");
        capture = { ...stored, id: newId() };
        if (draft.lock?.captureId === captureId) draft.lock = { ...draft.lock, captureId: capture.id };
        if (draft.pendingCapture?.reuseId === captureId) draft.pendingCapture = { ...draft.pendingCapture, reuseId: capture.id };
      }
      // Recovery is user initiated. Prepare portable bytes before opening the single IndexedDB transaction.
      const [storedDraft, storedCapture] = await Promise.all([
        encodeWinterStoredRecord("boards", draft), capture && encodeWinterStoredRecord("captures", capture),
      ]);
      return { board: storedDraft, capture: storedCapture, pendingId };
    }

    async function readLinkedWinterDetail(room, id) {
      const start = window.workspaceLinkedWinterRead;
      if (start && (start.id !== id || start.key !== room.key || !start.matches())) start.close();
      if (start?.id === id && start.key === room.key && start.matches() && !start.taken) {
        start.taken = true;
        const result = await start.result;
        if (result && start.matches()) {
          if (result.error) throw result.error.status ? winterRoomResponseError(result.error.status, result.error.code) : result.error;
          return result.rows;
        }
      }
      if (room.key !== window.HANJUNG_CONFIG?.publicRoomKey) throw new Error("현장 공유 주소가 바뀌었습니다.");
      return winterRoomRpc(room, "get", { p_id: id });
    }

    // importIds: 타설 엑셀 한꺼번에 채우기가 고른 공유 대지들(선택과 관계없이 같은 길로 이 기기에 받음, 2026-12-22).
    async function refreshCloudBoards(onSelectedReady, background = false, importIds = null) {
      if (!cloud || state.busy.has("cloud")) return;
      const author = accountScope();
      const recovery = importIds ? null : requestedDraftRecovery;
      let recoveryError = "";
      backgroundCloudTransfer = background || typeof onSelectedReady === "function";
      startupCloudRefresh = typeof onSelectedReady === "function";
      const linkedId = winterBoardParameter();
      const openLinkFirst = startupCloudRefresh && !sharedWinterCatalogReady && !state.boards.has(linkedId) &&
        /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(linkedId || "");
      state.busy.add("cloud");
      let refreshed = false;
      try {
        const selected = linkedId;
        const ids = importIds ? [...importIds] : recovery ? (recovery.id === state.active && recovery.scope === author ? [recovery.id] : []) :
          openLinkFirst ? [linkedId] : await readChangedCloudBoards();
        const imported = new Set();
        let displayedDuringRefresh = null;
        for (const id of ids) {
          const detail = openLinkFirst ? readLinkedWinterDetail(cloud, id) : winterRoomRpc(cloud, "get", { p_id: id });
          if (openLinkFirst) {
            // The full list can arrive while the named board's photos download.
            // The next refresh consumes this same read, including a catalog error.
            linkedCatalogRead = refreshSharedWinterCatalog().then(() => null, error => error);
          }
          const [row] = await detail;
          const stillSelected = () => importIds ? accountScope() === author : (state.active || winterBoardParameter()) === id;
          if (!stillSelected()) continue;
          if (!row || row.id !== id) {
            if (row) throw new Error("선택한 공유 대지를 확인할 수 없습니다.");
            if (sharedWinterCatalog.delete(id)) scheduleWinterList();
            continue;
          }
          const payload = row.payload;
          if (payload?.schema !== 1 || payload.board?.id !== row.id || !Array.isArray(payload.board?.photos)) continue;
          const local = state.boards.get(row.id);
          const previous = local?.cloudLink;
          if (local?.cloudPending?.scope === author && local.cloudPending.id === row.mutation_id) {
            await acknowledgeCloudBoard(row.id, local.cloudPending, state.versions.get(row.id), row.revision);
            continue;
          }
          if (previous?.author === author && previous?.remoteRevision === row.revision) {
            if (!retryMissingFacilityPhotos(local, row.revision)) {
              if (row.id === selected && state.active === selected) onSelectedReady?.();
              continue;
            }
            facilityPhotoReads.set(row.id, row.revision);
          }
          const recovering = recovery?.id === row.id && hasCloudDraftConflict(local) && local.cloudPending.id === recovery.pendingId;
          if (!recovering && local && (local.cloudPending || previous?.author !== author || previous.localRevision !== state.versions.get(row.id) ||
              state.writes.get(row.id) || state.failed.has(row.id) || ledgerDirty.has(local))) {
            if (!state.writes.get(row.id) && !pendingCloudBoards.has(row.id)) skippedCloudRevisions.set(row.id, row.revision);
            continue;
          }
          const canImport = () => stillSelected() && !state.writes.get(row.id) && !state.failed.has(row.id) && state.boards.get(row.id) === local &&
            !(local && ledgerDirty.has(local)) &&
            (!local || (recovering ? local.cloudPending?.id === recovery.pendingId && state.versions.get(row.id) === recovery.revision :
              previous.localRevision === state.versions.get(row.id))) &&
            ![...state.busy].some(task => task.startsWith("photo:" + row.id + ":"));
          try {
            const board = payload.board;
            delete board.cloudPending;
            delete board.cloudLink;
            delete board.cloudAttempt;
            delete board.pendingCapture;
            const localPhotos = new Map(local?.photos.map(photo => [photo.id, photo]));
            const attachments = board.photos.filter(photo => photo.asset).map(photo => ({
              target: photo, key: "blob", asset: photo.asset, cached: localPhotos.get(photo.id),
            }));
            const facility = sharedFacilityRecord(board.id, board.facility);
            if (facility) board.facility = facility;
            else delete board.facility;
            for (const key of WINTER_FACILITY_KEYS) {
              const slot = facility?.[key];
              if (slot) attachments.push({ target: slot, key: "blob", asset: slot.asset, cached: local?.facility?.[key] });
            }
            const item = payload.capture;
            const cached = item && state.captures.get(item.id);
            const previousCapture = accessible(cached) ? cached : null;
            const capture = item?.asset ? { ...item, cloudScope: author } : null;
            if (capture) attachments.push({ target: capture, key: "blob", asset: item.asset, cached: previousCapture });
            if (capture && item.detailAsset) {
              attachments.push({ target: capture, key: "detailBlob", asset: item.detailAsset,
                cached: previousCapture && { asset: previousCapture.detailAsset, blob: previousCapture.detailBlob } });
            }
            // Limit large per-file buffers on phones, including the weather evidence.
            const files = Math.min(3, attachments.length);
            const active = () => stillSelected() && accountScope() === author;
            const complete = await runRoomTransfers(attachments.length, files, active, async (index, slot, keepReading) => {
              const { target, key, asset, cached } = attachments[index];
              const limit = Math.floor(roomReadLimit / files) + Number(slot < roomReadLimit % files);
              target[key] = await loadAsset(board.id, asset, cached, limit, keepReading);
            });
            if (!complete) continue;
            if (accountScope() !== author) break;
            const saved = await queue(async () => {
              if (accountScope() !== author || !canImport()) return false;
              const prior = state.versions.get(row.id) || 0;
              board.revision = prior + 1;
              board.cloudLink = { author, remoteRevision: row.revision, localRevision: board.revision };
              board.cloudScope = author;
              const layout = elements.mainLayout;
              const forecastInput = byId("forecastAreaInput");
              const wasInert = layout.inert;
              const wasForecastDisabled = forecastInput.disabled;
              const freezeEditor = state.active === row.id;
              cloudImportCommit = row.id;
              if (freezeEditor) {
                layout.inert = true;
                forecastInput.disabled = true;
              }
              try {
                const backup = recovering ? await prepareCloudDraftBackup(local, capture, recovery.pendingId) : null;
                if (backup && (accountScope() !== author || !canImport())) return false;
                await write("boards", board, prior, capture ? { capture, replace: true } : null, null, false, backup);
                if (backup) {
                  if (backup.capture) state.captures.set(backup.capture.id, backup.capture);
                  rememberStoredWinterBoard(backup.board);
                  publishWorkspaceBoardChange(winterBoardChangeKey, backup.board.id, backup.board.revision);
                }
                cloudDraftConflicts.delete(board.id);
                if (capture) state.captures.set(capture.id, capture);
                state.boards.delete(board.id);
                rememberStoredWinterBoard(board);
                if (state.draftDateBoard?.id === board.id) state.draftDateBoard = null;
                state.runtimeWeather.delete(board.id);
                publishWorkspaceBoardChange(winterBoardChangeKey, board.id, board.revision);
                scheduleWinterStorage();
              } finally {
                cloudImportCommit = null;
                scheduleStoredWinterBoardRefresh();
                if (freezeEditor) {
                  layout.inert = wasInert;
                  forecastInput.disabled = wasForecastDisabled;
                }
              }
              if (board.id === state.active || (board.id === winterBoardParameter() && !state.active)) {
                setActive(board.id, false, { imported: true });
                if (recovering) byId("winter-cloud-error").textContent = "";
                report(recovering ? "내 초안을 이 기기의 복구본으로 보관하고 최신 공유본을 열었습니다." : "");
                displayedDuringRefresh = board;
              }
              return true;
            });
            if (!saved) continue;
            imported.add(board.id);
            if (board.id !== state.active) scheduleWinterList();
            if (board.id === selected && displayedDuringRefresh === board) onSelectedReady?.();
          } catch (error) {
            if (recovering && error?.name === "QuotaExceededError") {
              recoveryError = "저장 공간이 부족해 공유본을 열지 못했습니다. 이 기기에 공간을 확보한 뒤 다시 시도해 주세요.";
            }
            if (error?.name === "BoardRevisionConflict") {
              requestStoredWinterBoardRefresh(row.id);
            } else {
              if (error?.terminal) skippedCloudRevisions.set(row.id, row.revision);
              if (stillSelected() && !recovering && !importIds) report("공유본을 이 기기에 보관하지 못했습니다.", true);
              console.warn("Could not import a shared winter board", error);
            }
          }
        }
        const id = state.active || winterBoardParameter();
        if (id && state.boards.has(id) && (!state.active || (imported.has(id) && displayedDuringRefresh !== current()))) setActive(id, false);
        else if ((!background || imported.size) && !displayedDuringRefresh) renderList({ reuseRows: true });
        cloudReadFailures = 0;
        nextCloudRead = 0;
        refreshed = true;
      } catch (error) {
        cloudCatalogError = true;
        scheduleWinterList();
        cloudReadFailed(error);
      } finally {
        if (recovery && requestedDraftRecovery === recovery) {
          requestedDraftRecovery = null;
          renderSaveRetry();
          if (state.active === recovery.id && hasCloudDraftConflict(current())) {
            report(recoveryError || "공유본을 열지 못했습니다. 내 초안은 보관돼 있습니다. 다시 시도해 주세요.", true);
          }
        }
        state.busy.delete("cloud");
        backgroundCloudTransfer = false;
        startupCloudRefresh = false;
        if (typeof onSelectedReady === "function" && window.workspaceLinkedWinterRead) {
          window.workspaceLinkedWinterRead.close();
          delete window.workspaceLinkedWinterRead;
        }
        if (openLinkFirst) cloudRefreshDue = true;
        scheduleStoredWinterBoardRefresh();
        scheduleCloudWork();
      }
      return refreshed;
    }

    // Boards kept only on a device before sharing began are not sent in bulk on opening (the PC copy did so until
    // 2026-12-10 and sent the same pours twice). Such a board goes up when it is edited, through the check in syncBoard.
    async function initializeCloud(onSelectedReady) {
      if (!cloud) return;
      bindWorkspaceResume(requestCloudRefresh);
      bindWinterPrefetch();
      window.addEventListener("online", retryCloudConnection);
      for (const type of ["pointerdown", "keydown", "input"]) {
        window.addEventListener(type, () => noteCloudActivity(true), { capture: true, passive: true });
      }
      scheduleCloudPoll();
      resumeCloudWrites();
      await refreshCloudBoards(onSelectedReady);
    }

    void initialize();
  })();
}
