export const LUSTRE_RELEASE = {
  version: '1.1.1',
  buildNumber: 4,
  packageId: 'dev.uselustre.lustre',
  minAndroid: 'Android 7.0+ (API 24)',
  releasedAt: 'December 2026',
  signerSha256: 'F2:65:F6:2E:D8:8C:45:0C:15:2C:3A:2C:BE:E1:D2:E2:0F:64:0B:D4:1C:D5:19:27:39:38:6F:FC:2B:61:DE:76',
  checksumsFile: '/downloads/lustre-v1.1.1-checksums.txt',
  variants: [
    {
      id: 'arm64-v8a',
      label: 'Android APK (64-bit · Recommended)',
      shortLabel: 'arm64-v8a',
      size: '30.9 MB',
      filename: 'lustre-v1.1.1-arm64.apk',
      sha256: '6349960569ddadc6cb80a8348f51938b16ccacea9317ad32fba73c2f072e69b7',
      downloadPath: '/api/download?arch=arm64-v8a',
      fallbackGithubUrl:
        'https://github.com/UNENDLESSGlobal/lustre-website/releases/download/v1.1.1/lustre-v1.1.1-arm64.apk',
    },
    {
      id: 'armeabi-v7a',
      label: 'Android APK (32-bit Legacy Devices)',
      shortLabel: 'armeabi-v7a',
      size: '27.3 MB',
      filename: 'lustre-v1.1.1-armeabi-v7a.apk',
      sha256: 'See lustre-v1.1.1-checksums.txt',
      downloadPath: '/api/download?arch=armeabi-v7a',
      fallbackGithubUrl:
        'https://github.com/UNENDLESSGlobal/lustre-website/releases/download/v1.1.1/lustre-v1.1.1-armeabi-v7a.apk',
    },
    {
      id: 'universal',
      label: 'Universal APK (All Architectures)',
      shortLabel: 'Universal',
      size: '85.7 MB',
      filename: 'lustre-v1.1.1-universal.apk',
      sha256: 'fd5a25757ae1fadbb3c314ff77f3b49d143cb7338ae789e1a24dd8ee96849169',
      downloadPath: '/api/download?arch=universal',
      fallbackGithubUrl:
        'https://github.com/UNENDLESSGlobal/lustre-website/releases/download/v1.1.1/lustre-v1.1.1-universal.apk',
    },
  ],
};

export const LUSTRE_CONTACT_EMAIL = 'unendless.global@gmail.com';
export const LUSTRE_DOWNLOAD_PAGE_URL = 'https://uselustre.pages.dev/download';
