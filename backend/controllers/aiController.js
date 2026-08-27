const aiService = require('../services/aiService');
const ttsService = require('../services/ttsService');
const translationService = require('../services/translationService');
const socketService = require('../services/socketService');
const deviceService = require('../services/deviceService');
const logger = require('../utils/logger');

async function generateAnnouncement(req, res) {
  const { text, type } = req.body;

  const result = aiService.generateProfessionalAnnouncement(text, type || 'announcement');

  res.json({
    success: true,
    data: {
      original: text,
      professional: result,
      type: type || 'announcement',
    },
  });
}

async function textToSpeech(req, res) {
  const { text, language, broadcast: shouldBroadcast } = req.body;

  const payload = ttsService.generateTTSPayload(text, { language: language || 'en' });

  // If broadcast is true, send to all classrooms
  if (shouldBroadcast) {
    socketService.emitTTSPlay(payload);
    logger.info(`TTS broadcast sent: "${text.substring(0, 50)}..."`);
  }

  res.json({
    success: true,
    data: payload,
  });
}

async function translate(req, res) {
  const { text, source_language, target_language } = req.body;

  const result = translationService.translateText(
    text,
    source_language || 'en',
    target_language
  );

  res.json({
    success: true,
    data: {
      original: text,
      sourceLang: source_language || 'en',
      targetLang: target_language,
      ...result,
    },
  });
}

async function getSupportedLanguages(req, res) {
  const languages = translationService.getSupportedLanguages();
  res.json({ success: true, data: languages });
}

async function processVoiceCommand(req, res) {
  const { transcript } = req.body;

  if (!transcript) {
    return res.status(400).json({
      success: false,
      message: 'Voice transcript is required',
    });
  }

  const result = aiService.processVoiceCommand(transcript);

  res.json({
    success: true,
    data: result,
  });
}

async function generateBroadcastSummary(req, res) {
  const { transcript, title } = req.body;

  const result = aiService.generateBroadcastSummary(transcript, title || 'Untitled Broadcast');

  res.json({
    success: true,
    data: result,
  });
}

async function sendCaption(req, res) {
  const { text, isFinal } = req.body;

  socketService.emitCaptionUpdate({
    text,
    isFinal: isFinal || false,
    timestamp: new Date().toISOString(),
  });

  res.json({ success: true });
}

async function getDevices(req, res) {
  const devices = await deviceService.getDevices(req.query.refresh === 'true');
  const ffmpegStatus = deviceService.getFFmpegStatus();

  res.json({
    success: true,
    data: {
      ...devices,
      ffmpeg: ffmpegStatus,
    },
  });
}

async function getAILogs(req, res) {
  const logs = aiService.getAILogs(parseInt(req.query.limit) || 50);
  res.json({ success: true, data: logs });
}

async function getAvailableVoices(req, res) {
  const voices = ttsService.getAvailableVoices();
  res.json({ success: true, data: voices });
}

module.exports = {
  generateAnnouncement,
  textToSpeech,
  translate,
  getSupportedLanguages,
  processVoiceCommand,
  generateBroadcastSummary,
  sendCaption,
  getDevices,
  getAILogs,
  getAvailableVoices,
};
