import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { ensureSheetsExists } from '@/persistence/sheets-client';
import { getAuthToken } from '@/integrations/auth/identity';
import '../sidepanel/styles.css';

const GEMINI_MODELS = [
  { value: 'gemini-2.0-flash',        label: 'Gemini 2.0 Flash (recommended)' },
  { value: 'gemini-2.0-flash-lite',   label: 'Gemini 2.0 Flash Lite (generous free tier)' },
  { value: 'gemini-2.5-flash',        label: 'Gemini 2.5 Flash (latest, free tier available)' },
] as const;

const GROQ_MODELS = [
  { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B (recommended — 14,400 req/day free)' },
  { value: 'llama-3.1-8b-instant',    label: 'Llama 3.1 8B (fastest, highest limits)' },
  { value: 'gemma2-9b-it',            label: 'Gemma 2 9B (Google model via Groq)' },
] as const;

interface Settings {
  aiProvider: 'gemini' | 'groq';
  geminiApiKey: string;
  geminiModel: string;
  groqApiKey: string;
  groqModel: string;
  sheetsId: string;
  integrationsEnabled: { calendar: boolean; gmail: boolean; jira: boolean; slack: boolean };
}

function OptionsApp() {
  const [settings, setSettings] = useState<Settings>({
    aiProvider: 'groq',
    geminiApiKey: '',
    geminiModel: 'gemini-2.0-flash',
    groqApiKey: '',
    groqModel: 'llama-3.3-70b-versatile',
    sheetsId: '',
    integrationsEnabled: { calendar: true, gmail: true, jira: false, slack: false },
  });
  const [saved, setSaved] = useState(false);
  const [sheetsStatus, setSheetsStatus] = useState('');

  useEffect(() => {
    chrome.storage.local.get(
      ['aiProvider', 'geminiApiKey', 'geminiModel', 'groqApiKey', 'groqModel', 'sheetsId', 'integrationsEnabled'],
      (data) => {
        setSettings({
          aiProvider: data.aiProvider ?? 'groq',
          geminiApiKey: data.geminiApiKey ?? '',
          geminiModel: data.geminiModel ?? 'gemini-2.0-flash',
          groqApiKey: data.groqApiKey ?? '',
          groqModel: data.groqModel ?? 'llama-3.3-70b-versatile',
          sheetsId: data.sheetsId ?? '',
          integrationsEnabled: data.integrationsEnabled ?? { calendar: true, gmail: true, jira: false, slack: false },
        });
      }
    );
  }, []);

  const handleSave = async () => {
    await chrome.storage.local.set({
      aiProvider: settings.aiProvider,
      geminiApiKey: settings.geminiApiKey,
      geminiModel: settings.geminiModel,
      groqApiKey: settings.groqApiKey,
      groqModel: settings.groqModel,
      sheetsId: settings.sheetsId,
      integrationsEnabled: settings.integrationsEnabled,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCreateSheet = async () => {
    setSheetsStatus('Creating…');
    try {
      await getAuthToken(true);
      const id = await ensureSheetsExists();
      setSettings((s) => ({ ...s, sheetsId: id }));
      setSheetsStatus('Created!');
    } catch (err) {
      setSheetsStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const toggle = (key: keyof typeof settings.integrationsEnabled) => {
    setSettings((s) => ({
      ...s,
      integrationsEnabled: { ...s.integrationsEnabled, [key]: !s.integrationsEnabled[key] },
    }));
  };

  return (
    <div className="max-w-xl mx-auto p-8 space-y-8">
      <h1 className="text-2xl font-semibold text-gray-900">Meet AI Agent — Settings</h1>

      {/* AI Provider */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-gray-700">AI Provider</h2>
        <div className="space-y-2">
          {([
            { value: 'groq', label: 'Groq (Llama 3.3 70B)', sublabel: 'Recommended — 14,400 free requests/day, no credit card required' },
            { value: 'gemini', label: 'Google Gemini', sublabel: 'Google AI Studio — 1,500 free requests/day' },
          ] as const).map((opt) => (
            <label key={opt.value} className="flex items-start gap-3 cursor-pointer p-3 rounded border border-gray-200 hover:bg-gray-50">
              <input
                type="radio"
                name="aiProvider"
                value={opt.value}
                checked={settings.aiProvider === opt.value}
                onChange={() => setSettings((s) => ({ ...s, aiProvider: opt.value }))}
                className="mt-0.5"
              />
              <div>
                <span className="text-sm font-medium text-gray-800">{opt.label}</span>
                <p className="text-xs text-gray-500">{opt.sublabel}</p>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Groq Settings */}
      {settings.aiProvider === 'groq' && (
        <>
          <section className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Groq API Key</label>
            <input
              type="password"
              value={settings.groqApiKey}
              onChange={(e) => setSettings((s) => ({ ...s, groqApiKey: e.target.value }))}
              placeholder="gsk_…"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            />
            <p className="text-xs text-gray-500">
              Get a free key at{' '}
              <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="underline">
                console.groq.com/keys
              </a>{' '}
              — no credit card required. Free tier: 14,400 requests/day.
            </p>
          </section>

          <section className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Groq Model</label>
            <select
              value={settings.groqModel}
              onChange={(e) => setSettings((s) => ({ ...s, groqModel: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white"
            >
              {GROQ_MODELS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </section>
        </>
      )}

      {/* Gemini Settings */}
      {settings.aiProvider === 'gemini' && (
        <>
          <section className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Gemini API Key</label>
            <input
              type="password"
              value={settings.geminiApiKey}
              onChange={(e) => setSettings((s) => ({ ...s, geminiApiKey: e.target.value }))}
              placeholder="AIza…"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            />
            <p className="text-xs text-gray-500">
              Get your key from{' '}
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline">
                Google AI Studio
              </a>{' '}
              using a <strong>personal Gmail account</strong> (not a Workspace/corporate account).
            </p>
          </section>

          <section className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Gemini Model</label>
            <select
              value={settings.geminiModel}
              onChange={(e) => setSettings((s) => ({ ...s, geminiModel: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500">
              If you hit rate limits, switch to <strong>Gemini 2.0 Flash Lite</strong> for a more generous free tier.
            </p>
          </section>
        </>
      )}

      {/* Google Sheets */}
      <section className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Google Sheets Log</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={settings.sheetsId}
            onChange={(e) => setSettings((s) => ({ ...s, sheetsId: e.target.value }))}
            placeholder="Spreadsheet ID"
            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm"
          />
          <button
            onClick={handleCreateSheet}
            className="text-sm bg-gray-100 border border-gray-300 rounded px-3 py-2 hover:bg-gray-200"
          >
            Create new
          </button>
        </div>
        {sheetsStatus && <p className="text-xs text-gray-500">{sheetsStatus}</p>}
      </section>

      {/* Integrations */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-gray-700">Integrations</h2>
        {(['calendar', 'gmail'] as const).map((key) => (
          <label key={key} className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.integrationsEnabled[key]}
              onChange={() => toggle(key)}
              className="w-4 h-4"
            />
            <span className="text-sm capitalize">{key === 'gmail' ? 'Gmail (draft only)' : 'Google Calendar'}</span>
          </label>
        ))}
        {(['jira', 'slack'] as const).map((key) => (
          <label key={key} className="flex items-center gap-3 opacity-40 cursor-not-allowed">
            <input type="checkbox" disabled className="w-4 h-4" />
            <span className="text-sm capitalize">{key} (coming soon)</span>
          </label>
        ))}
      </section>

      <button
        onClick={handleSave}
        className="bg-blue-600 text-white rounded px-5 py-2 text-sm font-medium hover:bg-blue-700"
      >
        {saved ? 'Saved!' : 'Save Settings'}
      </button>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <OptionsApp />
  </React.StrictMode>
);
