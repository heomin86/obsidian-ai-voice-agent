import { App, PluginSettingTab, Setting } from 'obsidian';
import type AIVoiceAgentPlugin from '../main';
import { AIProvider } from './types';

export class AIVoiceAgentSettingTab extends PluginSettingTab {
  plugin: AIVoiceAgentPlugin;

  constructor(app: App, plugin: AIVoiceAgentPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h1', { text: 'AI Voice Agent Settings' });

    // ==================== ElevenLabs Section ====================
    containerEl.createEl('h2', { text: 'ElevenLabs TTS' });

    new Setting(containerEl)
      .setName('ElevenLabs API Key')
      .setDesc('Your ElevenLabs API key for text-to-speech')
      .addText((text) =>
        text
          .setPlaceholder('Enter your API key')
          .setValue(this.plugin.settings.elevenLabsApiKey)
          .onChange(async (value) => {
            this.plugin.settings.elevenLabsApiKey = value;
            await this.plugin.saveSettings();
          })
      )
      .then((setting) => {
        const input = setting.controlEl.querySelector('input');
        if (input) input.type = 'password';
      });

    new Setting(containerEl)
      .setName('Voice ID')
      .setDesc('ElevenLabs voice ID (default: Korean-optimized multilingual)')
      .addText((text) =>
        text
          .setPlaceholder('4JJwo477JUAx3HV0T7n7')
          .setValue(this.plugin.settings.voiceId)
          .onChange(async (value) => {
            this.plugin.settings.voiceId = value || '4JJwo477JUAx3HV0T7n7';
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('TTS Model')
      .setDesc('ElevenLabs model (eleven_turbo_v2_5 recommended for Korean)')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('eleven_turbo_v2_5', 'Eleven Turbo v2.5 (Fast + Korean)')
          .addOption('eleven_multilingual_v2', 'Eleven Multilingual v2')
          .addOption('eleven_monolingual_v1', 'Eleven Monolingual v1')
          .setValue(this.plugin.settings.modelId)
          .onChange(async (value) => {
            this.plugin.settings.modelId = value;
            await this.plugin.saveSettings();
          })
      );

    // ==================== AI Provider Section ====================
    containerEl.createEl('h2', { text: 'AI Provider' });

    new Setting(containerEl)
      .setName('AI Provider')
      .setDesc('Select which AI provider to use for generating responses')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('xai', 'xAI (Grok)')
          .addOption('openai', 'OpenAI (GPT-4)')
          .addOption('anthropic', 'Anthropic (Claude)')
          .setValue(this.plugin.settings.aiProvider)
          .onChange(async (value) => {
            this.plugin.settings.aiProvider = value as AIProvider;
            await this.plugin.saveSettings();
            this.display(); // Refresh to show relevant API key field
          })
      );

    // Show API key field based on selected provider
    const provider = this.plugin.settings.aiProvider;

    if (provider === 'xai') {
      new Setting(containerEl)
        .setName('xAI API Key')
        .setDesc('Your xAI API key for Grok')
        .addText((text) =>
          text
            .setPlaceholder('Enter your xAI API key')
            .setValue(this.plugin.settings.xaiApiKey)
            .onChange(async (value) => {
              this.plugin.settings.xaiApiKey = value;
              await this.plugin.saveSettings();
            })
        )
        .then((setting) => {
          const input = setting.controlEl.querySelector('input');
          if (input) input.type = 'password';
        });

      new Setting(containerEl)
        .setName('xAI Model')
        .setDesc('Grok model to use')
        .addDropdown((dropdown) =>
          dropdown
            .addOption('grok-4-1-fast-reasoning', 'Grok 4.1 Fast Reasoning')
            .addOption('grok-4-1-mini', 'Grok 4.1 Mini')
            .addOption('grok-beta', 'Grok Beta')
            .setValue(this.plugin.settings.xaiModel)
            .onChange(async (value) => {
              this.plugin.settings.xaiModel = value;
              await this.plugin.saveSettings();
            })
        );
    }

    if (provider === 'openai') {
      new Setting(containerEl)
        .setName('OpenAI API Key')
        .setDesc('Your OpenAI API key')
        .addText((text) =>
          text
            .setPlaceholder('Enter your OpenAI API key')
            .setValue(this.plugin.settings.openaiApiKey)
            .onChange(async (value) => {
              this.plugin.settings.openaiApiKey = value;
              await this.plugin.saveSettings();
            })
        )
        .then((setting) => {
          const input = setting.controlEl.querySelector('input');
          if (input) input.type = 'password';
        });

      new Setting(containerEl)
        .setName('OpenAI Model')
        .setDesc('GPT model to use')
        .addDropdown((dropdown) =>
          dropdown
            .addOption('gpt-4o', 'GPT-4o')
            .addOption('gpt-4o-mini', 'GPT-4o Mini')
            .addOption('gpt-4-turbo', 'GPT-4 Turbo')
            .setValue(this.plugin.settings.openaiModel)
            .onChange(async (value) => {
              this.plugin.settings.openaiModel = value;
              await this.plugin.saveSettings();
            })
        );
    }

    if (provider === 'anthropic') {
      new Setting(containerEl)
        .setName('Anthropic API Key')
        .setDesc('Your Anthropic API key')
        .addText((text) =>
          text
            .setPlaceholder('Enter your Anthropic API key')
            .setValue(this.plugin.settings.anthropicApiKey)
            .onChange(async (value) => {
              this.plugin.settings.anthropicApiKey = value;
              await this.plugin.saveSettings();
            })
        )
        .then((setting) => {
          const input = setting.controlEl.querySelector('input');
          if (input) input.type = 'password';
        });

      new Setting(containerEl)
        .setName('Anthropic Model')
        .setDesc('Claude model to use')
        .addDropdown((dropdown) =>
          dropdown
            .addOption('claude-3-5-sonnet-20241022', 'Claude 3.5 Sonnet')
            .addOption('claude-3-opus-20240229', 'Claude 3 Opus')
            .addOption('claude-3-haiku-20240307', 'Claude 3 Haiku')
            .setValue(this.plugin.settings.anthropicModel)
            .onChange(async (value) => {
              this.plugin.settings.anthropicModel = value;
              await this.plugin.saveSettings();
            })
        );
    }

    // ==================== Search Settings ====================
    containerEl.createEl('h2', { text: 'Search Settings' });

    new Setting(containerEl)
      .setName('Search Limit')
      .setDesc('Maximum number of notes to search (1-20)')
      .addSlider((slider) =>
        slider
          .setLimits(1, 20, 1)
          .setValue(this.plugin.settings.searchLimit)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.searchLimit = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Max Content Length')
      .setDesc('Maximum characters per note to include in context (500-5000)')
      .addSlider((slider) =>
        slider
          .setLimits(500, 5000, 100)
          .setValue(this.plugin.settings.maxContentLength)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxContentLength = value;
            await this.plugin.saveSettings();
          })
      );

    // ==================== UI Settings ====================
    containerEl.createEl('h2', { text: 'UI Settings' });

    new Setting(containerEl)
      .setName('Auto-play Audio')
      .setDesc('Automatically play TTS audio when response is received')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoPlayAudio)
          .onChange(async (value) => {
            this.plugin.settings.autoPlayAudio = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Save Chat History')
      .setDesc('Save chat conversations to markdown files')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.saveChatHistory)
          .onChange(async (value) => {
            this.plugin.settings.saveChatHistory = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Chat History Path')
      .setDesc('Folder path for saving chat logs (relative to vault root)')
      .addText((text) =>
        text
          .setPlaceholder('Chat Logs')
          .setValue(this.plugin.settings.chatHistoryPath)
          .onChange(async (value) => {
            this.plugin.settings.chatHistoryPath = value || 'Chat Logs';
            await this.plugin.saveSettings();
          })
      );
  }
}
