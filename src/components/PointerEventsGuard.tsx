import { useEffect } from 'react';

/**
 * Corrige o bug conhecido do Radix UI em que, ao fechar um Dialog / AlertDialog /
 * DropdownMenu / Select, o atributo `pointer-events: none` fica preso no <body>,
 * travando todos os cliques da página inteira (sintoma: "o sistema trava e não
 * responde aos cliques depois de um tempo / após usar algo").
 *
 * Estratégia: observamos mudanças no <body> e, sempre que ele estiver com
 * pointer-events:none mas NÃO existir nenhum overlay/portal do Radix realmente
 * aberto, removemos o estilo travado.
 */
export const PointerEventsGuard = () => {
  useEffect(() => {
    const hasOpenRadixOverlay = () =>
      document.querySelector(
        '[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [data-state="open"][data-radix-menu-content], [data-radix-portal] [data-state="open"]'
      ) !== null;

    const fixBody = () => {
      const body = document.body;
      if (body.style.pointerEvents === 'none' && !hasOpenRadixOverlay()) {
        body.style.pointerEvents = '';
        body.removeAttribute('data-scroll-locked');
      }
    };

    const observer = new MutationObserver(() => {
      // pequeno atraso para deixar o Radix terminar sua própria limpeza primeiro
      window.setTimeout(fixBody, 0);
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['style'],
    });

    // Rede de segurança: verifica periodicamente caso algo escape do observer.
    const interval = window.setInterval(fixBody, 1000);

    return () => {
      observer.disconnect();
      window.clearInterval(interval);
    };
  }, []);

  return null;
};

export default PointerEventsGuard;
