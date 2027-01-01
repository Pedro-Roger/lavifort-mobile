import { phaseBadge, PHASE_CONFIG } from '../orderMeta';

describe('orderMeta', () => {
  it('APROVADO legado aparece como Pedido', () => {
    expect(phaseBadge('APROVADO').label).toBe('Pedido');
  });
  it('fases atuais e desconhecida', () => {
    expect(phaseBadge('FATURADO').label).toBe('Faturado');
    expect(phaseBadge('XYZ')).toBe(PHASE_CONFIG.DRAFT);
    expect(phaseBadge(undefined)).toBe(PHASE_CONFIG.DRAFT);
  });
});
