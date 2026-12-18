/** A short two-note chime made in the browser, so no sound file is needed. Browsers only allow it after a click. */
export function ringBell(): void {
  try {
    const context = new AudioContext();
    const notes = [880, 1175];
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.18;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.32);
    });
    setTimeout(() => void context.close(), 1000);
  } catch {
    // No audio available: the card still appears.
  }
}
