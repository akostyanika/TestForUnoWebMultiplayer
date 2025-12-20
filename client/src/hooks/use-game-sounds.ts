import { useCallback, useRef, useEffect, useState } from "react";

type SoundType = "playCard" | "drawCard" | "uno" | "yourTurn" | "skip" | "reverse" | "win" | "lose" | "wildCard" | "drawCards";

class SoundManager {
  private audioContext: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.5;

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.audioContext;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  isEnabled() {
    return this.enabled;
  }

  getVolume() {
    return this.volume;
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = "sine", attack = 0.01, decay = 0.1) {
    if (!this.enabled) return;

    try {
      const ctx = this.getAudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(this.volume * 0.3, ctx.currentTime + attack);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration - decay);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn("Sound playback failed:", e);
    }
  }

  private playSequence(notes: { freq: number; dur: number; delay: number; type?: OscillatorType }[]) {
    notes.forEach(({ freq, dur, delay, type }) => {
      setTimeout(() => this.playTone(freq, dur, type || "sine"), delay);
    });
  }

  play(sound: SoundType) {
    switch (sound) {
      case "playCard":
        this.playTone(523.25, 0.08, "square");
        break;

      case "drawCard":
        this.playSequence([
          { freq: 261.63, dur: 0.06, delay: 0, type: "triangle" },
          { freq: 329.63, dur: 0.06, delay: 50, type: "triangle" },
        ]);
        break;

      case "uno":
        this.playSequence([
          { freq: 523.25, dur: 0.15, delay: 0, type: "square" },
          { freq: 659.25, dur: 0.15, delay: 100, type: "square" },
          { freq: 783.99, dur: 0.25, delay: 200, type: "square" },
        ]);
        break;

      case "yourTurn":
        this.playSequence([
          { freq: 440, dur: 0.1, delay: 0, type: "sine" },
          { freq: 554.37, dur: 0.15, delay: 100, type: "sine" },
        ]);
        break;

      case "skip":
        this.playSequence([
          { freq: 587.33, dur: 0.1, delay: 0, type: "sawtooth" },
          { freq: 392, dur: 0.15, delay: 80, type: "sawtooth" },
        ]);
        break;

      case "reverse":
        this.playSequence([
          { freq: 523.25, dur: 0.08, delay: 0, type: "triangle" },
          { freq: 392, dur: 0.08, delay: 60, type: "triangle" },
          { freq: 523.25, dur: 0.08, delay: 120, type: "triangle" },
        ]);
        break;

      case "win":
        this.playSequence([
          { freq: 523.25, dur: 0.2, delay: 0, type: "sine" },
          { freq: 659.25, dur: 0.2, delay: 150, type: "sine" },
          { freq: 783.99, dur: 0.2, delay: 300, type: "sine" },
          { freq: 1046.5, dur: 0.4, delay: 450, type: "sine" },
        ]);
        break;

      case "lose":
        this.playSequence([
          { freq: 392, dur: 0.3, delay: 0, type: "sawtooth" },
          { freq: 349.23, dur: 0.3, delay: 200, type: "sawtooth" },
          { freq: 293.66, dur: 0.5, delay: 400, type: "sawtooth" },
        ]);
        break;

      case "wildCard":
        this.playSequence([
          { freq: 440, dur: 0.1, delay: 0, type: "square" },
          { freq: 587.33, dur: 0.1, delay: 80, type: "square" },
          { freq: 739.99, dur: 0.15, delay: 160, type: "square" },
        ]);
        break;

      case "drawCards":
        this.playSequence([
          { freq: 293.66, dur: 0.1, delay: 0, type: "triangle" },
          { freq: 329.63, dur: 0.1, delay: 60, type: "triangle" },
          { freq: 261.63, dur: 0.15, delay: 120, type: "triangle" },
        ]);
        break;
    }
  }
}

const soundManager = new SoundManager();

export function useGameSounds() {
  const [enabled, setEnabled] = useState(soundManager.isEnabled());
  const [volume, setVolumeState] = useState(soundManager.getVolume());

  const play = useCallback((sound: SoundType) => {
    soundManager.play(sound);
  }, []);

  const toggleSound = useCallback(() => {
    const newEnabled = !soundManager.isEnabled();
    soundManager.setEnabled(newEnabled);
    setEnabled(newEnabled);
  }, []);

  const setVolume = useCallback((vol: number) => {
    soundManager.setVolume(vol);
    setVolumeState(vol);
  }, []);

  return {
    play,
    enabled,
    volume,
    toggleSound,
    setVolume,
  };
}

export function useSoundEffects(
  gameState: { currentPlayerIndex: number; winner: string | null; lastAction: string | null } | null,
  currentPlayerId: string
) {
  const { play } = useGameSounds();
  const prevState = useRef<{
    currentPlayerIndex: number;
    winner: string | null;
    lastAction: string | null;
  } | null>(null);

  useEffect(() => {
    if (!gameState) return;

    const prev = prevState.current;
    
    if (prev) {
      if (gameState.winner && !prev.winner) {
        play(gameState.winner === currentPlayerId ? "win" : "lose");
      }

      if (gameState.lastAction && gameState.lastAction !== prev.lastAction) {
        const action = gameState.lastAction.toLowerCase();
        
        if (action.includes("played")) {
          if (action.includes("wild")) {
            play("wildCard");
          } else if (action.includes("skip")) {
            play("skip");
          } else if (action.includes("reverse")) {
            play("reverse");
          } else if (action.includes("draw2") || action.includes("+2") || action.includes("draw4") || action.includes("+4")) {
            play("drawCards");
          } else {
            play("playCard");
          }
        } else if (action.includes("drew")) {
          play("drawCard");
        } else if (action.includes("uno")) {
          play("uno");
        }
      }
    }

    prevState.current = {
      currentPlayerIndex: gameState.currentPlayerIndex,
      winner: gameState.winner,
      lastAction: gameState.lastAction,
    };
  }, [gameState, currentPlayerId, play]);
}
