import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { HELP_REGISTRY } from '../docs/helpRegistry';
import type { HelpSection } from '../docs/helpTypes';

interface HelpContextType {
  isOpen: boolean;
  activeSection: HelpSection | null;
  openHelp: (overrideSectionId?: string) => void;
  closeHelp: () => void;
  setContextualSectionId: (sectionId: string | null) => void;
}

const HelpContext = createContext<HelpContextType | undefined>(undefined);

// Mapeo exhaustivo de todas las rutas de la aplicación a sus secciones de ayuda
const ROUTE_TO_HELP_MAP: Record<string, string> = {
  // Operaciones Principales
  '/': 'chat-atencion',
  '/monitor': 'monitor-instancias',
  '/remitos': 'remitos-list',
  '/remitos/editar': 'remito-edit-logistics',
  '/inspecciones': 'inspecciones-kanban',

  // Dashboards
  '/dashboards/choferes': 'dashboard-choferes',
  '/dashboards/operaciones': 'dashboard-operaciones',

  // Entidades Maestras
  '/clientes': 'clientes-manager',
  '/proveedores': 'proveedores-manager',
  '/transportistas': 'transportistas-manager',
  '/lugares-pesaje': 'lugares-pesaje-manager',
  '/articulos': 'articulos-manager',
  '/choferes': 'choferes-manager',
  '/depositos': 'depositos-manager',
  '/personal': 'personal-manager',
  '/plantillas': 'plantillas-manager',
  '/disclaimers': 'disclaimers-manager',
  '/catalogo-tareas': 'catalogo-tareas-manager',

  // Configuración
  '/mision-estados': 'mision-estados-manager',
  '/mision-tipos': 'mision-tipos-manager',
  '/logistica-politicas': 'logistica-politicas-manager',
  '/calificacion-config': 'calificacion-config-manager',
};

export const HelpProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [contextualOverrideId, setContextualOverrideId] = useState<string | null>(null);
  const location = useLocation();

  // Determinar la sección correspondiente según la ruta actual o el override (ej. modal activo)
  const determineActiveSection = useCallback((): HelpSection | null => {
    if (contextualOverrideId && HELP_REGISTRY[contextualOverrideId]) {
      return HELP_REGISTRY[contextualOverrideId];
    }
    const path = location.pathname;

    // Caso específico para edición de remito: /remitos/123
    if (/^\/remitos\/\d+/.test(path)) {
      return HELP_REGISTRY['remito-edit-logistics'] || null;
    }

    const mappedId = ROUTE_TO_HELP_MAP[path];
    if (mappedId && HELP_REGISTRY[mappedId]) {
      return HELP_REGISTRY[mappedId];
    }
    // Fallback: buscar por coincidencia de prefijo (excluyendo la raíz '/')
    for (const [route, id] of Object.entries(ROUTE_TO_HELP_MAP)) {
      if (route !== '/' && path.startsWith(route) && HELP_REGISTRY[id]) {
        return HELP_REGISTRY[id];
      }
    }
    // Fallback por defecto: remitos
    return HELP_REGISTRY['remitos-list'] || null;
  }, [location.pathname, contextualOverrideId]);

  const openHelp = useCallback((overrideSectionId?: string) => {
    if (overrideSectionId && HELP_REGISTRY[overrideSectionId]) {
      setActiveSectionId(overrideSectionId);
    } else {
      const section = determineActiveSection();
      setActiveSectionId(section?.id || 'remitos-list');
    }
    setIsOpen(true);
  }, [determineActiveSection]);

  const closeHelp = useCallback(() => {
    setIsOpen(false);
  }, []);

  const setContextualSectionId = useCallback((sectionId: string | null) => {
    setContextualOverrideId(sectionId);
  }, []);

  // Escuchar tecla F1 globalmente
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault(); // Evita abrir la ayuda del navegador
        setIsOpen((prev) => !prev);
        if (!isOpen) {
          const section = determineActiveSection();
          setActiveSectionId(section?.id || 'remitos-list');
        }
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, determineActiveSection]);

  // Si cambia de ruta y no hay override manual, actualizar la sección activa
  useEffect(() => {
    setContextualOverrideId(null);
    const section = determineActiveSection();
    setActiveSectionId(section?.id || null);
  }, [location.pathname, determineActiveSection]);

  const currentSection = activeSectionId && HELP_REGISTRY[activeSectionId] 
    ? HELP_REGISTRY[activeSectionId] 
    : determineActiveSection();

  return (
    <HelpContext.Provider
      value={{
        isOpen,
        activeSection: currentSection,
        openHelp,
        closeHelp,
        setContextualSectionId,
      }}
    >
      {children}
    </HelpContext.Provider>
  );
};

export const useHelp = (): HelpContextType => {
  const context = useContext(HelpContext);
  if (!context) {
    throw new Error('useHelp debe utilizarse dentro de un HelpProvider');
  }
  return context;
};
