// Web Speech API wrappers for MockMate

export interface SpeechRecognitionHelperOptions {
  onResult: (text: string) => void;
  onError: (error: string) => void;
  onEnd: () => void;
  onStart: () => void;
}

export class VoiceService {
  private static synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  private static recognitionInstance: any = null;

  // Speak text using Web Speech API
  public static speak(
    text: string,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (err: any) => void
  ): void {
    if (!this.synth) {
      if (onError) onError('Speech Synthesis not supported in this browser.');
      return;
    }

    // Cancel any ongoing speech
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Attempt to pick a premium sounding English voice if available
    const voices = this.synth.getVoices();
    const englishVoice = voices.find(
      (v) => 
        (v.name.includes('Google') || v.name.includes('Natural')) && 
        v.lang.startsWith('en')
    ) || voices.find((v) => v.lang.startsWith('en'));

    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.rate = 1.0; // standard reading speed
    utterance.pitch = 1.0;

    if (onStart) utterance.onstart = () => onStart();
    if (onEnd) utterance.onend = () => onEnd();
    if (onError) utterance.onerror = (e) => onError(e);

    this.synth.speak(utterance);
  }

  // Cancel any ongoing TTS
  public static stopSpeaking(): void {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  // Initialize Speech Recognition
  public static startListening(options: SpeechRecognitionHelperOptions): void {
    // Check support
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      options.onError('Speech Recognition is not supported in this browser. Try Chrome/Edge.');
      return;
    }

    // Stop existing instance if any
    this.stopListening();

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => options.onStart();
      
      rec.onresult = (event: any) => {
        const resultText = event.results[0][0].transcript;
        options.onResult(resultText);
      };

      rec.onerror = (event: any) => {
        options.onError(event.error || 'Unknown speech recognition error.');
      };

      rec.onend = () => {
        options.onEnd();
      };

      this.recognitionInstance = rec;
      rec.start();
    } catch (e: any) {
      options.onError(e.message || 'Error starting speech recognition.');
    }
  }

  // Stop Speech Recognition
  public static stopListening(): void {
    if (this.recognitionInstance) {
      try {
        this.recognitionInstance.abort();
      } catch (e) {
        // Ignore
      }
      this.recognitionInstance = null;
    }
  }
}
