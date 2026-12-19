export const LUSTRE_RELEASE = {
  version: '1.1.2',
  buildNumber: 5,
  packageId: 'dev.uselustre.lustre',
  minAndroid: 'Android 7.0+ (API 24)',
  releasedAt: 'December 2026',
  signerSha256: 'F2:65:F6:2E:D8:8C:45:0C:15:2C:3A:2C:BE:E1:D2:E2:0F:64:0B:D4:1C:D5:19:27:39:38:6F:FC:2B:61:DE:76',
  checksumsFile: '/downloads/lustre-v1.1.2-checksums.txt',
  variants: [
    {
      id: 'arm64-v8a',
      label: 'Android APK (64-bit · Recommended)',
      shortLabel: 'arm64-v8a',
      size: '30.9 MB',
      filename: 'lustre-v1.1.2-arm64.apk',
      sha256: '205914a63f25ee2440ed0a9f321da333d54baf5d818d549e91bef6d25fb6baa5',
      downloadPath: '/api/download?arch=arm64-v8a',
      fallbackGithubUrl:
        'https://github.com/UNENDLESSGlobal/lustre-website/releases/download/v1.1.2/lustre-v1.1.2-arm64.apk',
    },
    {
      id: 'armeabi-v7a',
      label: 'Android APK (32-bit Legacy Devices)',
      shortLabel: 'armeabi-v7a',
      size: '27.3 MB',
      filename: 'lustre-v1.1.2-armeabi-v7a.apk',
      sha256: 'c5a54a6a3cc859c01ec5959ab2bae021da34a7769a55a460f4f674f0d8b5db6c',
      downloadPath: '/api/download?arch=armeabi-v7a',
      fallbackGithubUrl:
        'https://github.com/UNENDLESSGlobal/lustre-website/releases/download/v1.1.2/lustre-v1.1.2-armeabi-v7a.apk',
    },
    {
      id: 'universal',
      label: 'Universal APK (All Architectures)',
      shortLabel: 'Universal',
      size: '85.8 MB',
      filename: 'lustre-v1.1.2-universal.apk',
      sha256: '45e8981bb8c6ff40e680b203e4dca90ea8ba27c80f03c6e8812ef06eb5b216e',
      downloadPath: '/api/download?arch=universal',
      fallbackGithubUrl:
        'https://github.com/UNENDLESSGlobal/lustre-website/releases/download/v1.1.2/lustre-v1.1.2-universal.apk',
    },
  ],
};

export const LUSTRE_CONTACT_EMAIL = 'unendless.global@gmail.com';
export const LUSTRE_DOWNLOAD_PAGE_URL = 'https://uselustre.pages.dev/download';
