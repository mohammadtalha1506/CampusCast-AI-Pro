export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return String(num || 0);
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function generateAlertSound(type) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  const intervals = [];

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  switch (type) {
    case 'fire':
      oscillator.frequency.value = 880;
      oscillator.type = 'sawtooth';
      gainNode.gain.value = 0.3;
      oscillator.start();
      intervals.push(setInterval(() => {
        oscillator.frequency.value = oscillator.frequency.value === 880 ? 660 : 880;
      }, 500));
      break;
    case 'earthquake':
      oscillator.frequency.value = 440;
      oscillator.type = 'sine';
      gainNode.gain.value = 0.4;
      oscillator.start();
      intervals.push(setInterval(() => {
        oscillator.frequency.value = oscillator.frequency.value === 440 ? 330 : 440;
      }, 300));
      break;
    case 'lockdown':
      oscillator.frequency.value = 523;
      oscillator.type = 'square';
      gainNode.gain.value = 0.2;
      oscillator.start();
      intervals.push(setInterval(() => {
        gainNode.gain.value = gainNode.gain.value > 0 ? 0 : 0.2;
      }, 1000));
      break;
    default:
      oscillator.frequency.value = 660;
      oscillator.type = 'sine';
      gainNode.gain.value = 0.3;
      oscillator.start();
  }

  return { oscillator, gainNode, ctx, intervals };
}

export function stopAlertSound(soundRef) {
  if (soundRef) {
    try {
      if (soundRef.intervals) {
        soundRef.intervals.forEach(id => clearInterval(id));
      }
      soundRef.oscillator.stop();
      soundRef.ctx.close();
    } catch {}
  }
}

export function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 523.25;
    osc.type = 'sine';
    gain.gain.value = 0.1;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.stop(ctx.currentTime + 0.5);
  } catch {}
}
