import { playSound, unlockAudio } from './sound';

/**
 * Sons de menu para todos os botões, sem precisar marcar um por um.
 * `data-sfx="<nome>"` troca o som do clique; `data-sfx="none"` o silencia
 * (para quando o próprio código toca algo que depende do resultado).
 */
export function installUiSounds(): void {
  const buttonOf = (event: Event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    return button && !button.disabled ? button : null;
  };

  // Fase de captura: lê o botão antes que o React o redesenhe em resposta ao clique.
  document.addEventListener('pointerdown', unlockAudio, true);
  document.addEventListener('keydown', unlockAudio, true);
  document.addEventListener('click', (event) => {
    const button = buttonOf(event);
    if (!button) return;
    unlockAudio();
    const sound = button.dataset.sfx ?? 'ui-click';
    if (sound !== 'none') playSound(sound);
  }, true);

  document.addEventListener('pointerover', (event) => {
    const button = buttonOf(event);
    // Só ao entrar no botão, não ao passar entre os elementos de dentro dele.
    if (button && !button.contains(event.relatedTarget as Node | null)) playSound('ui-hover');
  });
  document.addEventListener('focusin', (event) => {
    if (buttonOf(event)?.matches(':focus-visible')) playSound('ui-hover'); // navegação por teclado
  });
}
