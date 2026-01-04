
/**
 * @fileoverview Control real time music with a MIDI controller
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PlaybackState, Prompt } from './types';
// Fixed: import GoogleGenAI as a value and LiveMusicFilteredPrompt as a type
import { GoogleGenAI } from '@google/genai';
import type { LiveMusicFilteredPrompt } from '@google/genai';
import { PromptDjMidi } from './components/PromptDjMidi';
import { ToastMessage } from './components/ToastMessage';
import { LiveMusicHelper } from './utils/LiveMusicHelper';
import { AudioAnalyser } from './utils/AudioAnalyser';

// Fixed: Initialize GoogleGenAI without apiVersion as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const model = 'lyria-realtime-exp';

function main() {
  const initialPrompts = buildInitialPrompts();

  // Fixed: Cast to any to resolve "not assignable to Node" and missing property errors
  const pdjMidi = new PromptDjMidi(initialPrompts) as any;
  document.body.appendChild(pdjMidi);

  // Fixed: Cast to any to resolve "not assignable to Node" error
  const toastMessage = new ToastMessage() as any;
  document.body.appendChild(toastMessage);

  const liveMusicHelper = new LiveMusicHelper(ai, model);
  liveMusicHelper.setWeightedPrompts(initialPrompts);

  const audioAnalyser = new AudioAnalyser(liveMusicHelper.audioContext);
  liveMusicHelper.extraDestination = audioAnalyser.node;

  pdjMidi.addEventListener('prompts-changed', ((e: Event) => {
    const customEvent = e as CustomEvent<Map<string, Prompt>>;
    const prompts = customEvent.detail;
    liveMusicHelper.setWeightedPrompts(prompts);
  }));

  pdjMidi.addEventListener('play-pause', () => {
    liveMusicHelper.playPause();
  });

  liveMusicHelper.addEventListener('playback-state-changed', ((e: Event) => {
    const customEvent = e as CustomEvent<PlaybackState>;
    const playbackState = customEvent.detail;
    pdjMidi.playbackState = playbackState;
    playbackState === 'playing' ? audioAnalyser.start() : audioAnalyser.stop();
  }));

  liveMusicHelper.addEventListener('filtered-prompt', ((e: Event) => {
    const customEvent = e as CustomEvent<LiveMusicFilteredPrompt>;
    const filteredPrompt = customEvent.detail;
    toastMessage.show(filteredPrompt.filteredReason!)
    pdjMidi.addFilteredPrompt(filteredPrompt.text!);
  }));

  const errorToast = ((e: Event) => {
    const customEvent = e as CustomEvent<string>;
    const error = customEvent.detail;
    toastMessage.show(error);
  });

  liveMusicHelper.addEventListener('error', errorToast);
  pdjMidi.addEventListener('error', errorToast);

  audioAnalyser.addEventListener('audio-level-changed', ((e: Event) => {
    const customEvent = e as CustomEvent<number>;
    const level = customEvent.detail;
    pdjMidi.audioLevel = level;
  }));

}

function buildInitialPrompts() {
  // Pick 3 random prompts to start at weight = 1
  const startOn = [...DEFAULT_PROMPTS]
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  const prompts = new Map<string, Prompt>();

  for (let i = 0; i < DEFAULT_PROMPTS.length; i++) {
    const promptId = `prompt-${i}`;
    const prompt = DEFAULT_PROMPTS[i];
    const { text, color } = prompt;
    prompts.set(promptId, {
      promptId,
      text,
      weight: startOn.includes(prompt) ? 1 : 0,
      cc: i,
      color,
    });
  }

  return prompts;
}

const DEFAULT_PROMPTS = [
  { color: '#FF7F50', text: 'Sitar' },
  { color: '#D2691E', text: 'Tabla' },
  { color: '#FFD700', text: 'Harmonium' },
  { color: '#7FFF00', text: 'Bansuri' },
  { color: '#B22222', text: 'Sarod' },
  { color: '#DAA520', text: 'Tanpura' },
  { color: '#8B4513', text: 'Dholak' },
  { color: '#FF4500', text: 'Veena' },
  { color: '#CD853F', text: 'Santoor' },
  { color: '#FFA500', text: 'Shehnai' },
  { color: '#F4A460', text: 'Sarangi' },
  { color: '#DEB887', text: 'Ghatam' },
  { color: '#BC8F8F', text: 'Mridangam' },
  { color: '#A0522D', text: 'Pakhawaj' },
  { color: '#00CED1', text: 'Jal Tarang' },
  { color: '#708090', text: 'Morsing' },
];

main();
