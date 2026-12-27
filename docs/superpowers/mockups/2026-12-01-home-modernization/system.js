// Sistema visual: no es una pantalla de la app. Reúne los botones con todos sus
// estados, la navegación y los colores para comparar las cuatro direcciones.
(function () {
  const S = (window.SCREENS = window.SCREENS || {});
  const NAMES = { base: 'Base', pista: 'Pista', pulso: 'Pulso', paceron: 'Paceron' };

  // clase, etiqueta, ícono, cuándo se usa
  const LEVELS = [
    ['btn-primary', 'Guardar', 'check', 'La acción de la pantalla. Una sola.'],
    ['btn-tonal', 'Agregar', 'plus', 'Acción importante que no es la principal.'],
    ['btn-ghost', 'Ver detalle', 'file', 'Alternativa junto a otra acción.'],
    ['btn-quiet', 'Cancelar', '', 'Salir, limpiar, exportar.'],
    ['btn-on-warn', 'Pagar', 'card', 'Solo dentro de un aviso de pago.'],
    ['btn-quiet is-danger', 'Quitar', 'trash', 'Pide borrar, abre la confirmación.'],
    ['is-danger', 'Quitar del equipo', 'trash', 'Confirma el borrado.'],
  ];
  const STATES = [['Normal', ''], ['Cursor encima', 'is-hover'], ['Presionado', 'is-press'], ['Foco', 'is-focus'], ['Cargando', 'is-loading'], ['Deshabilitado', 'off']];

  const COLORS = [
    ['Fondo', '--bg', 'Página'], ['Superficie', '--surface', 'Cards y tablas'], ['Superficie 2', '--surface-2', 'Campos y filas'],
    ['Texto', '--text', 'Títulos y datos'], ['Secundario', '--muted', 'Aclaraciones'],
    ['Lima', '--primary', 'Acción principal'], ['Verde de texto', '--accent-deep', 'Enlaces e íconos'], ['Bloque oscuro', '--deep', 'Lo más importante de la pantalla'],
    ['Espera', '--warn', 'Falta una decisión o un pago'], ['Problema', '--danger', 'Falló o borra algo'], ['Normal', '--ok', 'Punto de estado'],
  ];

  function render(dir) {
    const { icon, part } = window.PACERON;
    const CAL = window.CAL;
    const btn = ([cls, label, ico], st) => `<button class="btn ${cls} ${st === 'off' ? '' : st}"${st === 'off' ? ' disabled' : ''} data-noop>${ico && st !== 'is-loading' ? icon(ico, 'icon-sm') : ''}${st === 'is-loading' ? 'Un momento' : label}</button>`;
    const row = (name, use, demo) => `<div class="sys-row"><div><b>${name}</b><small>${use}</small></div><div class="sys-demo">${demo}</div></div>`;
    const card = (title, body) => `<section class="card"><div class="section-head"><h2 class="card-title">${title}</h2></div>${body}</section>`;
    const low = (v) => `<div class="sys-bar"><div class="bar"><span${v < 80 ? ' class="is-low"' : ''} style="width:${v}%"></span></div><b class="num">${v} %</b></div>`;
    return `<section class="page sys">
      <div class="page-head"><div><h1>Sistema visual</h1><p class="sub">Dirección ${NAMES[dir]}. Referencia de diseño, no es una pantalla de la app.</p></div></div>
      ${card('Botones', `<div class="sys-scroll" tabindex="0" role="region" aria-label="Botones y sus estados"><table class="sys-btns"><thead><tr><th scope="col">Cuándo se usa</th>${STATES.map(([n]) => `<th scope="col">${n}</th>`).join('')}</tr></thead>
        <tbody>${LEVELS.map((l) => `<tr><th scope="row">${l[3]}</th>${STATES.map(([, st]) => `<td>${btn(l, st)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)}
      <div class="sys-two">
        ${card('Moverse y elegir', `
          ${row('Pestañas', 'Cambian de sección.', '<nav class="tabs" aria-label="Ejemplo de pestañas"><a href="#" data-noop aria-current="page">Corredores</a><a href="#" data-noop>Grupos</a><a href="#" data-noop>Competencias</a></nav>')}
          ${row('Botón chico', 'En filas y encabezados.', `<button class="btn btn-tonal btn-sm" data-noop>${icon('plus', 'icon-sm')}Crear</button><button class="btn btn-quiet btn-sm" data-noop>Limpiar</button>`)}
          ${row('Solo ícono', 'Con nombre para lectores de pantalla.', `<button class="icon-btn" aria-label="Más opciones" data-noop>${icon('more')}</button><button class="icon-btn" aria-label="Filtrar" data-noop>${icon('filter')}</button>`)}`)}
        ${card('Distinguir', `
          ${row('Grupo', 'Un color fijo por grupo, siempre con su nombre.', [1, 2, 3, 4].map((g, i) => `<span class="grp" data-g="${g}">${['General', 'Avanzado', 'Inicial', 'Trail'][i]}</span>`).join(''))}
          ${row('Modalidad', 'Relleno es presencial, punteado es asíncrona.', `${CAL.mode('Presencial')}${CAL.mode('Asíncrona')}`)}
          ${row('Estado normal', 'Punto y texto, sin fondo.', '<span class="state">Al día</span><span class="state">Asistió</span>')}
          ${row('Excepción', 'Con fondo, para que se vea primero.', '<span class="pill pill-amber">Pago pendiente</span><span class="pill pill-rose">Rechazado</span>')}
          ${row('Cumplimiento', 'Verde desde 80 %, ámbar por debajo.', `${low(92)}${low(64)}`)}
          ${row('Series hechas', 'Un tramo por serie.', part(3, 5))}`)}
      </div>
      ${card('Colores', `<ul class="sys-colors">${COLORS.map(([n, v, use]) => `<li><i style="background:var(${v})"></i><b>${n}</b><small>${use}</small></li>`).join('')}</ul>`)}
    </section>`;
  }

  Object.keys(NAMES).forEach((dir) => { S[dir] = Object.assign(S[dir] || {}, { system: () => render(dir) }); });
})();
