// Asistente de IA — dirección Paceron. Parte de la rama
// feature/ai-assistant-chat: tipos de conversación, sugerencias, límite de
// 1000 caracteres, razonamiento plegado y respuesta síncrona, sin streaming.
// Las conversaciones son de ejemplo.
(function () {
  const P = window.PACERON;
  const icon = (n, c = 'icon-sm') => P.icon(n, c);
  const href = (v) => P.href('assistant', v);

  const KINDS = {
    rag: ['Ayuda de uso', 'book'],
    sql: ['Consultas', 'search'],
    exercises: ['Ejercicios', 'run'],
  };
  const LIST = [
    ['Hoy', [
      ['rag', '¿Cómo tomo asistencia con QR?', 'hace 5 min', true],
      ['sql', '¿Quiénes no entrenaron esta semana?', 'hace 2 h'],
    ]],
    ['Ayer', [
      ['exercises', 'Ejercicios para mejorar la cadencia', '18:40'],
      ['rag', '¿Cómo creo un plan de entrenamiento?', '10:12'],
    ]],
    ['Antes', [
      ['sql', 'Sesiones con menos asistencia en noviembre', '27 nov'],
      ['rag', 'Cobrar la cuota del equipo con Mercado Pago', '24 nov · terminada'],
      ['exercises', 'Entrada en calor para series cortas', '20 nov'],
    ]],
  ];

  const list = (selected) => `<aside class="ai-list" aria-label="Conversaciones">
    <div class="ai-list-head">
      <a class="btn btn-ghost" href="${href('new')}">${icon('plus')}Nueva conversación</a>
      <button class="pc-select" data-noop>${icon('filter')}Todos los tipos${icon('chevron-down')}</button>
    </div>
    <div class="ai-list-scroll">${LIST.map(([group, rows]) => `<h2>${group}</h2>${rows.map(([kind, title, when, current]) => `
      <a class="ai-item" data-kind="${kind}" href="${href('chat')}"${current && selected ? ' aria-current="true"' : ''}>
        <span class="ai-kind">${icon(KINDS[kind][1])}</span>
        <span><b>${title}</b><small>${KINDS[kind][0]} · ${when}</small></span></a>`).join('')}`).join('')}</div>
  </aside>`;

  const composer = (busy) => `<form class="ai-composer" onsubmit="return false">
      <textarea rows="1" maxlength="1000" placeholder="${busy ? 'Esperá la respuesta para seguir' : 'Escribí tu pregunta'}" aria-label="Mensaje para el asistente"${busy ? ' disabled' : ''}></textarea>
      <button class="btn btn-primary" aria-label="Enviar"${busy ? ' disabled' : ''}>${icon('send')}</button>
    </form>
    <p class="ai-note">El asistente puede equivocarse. Revisá los datos importantes.</p>`;

  const user = (text) => `<p class="ai-user">${text}</p>`;
  const reply = (steps, paragraphs, open) => `<div class="ai-reply">
      <details${open ? ' open' : ''}><summary>${icon('chevron')}Razonamiento, ${steps.length} ${steps.length === 1 ? 'paso' : 'pasos'}</summary><ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol></details>
      ${paragraphs.map((t) => `<p>${t}</p>`).join('')}
      <button class="ai-copy" data-noop>${icon('copy')}Copiar</button>
    </div>`;

  const firstTurn = () => user('¿Cómo tomo asistencia con QR?') + reply(
    ['Busco en la guía la sección de asistencia.', 'Confirmo que el QR es de una sesión presencial.'],
    ['Entrá a Asistencia y elegí el equipo, el grupo y la sesión. Vas a ver el código QR de esa sesión.',
      'Cada corredor lo escanea desde la app y queda presente. Si alguien no puede escanear, marcalo a mano en la misma lista y guardá.',
      'También podés descargar el QR en PDF para llevarlo impreso.'],
  );

  const head = (title, kind) => `<header class="ai-head">
    <a class="icon-btn ai-back" href="${href('history')}" aria-label="Ver conversaciones">${icon('chevron-left', '')}</a>
    <div><h1>${title}</h1>${kind ? `<p>${KINDS[kind][0]}</p>` : ''}</div>
    <a class="icon-btn ai-new" href="${href('new')}" aria-label="Nueva conversación">${icon('plus', '')}</a>
  </header>`;

  const threads = {
    chat: () => `${head('¿Cómo tomo asistencia con QR?', 'rag')}
      <div class="ai-scroll"><div class="ai-thread">${firstTurn()}
        ${user('¿Y si un corredor escanea dos veces?')}
        ${reply(['Reviso cómo se registra la asistencia por QR.'], ['No pasa nada: queda una sola asistencia por corredor y por sesión.'])}
      </div></div>${composer()}`,
    waiting: () => `${head('¿Cómo tomo asistencia con QR?', 'rag')}
      <div class="ai-scroll"><div class="ai-thread">${firstTurn()}
        ${user('Armame un mensaje para avisarle al grupo')}
        <div class="ai-pending" role="status"><span class="ai-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <p><b>Pensando, <span class="num">0:42</span></b><span>Puede tardar hasta 2 minutos. Si salís, la respuesta queda en tus conversaciones.</span></p>
          <button class="btn btn-ghost" data-noop>Cancelar</button></div>
      </div></div>${composer(true)}`,
    error: () => `${head('¿Cómo tomo asistencia con QR?', 'rag')}
      <div class="ai-scroll"><div class="ai-thread">${firstTurn()}
        ${user('Armame un mensaje para avisarle al grupo')}
        <div class="ai-error" role="alert">${icon('alert')}<p><b>No llegó la respuesta</b><span>Tu pregunta quedó guardada acá. Podés mandarla de nuevo.</span></p>
          <button class="btn btn-ghost" data-noop>${icon('refresh')}Reintentar</button></div>
      </div></div>${composer()}`,
    new: () => `${head('Asistente')}
      <div class="ai-scroll"><div class="ai-empty">
        <h2>¿En qué te ayudo?</h2>
        <p>Preguntame cómo usar Paceron: planes, equipos, asistencia, pagos y más.</p>
        <div>${['¿Cómo creo un plan de entrenamiento?', '¿Cómo invito corredores a mi equipo?', '¿Cómo tomo asistencia con QR?'].map((t) => `<button data-noop>${t}${icon('chevron')}</button>`).join('')}</div>
      </div></div>${composer()}`,
  };

  window.SCREENS.paceron.assistant = (ctx) => {
    const view = ctx.view || 'chat';
    const thread = threads[view] || threads.chat;
    return `<section class="pc ai${view === 'history' ? ' is-history' : ''}">
      ${view === 'history' ? '<h1 class="ai-list-title">Conversaciones</h1>' : ''}
      ${list(view !== 'new')}<div class="ai-main">${thread()}</div></section>`;
  };
})();
