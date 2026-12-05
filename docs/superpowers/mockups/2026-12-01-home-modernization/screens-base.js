(function () {
  const icon = (n, c) => window.PACERON.icon(n, c);
  const ring = (value, size = 74) => {
    const r = (size - 12) / 2;
    const c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="7"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--chart-line)" stroke-width="7"
        stroke-linecap="round" stroke-dasharray="${(c * value) / 100} ${c}"/>
    </svg>`;
  };

  const nextCard = (d, role) => `
    <article class="card b-next">
      <div class="date-block">
        <small>${d.next.day}</small>
        <b>01</b>
        <span>DIC</span>
      </div>
      <div class="copy">
        <p class="eyebrow">Próximo entrenamiento</p>
        <h2>${d.next.title}</h2>
        <p>${d.next.time}–${d.next.end} · ${d.next.group} · ${d.next.place}</p>
        <div class="tags">
          <span class="pill">${icon('clock', 'icon-sm')}${d.next.duration}</span>
          <span class="pill">${icon('users', 'icon-sm')}${role === 'trainer' ? d.next.count + ' corredores' : d.next.type}</span>
        </div>
      </div>
      <div class="action">
        <button class="btn btn-primary">${role === 'trainer' ? 'Abrir sesión' : 'Ver entrenamiento'}${icon('arrow', 'icon-sm')}</button>
      </div>
    </article>`;

  const trainerHome = (ctx) => {
    const { d } = ctx;
    return `
      <section class="page b-home">
        <header class="page-head">
          <div class="b-greeting">
            <span class="date">Martes 1 de diciembre</span>
            <h1>Hola, ${d.user.name}</h1>
            <span class="role">Entrenador · ${d.team.name}</span>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm">${icon('users', 'icon-sm')}Abrir grupo</button>
            <button class="btn btn-ghost btn-sm">${icon('plus', 'icon-sm')}Nuevo entrenamiento</button>
          </div>
        </header>

        <div class="split">
          <div class="stack">
            ${nextCard(d, 'trainer')}

            <article class="card">
              <div class="b-section-head">
                <span class="badge-icon">${icon('users', 'icon-sm')}</span>
                <h2>Resumen de tus equipos</h2>
                <a class="link" href="${window.PACERON.href('team')}">Ver equipos</a>
              </div>
              <div class="b-team">
                ${d.teamSummary.map((t) => `
                  <div class="b-team-row">
                    <span class="avatar">${t.name.slice(0, 2).toUpperCase()}</span>
                    <div class="copy">
                      <b>${t.name}</b>
                      <small>${t.members} corredores · ${t.groups} ${t.groups === 1 ? 'grupo' : 'grupos'}</small>
                    </div>
                    <span class="next">${t.next}</span>
                  </div>`).join('')}
              </div>
            </article>

            <article class="card">
              <div class="b-section-head">
                <span class="badge-icon">${icon('calendar', 'icon-sm')}</span>
                <h2>Agenda de hoy</h2>
                <a class="link" href="${window.PACERON.href('calendar')}">Ver calendario</a>
              </div>
              <div class="list">
                ${d.today.map((item) => `
                  <div class="row">
                    <span class="time num">${item.time}</span>
                    <div class="row-main"><b>${item.title}</b><small>${item.group} · ${item.count} corredores · ${item.tag}</small></div>
                    <span class="row-end">${icon('chevron', 'icon-sm')}</span>
                  </div>`).join('')}
              </div>
            </article>
          </div>

          <aside class="stack">
            <div class="b-due">
              <p class="head">${icon('alert', 'icon-sm')}Cuotas por cobrar</p>
              <p class="amount num">$ 49.000</p>
              <p>3 cuotas vencidas o por vencer</p>
              <button class="btn btn-on-warn btn-sm" style="margin-top:12px;width:100%">Ver cobros</button>
            </div>

            <article class="card">
              <div class="b-section-head">
                <span class="badge-icon">${icon('bell', 'icon-sm')}</span>
                <h2>Solicitudes</h2>
                <span class="pill pill-accent">1</span>
              </div>
              <div class="row" style="border-top:0;padding-top:0">
                <span class="avatar">JA</span>
                <div class="row-main"><b>${d.requests[0].name}</b><small>${d.requests[0].team} · ${d.requests[0].when}</small></div>
                <div class="row-end"><button class="btn btn-primary btn-sm">Aprobar</button></div>
              </div>
            </article>

            <article class="card">
              <div class="b-section-head">
                <span class="badge-icon">${icon('trophy', 'icon-sm')}</span>
                <h2>Competencia activa</h2>
              </div>
              <div class="b-comp">
                <span class="medal">${icon('flag', 'icon-sm')}</span>
                <div class="row-main">
                  <b>${d.competition.name}</b>
                  <small>${d.competition.progress} corredores · cierra en ${d.competition.days} días</small>
                </div>
              </div>
              <div class="bar" style="margin-top:12px"><span style="width:70%"></span></div>
            </article>
          </aside>
        </div>
      </section>`;
  };

  const runnerHome = (ctx) => {
    const { d } = ctx;
    return `
      <section class="page b-home">
        <header class="page-head">
          <div class="b-greeting">
            <span class="date">Martes 1 de diciembre</span>
            <h1>Hola, ${d.user.name}</h1>
            <span class="role">Corredor · ${d.team.name}</span>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm">${icon('activity', 'icon-sm')}Registrar actividad</button>
          </div>
        </header>

        <div class="split">
          <div class="stack">
            ${nextCard(d, 'runner')}

            <article class="card">
              <div class="b-section-head">
                <span class="badge-icon">${icon('chart', 'icon-sm')}</span>
                <h2>Tus números</h2>
                <a class="link" href="${window.PACERON.href('performance')}">Ver rendimiento</a>
              </div>
              <div class="b-kpis">
                ${d.kpis.map((k) => `
                  <div class="b-kpi">
                    <p class="label">${k.label}</p>
                    <p class="value">${k.value}<small>${k.unit}</small></p>
                  </div>`).join('')}
              </div>
            </article>

            <article class="card">
              <div class="b-section-head">
                <span class="badge-icon">${icon('activity', 'icon-sm')}</span>
                <h2>Entrenamientos recientes</h2>
                <a class="link" href="${window.PACERON.href('history')}">Ver historial</a>
              </div>
              <div class="list">
                ${d.recent.map((r) => `
                  <div class="row">
                    <span class="avatar accent">${icon('check', 'icon-sm')}</span>
                    <div class="row-main"><b>${r.title}</b><small>${r.date} · ${r.meta}</small></div>
                    <span class="row-end">${icon('chevron', 'icon-sm')}</span>
                  </div>`).join('')}
              </div>
            </article>
          </div>

          <aside class="stack">
            <article class="card b-progress">
              <div class="b-streak">
                <span class="flame">${icon('flame', 'icon-lg')}</span>
                <div>
                  <b>${d.streak.days} días</b>
                  <small>${d.streak.label} · seguí así</small>
                </div>
              </div>
              <div class="b-achievement">
                <div class="top">
                  <div>
                    <p class="tiny muted">Logro más cercano</p>
                    <p class="strong">${d.achievement.name}</p>
                  </div>
                  <div class="ring">
                    <div class="progress-ring" style="width:74px;height:74px">
                      ${ring(d.achievement.value)}
                      <span class="center"><b>${d.achievement.value}%</b></span>
                    </div>
                  </div>
                </div>
                <p class="small muted">${d.achievement.hint}</p>
              </div>
            </article>

            <article class="card">
              <div class="b-section-head">
                <span class="badge-icon">${icon('trophy', 'icon-sm')}</span>
                <h2>Competencias</h2>
              </div>
              ${d.competitions.map((c) => `
                <div class="b-comp">
                  <span class="medal">${icon('flag', 'icon-sm')}</span>
                  <div class="row-main"><b>${c.name}</b><small>${c.progress}</small></div>
                  <span class="pill ${c.state === 'Activa' ? 'pill-accent' : ''}">${c.state}</span>
                </div>`).join('')}
            </article>

            <div class="b-due">
              <p class="head">${icon('card', 'icon-sm')}Próxima cuota</p>
              <p class="amount num">$ 15.000</p>
              <p>${d.payments.upcoming[0].due}</p>
              <button class="btn btn-on-warn btn-sm" style="margin-top:12px;width:100%">Pagar cuota</button>
            </div>
          </aside>
        </div>
      </section>`;
  };

  window.SCREENS = window.SCREENS || {};
  window.SCREENS.base = {
    home(ctx) { return ctx.role === 'trainer' ? trainerHome(ctx) : runnerHome(ctx); },
  };
})();
