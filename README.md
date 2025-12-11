# AI Voice Agent for Obsidian

An Obsidian plugin that creates an AI voice agent to search your vault notes and respond with voice using ElevenLabs TTS.

## Features

- **Modal Chat Interface**: Beautiful chat UI with message history
- **Vault Search**: Intelligent search across all your notes using filename, tags, and content matching
- **Multi-Provider AI**: Support for xAI (Grok), OpenAI (GPT-4), and Anthropic (Claude)
- **Voice Responses**: ElevenLabs TTS integration with Korean-optimized voice
- **Chat History**: Auto-save conversations as markdown files
- **Source Notes**: View which notes were used to generate responses

## Installation

### Manual Installation

1. Download the latest release from GitHub
2. Extract the files to your vault's `.obsidian/plugins/obsidian-ai-voice-agent/` folder
3. Reload Obsidian
4. Enable the plugin in Settings > Community plugins

### Using BRAT

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat)
2. Add `heomin/obsidian-ai-voice-agent` to BRAT
3. Enable the plugin

## Configuration

### Required API Keys

1. **ElevenLabs API Key**: Required for text-to-speech
   - Get your key at [elevenlabs.io](https://elevenlabs.io)

2. **AI Provider API Key**: One of the following:
   - **xAI**: Get key at [x.ai](https://x.ai)
   - **OpenAI**: Get key at [openai.com](https://openai.com)
   - **Anthropic**: Get key at [anthropic.com](https://anthropic.com)

### Settings

| Setting | Description | Default |
|---------|-------------|---------|
| ElevenLabs API Key | Your ElevenLabs API key | - |
| Voice ID | ElevenLabs voice to use | `4JJwo477JUAx3HV0T7n7` (Korean-optimized) |
| TTS Model | ElevenLabs model | `eleven_turbo_v2_5` |
| AI Provider | xAI, OpenAI, or Anthropic | xAI |
| Search Limit | Max notes to search | 10 |
| Auto-play Audio | Auto-play TTS responses | true |
| Save Chat History | Save conversations | true |

## Usage

### Opening the Chat

1. **Ribbon Icon**: Click the microphone icon in the left sidebar
2. **Command Palette**: `Ctrl/Cmd + P` > "Open AI Voice Agent"
3. **Hotkey**: Configure a custom hotkey in Settings > Hotkeys

### Chatting

1. Type your question in the input field
2. Press Enter or click Send
3. The plugin will:
   - Search your vault for relevant notes
   - Generate an AI response using the context
   - Convert the response to speech
   - Auto-play the audio (if enabled)

### Chat Actions

- **Play/Stop Audio**: Click the audio buttons on assistant messages
- **View Sources**: Expand the "Sources" section to see referenced notes
- **Clear Chat**: Click the trash icon to clear the conversation
- **Save Chat**: Click the save icon to manually save the chat log

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Send message | Enter |
| Open chat modal | Configurable |

## Voice Configuration

The default voice (`4JJwo477JUAx3HV0T7n7`) is optimized for Korean language but works well with English too. Key features:

- Model: `eleven_turbo_v2_5` (fast with Korean support)
- Quality: `mp3_44100_192` (high quality 192kbps)
- Stability: 0.5
- Similarity boost: 0.75

## Search Algorithm

The vault search uses a weighted scoring system:

| Match Type | Weight |
|------------|--------|
| Filename match | 10x |
| Frontmatter title | 8x |
| Tag match | 5x |
| Heading match | 3x |
| Content match | 1x (capped at 5) |

## Troubleshooting

### "Please configure your API key"
- Open Settings > AI Voice Agent
- Enter your API keys

### TTS not working
- Check your ElevenLabs quota at [elevenlabs.io](https://elevenlabs.io)
- Verify your API key is correct
- Check the console for error messages

### Search not finding notes
- Increase the "Search Limit" in settings
- Increase "Max Content Length" for better content matching
- Use more specific search terms

## Development

### Building from Source

```bash
cd .obsidian/plugins/obsidian-ai-voice-agent
npm install
npm run build
```

### Development Mode

```bash
npm run dev
```

## License

MIT License - see [LICENSE](LICENSE) for details.

## Credits

- Built with [Obsidian Plugin API](https://docs.obsidian.md/)
- Voice synthesis by [ElevenLabs](https://elevenlabs.io)
- AI providers: [xAI](https://x.ai), [OpenAI](https://openai.com), [Anthropic](https://anthropic.com)
