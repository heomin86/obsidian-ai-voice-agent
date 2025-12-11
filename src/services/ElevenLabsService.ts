import { requestUrl } from 'obsidian';
import {
  AIVoiceAgentSettings,
  TTSResponse,
  ErrorType,
  PluginError
} from '../types';

export class ElevenLabsService {
  private readonly API_BASE = 'https://api.elevenlabs.io/v1';
  private settings: AIVoiceAgentSettings;

  constructor(settings: AIVoiceAgentSettings) {
    this.settings = settings;
  }

  updateSettings(settings: AIVoiceAgentSettings): void {
    this.settings = settings;
  }

  /**
   * Convert text to speech using ElevenLabs API
   */
  async textToSpeech(text: string): Promise<TTSResponse> {
    // Validate API key
    if (!this.settings.elevenLabsApiKey) {
      throw new PluginError(
        ErrorType.API_KEY_MISSING,
        'Please configure your ElevenLabs API key in settings'
      );
    }

    // Preprocess text for TTS
    const cleanedText = this.preprocessText(text);

    if (!cleanedText || cleanedText.length < 5) {
      throw new PluginError(
        ErrorType.TTS_ERROR,
        'Text is too short for TTS conversion'
      );
    }

    try {
      const response = await requestUrl({
        url: `${this.API_BASE}/text-to-speech/${this.settings.voiceId}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': this.settings.elevenLabsApiKey
        },
        body: JSON.stringify({
          text: cleanedText,
          model_id: this.settings.modelId,
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.5,
            use_speaker_boost: true
          }
        })
      });

      if (response.status !== 200) {
        throw new Error(`ElevenLabs API error: ${response.status}`);
      }

      // Get audio data as ArrayBuffer
      const audioBuffer = response.arrayBuffer;

      // Create Blob URL for playback
      const blob = new Blob([audioBuffer], { type: 'audio/mpeg' });
      const audioUrl = URL.createObjectURL(blob);

      return {
        audioBuffer,
        audioUrl
      };
    } catch (error) {
      // Handle specific error types
      if (error instanceof PluginError) {
        throw error;
      }

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Check for common errors
      if (errorMessage.includes('401')) {
        throw new PluginError(
          ErrorType.API_KEY_MISSING,
          'Invalid ElevenLabs API key. Please check your settings.'
        );
      }

      if (errorMessage.includes('429')) {
        throw new PluginError(
          ErrorType.TTS_ERROR,
          'ElevenLabs rate limit exceeded. Please try again later.'
        );
      }

      throw new PluginError(
        ErrorType.TTS_ERROR,
        `ElevenLabs TTS error: ${errorMessage}`,
        error
      );
    }
  }

  /**
   * Preprocess text for TTS (remove markdown, clean for speech)
   */
  private preprocessText(text: string): string {
    let processed = text;

    // Remove markdown headers (##, ###, etc.)
    processed = processed.replace(/#{1,6}\s+/g, '');

    // Remove bold (**text**)
    processed = processed.replace(/\*\*(.+?)\*\*/g, '$1');

    // Remove italic (*text*)
    processed = processed.replace(/\*(.+?)\*/g, '$1');

    // Remove underscore bold (__text__)
    processed = processed.replace(/__(.+?)__/g, '$1');

    // Remove underscore italic (_text_)
    processed = processed.replace(/_(.+?)_/g, '$1');

    // Remove code blocks (```...```)
    processed = processed.replace(/```[\s\S]*?```/g, ' ');

    // Remove inline code (`code`)
    processed = processed.replace(/`([^`]+)`/g, '$1');

    // Remove markdown links [text](url) -> text
    processed = processed.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // Remove URLs
    processed = processed.replace(/https?:\/\/[^\s]+/g, '');
    processed = processed.replace(/www\.[^\s]+/g, '');

    // Remove HTML tags
    processed = processed.replace(/<[^>]+>/g, '');

    // Remove list markers (-, *, +, 1., etc.)
    processed = processed.replace(/^\s*[-*+]\s+/gm, '');
    processed = processed.replace(/^\s*\d+\.\s+/gm, '');

    // Remove brackets and braces
    processed = processed.replace(/[\[\]{}]/g, '');

    // Clean multiple spaces
    processed = processed.replace(/ {2,}/g, ' ');

    // Clean multiple newlines
    processed = processed.replace(/\n{2,}/g, '\n');

    // Trim whitespace
    processed = processed.trim();

    return processed;
  }

  /**
   * Get available voices (for future use)
   */
  async getVoices(): Promise<{ voice_id: string; name: string }[]> {
    if (!this.settings.elevenLabsApiKey) {
      throw new PluginError(
        ErrorType.API_KEY_MISSING,
        'Please configure your ElevenLabs API key'
      );
    }

    try {
      const response = await requestUrl({
        url: `${this.API_BASE}/voices`,
        method: 'GET',
        headers: {
          'xi-api-key': this.settings.elevenLabsApiKey
        }
      });

      if (response.status !== 200) {
        throw new Error(`Failed to get voices: ${response.status}`);
      }

      const data = response.json;
      return data.voices.map((voice: { voice_id: string; name: string }) => ({
        voice_id: voice.voice_id,
        name: voice.name
      }));
    } catch (error) {
      throw new PluginError(
        ErrorType.API_ERROR,
        `Failed to get voices: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error
      );
    }
  }

  /**
   * Check API key validity and quota
   */
  async checkQuota(): Promise<{ character_count: number; character_limit: number }> {
    if (!this.settings.elevenLabsApiKey) {
      throw new PluginError(
        ErrorType.API_KEY_MISSING,
        'Please configure your ElevenLabs API key'
      );
    }

    try {
      const response = await requestUrl({
        url: `${this.API_BASE}/user/subscription`,
        method: 'GET',
        headers: {
          'xi-api-key': this.settings.elevenLabsApiKey
        }
      });

      if (response.status !== 200) {
        throw new Error(`Failed to get subscription info: ${response.status}`);
      }

      const data = response.json;
      return {
        character_count: data.character_count,
        character_limit: data.character_limit
      };
    } catch (error) {
      throw new PluginError(
        ErrorType.API_ERROR,
        `Failed to check quota: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error
      );
    }
  }
}
