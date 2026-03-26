import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function required(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing required environment variable: ${name}`);
  return val;
}

function optional(name: string, fallback: string): string {
  return process.env[name] || fallback;
}

export const config = {
  sharepoint: {
    tenantId: required('SHAREPOINT_TENANT_ID'),
    clientId: required('SHAREPOINT_CLIENT_ID'),
    clientSecret: required('SHAREPOINT_CLIENT_SECRET'),
    siteId: required('SHAREPOINT_SITE_ID'),
    driveId: required('SHAREPOINT_DRIVE_ID'),
    folderPath: optional('SHAREPOINT_FOLDER_PATH', '/Blogs & Cases'),
  },
  watchFolder: optional('WATCH_FOLDER', './watch'),
  clickup: {
    apiToken: required('CLICKUP_API_TOKEN'),
    listId: required('CLICKUP_LIST_ID'),
    assigneeId: required('CLICKUP_ASSIGNEE_ID'),
    pollInterval: parseInt(optional('CLICKUP_POLL_INTERVAL', '300000'), 10),
  },
  hubspot: {
    accessToken: required('HUBSPOT_ACCESS_TOKEN'),
    blogGroupId: optional('HUBSPOT_BLOG_GROUP_ID', ''),
  },
  smtp: {
    host: optional('SMTP_HOST', 'smtp.example.com'),
    port: parseInt(optional('SMTP_PORT', '587'), 10),
    user: optional('SMTP_USER', ''),
    pass: optional('SMTP_PASS', ''),
  },
  notifyEmail: optional('NOTIFY_EMAIL', 'maxime@example.com'),
  googleTranslateApiKey: optional('GOOGLE_TRANSLATE_API_KEY', ''),
};

export function loadConfigSafe(): typeof config | null {
  try {
    return config;
  } catch {
    return null;
  }
}
