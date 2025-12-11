import { App, TFile } from 'obsidian';
import { AIVoiceAgentSettings, SearchResult, ErrorType, PluginError } from '../types';

export class VaultSearchService {
  private app: App;
  private settings: AIVoiceAgentSettings;

  constructor(app: App, settings: AIVoiceAgentSettings) {
    this.app = app;
    this.settings = settings;
  }

  updateSettings(settings: AIVoiceAgentSettings): void {
    this.settings = settings;
  }

  /**
   * Search vault notes for relevant content based on query
   */
  async searchNotes(query: string): Promise<SearchResult[]> {
    try {
      // Get all markdown files
      const files = this.app.vault.getMarkdownFiles();

      // Extract search terms
      const terms = this.extractSearchTerms(query);

      if (terms.length === 0) {
        return [];
      }

      // Score and filter files
      const scoredFiles: { file: TFile; score: number; matchedTerms: string[] }[] = [];

      for (const file of files) {
        const result = await this.scoreFile(file, terms);
        if (result.score > 0) {
          scoredFiles.push(result);
        }
      }

      // Sort by score (descending) and limit results
      scoredFiles.sort((a, b) => b.score - a.score);
      const topFiles = scoredFiles.slice(0, this.settings.searchLimit);

      // Build search results with content
      const results: SearchResult[] = [];
      for (const { file, score, matchedTerms } of topFiles) {
        const content = await this.getFileContent(file);
        results.push({
          file,
          content,
          score,
          matchedTerms
        });
      }

      return results;
    } catch (error) {
      throw new PluginError(
        ErrorType.SEARCH_ERROR,
        `Failed to search notes: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error
      );
    }
  }

  /**
   * Extract meaningful search terms from query
   */
  private extractSearchTerms(query: string): string[] {
    // Korean and English stop words
    const stopWords = new Set([
      // English
      'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
      'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
      'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare',
      'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by',
      'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above',
      'below', 'between', 'under', 'again', 'further', 'then', 'once',
      'here', 'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few',
      'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
      'own', 'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but',
      'if', 'or', 'because', 'until', 'while', 'what', 'which', 'who',
      'this', 'that', 'these', 'those', 'am', 'it', 'its', 'my', 'your',
      // Korean
      '이', '그', '저', '것', '수', '등', '및', '더', '안', '못', '잘',
      '를', '을', '가', '이', '은', '는', '에', '의', '로', '으로', '와',
      '과', '도', '만', '까지', '부터', '에서', '으로서', '라고', '하고'
    ]);

    // Normalize and tokenize
    const normalized = query.toLowerCase().trim();

    // Split on whitespace and punctuation (but keep Korean characters together)
    const tokens = normalized.split(/[\s,.\-_:;!?'"()\[\]{}]+/);

    // Filter out stop words and short tokens
    return tokens.filter(token => {
      if (token.length < 2) return false;
      if (stopWords.has(token)) return false;
      return true;
    });
  }

  /**
   * Score a file based on search terms
   */
  private async scoreFile(
    file: TFile,
    terms: string[]
  ): Promise<{ file: TFile; score: number; matchedTerms: string[] }> {
    let score = 0;
    const matchedTerms: string[] = [];

    // Get filename without extension
    const filename = file.basename.toLowerCase();

    // Get cached metadata
    const cache = this.app.metadataCache.getFileCache(file);

    // Score filename matches (highest weight)
    for (const term of terms) {
      if (filename.includes(term)) {
        score += 10;
        if (!matchedTerms.includes(term)) matchedTerms.push(term);
      }
    }

    // Score tag matches (high weight)
    if (cache?.tags) {
      for (const tagCache of cache.tags) {
        const tag = tagCache.tag.toLowerCase().replace('#', '');
        for (const term of terms) {
          if (tag.includes(term)) {
            score += 5;
            if (!matchedTerms.includes(term)) matchedTerms.push(term);
          }
        }
      }
    }

    // Score frontmatter title (high weight)
    if (cache?.frontmatter?.title) {
      const title = String(cache.frontmatter.title).toLowerCase();
      for (const term of terms) {
        if (title.includes(term)) {
          score += 8;
          if (!matchedTerms.includes(term)) matchedTerms.push(term);
        }
      }
    }

    // Score heading matches (medium weight)
    if (cache?.headings) {
      for (const heading of cache.headings) {
        const headingText = heading.heading.toLowerCase();
        for (const term of terms) {
          if (headingText.includes(term)) {
            score += 3;
            if (!matchedTerms.includes(term)) matchedTerms.push(term);
          }
        }
      }
    }

    // Score content matches (need to read file for this)
    if (score > 0 || terms.length <= 3) {
      // Only read content for files that already have some matches
      // or if query is short (more likely to need content search)
      try {
        const content = await this.app.vault.cachedRead(file);
        const contentLower = content.toLowerCase();

        for (const term of terms) {
          const matches = (contentLower.match(new RegExp(term, 'g')) || []).length;
          if (matches > 0) {
            // TF-IDF-like scoring: diminishing returns for repeated matches
            score += Math.min(matches, 5);
            if (!matchedTerms.includes(term)) matchedTerms.push(term);
          }
        }
      } catch {
        // Ignore read errors
      }
    }

    return { file, score, matchedTerms };
  }

  /**
   * Get file content, truncated to max length
   */
  private async getFileContent(file: TFile): Promise<string> {
    try {
      const content = await this.app.vault.read(file);

      // Remove YAML frontmatter
      const withoutFrontmatter = content.replace(/^---[\s\S]*?---\n*/m, '');

      // Truncate to max length
      if (withoutFrontmatter.length > this.settings.maxContentLength) {
        return withoutFrontmatter.slice(0, this.settings.maxContentLength) + '...';
      }

      return withoutFrontmatter;
    } catch {
      return '';
    }
  }

  /**
   * Format search results for AI context
   */
  formatResultsForContext(results: SearchResult[]): string {
    if (results.length === 0) {
      return 'No relevant notes found in the vault.';
    }

    const formattedResults = results.map((result, index) => {
      return `### Note ${index + 1}: ${result.file.basename}
Path: ${result.file.path}
Matched terms: ${result.matchedTerms.join(', ')}

${result.content}
`;
    });

    return `Found ${results.length} relevant note(s):\n\n${formattedResults.join('\n---\n\n')}`;
  }
}
