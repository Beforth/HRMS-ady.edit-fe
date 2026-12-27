/** Addresses Django answers (files, exports, print pages). Keep in step with vercel.json and vite.config.ts. */
export const SERVER_PATH = /^\/(api|static|media|pwa|ws|admin|intranet|audit-logs|settings\/backup-restore)\/|\/(export|print|bulk-print|template|resume-download|additional-document-download)\/?(\?|$)/
