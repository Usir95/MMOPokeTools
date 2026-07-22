/**
 * Avisos de riego. Notificación del sistema si el usuario da permiso, y en todo
 * caso un pitido, que es lo único que funciona seguro con la pestaña en segundo plano.
 */

export const canNotify = () => typeof Notification !== 'undefined';

export const notifyState = (): NotificationPermission | 'no-soportado' =>
  canNotify() ? Notification.permission : 'no-soportado';

export async function askNotify(): Promise<boolean> {
  if (!canNotify() || Notification.permission === 'denied') return false;
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

/** Pitido corto. No necesita archivo ni permiso. */
function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
    osc.onended = () => ctx.close();
  } catch {
    /* sin audio disponible: el aviso visual sigue ahí */
  }
}

export function notify(title: string, body: string, tag: string) {
  if (canNotify() && Notification.permission === 'granted') {
    try {
      new Notification(title, { body, tag });
    } catch {
      /* algunos navegadores lo bloquean sin service worker */
    }
  }
  beep();
}
