import { authorizedFetch } from '@/integrations/auth/identity';
import { STORAGE_KEYS } from '@/shared/constants';
import { ACTION_LOG_SHEET, USER_PROFILE_SHEET, ACTION_LOG_HEADERS, USER_PROFILE_HEADERS } from './sheets-schema';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

async function getSheetsId(): Promise<string | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.SHEETS_ID);
  return stored[STORAGE_KEYS.SHEETS_ID] ?? null;
}

async function addSheetTab(sheetsId: string, title: string, headers: string[]): Promise<void> {
  const addRes = await authorizedFetch(`${SHEETS_BASE}/${sheetsId}:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({ requests: [{ addSheet: { properties: { title } } }] }),
  });
  if (!addRes.ok) {
    const body = await addRes.text();
    if (!body.includes('already exists')) throw new Error(`Failed to add sheet tab ${title}: ${body}`);
  }
  await authorizedFetch(
    `${SHEETS_BASE}/${sheetsId}/values/${title}!A1?valueInputOption=USER_ENTERED`,
    { method: 'PUT', body: JSON.stringify({ values: [headers] }) },
  );
}

export async function ensureSheetsExists(): Promise<string> {
  let sheetsId = await getSheetsId();
  if (sheetsId) return sheetsId;

  // Create a new spreadsheet on first run
  const response = await authorizedFetch(SHEETS_BASE, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: 'Meet AI Agent Log' },
      sheets: [
        {
          properties: { title: ACTION_LOG_SHEET },
          data: [{ rowData: [{ values: ACTION_LOG_HEADERS.map((h) => ({ userEnteredValue: { stringValue: h } })) }] }],
        },
        {
          properties: { title: USER_PROFILE_SHEET },
          data: [{ rowData: [{ values: USER_PROFILE_HEADERS.map((h) => ({ userEnteredValue: { stringValue: h } })) }] }],
        },
      ],
    }),
  });

  if (!response.ok) throw new Error(`Failed to create spreadsheet: ${await response.text()}`);
  const data = await response.json();
  sheetsId = data.spreadsheetId as string;
  await chrome.storage.local.set({ [STORAGE_KEYS.SHEETS_ID]: sheetsId });
  return sheetsId;
}

export async function appendActionLogRow(values: string[]): Promise<void> {
  const sheetsId = await getSheetsId();
  if (!sheetsId) return;

  const doAppend = () =>
    authorizedFetch(
      `${SHEETS_BASE}/${sheetsId}/values/${ACTION_LOG_SHEET}!A1:append?valueInputOption=USER_ENTERED`,
      { method: 'POST', body: JSON.stringify({ values: [values] }) },
    );

  let response = await doAppend();

  if (!response.ok) {
    const body = await response.text();
    if (response.status === 400 && body.includes('Unable to parse range')) {
      await addSheetTab(sheetsId, ACTION_LOG_SHEET, ACTION_LOG_HEADERS);
      response = await doAppend();
      if (!response.ok) throw new Error(`Sheets append error ${response.status}: ${await response.text()}`);
      return;
    }
    throw new Error(`Sheets append error ${response.status}: ${body}`);
  }
}

export async function upsertUserProfile(values: string[]): Promise<void> {
  const sheetsId = await getSheetsId();
  if (!sheetsId) return;

  const response = await authorizedFetch(
    `${SHEETS_BASE}/${sheetsId}/values/${USER_PROFILE_SHEET}!A2:D2?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [values] }),
    }
  );

  if (!response.ok) {
    throw new Error(`Sheets upsert error ${response.status}: ${await response.text()}`);
  }
}
