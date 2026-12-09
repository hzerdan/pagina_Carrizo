import React, { useState, useEffect } from 'react';
import { useHelp } from '../../contexts/HelpContext';
import {
  X,
  HelpCircle,
  BookOpen,
  MousePointerClick,
  AlertTriangle,
  Workflow,
  ExternalLink,
  Printer,
  FileText,
  ZoomIn
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const HelpDrawer: React.FC = () => {
  const { isOpen, closeHelp, activeSection, openHelp } = useHelp();
  const [activeTab, setActiveTab] = useState<'general' | 'elementos' | 'flujo' | 'workflow'>('general');
  const [zoomedImage, setZoomedImage] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    setActiveTab('general');
    setZoomedImage(null);
  }, [activeSection?.id]);

  if (!isOpen || !activeSection) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none">
      {/* Backdrop traslúcido suave */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity pointer-events-auto"
        onClick={closeHelp}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-auto">
        <div className="w-screen max-w-md md:max-w-xl bg-white shadow-2xl flex flex-col border-l border-slate-200">

          {/* Header del Drawer */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 to-brand-900 text-white flex items-center justify-between border-b border-brand-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-500/20 text-brand-300 rounded-lg border border-brand-500/30">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white tracking-wide">
                    {activeSection.title}
                  </h3>
                  <span className="text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-brand-200 border border-white/10">
                    F1
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Ayuda interactiva en línea de Arquímedes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/manual"
                target="_blank"
                title="Ver Manual Completo Imprimible"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-md transition-colors"
              >
                <BookOpen className="w-4 h-4" />
              </Link>
              <button
                onClick={closeHelp}
                className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-md transition-colors"
                title="Cerrar ayuda (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Selector desplegable de módulo / pantalla para explorar cualquier tema */}
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 font-semibold whitespace-nowrap">
              Cambiar módulo de ayuda:
            </span>
            <select
              value={activeSection.id}
              onChange={(e) => openHelp(e.target.value)}
              aria-label="Seleccionar módulo de ayuda"
              className="bg-white border border-slate-300 text-slate-800 rounded-lg px-2.5 py-1 text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none flex-1 max-w-xs shadow-sm truncate"
            >
              <optgroup label="OPERACIONES">
                <option value="chat-atencion">Atención de Chat</option>
                <option value="monitor-instancias">Monitor de Instancias</option>
                <option value="remitos-list">Monitor de Remitos</option>
                <option value="remito-edit-logistics">Editar Datos Logísticos</option>
                <option value="inspecciones-kanban">Inspecciones Documentales</option>
              </optgroup>
              <optgroup label="DASHBOARDS">
                <option value="dashboard-choferes">Rendimiento Choferes</option>
                <option value="dashboard-operaciones">Control OCs y Pedidos</option>
              </optgroup>
              <optgroup label="ENTIDADES MAESTRAS">
                <option value="clientes-manager">Clientes</option>
                <option value="proveedores-manager">Proveedores</option>
                <option value="transportistas-manager">Empresas Transportistas</option>
                <option value="lugares-pesaje-manager">Lugares Pesaje</option>
                <option value="articulos-manager">Artículos</option>
                <option value="choferes-manager">Choferes</option>
                <option value="depositos-manager">Depósitos</option>
                <option value="personal-manager">Personal AC</option>
                <option value="plantillas-manager">Plantillas Documentales</option>
                <option value="disclaimers-manager">Plantillas Disclaimer</option>
                <option value="catalogo-tareas-manager">Catálogo Tareas</option>
              </optgroup>
              <optgroup label="CONFIGURACIÓN Y POLÍTICAS">
                <option value="mision-estados-manager">Estados de Misión</option>
                <option value="mision-tipos-manager">Tipos de Misión</option>
                <option value="logistica-politicas-manager">Políticas Logística</option>
                <option value="calificacion-config-manager">Políticas Calificación</option>
              </optgroup>
              <optgroup label="AUTOMATIZACIONES EXTERNAS">
                <option value="n8n-email-workflow">Workflow Correo n8n</option>
              </optgroup>
            </select>
          </div>

          {/* Pestañas del contenido */}
          <div className="flex border-b border-slate-200 bg-white">
            <button
              onClick={() => setActiveTab('general')}
              className={`flex-1 py-3 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                activeTab === 'general'
                  ? 'border-brand-600 text-brand-600 bg-brand-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Propósito
            </button>
            <button
              onClick={() => setActiveTab('elementos')}
              className={`flex-1 py-3 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                activeTab === 'elementos'
                  ? 'border-brand-600 text-brand-600 bg-brand-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              Botones y Campos ({activeSection.fieldsAndButtons.length})
            </button>
            {activeSection.processFlow && activeSection.processFlow.length > 0 && (
              <button
                onClick={() => setActiveTab('flujo')}
                className={`flex-1 py-3 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === 'flujo'
                    ? 'border-brand-600 text-brand-600 bg-brand-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Paso a Paso
              </button>
            )}
            {activeSection.relatedWorkflow && (
              <button
                onClick={() => setActiveTab('workflow')}
                className={`flex-1 py-3 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === 'workflow'
                    ? 'border-brand-600 text-brand-600 bg-brand-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Workflow className="w-3.5 h-3.5" />
                Workflow n8n
              </button>
            )}
          </div>

          {/* Cuerpo principal con scroll */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/50">

            {/* TAB: GENERAL / PROPÓSITO */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Objetivo General
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed font-normal">
                    {activeSection.purpose}
                  </p>
                </div>

                {activeSection.screenshots && activeSection.screenshots.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Vista de Referencia
                    </h4>
                    {activeSection.screenshots.map((shot, idx) => (
                      <figure
                        key={idx}
                        className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm group cursor-pointer"
                        onClick={() => setZoomedImage({ src: shot.src, caption: shot.caption })}
                      >
                        <div className="relative">
                          <img
                            src={shot.src}
                            alt={shot.alt || shot.caption}
                            className="w-full h-auto object-cover border-b border-slate-100"
                          />
                          <div className="absolute top-2 right-2 bg-slate-900/75 text-white px-2 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <ZoomIn className="w-3 h-3" /> Ampliar
                          </div>
                        </div>
                        <figcaption className="p-2.5 text-[11px] text-slate-600 bg-slate-50/70">
                          {shot.caption}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}

                {activeSection.whenToUse && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      ¿Cuándo utilizar esta pantalla?
                    </h4>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {activeSection.whenToUse}
                    </p>
                  </div>
                )}

                {activeSection.tipsAndWarnings && activeSection.tipsAndWarnings.length > 0 && (
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-amber-900 space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 font-semibold text-xs uppercase tracking-wider">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Recomendaciones y advertencias
                    </div>
                    <ul className="text-xs space-y-1.5 text-amber-800/90 list-disc list-inside">
                      {activeSection.tipsAndWarnings.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* TAB: ELEMENTOS / BOTONES Y CAMPOS */}
            {activeTab === 'elementos' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 mb-2">
                  Descripción funcional de cada botón, filtro, switch y elemento real de esta pantalla:
                </p>
                {activeSection.fieldsAndButtons.map((field, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm hover:border-brand-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm text-slate-800 flex items-center gap-2">
                        {field.refNumber !== undefined && (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-brand-600 text-white text-[10px] font-bold shrink-0">
                            {field.refNumber}
                          </span>
                        )}
                        {field.name}
                      </span>
                      {field.type && (
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {field.type}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {field.description}
                    </p>
                    {field.exampleOrNote && (
                      <p className="text-[11px] text-brand-600 font-medium mt-1.5 bg-brand-50/60 p-2 rounded-lg border border-brand-100">
                        💡 {field.exampleOrNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* TAB: PASO A PASO */}
            {activeTab === 'flujo' && activeSection.processFlow && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Secuencia de Operación
                </h4>
                <div className="space-y-3">
                  {activeSection.processFlow.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-3 text-xs text-slate-700">
                      <div className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <p className="leading-relaxed">{step.replace(/^\d+\.\s*/, '')}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: WORKFLOW n8n */}
            {activeTab === 'workflow' && activeSection.relatedWorkflow && (
              <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-sm space-y-3 bg-gradient-to-br from-white to-indigo-50/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Workflow className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-sm font-bold text-slate-800">
                      {activeSection.relatedWorkflow.name}
                    </h4>
                  </div>
                  {activeSection.relatedWorkflow.url && (
                    <a
                      href={activeSection.relatedWorkflow.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold"
                    >
                      Abrir en n8n <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeSection.relatedWorkflow.description}
                </p>
                {activeSection.relatedWorkflow.instructions && activeSection.relatedWorkflow.instructions.length > 0 && (
                  <ul className="text-xs text-slate-700 list-disc list-inside space-y-1 pt-2 border-t border-indigo-100">
                    {activeSection.relatedWorkflow.instructions.map((ins, i) => (
                      <li key={i}>{ins}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

          </div>

          {/* Footer del Drawer */}
          <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              Atajo: presione <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[10px]">F1</kbd> para abrir/cerrar
            </span>
            <Link
              to="/manual"
              target="_blank"
              className="text-brand-600 hover:text-brand-800 font-semibold flex items-center gap-1"
            >
              <Printer className="w-3.5 h-3.5" />
              Manual Completo para Imprimir / PDF
            </Link>
          </div>

        </div>
      </div>

      {/* Lightbox para ampliar captura */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/90 flex flex-col items-center justify-center p-6 pointer-events-auto"
          onClick={() => setZoomedImage(null)}
        >
          <button
            onClick={() => setZoomedImage(null)}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
            title="Cerrar vista ampliada"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomedImage.src}
            alt={zoomedImage.caption}
            className="max-w-full max-h-[85vh] rounded-xl shadow-2xl border border-white/20"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="mt-3 text-sm text-slate-200 text-center max-w-2xl">
            {zoomedImage.caption}
          </p>
        </div>
      )}
    </div>
  );
};
