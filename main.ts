import { Plugin, Notice } from 'obsidian';
import { AIVoiceAgentSettings, DEFAULT_SETTINGS } from './src/types';
import { AIVoiceAgentSettingTab } from './src/settings';
import { ChatModal } from './src/modals/ChatModal';
import { VaultSearchService } from './src/services/VaultSearchService';
import { AIService } from './src/services/AIService';
import { ElevenLabsService } from './src/services/ElevenLabsService';

export default class AIVoiceAgentPlugin extends Plugin {
  settings: AIVoiceAgentSettings;
  vaultSearch: VaultSearchService;
  aiService: AIService;
  ttsService: ElevenLabsService;

  async onload(): Promise<void> {
    console.log('Loading AI Voice Agent Plugin');

    // Load settings
    await this.loadSettings();

    // Initialize services
    this.vaultSearch = new VaultSearchService(this.app, this.settings);
    this.aiService = new AIService(this.settings);
    this.ttsService = new ElevenLabsService(this.settings);

    // Add settings tab
    this.addSettingTab(new AIVoiceAgentSettingTab(this.app, this));

    // Add ribbon icon
    this.addRibbonIcon('mic', 'AI Voice Agent', () => {
      this.openChatModal();
    });

    // Add command: Open Voice Agent
    this.addCommand({
      id: 'open-voice-agent',
      name: 'Open AI Voice Agent',
      callback: () => this.openChatModal()
    });

    // Add command with hotkey
    this.addCommand({
      id: 'voice-agent-hotkey',
      name: 'AI Voice Agent (Quick Access)',
      callback: () => this.openChatModal()
    });

    // Add command: Quick search current note
    this.addCommand({
      id: 'search-current-note',
      name: 'Ask about current note',
      editorCallback: (editor, view) => {
        if (view.file) {
          const modal = new ChatModal(this.app, this);
          modal.open();
          // Pre-fill with current note context (future enhancement)
        }
      }
    });
  }

  async onunload(): Promise<void> {
    console.log('Unloading AI Voice Agent Plugin');
  }

  /**
   * Open the chat modal
   */
  openChatModal(): void {
    // Validate essential settings
    if (!this.validateSettings()) {
      return;
    }

    new ChatModal(this.app, this).open();
  }

  /**
   * Validate that essential settings are configured
   */
  private validateSettings(): boolean {
    // Check ElevenLabs API key
    if (!this.settings.elevenLabsApiKey) {
      new Notice('Please configure your ElevenLabs API key in settings');
      this.openSettings();
      return false;
    }

    // Check AI provider API key
    let hasAIKey = false;
    switch (this.settings.aiProvider) {
      case 'xai':
        hasAIKey = !!this.settings.xaiApiKey;
        break;
      case 'openai':
        hasAIKey = !!this.settings.openaiApiKey;
        break;
      case 'anthropic':
        hasAIKey = !!this.settings.anthropicApiKey;
        break;
    }

    if (!hasAIKey) {
      new Notice(`Please configure your ${this.settings.aiProvider.toUpperCase()} API key in settings`);
      this.openSettings();
      return false;
    }

    return true;
  }

  /**
   * Open plugin settings
   */
  private openSettings(): void {
    // @ts-ignore - Access Obsidian's internal settings
    const settings = this.app.setting;
    if (settings) {
      settings.open();
      settings.openTabById('obsidian-ai-voice-agent');
    }
  }

  /**
   * Load settings from disk
   */
  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  /**
   * Save settings to disk and update services
   */
  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);

    // Update services with new settings
    this.vaultSearch.updateSettings(this.settings);
    this.aiService.updateSettings(this.settings);
    this.ttsService.updateSettings(this.settings);
  }
}
