export interface HelpItemField {
  name: string;
  type?: 'button' | 'input' | 'select' | 'table' | 'filter' | 'badge' | 'shortcut' | 'info';
  description: string;
  exampleOrNote?: string;
}

export interface HelpSection {
  id: string;
  title: string;
  category: 'operaciones' | 'maestros' | 'automatizaciones' | 'configuracion';
  route?: string; // Ruta de la URL asociada (ej. /remitos)
  purpose: string; // Propósito general de la pantalla o proceso
  whenToUse?: string; // Cuándo debe usarse
  fieldsAndButtons: HelpItemField[]; // Detalle de cada input, botón o columna
  processFlow?: string[]; // Pasos operativos secuenciales
  tipsAndWarnings?: string[]; // Advertencias o buenas prácticas
  relatedWorkflow?: {
    name: string;
    description: string;
    url?: string;
    instructions?: string[];
  };
}
