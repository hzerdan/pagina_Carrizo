import React from 'react';
import { HELP_REGISTRY } from '../../docs/helpRegistry';
import { Printer, Download, BookOpen, ArrowLeft, CheckCircle2, AlertTriangle, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ManualCompletoPage: React.FC = () => {
  const sections = Object.values(HELP_REGISTRY);

  const handlePrint = () => {
    window.print();
  };

  const handleExportWord = () => {
    // Generar archivo HTML formateado con cabeceras MIME de Word para descarga directa en .doc/.docx
    let wordHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Manual Operativo de Logística - Arquímedes</title>
        <style>
          body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #1e293b; }
          h1 { font-size: 24pt; color: #0f172a; margin-bottom: 8pt; page-break-before: always; }
          h1.cover { font-size: 32pt; text-align: center; margin-top: 150pt; page-break-before: auto; }
          h2 { font-size: 16pt; color: #2563eb; margin-top: 18pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 4pt; }
          h3 { font-size: 13pt; color: #334155; margin-top: 12pt; }
          p { margin-bottom: 8pt; }
          table { width: 100%; border-collapse: collapse; margin-top: 10pt; margin-bottom: 15pt; }
          th { background-color: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; padding: 6pt; text-align: left; font-size: 10pt; }
          td { border: 1px solid #cbd5e1; padding: 6pt; font-size: 10pt; vertical-align: top; }
          .callout { background-color: #fef3c7; border: 1px solid #f59e0b; padding: 10pt; margin-top: 10pt; margin-bottom: 10pt; }
          .cover-meta { text-align: center; color: #64748b; font-size: 12pt; margin-top: 30pt; }
          .toc { margin-top: 20pt; margin-bottom: 30pt; }
          .toc a { text-decoration: none; color: #2563eb; display: block; margin-bottom: 4pt; }
        </style>
      </head>
      <body>
        <h1 class="cover">MANUAL OPERATIVO DE LOGÍSTICA</h1>
        <div class="cover-meta">
          <p><strong>ARQUÍMEDES CARRIZO SRL</strong></p>
          <p>Sistema Integral de Despachos y Automatizaciones</p>
          <p>Fecha de emisión: ${new Date().toLocaleDateString('es-AR')}</p>
          <p>Versión 1.0 - Dirección de Operaciones</p>
        </div>

        <h1>ÍNDICE GENERAL</h1>
        <div class="toc">
          ${sections.map((sec, idx) => `<p>${idx + 1}. ${sec.title}</p>`).join('')}
        </div>

        ${sections.map((sec, idx) => `
          <h1>${idx + 1}. ${sec.title}</h1>
          <p><strong>Categoría:</strong> ${sec.category.toUpperCase()} ${sec.route ? `| <strong>Ruta en sistema:</strong> ${sec.route}` : ''}</p>
          
          <h2>1. Propósito General de la Pantalla / Proceso</h2>
          <p>${sec.purpose}</p>

          ${sec.whenToUse ? `
            <h2>2. ¿Cuándo debe utilizarse?</h2>
            <p>${sec.whenToUse}</p>
          ` : ''}

          <h2>3. Detalle de Elementos, Botones y Campos de Entrada</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 25%;">Elemento / Botón</th>
                <th style="width: 15%;">Tipo</th>
                <th style="width: 60%;">Descripción Funcional</th>
              </tr>
            </thead>
            <tbody>
              ${sec.fieldsAndButtons.map(f => `
                <tr>
                  <td><strong>${f.name}</strong></td>
                  <td>${f.type || 'Campo'}</td>
                  <td>${f.description} ${f.exampleOrNote ? `<br><em>Nota: ${f.exampleOrNote}</em>` : ''}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          ${sec.processFlow ? `
            <h2>4. Secuencia Operativa Paso a Paso</h2>
            <ol>
              ${sec.processFlow.map(p => `<li>${p.replace(/^\d+\.\s*/, '')}</li>`).join('')}
            </ol>
          ` : ''}

          ${sec.tipsAndWarnings ? `
            <div class="callout">
              <strong>Recomendaciones y Advertencias:</strong>
              <ul>
                ${sec.tipsAndWarnings.map(t => `<li>${t}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${sec.relatedWorkflow ? `
            <h2>5. Automatización e Integración con n8n</h2>
            <p><strong>Flujo:</strong> ${sec.relatedWorkflow.name}</p>
            <p>${sec.relatedWorkflow.description}</p>
            ${sec.relatedWorkflow.url ? `<p>Enlace de gestión: <a href="${sec.relatedWorkflow.url}">${sec.relatedWorkflow.url}</a></p>` : ''}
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
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-all shadow-sm"
              title="Descargar versión editable en Word"
            >
              <Download className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Descargar en Word (.doc/.docx)</span>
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
            Guía integral de procedimientos, monitoreo de remitos, asignación de transporte e integración con workflows de correo automatizados.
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
              <p>1.0 (Oficial)</p>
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
            Índice Temático
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sections.map((sec, idx) => (
              <a
                key={sec.id}
                href={`#section-${sec.id}`}
                className="p-3 bg-slate-50 hover:bg-brand-50/50 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700 transition-colors group"
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-white border border-slate-300 text-slate-600 flex items-center justify-center font-bold text-[10px]">
                    {idx + 1}
                  </span>
                  {sec.title}
                </span>
                <span className="text-[10px] text-slate-400 group-hover:text-brand-600 uppercase">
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
                  3. Detalle de Elementos, Botones y Campos de Entrada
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
                        <tr key={fIdx} className="hover:bg-slate-50/50">
                          <td className="p-3 font-semibold text-slate-900">
                            {f.name}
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
              {sec.processFlow && (
                <div className="mb-6">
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
                <div className="mb-6 p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-bold mb-2 text-amber-800">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Recomendaciones y Advertencias Operativas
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
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-200 text-xs text-indigo-900">
                  <div className="flex items-center gap-2 font-bold mb-1.5 text-indigo-800">
                    <Workflow className="w-4 h-4 text-indigo-600" />
                    Automatización en n8n: {sec.relatedWorkflow.name}
                  </div>
                  <p className="text-slate-600 leading-relaxed mb-2">
                    {sec.relatedWorkflow.description}
                  </p>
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
