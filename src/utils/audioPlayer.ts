/**
 * Audio Player Manager for handling audio playback
 */
export class AudioPlayerManager {
  private audioElement: HTMLAudioElement | null = null;
  private activeUrl: string | null = null;
  private onEndedCallback: (() => void) | null = null;

  /**
   * Play audio from a URL
   */
  play(url: string, onEnded?: () => void): void {
    // Stop previous playback
    this.stop();

    this.audioElement = new Audio(url);
    this.activeUrl = url;

    if (onEnded) {
      this.onEndedCallback = onEnded;
      this.audioElement.addEventListener('ended', onEnded);
    }

    this.audioElement.play().catch((error) => {
      console.error('Audio playback error:', error);
    });
  }

  /**
   * Pause current playback
   */
  pause(): void {
    if (this.audioElement) {
      this.audioElement.pause();
    }
  }

  /**
   * Resume playback
   */
  resume(): void {
    if (this.audioElement) {
      this.audioElement.play().catch((error) => {
        console.error('Audio resume error:', error);
      });
    }
  }

  /**
   * Stop playback and cleanup
   */
  stop(): void {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.currentTime = 0;

      if (this.onEndedCallback) {
        this.audioElement.removeEventListener('ended', this.onEndedCallback);
        this.onEndedCallback = null;
      }

      this.audioElement = null;
    }
  }

  /**
   * Check if audio is currently playing
   */
  isPlaying(): boolean {
    return this.audioElement !== null && !this.audioElement.paused;
  }

  /**
   * Get current playback time
   */
  getCurrentTime(): number {
    return this.audioElement?.currentTime || 0;
  }

  /**
   * Get total duration
   */
  getDuration(): number {
    return this.audioElement?.duration || 0;
  }

  /**
   * Cleanup and revoke blob URL
   */
  cleanup(): void {
    this.stop();

    if (this.activeUrl) {
      URL.revokeObjectURL(this.activeUrl);
      this.activeUrl = null;
    }
  }
}

/**
 * Revoke a blob URL
 */
export function revokeBlobUrl(url: string): void {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}
