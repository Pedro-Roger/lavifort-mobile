import { ClienteStatus } from '@/types';

export interface ClientStatusConfig {
  label: string;
  bg: string;
  text: string;
  border: string;
}

/**
 * Mapa semântico de status de lead. Cores coerentes com a paleta do
 * theme (slate/neutral, amber, sky/brand, emerald), sem gradientes.
 */
export const CLIENT_STATUS_CONFIG: Record<ClienteStatus, ClientStatusConfig> = {
  NOVO: {
    label: 'Novo',
    bg: '#f1f5f9',
    text: '#475569',
    border: '#cbd5e1',
  },
  SEM_CONTATO: {
    label: 'Sem contato',
    bg: '#fef3c7',
    text: '#b45309',
    border: '#fcd34d',
  },
  EM_NEGOCIACAO: {
    label: 'Em negociação',
    bg: '#e0f2fe',
    text: '#0369a1',
    border: '#7dd3fc',
  },
  CLIENTE_ATIVO: {
    label: 'Cliente ativo',
    bg: '#d1fae5',
    text: '#047857',
    border: '#6ee7b7',
  },
};