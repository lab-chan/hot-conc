window.CONCRETE_PHOTO_CONFIG = {
  supabaseUrl: "https://fgktnhtcswxczbnrfbai.supabase.co",
  supabaseAnonKey: "sb_publishable_ihdcdu0I86TT-Ku274tc8g_FMbmQSQv",
  bucket: "curing-photos",
};

// 한중 시험 환경 검증이 끝난 뒤 연결 정보를 설정합니다. 비어 있으면 기기에 저장합니다.
window.HANJUNG_CONFIG = Object.freeze({
  supabaseUrl: "",
  supabasePublishableKey: "",
  weatherCaptureAreas: [
    "세종특별자치시 장군면",
    "세종특별자치시 연서면",
  ],
  forecastEvidenceFrom: "",
  forecastEvidenceArchiveUrl: "https://lab-chan.github.io/hanjung-weather-archive/evidence/",
});
