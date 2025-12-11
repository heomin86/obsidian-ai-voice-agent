import { requestUrl } from 'obsidian';
import {
  AIVoiceAgentSettings,
  SearchResult,
  AIResponse,
  ErrorType,
  PluginError
} from '../types';

export class AIService {
  private settings: AIVoiceAgentSettings;

  constructor(settings: AIVoiceAgentSettings) {
    this.settings = settings;
  }

  updateSettings(settings: AIVoiceAgentSettings): void {
    this.settings = settings;
  }

  /**
   * Generate AI response based on user query and search results
   */
  async generateResponse(
    query: string,
    context: SearchResult[]
  ): Promise<AIResponse> {
    // Validate API key
    this.validateApiKey();

    // Build prompts
    const systemPrompt = this.buildSystemPrompt(context);
    const userPrompt = query;

    // Call appropriate provider
    switch (this.settings.aiProvider) {
      case 'xai':
        return this.callXAI(systemPrompt, userPrompt);
      case 'openai':
        return this.callOpenAI(systemPrompt, userPrompt);
      case 'anthropic':
        return this.callAnthropic(systemPrompt, userPrompt);
      default:
        throw new PluginError(
          ErrorType.API_ERROR,
          `Unsupported AI provider: ${this.settings.aiProvider}`
        );
    }
  }

  /**
   * Validate that the current provider's API key is configured
   */
  private validateApiKey(): void {
    let apiKey: string;
    let providerName: string;

    switch (this.settings.aiProvider) {
      case 'xai':
        apiKey = this.settings.xaiApiKey;
        providerName = 'xAI';
        break;
      case 'openai':
        apiKey = this.settings.openaiApiKey;
        providerName = 'OpenAI';
        break;
      case 'anthropic':
        apiKey = this.settings.anthropicApiKey;
        providerName = 'Anthropic';
        break;
      default:
        throw new PluginError(ErrorType.API_KEY_MISSING, 'Unknown AI provider');
    }

    if (!apiKey) {
      throw new PluginError(
        ErrorType.API_KEY_MISSING,
        `Please configure your ${providerName} API key in settings`
      );
    }
  }

  /**
   * Build system prompt with context from search results
   */
  private buildSystemPrompt(context: SearchResult[]): string {
    const basePrompt = `You are a helpful AI assistant integrated into Obsidian, a note-taking application. Your role is to answer questions based on the user's notes from their vault.

Guidelines:
- Respond in a conversational, helpful tone
- Base your answers on the provided note content when relevant
- If the notes don't contain relevant information, say so and provide general knowledge
- Keep responses concise but informative (aim for 100-300 words)
- When referencing specific notes, mention their titles
- Respond in the same language as the user's query (Korean if query is in Korean)
- Format responses for spoken delivery (will be converted to speech)`;

    if (context.length === 0) {
      return `${basePrompt}

No relevant notes were found in the vault for this query. Please provide a helpful response based on your general knowledge.`;
    }

    // Format context from search results
    const contextText = context
      .map((result, index) => {
        return `--- Note ${index + 1}: "${result.file.basename}" ---
${result.content}`;
      })
      .join('\n\n');

    return `${basePrompt}

Here are relevant notes from the user's vault:

${contextText}

Use these notes to inform your response when relevant.`;
  }

  /**
   * Call xAI Grok API
   */
  private async callXAI(systemPrompt: string, userPrompt: string): Promise<AIResponse> {
    try {
      const response = await requestUrl({
        url: 'https://api.x.ai/v1/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.settings.xaiApiKey}`
        },
        body: JSON.stringify({
          model: this.settings.xaiModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      if (response.status !== 200) {
        throw new Error(`xAI API error: ${response.status} - ${response.text}`);
      }

      const data = response.json;
      return {
        content: data.choices[0].message.content,
        usage: data.usage ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens
        } : undefined
      };
    } catch (error) {
      throw new PluginError(
        ErrorType.API_ERROR,
        `xAI API error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error
      );
    }
  }

  /**
   * Call OpenAI API
   */
  private async callOpenAI(systemPrompt: string, userPrompt: string): Promise<AIResponse> {
    try {
      const response = await requestUrl({
        url: 'https://api.openai.com/v1/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.settings.openaiApiKey}`
        },
        body: JSON.stringify({
          model: this.settings.openaiModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      if (response.status !== 200) {
        throw new Error(`OpenAI API error: ${response.status} - ${response.text}`);
      }

      const data = response.json;
      return {
        content: data.choices[0].message.content,
        usage: data.usage ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens
        } : undefined
      };
    } catch (error) {
      throw new PluginError(
        ErrorType.API_ERROR,
        `OpenAI API error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error
      );
    }
  }

  /**
   * Call Anthropic API
   */
  private async callAnthropic(systemPrompt: string, userPrompt: string): Promise<AIResponse> {
    try {
      const response = await requestUrl({
        url: 'https://api.anthropic.com/v1/messages',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.settings.anthropicApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: this.settings.anthropicModel,
          system: systemPrompt,
          messages: [
            { role: 'user', content: userPrompt }
          ],
          max_tokens: 1024
        })
      });

      if (response.status !== 200) {
        throw new Error(`Anthropic API error: ${response.status} - ${response.text}`);
      }

      const data = response.json;
      return {
        content: data.content[0].text,
        usage: data.usage ? {
          promptTokens: data.usage.input_tokens,
          completionTokens: data.usage.output_tokens,
          totalTokens: data.usage.input_tokens + data.usage.output_tokens
        } : undefined
      };
    } catch (error) {
      throw new PluginError(
        ErrorType.API_ERROR,
        `Anthropic API error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error
      );
    }
  }

  /**
   * Get the current provider name for display
   */
  getProviderDisplayName(): string {
    switch (this.settings.aiProvider) {
      case 'xai':
        return `xAI (${this.settings.xaiModel})`;
      case 'openai':
        return `OpenAI (${this.settings.openaiModel})`;
      case 'anthropic':
        return `Anthropic (${this.settings.anthropicModel})`;
      default:
        return 'Unknown';
    }
  }
}
