import { formatDate } from '../FieldSearchCard';

describe('FieldSearchCard formatDate', () => {
  it('date-only string', () => {
    expect(formatDate('2027-01-01')).toBe('01/01/2027');
  });
  it('UTC midnight não volta um dia em fusos negativos (Brasília)', () => {
    expect(formatDate('2027-01-01T00:00:00.000Z')).toBe('01/01/2027');
  });
  it('meia-noite com offset -03:00 mantém o dia', () => {
    expect(formatDate('2027-01-01T00:00:00-03:00')).toBe('01/01/2027');
  });
  it('vazio/inválido devolve —', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate('lixo')).toBe('—');
  });
});
