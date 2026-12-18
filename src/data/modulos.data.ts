import type { LucideIcon } from 'lucide-react';

// ===========================================================================
// MENU LATERAL. Cada equipo SOLO quita el "// " del inicio de las lineas que
// terminan con su etiqueta (por ejemplo "// [B-F1]"). La etiqueta se queda.
// ===========================================================================

import { Printer } from 'lucide-react'; // [A-F1]
import { Users, Building2 } from 'lucide-react'; // [B-F1]
import { Link2 } from 'lucide-react'; // [C-F1]
import { Inbox } from 'lucide-react'; // [B-F2]
import { FileBarChart } from 'lucide-react'; // [B-F3]
import { ClipboardPen } from 'lucide-react'; // [B-F3]
import { UserCog } from 'lucide-react'; // [B-F4]

// Agrupa el menú: el trabajo de todos los días, los datos que se mantienen y la administración
export type SeccionMenu = 'Operación' | 'Catálogo' | 'Administración';

export interface Modulo {
  name: string;
  path: string;
  icon: LucideIcon;
  seccion: SeccionMenu;
  // Roles que ven el módulo en el menú y pueden abrirlo. Sin roles = todos.
  roles?: string[];
}

export const SECCIONES: SeccionMenu[] = ['Operación', 'Catálogo', 'Administración'];

export const modulos: Modulo[] = [
  { name: 'Notificaciones', path: '/notificaciones', icon: Inbox, seccion: 'Operación' }, // [B-F2]
  { name: 'Informes', path: '/informes', icon: FileBarChart, seccion: 'Operación' }, // [B-F3]
  { name: 'Lectura manual', path: '/lecturas', icon: ClipboardPen, seccion: 'Operación', roles: ['admin', 'operador'] }, // [B-F3]
  { name: 'Clientes', path: '/clientes', icon: Users, seccion: 'Catálogo' }, // [B-F1]
  { name: 'Áreas', path: '/area', icon: Building2, seccion: 'Catálogo' }, // [B-F1]
  { name: 'Máquinas', path: '/maquinas', icon: Printer, seccion: 'Catálogo' }, // [A-F1]
  { name: 'Asignaciones', path: '/asignaciones', icon: Link2, seccion: 'Catálogo' }, // [C-F1]
  { name: 'Usuarios', path: '/usuarios', icon: UserCog, seccion: 'Administración', roles: ['admin'] }, // [B-F4]
];
