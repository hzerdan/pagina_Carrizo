export interface HelpItemField {
  refNumber?: number; // Número de referencia visual (ej. ①, ②, ③) vinculado a la captura de pantalla
  name: string;
  type?: 'button' | 'input' | 'select' | 'table' | 'filter' | 'badge' | 'shortcut' | 'info' | 'toggle' | 'tab' | 'modal';
  description: string;
  exampleOrNote?: string;
}

export interface HelpScreenshot {
  src: string; // Ruta relativa desde public/, ej: "/manual-assets/chat-atencion.png"
  caption: string; // Pie de imagen descriptivo
  alt?: string;
}

export interface HelpSection {
  id: string;
  title: string;
  category: 'operaciones' | 'dashboards' | 'maestros' | 'configuracion' | 'automatizaciones';
  route?: string; // Ruta de la URL asociada (ej. /remitos)
  purpose: string; // Propósito general de la pantalla o proceso
  whenToUse?: string; // Cuándo debe usarse
  screenshots?: HelpScreenshot[]; // Capturas de pantalla oficiales de la vista
  fieldsAndButtons: HelpItemField[]; // Detalle exacto de cada botón, input, switch, filtro o columna
  processFlow?: string[]; // Pasos operativos secuenciales reales
  tipsAndWarnings?: string[]; // Advertencias, validaciones y reglas de negocio reales
  relatedWorkflow?: {
    name: string;
    description: string;
    url?: string;
    instructions?: string[];
  };
}
