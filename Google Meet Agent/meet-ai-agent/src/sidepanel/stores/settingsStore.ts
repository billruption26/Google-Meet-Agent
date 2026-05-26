import { create } from 'zustand';

interface IntegrationsEnabled {
  calendar: boolean;
  gmail: boolean;
  jira: boolean;
  slack: boolean;
}

interface SettingsStore {
  geminiApiKey: string;
  sheetsId: string;
  integrations: IntegrationsEnabled;
  loaded: boolean;
  load: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  geminiApiKey: '',
  sheetsId: '',
  integrations: { calendar: true, gmail: true, jira: false, slack: false },
  loaded: false,

  load: async () => {
    const data = await chrome.storage.local.get(['geminiApiKey', 'sheetsId', 'integrationsEnabled']);
    set({
      geminiApiKey: data.geminiApiKey ?? '',
      sheetsId: data.sheetsId ?? '',
      integrations: data.integrationsEnabled ?? { calendar: true, gmail: true, jira: false, slack: false },
      loaded: true,
    });
  },
}));
