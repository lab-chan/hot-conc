window.CONCRETE_PHOTO_CONFIG = {
  supabaseUrl: "https://fgktnhtcswxczbnrfbai.supabase.co",
  supabaseAnonKey: "sb_publishable_ihdcdu0I86TT-Ku274tc8g_FMbmQSQv",
  bucket: "curing-photos",
};

// 공개 앱 방문자가 함께 사용하는 한중 사진대지입니다.
window.HANJUNG_CONFIG = Object.freeze({
  supabaseUrl: window.CONCRETE_PHOTO_CONFIG.supabaseUrl,
  supabasePublishableKey: window.CONCRETE_PHOTO_CONFIG.supabaseAnonKey,
  publicRoomKey: "6d7bacf6070cdeb03dca1a54d29fbb7b30fef01e0ccb086cd22ab598f2023e7d",
  weatherCaptureAreas: [
    "세종특별자치시 장군면",
    "세종특별자치시 연서면",
  ],
  weatherUrl: "",
  forecastEvidenceDatabase: true,
  forecastEvidenceFrom: "",
  forecastEvidenceArchiveUrl: "",
  forecastEvidenceLocalOnHosted: false,
});
