import { Injectable } from '@angular/core';
import {
  STATE_LABELS,
  STATE_REVENUE,
  STATE_SHORT,
} from '../models/markov.models';
import { BatchSimulationResult } from '../models/export.models';
import { AxisCard } from '../models/markov.models';
import { formatMoney, formatProb } from '../math/linear-algebra';

export interface ExecutiveReportInput {
  batch: BatchSimulationResult;
  kpis: { label: string; value: string; hint: string }[];
  axes: AxisCard[];
  params: {
    seed: number;
    horizon: number;
    cohortSize: number;
    premiumChurn: number;
    reactivation: number;
  };
  author?: string;
}

@Injectable({ providedIn: 'root' })
export class ExportService {
  downloadText(filename: string, content: string, mime: string): void {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  exportTrajectoriesCsv(batch: BatchSimulationResult): void {
    const header = [
      'id',
      'start_state',
      'start_label',
      'end_state',
      'end_label',
      'mean_revenue',
      'total_revenue',
      'months_premium',
      'months_inactive',
      'share_I',
      'share_B',
      'share_E',
      'share_P',
    ].join(',');
    const lines = batch.trajectoryRows.map((r) =>
      [
        r.id,
        r.startState,
        csvEscape(r.startLabel),
        r.endState,
        csvEscape(r.endLabel),
        r.meanRevenue.toFixed(4),
        r.totalRevenue.toFixed(2),
        r.monthsPremium,
        r.monthsInactive,
        ...r.finalShare.map((x) => x.toFixed(6)),
      ].join(','),
    );
    this.downloadText(
      `uasd-markov-trayectorias-${stamp()}.csv`,
      [header, ...lines].join('\n'),
      'text/csv;charset=utf-8',
    );
  }

  exportMonthlyCsv(batch: BatchSimulationResult): void {
    const header = 'month,inactive,basic,standard,premium,mean_revenue';
    const lines = batch.monthlyCohort.map((m) =>
      [
        m.month,
        m.inactive.toFixed(6),
        m.basic.toFixed(6),
        m.standard.toFixed(6),
        m.premium.toFixed(6),
        m.meanRevenue.toFixed(4),
      ].join(','),
    );
    this.downloadText(
      `uasd-markov-cohorte-mensual-${stamp()}.csv`,
      [header, ...lines].join('\n'),
      'text/csv;charset=utf-8',
    );
  }

  exportJson(input: ExecutiveReportInput): void {
    const payload = {
      meta: {
        title: 'UASD · Proyecto Final 1 · Procesos de Markov',
        generatedAt: input.batch.generatedAt,
        params: input.params,
      },
      kpis: input.kpis,
      simulation: {
        config: input.batch.config,
        meanRevenue: input.batch.meanRevenue,
        stdRevenue: input.batch.stdRevenue,
        theoreticalER: input.batch.theoreticalER,
        shareAtEnd: input.batch.shareAtEnd,
        stationaryPi: input.batch.stationaryPi,
        transitionUsed: input.batch.transitionUsed,
        monthlyCohort: input.batch.monthlyCohort,
        // Limitar trayectorias en JSON completo si son muchas
        trajectorySample: input.batch.trajectoryRows.slice(0, 200),
        trajectoryCount: input.batch.trajectoryRows.length,
      },
      axes: input.axes.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        resultKey: a.resultKey,
        result: a.result,
        intuition: a.intuition,
      })),
    };
    this.downloadText(
      `uasd-markov-datos-${stamp()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    );
  }

  /** Documento HTML imprimible / abrible en Word. */
  exportDocument(input: ExecutiveReportInput, format: 'html' | 'doc' = 'html'): void {
    const html = this.buildDocumentHtml(input);
    const ext = format === 'doc' ? 'doc' : 'html';
    const mime =
      format === 'doc'
        ? 'application/msword;charset=utf-8'
        : 'text/html;charset=utf-8';
    this.downloadText(`uasd-markov-informe-${stamp()}.${ext}`, html, mime);
  }

  buildDocumentHtml(input: ExecutiveReportInput): string {
    const { batch, kpis, axes, params } = input;
    const date = new Date(batch.generatedAt).toLocaleString('es-DO');
    const P = batch.transitionUsed;
    const pi = batch.stationaryPi;

    const matrixRows = P.map(
      (row, i) =>
        `<tr><th>${STATE_LABELS[i]}</th>${row
          .map((x) => `<td>${formatProb(x, 4)}</td>`)
          .join('')}</tr>`,
    ).join('');

    const monthlyPreview = batch.monthlyCohort
      .filter((_, i) => i % 3 === 0 || i === batch.monthlyCohort.length - 1)
      .map(
        (m) => `<tr>
          <td>${m.month}</td>
          <td>${pct(m.inactive)}</td>
          <td>${pct(m.basic)}</td>
          <td>${pct(m.standard)}</td>
          <td>${pct(m.premium)}</td>
          <td>${formatMoney(m.meanRevenue)}</td>
        </tr>`,
      )
      .join('');

    const trajPreview = batch.trajectoryRows
      .slice(0, 25)
      .map(
        (r) => `<tr>
          <td>${r.id}</td>
          <td>${r.startLabel}</td>
          <td>${r.endLabel}</td>
          <td>${formatMoney(r.meanRevenue)}</td>
          <td>${r.monthsPremium}</td>
          <td>${r.monthsInactive}</td>
        </tr>`,
      )
      .join('');

    const axesRows = axes
      .map(
        (a) => `<tr>
          <td>${a.id}</td>
          <td><strong>${escapeHtml(a.title)}</strong><div class="muted">${escapeHtml(a.category)}</div></td>
          <td>${escapeHtml(a.intuition)}</td>
          <td>${escapeHtml(a.result)}</td>
        </tr>`,
      )
      .join('');

    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<title>Informe UASD · Procesos de Markov</title>
<style>
  :root { --navy:#002868; --cobalt:#1d4ed8; --ink:#0f172a; --muted:#64748b; --line:#e2e8f0; }
  body { font-family: "Segoe UI", "IBM Plex Sans", Arial, sans-serif; color: var(--ink); margin: 0; background: #fff; }
  .wrap { max-width: 920px; margin: 0 auto; padding: 32px 28px 64px; }
  h1,h2,h3 { color: var(--navy); }
  h1 { font-size: 28px; margin: 0 0 8px; }
  h2 { font-size: 18px; margin-top: 32px; border-bottom: 2px solid var(--navy); padding-bottom: 6px; }
  .muted { color: var(--muted); font-size: 13px; }
  .hero { display:flex; gap:16px; align-items:center; padding:18px; border:1px solid var(--line); border-radius:16px; background: linear-gradient(135deg,#f8fafc,#eff6ff); }
  .crest { width:72px; height:72px; border-radius:50%; border:2px solid var(--navy); display:flex; align-items:center; justify-content:center; font-weight:700; color:var(--navy); background:#fff; }
  .kpis { display:grid; grid-template-columns: repeat(2, 1fr); gap:12px; margin-top:16px; }
  .kpi { border:1px solid var(--line); border-radius:12px; padding:12px 14px; }
  .kpi .label { font-size:11px; text-transform:uppercase; letter-spacing:.08em; color:var(--muted); }
  .kpi .value { font-size:20px; font-weight:700; color:var(--navy); margin-top:4px; font-variant-numeric: tabular-nums; }
  table { width:100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
  th, td { border:1px solid var(--line); padding:8px 10px; text-align:left; }
  th { background:#f1f5f9; color:#334155; }
  td { font-variant-numeric: tabular-nums; }
  .note { background:#eff6ff; border-left:4px solid var(--cobalt); padding:12px 14px; border-radius: 0 10px 10px 0; margin-top:12px; }
  .footer { margin-top:40px; padding-top:16px; border-top:1px solid var(--line); font-size:12px; color:var(--muted); }
  @media print {
    .wrap { padding: 0; max-width: none; }
    h2 { break-after: avoid; }
    table, .kpi, .hero { break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="hero">
    <div class="crest">UASD</div>
    <div>
      <div class="muted">Universidad Autónoma de Santo Domingo · Maestría en Ciencia de Datos e IA</div>
      <h1>Informe ejecutivo · Proyecto Final 1</h1>
      <div class="muted">Variables Aleatorias y Procesos de Markov · Caso streaming · Generado: ${escapeHtml(date)}</div>
    </div>
  </div>

  <h2>1. Parámetros de la simulación</h2>
  <table>
    <tr><th>Semilla</th><td>${params.seed}</td><th>Horizonte global</th><td>${params.horizon} meses</td></tr>
    <tr><th>Cohorte UI (N)</th><td>${params.cohortSize}</td><th>Trayectorias simuladas</th><td>${batch.config.trajectories}</td></tr>
    <tr><th>Pasos por trayectoria</th><td>${batch.config.steps}</td><th>Inicio</th><td>${startModeLabel(batch.config.startMode, batch.config.fixedStart)}</td></tr>
    <tr><th>Churn Premium→Inactivo</th><td>${formatProb(params.premiumChurn, 3)}</td><th>Reactivación</th><td>${formatProb(params.reactivation, 3)}</td></tr>
  </table>

  <h2>2. Indicadores principales</h2>
  <div class="kpis">
    ${kpis
      .map(
        (k) => `<div class="kpi"><div class="label">${escapeHtml(k.label)}</div><div class="value">${escapeHtml(k.value)}</div><div class="muted">${escapeHtml(k.hint)}</div></div>`,
      )
      .join('')}
    <div class="kpi"><div class="label">Ingreso medio simulado</div><div class="value">${formatMoney(batch.meanRevenue)}</div><div class="muted">Promedio por trayectoria</div></div>
    <div class="kpi"><div class="label">E[R] teórico estacionario</div><div class="value">${formatMoney(batch.theoreticalER)}</div><div class="muted">Referencia analítica</div></div>
  </div>

  <h2>3. Matriz de transición P</h2>
  <table>
    <tr><th>i \\ j</th>${STATE_SHORT.map((s) => `<th>${s}</th>`).join('')}</tr>
    ${matrixRows}
  </table>
  <p class="muted">Tarifas: ${STATE_LABELS.map((l, i) => `${l}=${STATE_REVENUE[i]}`).join(' · ')} DOP</p>

  <h2>4. Distribución estacionaria y composición final simulada</h2>
  <table>
    <tr><th>Estado</th><th>π* teórica</th><th>Composición al final (sim)</th></tr>
    ${STATE_LABELS.map(
      (l, i) =>
        `<tr><td>${l}</td><td>${formatProb(pi[i], 4)}</td><td>${formatProb(batch.shareAtEnd[i], 4)}</td></tr>`,
    ).join('')}
  </table>
  <div class="note">
    La simulación por lotes genera trayectorias individuales con generador reproducible (semilla ${params.seed}).
    El ingreso medio simulado (${formatMoney(batch.meanRevenue)}, σ=${formatMoney(batch.stdRevenue)})
    se compara con la referencia teórica ${formatMoney(batch.theoreticalER)}.
  </div>

  <h2>5. Evolución mensual de la cohorte (extracto)</h2>
  <table>
    <tr><th>Mes</th><th>Inactivo</th><th>Básico</th><th>Estándar</th><th>Premium</th><th>Ingreso medio</th></tr>
    ${monthlyPreview}
  </table>

  <h2>6. Muestra de trayectorias (primeras 25)</h2>
  <table>
    <tr><th>ID</th><th>Inicio</th><th>Final</th><th>Ingreso medio</th><th>Meses Premium</th><th>Meses Inactivo</th></tr>
    ${trajPreview}
  </table>
  <p class="muted">Total de trayectorias en el archivo de datos: ${batch.trajectoryRows.length}. Exporte CSV/JSON para el detalle completo.</p>

  <h2>7. Mapa de los 20 ejes (resultados del caso)</h2>
  <table>
    <tr><th>#</th><th>Eje</th><th>Intuición</th><th>Resultado</th></tr>
    ${axesRows}
  </table>

  <h2>8. Lectura ejecutiva</h2>
  <p>
    El caso streaming UASD muestra cómo una cartera de clientes que cambia de plan mes a mes
    tiende a estabilizarse. El indicador financiero central es el ingreso esperado por cliente.
    La simulación por lotes permite auditar ese resultado con semilla fija, exportar microdatos
    y sustentar la exposición del Proyecto Final 1 sin depender de una sola corrida manual.
  </p>

  <div class="footer">
    UASD · Maestría en Ciencia de Datos e Inteligencia Artificial · Proyecto Final 1 · Procesos de Markov<br/>
    Documento generado por el simulador Angular markov-uasd · ${escapeHtml(date)}
  </div>
</div>
</body>
</html>`;
  }
}

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pct(x: number): string {
  return `${(100 * x).toFixed(1)}%`;
}

function startModeLabel(mode: string, fixed: number): string {
  if (mode === 'stationary') return 'Distribución estacionaria π*';
  if (mode === 'initial') return 'Distribución inicial π(0)';
  return `Estado fijo: ${STATE_LABELS[fixed] ?? fixed}`;
}
