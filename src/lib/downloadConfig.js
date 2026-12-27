/**
 * SINGLE SETTING FOR THE ANDROID APK DOWNLOAD LINK.
 *
 * Paste your public Google Drive download URL between the quotes below,
 * commit, and push to main to enable the "Download app" button everywhere.
 * While this string is empty, buttons stay disabled and show
 * "Download coming soon".
 */
export const APK_DOWNLOAD_URL =
  'https://drive.google.com/file/d/110LIpdu3ACTtrVB3YAjnPaEL7ngK2Lom/view?usp=sharing';

export const LUSTRE_RELEASE = {
  version: '1.7.1',
  buildNumber: 16,
  packageId: 'dev.uselustre.lustre',
  minAndroid: 'Android 6.0+ (API 23)',
};
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=dev.uselustre.lustre';
export const PLAY_TESTING_URL = 'https://play.google.com/apps/testing/dev.uselustre.lustre';

export const LUSTRE_CONTACT_WHATSAPP = '+91 98315 41520';
export const LUSTRE_CONTACT_WHATSAPP_URL = 'https://wa.me/919831541520';
export const LUSTRE_CONTACT_EMAIL = 'connectlustre@gmail.com';
export const LUSTRE_CONTACT_INSTAGRAM = '@connectlustre';
export const LUSTRE_CONTACT_INSTAGRAM_URL = 'https://instagram.com/connectlustre';
export const LUSTRE_DOWNLOAD_PAGE_URL = 'https://connectlustre.pages.dev/download';

export const hasApkDownloadUrl = () =>
  typeof APK_DOWNLOAD_URL === 'string' && APK_DOWNLOAD_URL.trim().startsWith('http');
