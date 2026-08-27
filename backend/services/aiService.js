const { getDatabase } = require('../database');
const logger = require('../utils/logger');

// Professional announcement templates
const announcementTemplates = {
  notice: [
    'Dear Parents and Students,\n\n{content}\n\nPlease take note of this important information.\n\nRegards,\nSchool Administration',
    'OFFICIAL NOTICE\n\nThis is to inform all students, parents, and staff members that {content_lower}.\n\nKindly adhere to the above information.\n\nThank you for your cooperation.\n\nSchool Administration',
  ],
  announcement: [
    'ANNOUNCEMENT\n\nAttention all students and staff,\n\n{content}\n\nFor further details, please contact the school office.\n\nBest regards,\nSchool Administration',
    'Dear School Community,\n\nWe are pleased to announce that {content_lower}.\n\nWe look forward to your participation and support.\n\nWarm regards,\nSchool Management',
  ],
  message: [
    'Dear Students and Staff,\n\n{content}\n\nThank you.\n\nSchool Office',
  ],
};

function generateProfessionalAnnouncement(text, type = 'announcement') {
  const templates = announcementTemplates[type] || announcementTemplates.announcement;
  const template = templates[Math.floor(Math.random() * templates.length)];

  // Clean and capitalize the input
  let cleaned = text.trim();
  if (cleaned.endsWith('.')) cleaned = cleaned.slice(0, -1);

  const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  const lowered = cleaned.charAt(0).toLowerCase() + cleaned.slice(1);

  let result = template
    .replace('{content}', capitalized)
    .replace('{content_lower}', lowered);

  // Add date
  const date = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  result = `Date: ${date}\n\n${result}`;

  // Log AI usage
  logAIUsage('announcement_generator', text, result);

  return result;
}

function generateBroadcastSummary(transcript, broadcastTitle) {
  if (!transcript || transcript.trim().length === 0) {
    return {
      summary: `Broadcast "${broadcastTitle}" was conducted. No transcript was available for summary generation.`,
      keyPoints: ['Broadcast completed successfully'],
    };
  }

  const sentences = transcript
    .replace(/([.!?])\s+/g, '$1\n')
    .split('\n')
    .map(s => s.trim())
    .filter(s => s.length > 10);

  // Extract key sentences (simple extractive summarization)
  const keyPoints = [];
  const importantWords = ['important', 'announce', 'exam', 'holiday', 'event', 'deadline',
    'result', 'schedule', 'change', 'cancel', 'postpone', 'attention', 'please',
    'tomorrow', 'next week', 'congratul', 'award', 'achieve'];

  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    const score = importantWords.filter(w => lower.includes(w)).length;
    if (score > 0 || keyPoints.length < 3) {
      keyPoints.push(sentence);
    }
    if (keyPoints.length >= 7) break;
  }

  const summary = `Broadcast Summary: "${broadcastTitle}"\n\n` +
    `Total statements: ${sentences.length}\n\n` +
    `Key Points:\n${keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}`;

  logAIUsage('broadcast_summary', transcript.substring(0, 500), summary);

  return {
    summary,
    keyPoints,
  };
}

function processVoiceCommand(transcript) {
  const lower = transcript.toLowerCase().trim();
  const commands = [
    {
      patterns: ['send notice', 'send notification', 'new notice'],
      action: 'send_notice',
      description: 'Send a notice to all classrooms',
    },
    {
      patterns: ['start broadcast', 'go live', 'start streaming'],
      action: 'start_broadcast',
      description: 'Start a live broadcast',
    },
    {
      patterns: ['stop broadcast', 'stop streaming', 'end broadcast'],
      action: 'stop_broadcast',
      description: 'Stop the current broadcast',
    },
    {
      patterns: ['fire alert', 'fire alarm', 'fire emergency'],
      action: 'trigger_fire_alert',
      description: 'Trigger fire emergency alert',
    },
    {
      patterns: ['earthquake alert', 'earthquake alarm'],
      action: 'trigger_earthquake_alert',
      description: 'Trigger earthquake emergency alert',
    },
    {
      patterns: ['lockdown', 'emergency lockdown'],
      action: 'trigger_lockdown',
      description: 'Trigger emergency lockdown',
    },
    {
      patterns: ['cancel alert', 'stop alert', 'deactivate alert', 'clear alert'],
      action: 'deactivate_alert',
      description: 'Deactivate the current emergency alert',
    },
    {
      patterns: ['show status', 'broadcast status', 'system status'],
      action: 'show_status',
      description: 'Show system status',
    },
    {
      patterns: ['how many viewers', 'viewer count', 'who is watching'],
      action: 'show_viewers',
      description: 'Show current viewer count',
    },
  ];

  for (const cmd of commands) {
    for (const pattern of cmd.patterns) {
      if (lower.includes(pattern)) {
        // Extract any additional text after the command
        const matchIndex = lower.indexOf(pattern);
        const remainder = transcript.substring(matchIndex + pattern.length).trim();

        logAIUsage('voice_command', transcript, cmd.action);

        return {
          recognized: true,
          action: cmd.action,
          description: cmd.description,
          additionalText: remainder || null,
        };
      }
    }
  }

  return {
    recognized: false,
    action: null,
    description: 'Command not recognized',
    additionalText: transcript,
  };
}

function logAIUsage(feature, input, output, userId = null) {
  try {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO ai_logs (feature, input_text, output_text, user_id)
      VALUES (?, ?, ?, ?)
    `).run(feature, input?.substring(0, 2000), output?.substring(0, 5000), userId);
  } catch (err) {
    logger.error(`Failed to log AI usage: ${err.message}`);
  }
}

function getAILogs(limit = 50) {
  const db = getDatabase();
  return db.prepare(`
    SELECT al.*, u.display_name as user_name
    FROM ai_logs al
    LEFT JOIN users u ON al.user_id = u.id
    ORDER BY al.created_at DESC
    LIMIT ?
  `).all(limit);
}

module.exports = {
  generateProfessionalAnnouncement,
  generateBroadcastSummary,
  processVoiceCommand,
  getAILogs,
};
