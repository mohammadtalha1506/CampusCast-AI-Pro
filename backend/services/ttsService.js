const logger = require('../utils/logger');

// TTS is primarily handled client-side using Web Speech API
// This service provides server-side text preparation and optional edge-tts support

function prepareTextForSpeech(text, language = 'en') {
  // Clean text for better speech synthesis
  let cleaned = text
    .replace(/[*_~`#]/g, '') // Remove markdown formatting
    .replace(/\n{2,}/g, '. ') // Replace double newlines with pauses
    .replace(/\n/g, ', ') // Replace newlines with commas for pauses
    .replace(/\s{2,}/g, ' ') // Remove extra spaces
    .replace(/[()[\]{}]/g, '') // Remove brackets
    .trim();

  // Add SSML-like pauses
  cleaned = cleaned.replace(/\.\s+/g, '. ... ');

  return {
    text: cleaned,
    language,
    rate: 0.9,
    pitch: 1.0,
  };
}

function getAvailableVoices() {
  // Return known voices that are typically available
  return {
    en: [
      { name: 'Microsoft David', lang: 'en-US', gender: 'male' },
      { name: 'Microsoft Zira', lang: 'en-US', gender: 'female' },
      { name: 'Google US English', lang: 'en-US', gender: 'female' },
    ],
    ur: [
      { name: 'Microsoft Asad', lang: 'ur-PK', gender: 'male' },
    ],
    hi: [
      { name: 'Microsoft Hemant', lang: 'hi-IN', gender: 'male' },
      { name: 'Microsoft Kalpana', lang: 'hi-IN', gender: 'female' },
      { name: 'Google हिन्दी', lang: 'hi-IN', gender: 'female' },
    ],
  };
}

function generateTTSPayload(text, options = {}) {
  const {
    language = 'en',
    rate = 0.9,
    pitch = 1.0,
    volume = 1.0,
  } = options;

  const prepared = prepareTextForSpeech(text, language);

  return {
    text: prepared.text,
    language: prepared.language,
    rate,
    pitch,
    volume,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  prepareTextForSpeech,
  getAvailableVoices,
  generateTTSPayload,
};
