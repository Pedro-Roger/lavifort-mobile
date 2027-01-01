import { OrderPhase, OrderStatus } from '@/types';

/**
 * Config de badges de fase y status de pedidos — alineada con el web
 * (palette neutra + brand, sin decoración).
 */
export const PHASE_CONFIG: Record<
  OrderPhase,
  { bg: string; text: string; border: string; label: string }
> = {
  DRAFT: { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1', label: 'Rascunho' },
  ABERTO: { bg: '#e0f2fe', text: '#0369a1', border: '#7dd3fc', label: 'Aberto' },
  PENDING: { bg: '#fef3c7', text: '#b45309', border: '#fcd34d', label: 'Pendente' },
  FATURADO: { bg: '#e0e7ff', text: '#4338ca', border: '#a5b4fc', label: 'Faturado' },
  ENTREGUE: { bg: '#ccfbf1', text: '#0f766e', border: '#5eead4', label: 'Entregue' },
  CANCELLED: { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5', label: 'Cancelado' },
};

/**
 * Badge da fase do pedido. APROVADO (legado, a aprovação do financeiro foi
 * retirada) é exibido como "Pedido". Fase desconhecida cai em Rascunho.
 */
export function phaseBadge(phase: string | null | undefined) {
  if ((phase ?? '').toUpperCase() === 'APROVADO') {
    return { ...PHASE_CONFIG.ABERTO, label: 'Pedido' };
  }
  return PHASE_CONFIG[phase as OrderPhase] || PHASE_CONFIG.DRAFT;
}

export const STATUS_CONFIG: Record<
  OrderStatus,
  { bg: string; text: string; border: string; label: string }
> = {
  ORCAMENTO: { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1', label: 'Orçamento' },
  PEDIDO: { bg: '#e0f2fe', text: '#0369a1', border: '#7dd3fc', label: 'Pedido' },
};

export { formatBRL as formatMoney, formatDateUTC as formatDate } from '@/utils/format';

export function formatQuantity(value: number): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '0';
  return String(value).replace('.', ',');
}