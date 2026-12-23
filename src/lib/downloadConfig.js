/**
 * SINGLE SETTING FOR THE ANDROID APK DOWNLOAD LINK.
 *
 * Paste your public Google Drive download URL between the quotes below,
 * commit, and push to main to enable the "Download app" button everywhere.
 * While this string is empty, buttons stay disabled and show
 * "Download coming soon".
 */
export const APK_DOWNLOAD_URL = '';

export const LUSTRE_RELEASE = {
  version: '1.5.0',
  buildNumber: 11,
  packageId: 'dev.uselustre.lustre',
  minAndroid: 'Android 6.0+ (API 23)',
};

export const LUSTRE_CONTACT_WHATSAPP = '+91 98315 41520';
export const LUSTRE_CONTACT_WHATSAPP_URL = 'https://wa.me/919831541520';
export const LUSTRE_CONTACT_EMAIL = 'connectlustre@gmail.com';
export const LUSTRE_CONTACT_INSTAGRAM = '@connectlustre';
export const LUSTRE_CONTACT_INSTAGRAM_URL = 'https://instagram.com/connectlustre';
export const LUSTRE_DOWNLOAD_PAGE_URL = 'https://uselustre.pages.dev/download';

export const hasApkDownloadUrl = () =>
  typeof APK_DOWNLOAD_URL === 'string' && APK_DOWNLOAD_URL.trim().startsWith('http');
