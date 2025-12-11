import { App, Modal, Notice, setIcon } from 'obsidian';
import type AIVoiceAgentPlugin from '../../main';
import { ChatMessage, PluginError } from '../types';
import { AudioPlayerManager, revokeBlobUrl } from '../utils/audioPlayer';
import { formatChatAsMarkdown, generateId } from '../utils/textProcessor';

export class ChatModal extends Modal {
  private plugin: AIVoiceAgentPlugin;
  private messages: ChatMessage[] = [];
  private audioPlayer: AudioPlayerManager;

  // UI Elements
  private chatContainer: HTMLElement;
  private inputField: HTMLInputElement;
  private sendButton: HTMLButtonElement;
  private loadingEl: HTMLElement | null = null;

  constructor(app: App, plugin: AIVoiceAgentPlugin) {
    super(app);
    this.plugin = plugin;
    this.audioPlayer = new AudioPlayerManager();
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass('ai-voice-agent-modal');

    // Create modal structure
    this.createHeader(contentEl);
    this.createChatContainer(contentEl);
    this.createInputArea(contentEl);

    // Focus input field
    setTimeout(() => this.inputField.focus(), 100);
  }

  private createHeader(parent: HTMLElement): void {
    const header = parent.createDiv({ cls: 'modal-header' });

    // Title
    const titleEl = header.createDiv({ cls: 'modal-title' });
    const iconEl = titleEl.createSpan({ cls: 'modal-icon' });
    setIcon(iconEl, 'mic');
    titleEl.createSpan({ text: ' AI Voice Agent' });

    // Provider info
    const providerEl = header.createDiv({ cls: 'provider-info' });
    providerEl.setText(this.plugin.aiService.getProviderDisplayName());

    // Header actions
    const actionsEl = header.createDiv({ cls: 'header-actions' });

    // Clear button
    const clearBtn = actionsEl.createEl('button', {
      cls: 'header-btn',
      attr: { 'aria-label': 'Clear chat' }
    });
    setIcon(clearBtn, 'trash-2');
    clearBtn.addEventListener('click', () => this.clearChat());

    // Save button
    const saveBtn = actionsEl.createEl('button', {
      cls: 'header-btn',
      attr: { 'aria-label': 'Save chat' }
    });
    setIcon(saveBtn, 'save');
    saveBtn.addEventListener('click', () => this.saveChatLog());
  }

  private createChatContainer(parent: HTMLElement): void {
    this.chatContainer = parent.createDiv({ cls: 'chat-container' });

    // Welcome message
    const welcomeEl = this.chatContainer.createDiv({ cls: 'welcome-message' });
    welcomeEl.createEl('h3', { text: 'Welcome to AI Voice Agent' });
    welcomeEl.createEl('p', {
      text: 'Ask questions about your notes. I\'ll search your vault and respond with voice.'
    });
  }

  private createInputArea(parent: HTMLElement): void {
    const inputArea = parent.createDiv({ cls: 'input-area' });

    // Input field
    this.inputField = inputArea.createEl('input', {
      type: 'text',
      placeholder: 'Ask a question about your notes...',
      cls: 'chat-input'
    });

    // Handle Enter key
    this.inputField.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleSend();
      }
    });

    // Send button
    this.sendButton = inputArea.createEl('button', { cls: 'send-btn' });
    setIcon(this.sendButton, 'send');
    this.sendButton.addEventListener('click', () => this.handleSend());
  }

  private async handleSend(): Promise<void> {
    const query = this.inputField.value.trim();
    if (!query) return;

    // Clear input
    this.inputField.value = '';

    // Remove welcome message
    const welcomeEl = this.chatContainer.querySelector('.welcome-message');
    if (welcomeEl) welcomeEl.remove();

    // Add user message
    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: query,
      timestamp: new Date()
    };
    this.messages.push(userMessage);
    this.renderMessage(userMessage);

    // Show loading
    this.showLoading();
    this.setInputEnabled(false);

    try {
      // 1. Search vault for relevant notes
      const searchResults = await this.plugin.vaultSearch.searchNotes(query);

      // 2. Generate AI response
      const aiResponse = await this.plugin.aiService.generateResponse(
        query,
        searchResults
      );

      // 3. Generate TTS audio
      let audioUrl: string | undefined;
      try {
        const ttsResponse = await this.plugin.ttsService.textToSpeech(
          aiResponse.content
        );
        audioUrl = ttsResponse.audioUrl;
      } catch (ttsError) {
        console.error('TTS error:', ttsError);
        // Continue without audio
        new Notice('TTS generation failed. Showing text response only.');
      }

      // 4. Add assistant message
      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: aiResponse.content,
        timestamp: new Date(),
        audioUrl,
        sourceNotes: searchResults.map((r) => r.file.path)
      };
      this.messages.push(assistantMessage);
      this.renderMessage(assistantMessage);

      // 5. Auto-play if enabled and audio available
      if (this.plugin.settings.autoPlayAudio && audioUrl) {
        this.playAudio(audioUrl);
      }
    } catch (error) {
      this.handleError(error);
    } finally {
      this.hideLoading();
      this.setInputEnabled(true);
      this.inputField.focus();
    }
  }

  private renderMessage(message: ChatMessage): void {
    const msgEl = this.chatContainer.createDiv({
      cls: `chat-message ${message.role}`
    });
    msgEl.setAttribute('data-id', message.id);

    // Message header
    const headerEl = msgEl.createDiv({ cls: 'message-header' });

    const roleEl = headerEl.createSpan({ cls: 'role-badge' });
    roleEl.setText(message.role === 'user' ? 'You' : 'AI');

    const timeEl = headerEl.createSpan({ cls: 'timestamp' });
    timeEl.setText(
      message.timestamp.toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit'
      })
    );

    // Message content
    const contentEl = msgEl.createDiv({ cls: 'message-content' });
    contentEl.setText(message.content);

    // Audio controls (for assistant messages)
    if (message.role === 'assistant' && message.audioUrl) {
      const audioControls = msgEl.createDiv({ cls: 'audio-controls' });

      const playBtn = audioControls.createEl('button', { cls: 'audio-btn' });
      setIcon(playBtn, 'play');
      playBtn.createSpan({ text: ' Play' });
      playBtn.addEventListener('click', () => {
        this.playAudio(message.audioUrl!);
      });

      const stopBtn = audioControls.createEl('button', { cls: 'audio-btn stop-btn' });
      setIcon(stopBtn, 'square');
      stopBtn.createSpan({ text: ' Stop' });
      stopBtn.addEventListener('click', () => {
        this.audioPlayer.stop();
      });
    }

    // Source notes (for assistant messages)
    if (message.role === 'assistant' && message.sourceNotes && message.sourceNotes.length > 0) {
      const sourcesEl = msgEl.createDiv({ cls: 'source-notes' });
      const sourcesHeader = sourcesEl.createEl('details');
      const summary = sourcesHeader.createEl('summary');
      summary.setText(`Sources (${message.sourceNotes.length} notes)`);

      const sourcesList = sourcesHeader.createEl('ul');
      for (const notePath of message.sourceNotes) {
        const li = sourcesList.createEl('li');
        const noteName = notePath.replace(/\.md$/, '').split('/').pop() || notePath;
        li.createEl('a', {
          text: noteName,
          cls: 'internal-link',
          attr: { 'data-path': notePath }
        }).addEventListener('click', (e) => {
          e.preventDefault();
          this.openNote(notePath);
        });
      }
    }

    // Scroll to bottom
    this.scrollToBottom();
  }

  private showLoading(): void {
    this.loadingEl = this.chatContainer.createDiv({ cls: 'loading-indicator' });

    const spinner = this.loadingEl.createDiv({ cls: 'spinner' });
    setIcon(spinner, 'loader-2');

    this.loadingEl.createSpan({ text: 'Thinking...' });

    this.scrollToBottom();
  }

  private hideLoading(): void {
    if (this.loadingEl) {
      this.loadingEl.remove();
      this.loadingEl = null;
    }
  }

  private setInputEnabled(enabled: boolean): void {
    this.inputField.disabled = !enabled;
    this.sendButton.disabled = !enabled;
  }

  private scrollToBottom(): void {
    this.chatContainer.scrollTop = this.chatContainer.scrollHeight;
  }

  private playAudio(url: string): void {
    this.audioPlayer.play(url, () => {
      // Audio ended callback
    });
  }

  private handleError(error: unknown): void {
    console.error('Chat error:', error);

    let message = 'An error occurred. Please try again.';

    if (error instanceof PluginError) {
      message = error.message;
    } else if (error instanceof Error) {
      message = error.message;
    }

    // Add error message to chat
    const errorEl = this.chatContainer.createDiv({ cls: 'error-message' });
    errorEl.createSpan({ cls: 'error-icon', text: '\u26a0\ufe0f ' });
    errorEl.createSpan({ text: message });

    this.scrollToBottom();

    new Notice(message);
  }

  private clearChat(): void {
    // Cleanup audio URLs
    for (const msg of this.messages) {
      if (msg.audioUrl) {
        revokeBlobUrl(msg.audioUrl);
      }
    }

    this.messages = [];
    this.chatContainer.empty();

    // Re-add welcome message
    const welcomeEl = this.chatContainer.createDiv({ cls: 'welcome-message' });
    welcomeEl.createEl('h3', { text: 'Welcome to AI Voice Agent' });
    welcomeEl.createEl('p', {
      text: 'Ask questions about your notes. I\'ll search your vault and respond with voice.'
    });

    new Notice('Chat cleared');
  }

  private async saveChatLog(): Promise<void> {
    if (this.messages.length === 0) {
      new Notice('No messages to save');
      return;
    }

    try {
      const content = formatChatAsMarkdown(this.messages);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `Chat_${timestamp}.md`;
      const folderPath = this.plugin.settings.chatHistoryPath;
      const filePath = `${folderPath}/${filename}`;

      // Ensure folder exists
      const folder = this.app.vault.getAbstractFileByPath(folderPath);
      if (!folder) {
        await this.app.vault.createFolder(folderPath);
      }

      // Create file
      await this.app.vault.create(filePath, content);

      new Notice(`Chat saved to ${filePath}`);
    } catch (error) {
      console.error('Failed to save chat:', error);
      new Notice('Failed to save chat log');
    }
  }

  private openNote(path: string): void {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file) {
      this.app.workspace.openLinkText(path, '', false);
    }
  }

  onClose(): void {
    // Stop audio
    this.audioPlayer.stop();

    // Cleanup audio URLs
    for (const msg of this.messages) {
      if (msg.audioUrl) {
        revokeBlobUrl(msg.audioUrl);
      }
    }

    // Auto-save if enabled
    if (this.plugin.settings.saveChatHistory && this.messages.length > 0) {
      this.saveChatLog();
    }

    this.contentEl.empty();
  }
}
