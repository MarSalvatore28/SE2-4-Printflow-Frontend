import React from 'react';
import DataTable from '@components/Shared/DataTable';
import type { Client, ClienteParaTabla } from '@models/Cliente/cliente.types';

import { Eye } from 'lucide-react';
import { Etiqueta } from '@components/ui/Etiqueta';
import { etiquetaFacturacion } from '@app/Clientes/utils/formularioCliente';

interface ClientListProps {
  clients: ClienteParaTabla[];
  onEdit?: (client: ClienteParaTabla) => void;
  onDelete?: (client: ClienteParaTabla) => void;
  onToggleActive?: (client: ClienteParaTabla) => void;
  onRowClick?: (client: ClienteParaTabla) => void;
  onVerDetalles?: (client: ClienteParaTabla) => void;
}

export const ClientList: React.FC<ClientListProps> = ({
  clients,
  onEdit,
  onDelete,
  onToggleActive,
  onRowClick,
  onVerDetalles
}) => {
  const columns = [
    {
      key: 'nombre',
      label: 'Cliente',
      render: (client: Client) => (
        <div className="flex flex-col py-1.5">
          <span className="font-medium text-zinc-900">{client.nombre}</span>
          {client.razon_social && client.razon_social !== client.nombre && (
            <span className="text-xs text-zinc-500">{client.razon_social}</span>
          )}
        </div>
      )
    },
    {
      key: 'ruc',
      label: 'RUC',
      render: (client: Client) => (
        <span className="tabular-nums text-zinc-600">{client.ruc || '—'}</span>
      )
    },
    {
      key: 'servicios',
      label: 'Servicios',
      render: (client: Client) => (
        <div className="flex flex-wrap gap-1">
          {client.tiene_renta && <Etiqueta>Renta</Etiqueta>}
          {client.tiene_software_control && <Etiqueta>Software</Etiqueta>}
          {!client.tiene_renta && !client.tiene_software_control && (
            <span className="text-zinc-400">—</span>
          )}
        </div>
      )
    },
    {
      key: 'printer_bill',
      label: 'Contabilización',
      render: (client: Client) => (
        client.id_contrato
          ? <span className="text-zinc-700">{etiquetaFacturacion(client.printer_bill)}</span>
          : <Etiqueta tono="aviso" punto>Sin contrato</Etiqueta>
      )
    },
    {
      key: 'estado',
      label: 'Estado',
      render: (client: Client) => (
        (client.activo ?? true)
          ? <Etiqueta tono="exito" punto>Activo</Etiqueta>
          : <Etiqueta punto>Inactivo</Etiqueta>
      )
    },
    {
      key: 'acciones',
      label: 'Detalle',
      render: (client: Client) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onVerDetalles?.(client);
          }}
          className="pf-boton-secundario !h-8 !px-2.5 text-[13px]"
        >
          <Eye aria-hidden="true" className="h-3.5 w-3.5 text-zinc-500" />
          Ver detalles
        </button>
      )
    }
  ];

  return (
    <DataTable<ClienteParaTabla>
      title="Clientes"
      columns={columns}
      data={clients}
      onEdit={onEdit}
      onDelete={onDelete}
      onToggleActive={onToggleActive}
      onRowClick={onRowClick}
      showActions={Boolean(onEdit || onDelete || onToggleActive)}
      getItemId={(client) => client.id_cliente}
      getItemStatus={(client) => client.activo ?? true}
      emptyMessage="No hay clientes registrados en el sistema."
    />
  );
};

export default ClientList;