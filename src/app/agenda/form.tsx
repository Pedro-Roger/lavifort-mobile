import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, spacing, typography, radii } from '@/core/theme';
import { Card, Button, Input } from '@/components/ui';
import { Cliente, CreateAppointmentInput, TipoCompromisso } from '@/types';
import { appointmentsService } from '@/services/appointments.service';
import { clientsService } from '@/services/clients.service';

const TIPOS: { value: TipoCompromisso; label: string }[] = [
  { value: 'VISITA', label: 'Visita' },
  { value: 'REUNIAO', label: 'Reunião' },
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function todayKey(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function clientName(c: Cliente): string {
  return `${c.firstName} ${c.lastName}`.trim();
}

/**
 * Formulário de novo compromisso (visita ou reunião) vinculado a um cliente.
 * Usado pelo botão "+ Novo" da agenda. Qualquer vendedora pode agendar
 * visitas para os clientes que a API lhe devolve.
 */
export default function AgendaFormScreen() {
  const router = useRouter();

  const [tipo, setTipo] = useState<TipoCompromisso>('VISITA');
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState(todayKey());
  const [horario, setHorario] = useState('');
  const [endereco, setEndereco] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const [search, setSearch] = useState('');
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [cliente, setCliente] = useState<Cliente | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const handle = setTimeout(async () => {
      setLoadingClientes(true);
      try {
        const page = await clientsService.getClients({
          search: search.trim() || undefined,
          pageSize: 20,
        });
        if (active) setClientes(page.items);
      } catch {
        if (active) setClientes([]);
      } finally {
        if (active) setLoadingClientes(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [search]);

  const handleSave = async () => {
    setFormError(null);
    if (!cliente) {
      setFormError('Escolha o cliente da visita.');
      return;
    }
    if (!DATE_RE.test(data)) {
      setFormError('Data inválida. Use o formato AAAA-MM-DD.');
      return;
    }
    if (horario && !TIME_RE.test(horario)) {
      setFormError('Horário inválido. Use o formato HH:MM.');
      return;
    }

    const input: CreateAppointmentInput = {
      tipo,
      titulo: titulo.trim() || (tipo === 'VISITA' ? `Visita - ${clientName(cliente)}` : `Reunião - ${clientName(cliente)}`),
      data,
      horario: horario || null,
      endereco: endereco.trim() || null,
      observacoes: observacoes.trim() || null,
      clienteId: cliente.id,
    };

    setIsSaving(true);
    try {
      await appointmentsService.createAppointment(input);
      router.back();
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 400 || status === 422) {
        const msg = err?.response?.data?.message;
        setFormError(Array.isArray(msg) ? msg.join('\n') : msg || 'Confira os dados informados.');
      } else if (!err?.response) {
        setFormError('Sem conexão com o servidor. Tente novamente quando estiver online.');
      } else {
        setFormError('Não foi possível salvar o compromisso. Tente novamente.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity
            testID="agenda-form-back-button"
            accessibilityRole="button"
            accessibilityLabel="Cancelar compromisso"
            style={styles.headerBack}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.headerBackText}>‹ Cancelar</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Novo compromisso</Text>
        </View>

        <Card testID="agenda-form">
          <Text style={styles.label}>Tipo</Text>
          <View style={styles.tipoRow}>
            {TIPOS.map((t) => {
              const active = tipo === t.value;
              return (
                <TouchableOpacity
                  key={t.value}
                  testID={`agenda-form-tipo-${t.value.toLowerCase()}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={t.label}
                  style={[styles.tipoChip, active && styles.tipoChipActive]}
                  onPress={() => setTipo(t.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tipoChipText, active && styles.tipoChipTextActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, styles.labelSpaced]}>Cliente *</Text>
          {cliente ? (
            <View style={styles.selectedClient}>
              <Text style={styles.selectedClientText} numberOfLines={1}>
                {clientName(cliente)}
              </Text>
              <TouchableOpacity
                testID="agenda-form-clear-client"
                accessibilityRole="button"
                accessibilityLabel="Trocar cliente"
                onPress={() => setCliente(null)}
                activeOpacity={0.7}
              >
                <Text style={styles.changeText}>Trocar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Input
                testID="agenda-form-client-search"
                placeholder="Buscar cliente pelo nome"
                value={search}
                onChangeText={setSearch}
              />
              {loadingClientes ? <ActivityIndicator color={colors.brand[600]} /> : null}
              <View style={styles.clientList}>
                {clientes.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    testID={`agenda-form-client-${c.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Selecionar ${clientName(c)}`}
                    style={styles.clientOption}
                    onPress={() => setCliente(c)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.clientOptionText} numberOfLines={1}>
                      {clientName(c)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {!loadingClientes && clientes.length === 0 ? (
                <Text style={styles.hint}>Nenhum cliente encontrado.</Text>
              ) : null}
            </>
          )}

          <Input
            testID="agenda-form-titulo"
            label="Título (opcional)"
            placeholder="Se vazio, usamos o nome do cliente"
            value={titulo}
            onChangeText={setTitulo}
          />
          <Input
            testID="agenda-form-data"
            label="Data (AAAA-MM-DD)"
            required
            value={data}
            onChangeText={setData}
            autoCapitalize="none"
          />
          <Input
            testID="agenda-form-horario"
            label="Horário (HH:MM, opcional)"
            value={horario}
            onChangeText={setHorario}
            keyboardType="numbers-and-punctuation"
          />
          <Input
            testID="agenda-form-endereco"
            label="Endereço (opcional)"
            value={endereco}
            onChangeText={setEndereco}
          />
          <Input
            testID="agenda-form-observacoes"
            label="Observações (opcional)"
            value={observacoes}
            onChangeText={setObservacoes}
            multiline
          />

          {formError ? (
            <Text testID="agenda-form-error" accessibilityRole="alert" style={styles.error}>
              {formError}
            </Text>
          ) : null}

          <Button
            testID="agenda-form-save"
            title={isSaving ? 'Salvando...' : 'Salvar compromisso'}
            onPress={handleSave}
            disabled={isSaving}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
    padding: spacing.lg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBack: {
    paddingVertical: spacing.sm,
  },
  headerBackText: {
    color: colors.brand[600],
    fontSize: typography.fontSizes.base,
  },
  headerTitle: {
    fontSize: typography.fontSizes.xl,
    fontWeight: '700',
    color: colors.neutral.textPrimary,
  },
  label: {
    fontSize: typography.fontSizes.sm,
    fontWeight: typography.fontWeights.medium,
    color: colors.neutral.textPrimary,
    marginBottom: spacing.xs,
  },
  labelSpaced: {
    marginTop: spacing.md,
  },
  tipoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tipoChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full ?? 999,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  tipoChipActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600],
  },
  tipoChipText: {
    color: colors.neutral.textPrimary,
  },
  tipoChipTextActive: {
    color: colors.neutral.white,
    fontWeight: '600',
  },
  selectedClient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.md ?? 8,
    backgroundColor: colors.brand[50],
  },
  selectedClientText: {
    flex: 1,
    color: colors.neutral.textPrimary,
    fontWeight: '600',
    marginRight: spacing.sm,
  },
  changeText: {
    color: colors.brand[600],
    fontWeight: '600',
  },
  clientOption: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.borderSubtle,
  },
  clientOptionText: {
    color: colors.neutral.textPrimary,
  },
  clientList: {
    marginBottom: spacing.md,
  },
  hint: {
    color: colors.neutral.textMuted,
  },
  error: {
    color: '#b91c1c',
  },
});
