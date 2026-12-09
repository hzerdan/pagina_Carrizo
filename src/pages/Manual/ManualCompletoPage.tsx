import React, { useState } from 'react';
import { HELP_REGISTRY } from '../../docs/helpRegistry';
import { Printer, Download, BookOpen, ArrowLeft, CheckCircle2, AlertTriangle, Workflow, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function imageUrlToDataUri(src: string): Promise<string | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export const ManualCompletoPage: React.FC = () => {
  const sections = Object.values(HELP_REGISTRY);
  const [exportingWord, setExportingWord] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleExportWord = async () => {
    setExportingWord(true);
    try {
      // Pre-cargar todas las capturas como base64 para que Microsoft Word las muestre sin conexión
      const imageMap = new Map<string, string>();
      for (const sec of sections) {
        if (sec.screenshots) {
          for (const shot of sec.screenshots) {
            if (!imageMap.has(shot.src)) {
              const dataUri = await imageUrlToDataUri(shot.src);
              if (dataUri) imageMap.set(shot.src, dataUri);
            }
          }
        }
      }

      const wordHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Manual Operativo de Logística - Arquímedes</title>
        <style>
          body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.45; color: #1e293b; }
          h1 { font-size: 20pt; color: #0f172a; margin-bottom: 6pt; page-break-before: always; }
          h1.cover { font-size: 30pt; text-align: center; margin-top: 140pt; page-break-before: auto; }
          h2 { font-size: 13pt; color: #0f766e; margin-top: 16pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 3pt; }
          p { margin-bottom: 7pt; }
          table { width: 100%; border-collapse: collapse; margin-top: 8pt; margin-bottom: 14pt; }
          th { background-color: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; padding: 6pt; text-align: left; font-size: 9.5pt; }
          td { border: 1px solid #cbd5e1; padding: 6pt; font-size: 9.5pt; vertical-align: top; }
          .callout { background-color: #fef3c7; border: 1px solid #f59e0b; padding: 8pt 10pt; margin-top: 10pt; margin-bottom: 10pt; }
          .workflow-box { background-color: #eef2ff; border: 1px solid #818cf8; padding: 8pt 10pt; margin-top: 10pt; }
          .cover-meta { text-align: center; color: #475569; font-size: 12pt; margin-top: 28pt; }
          .toc { margin-top: 16pt; margin-bottom: 24pt; }
          .toc p { margin: 4pt 0; font-size: 10.5pt; }
          .figure { text-align: center; margin: 12pt 0; }
          .figcaption { font-size: 9pt; color: #475569; font-style: italic; margin-top: 4pt; }
        </style>
      </head>
      <body>
        <h1 class="cover">MANUAL OPERATIVO DE LOGÍSTICA</h1>
        <div class="cover-meta">
          <p><strong>ARQUÍMEDES CARRIZO SRL</strong></p>
          <p>Sistema Integral de Despachos, Monitoreo y Automatizaciones</p>
          <p>Fecha de emisión: ${new Date().toLocaleDateString('es-AR')}</p>
          <p>Versión 2.0 (Auditado sobre código en producción) - Dirección de Operaciones</p>
        </div>

        <h1>ÍNDICE GENERAL</h1>
        <div class="toc">
          ${sections.map((sec, idx) => `<p><strong>${idx + 1}.</strong> ${escapeHtml(sec.title)} <em>(${sec.category.toUpperCase()})</em></p>`).join('')}
        </div>

        ${sections.map((sec, idx) => `
          <h1>${idx + 1}. ${escapeHtml(sec.title)}</h1>
          <p><strong>Categoría:</strong> ${sec.category.toUpperCase()} ${sec.route ? `| <strong>Ruta en sistema:</strong> ${escapeHtml(sec.route)}` : ''}</p>

          <h2>1. Propósito General de la Pantalla / Proceso</h2>
          <p>${escapeHtml(sec.purpose)}</p>

          ${sec.screenshots && sec.screenshots.length > 0 ? sec.screenshots.map(shot => {
            const dataUri = imageMap.get(shot.src);
            if (!dataUri) return '';
            return `
              <div class="figure">
                <img src="${dataUri}" width="620" style="border: 1px solid #cbd5e1;" />
                <p class="figcaption">${escapeHtml(shot.caption)}</p>
              </div>
            `;
          }).join('') : ''}

          ${sec.whenToUse ? `
            <h2>2. ¿Cuándo debe utilizarse?</h2>
            <p>${escapeHtml(sec.whenToUse)}</p>
          ` : ''}

          <h2>3. Detalle de Elementos, Botones, Switches y Campos</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 26%;">Elemento / Botón</th>
                <th style="width: 12%;">Tipo</th>
                <th style="width: 62%;">Descripción Funcional</th>
              </tr>
            </thead>
            <tbody>
              ${sec.fieldsAndButtons.map(f => `
                <tr>
                  <td><strong>${f.refNumber !== undefined ? `[${f.refNumber}] ` : ''}${escapeHtml(f.name)}</strong></td>
                  <td>${escapeHtml(f.type || 'campo')}</td>
                  <td>${escapeHtml(f.description)}${f.exampleOrNote ? `<br><em>Nota: ${escapeHtml(f.exampleOrNote)}</em>` : ''}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          ${sec.processFlow && sec.processFlow.length > 0 ? `
            <h2>4. Secuencia Operativa Paso a Paso</h2>
            <ol>
              ${sec.processFlow.map(p => `<li>${escapeHtml(p.replace(/^\d+\.\s*/, ''))}</li>`).join('')}
            </ol>
          ` : ''}

          ${sec.tipsAndWarnings && sec.tipsAndWarnings.length > 0 ? `
            <div class="callout">
              <strong>Reglas de Negocio, Validaciones y Advertencias:</strong>
              <ul>
                ${sec.tipsAndWarnings.map(t => `<li>${escapeHtml(t)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${sec.relatedWorkflow ? `
            <div class="workflow-box">
              <strong>Automatización / Integración n8n: ${escapeHtml(sec.relatedWorkflow.name)}</strong>
              <p>${escapeHtml(sec.relatedWorkflow.description)}</p>
              ${sec.relatedWorkflow.instructions && sec.relatedWorkflow.instructions.length > 0 ? `
                <ul>
                  ${sec.relatedWorkflow.instructions.map(ins => `<li>${escapeHtml(ins)}</li>`).join('')}
                </ul>
              ` : ''}
              ${sec.relatedWorkflow.url ? `<p>Enlace de gestión: <a href="${escapeHtml(sec.relatedWorkflow.url)}">${escapeHtml(sec.relatedWorkflow.url)}</a></p>` : ''}
            </div>
          ` : ''}
        `).join('')}
      </body>
      </html>
      `;

      const blob = new Blob(['\ufeff' + wordHtml], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Manual_Logistica_Arquimedes_${new Date().toISOString().split('T')[0]}.doc`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setExportingWord(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans print:bg-white print:p-0">

      {/* BARRA SUPERIOR DE ACCIONES (SE OCULTA AL IMPRIMIR) */}
      <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-md print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/remitos"
              className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al Sistema
            </Link>
            <div className="h-5 w-px bg-slate-700 mx-2" />
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-brand-400" />
              <h1 className="text-sm sm:text-base font-bold text-white">
                Manual Operativo de Logística - Arquímedes
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handleExportWord}
              disabled={exportingWord}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-all shadow-sm"
              title="Descargar versión editable en Word"
            >
              {exportingWord ? (
                <Loader2 className="w-4 h-4 text-sky-400 animate-spin" />
              ) : (
                <Download className="w-4 h-4 text-sky-400" />
              )}
              <span className="hidden sm:inline">
                {exportingWord ? 'Generando Word...' : 'Descargar en Word (.doc)'}
              </span>
              <span className="sm:hidden">Word</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
              title="Imprimir o Guardar como PDF"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Imprimir / Guardar en PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* DOCUMENTO PRINCIPAL EDITORIAL */}
      <main className="max-w-5xl mx-auto my-8 p-6 sm:p-12 bg-white shadow-xl rounded-2xl border border-slate-200 print:shadow-none print:border-none print:m-0 print:p-0">

        {/* PORTADA INSTITUCIONAL */}
        <section className="text-center py-16 border-b border-slate-200 print:py-24 print:break-after-page">
          <div className="inline-block px-3 py-1 bg-brand-100 text-brand-800 rounded-full text-xs font-bold uppercase tracking-wider mb-4">
            Documento Oficial de Procesos
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-4">
            MANUAL OPERATIVO DE LOGÍSTICA
          </h1>
          <p className="text-base sm:text-xl text-slate-600 max-w-2xl mx-auto mb-8 font-light">
            Guía integral de pantallas, controles, validaciones, seguimiento de remitos e integración con flujos automatizados de correo y WhatsApp.
          </p>

          <div className="max-w-md mx-auto grid grid-cols-2 gap-4 text-left p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
            <div>
              <p className="font-semibold text-slate-900">Organización:</p>
              <p>Arquímedes Carrizo SRL</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Fecha de Emisión:</p>
              <p>{new Date().toLocaleDateString('es-AR')}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Versión:</p>
              <p>2.0 (Auditado)</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Destinatarios:</p>
              <p>Gerencia, Despachadores y Operaciones</p>
            </div>
          </div>
        </section>

        {/* ÍNDICE TEMÁTICO */}
        <section className="py-10 border-b border-slate-200 print:py-12 print:break-after-page">
          <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-brand-600" />
            Índice Temático ({sections.length} Capítulos)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sections.map((sec, idx) => (
              <a
                key={sec.id}
                href={`#section-${sec.id}`}
                className="p-3 bg-slate-50 hover:bg-brand-50/50 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700 transition-colors group"
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-white border border-slate-300 text-slate-600 flex items-center justify-center font-bold text-[10px] shrink-0">
                    {idx + 1}
                  </span>
                  {sec.title}
                </span>
                <span className="text-[10px] text-slate-400 group-hover:text-brand-600 uppercase shrink-0 ml-2">
                  {sec.category}
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* SECCIONES Y PANTALLAS */}
        <div className="space-y-16 py-8 print:space-y-12">
          {sections.map((sec, idx) => (
            <article
              key={sec.id}
              id={`section-${sec.id}`}
              className="print:break-before-page pt-4"
            >
              {/* Encabezado del capítulo */}
              <div className="border-b border-slate-200 pb-4 mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-brand-600 tracking-wider uppercase">
                    Capítulo {idx + 1} • {sec.category.toUpperCase()}
                  </span>
                  {sec.route && (
                    <span className="text-[11px] font-mono px-2 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200">
                      Ruta: {sec.route}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                  {sec.title}
                </h3>
              </div>

              {/* Propósito */}
              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  1. Propósito General de la Pantalla / Proceso
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                  {sec.purpose}
                </p>
              </div>

              {/* Capturas de Pantalla (si existen) */}
              {sec.screenshots && sec.screenshots.length > 0 && (
                <div className="mb-6 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Vista de Pantalla de Referencia
                  </h4>
                  {sec.screenshots.map((shot, sIdx) => (
                    <figure
                      key={sIdx}
                      className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 print:break-inside-avoid"
                    >
                      <img
                        src={shot.src}
                        alt={shot.alt || shot.caption}
                        className="w-full h-auto block border-b border-slate-200"
                      />
                      <figcaption className="px-4 py-2.5 text-xs text-slate-600 italic">
                        {shot.caption}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}

              {/* Cuándo usar */}
              {sec.whenToUse && (
                <div className="mb-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    2. ¿Cuándo debe utilizarse?
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {sec.whenToUse}
                  </p>
                </div>
              )}

              {/* Botones y Campos */}
              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  3. Detalle de Elementos, Botones, Switches y Campos
                </h4>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="p-3 w-1/4">Elemento / Botón</th>
                        <th className="p-3 w-1/6">Tipo</th>
                        <th className="p-3">Descripción Funcional</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {sec.fieldsAndButtons.map((f, fIdx) => (
                        <tr key={fIdx} className="hover:bg-slate-50/50 print:break-inside-avoid">
                          <td className="p-3 font-semibold text-slate-900">
                            <span className="inline-flex items-center gap-1.5">
                              {f.refNumber !== undefined && (
                                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-brand-600 text-white text-[9px] font-bold shrink-0">
                                  {f.refNumber}
                                </span>
                              )}
                              {f.name}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              {f.type || 'campo'}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 leading-relaxed">
                            {f.description}
                            {f.exampleOrNote && (
                              <div className="text-[11px] text-brand-700 font-medium mt-1 bg-brand-50/50 p-1.5 rounded">
                                💡 {f.exampleOrNote}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Flujo paso a paso */}
              {sec.processFlow && sec.processFlow.length > 0 && (
                <div className="mb-6 print:break-inside-avoid">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    4. Secuencia Operativa Paso a Paso
                  </h4>
                  <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-700">
                    {sec.processFlow.map((step, sIdx) => (
                      <div key={sIdx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recomendaciones / Advertencias */}
              {sec.tipsAndWarnings && sec.tipsAndWarnings.length > 0 && (
                <div className="mb-6 p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 print:break-inside-avoid">
                  <div className="flex items-center gap-2 font-bold mb-2 text-amber-800">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Reglas de Negocio, Validaciones y Advertencias
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-amber-800/90">
                    {sec.tipsAndWarnings.map((tip, tIdx) => (
                      <li key={tIdx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Integración con n8n */}
              {sec.relatedWorkflow && (
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-200 text-xs text-indigo-900 print:break-inside-avoid">
                  <div className="flex items-center gap-2 font-bold mb-1.5 text-indigo-800">
                    <Workflow className="w-4 h-4 text-indigo-600" />
                    Automatización en n8n: {sec.relatedWorkflow.name}
                  </div>
                  <p className="text-slate-600 leading-relaxed mb-2">
                    {sec.relatedWorkflow.description}
                  </p>
                  {sec.relatedWorkflow.instructions && sec.relatedWorkflow.instructions.length > 0 && (
                    <ul className="list-disc list-inside space-y-1 text-slate-700 mb-2">
                      {sec.relatedWorkflow.instructions.map((ins, iIdx) => (
                        <li key={iIdx}>{ins}</li>
                      ))}
                    </ul>
                  )}
                  {sec.relatedWorkflow.url && (
                    <p className="font-mono text-[11px] text-indigo-600">
                      URL del Workflow: {sec.relatedWorkflow.url}
                    </p>
                  )}
                </div>
              )}

            </article>
          ))}
        </div>

        {/* PIE DE PÁGINA DEL MANUAL */}
        <footer className="pt-8 border-t border-slate-200 text-center text-xs text-slate-400 print:text-[10px]">
          <p>© {new Date().getFullYear()} Arquímedes Carrizo SRL - Sistema Integral de Despachos y Logística.</p>
          <p>Documento confidencial para uso operativo interno.</p>
        </footer>

      </main>

    </div>
  );
};
