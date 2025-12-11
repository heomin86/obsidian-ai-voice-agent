import { TFile } from 'obsidian';

// ==================== AI Provider Types ====================
export type AIProvider = 'xai' | 'openai' | 'anthropic';

// ==================== Plugin Settings ====================
export interface AIVoiceAgentSettings {
  // ElevenLabs Settings
  elevenLabsApiKey: string;
  voiceId: string;
  modelId: string;
  outputFormat: string;

  // AI Provider Settings
  aiProvider: AIProvider;
  xaiApiKey: string;
  xaiModel: string;
  openaiApiKey: string;
  openaiModel: string;
  anthropicApiKey: string;
  anthropicModel: string;

  // Search Settings
  searchLimit: number;
  maxContentLength: number;

  // UI Settings
  autoPlayAudio: boolean;
  saveChatHistory: boolean;
  chatHistoryPath: string;
}

export const DEFAULT_SETTINGS: AIVoiceAgentSettings = {
  // ElevenLabs
  elevenLabsApiKey: '',
  voiceId: '4JJwo477JUAx3HV0T7n7',       // Korean-optimized multilingual
  modelId: 'eleven_turbo_v2_5',           // Fast + Korean support
  outputFormat: 'mp3_44100_192',          // High quality

  // AI Provider
  aiProvider: 'xai',
  xaiApiKey: '',
  xaiModel: 'grok-4-1-fast-reasoning',
  openaiApiKey: '',
  openaiModel: 'gpt-4o',
  anthropicApiKey: '',
  anthropicModel: 'claude-3-5-sonnet-20241022',

  // Search
  searchLimit: 10,
  maxContentLength: 2000,

  // UI
  autoPlayAudio: true,
  saveChatHistory: true,
  chatHistoryPath: 'Chat Logs'
};

// ==================== Chat Types ====================
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  audioUrl?: string;
  sourceNotes?: string[];
  isLoading?: boolean;
}

// ==================== Search Types ====================
export interface SearchResult {
  file: TFile;
  content: string;
  score: number;
  matchedTerms: string[];
}

// ==================== TTS Types ====================
export interface TTSResponse {
  audioBuffer: ArrayBuffer;
  audioUrl: string;
}

// ==================== AI Response Types ====================
export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// ==================== Error Types ====================
export enum ErrorType {
  API_KEY_MISSING = 'API_KEY_MISSING',
  API_ERROR = 'API_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TTS_ERROR = 'TTS_ERROR',
  SEARCH_ERROR = 'SEARCH_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export class PluginError extends Error {
  constructor(
    public type: ErrorType,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'PluginError';
  }
}
