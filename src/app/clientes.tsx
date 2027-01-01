import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, spacing, typography, minTouchTarget } from '@/core/theme';
import { Cliente, CreateClientInput } from '@/types';
import { clientsService } from '@/services/clients.service';
import { Card, Button, Input } from '@/components/ui';
import { ClientCard, ClientDetail } from '@/components/clients';

const EMPTY_CLIENT_FORM = {
  firstName: '',
  lastName: '',
  phone: '',
  cidade: '',
  uf: '',
  observacoes: '',
};

export default function ClientesScreen() {
  const router = useRouter();

  const [clients, setClients] = useState<Cliente[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_CLIENT_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const [selectedClient, setSelectedClient] = useState<Cliente | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadClients = async (search: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const page = await clientsService.getClients(
        search.trim().length > 0
          ? { search: search.trim(), pageSize: 100 }
          : { pageSize: 100 }
      );
      setClients(Array.isArray(page.items) ? page.items : []);
    } catch {
      setError('Não foi possível carregar os clientes.');
      setClients([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClients(searchQuery);
  }, [searchQuery]);

  // Envia clientes salvos offline (fila local) ao abrir a tela.
  useEffect(() => {
    clientsService
      .syncPendingClients()
      .then((result) => {
        if (result.synced > 0) loadClients('');
      })
      .catch(() => {});
  }, []);

  const handleRetry = () => {
    if (selectedClient) {
      openDetail(selectedClient.id);
    } else {
      loadClients(searchQuery);
    }
  };

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const client = await clientsService.getClientById(id);
      setSelectedClient(client);
    } catch {
      setDetailError('Não foi possível carregar o detalhe.');
      setSelectedClient(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleBack = () => {
    setSelectedClient(null);
    setDetailError(null);
  };

  const updateForm = (field: keyof typeof EMPTY_CLIENT_FORM, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const openForm = () => {
    setFormNotice(null);
    setFormError(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setFormError(null);
  };

  const handleSaveClient = async () => {
    if (form.firstName.trim() === '' || form.lastName.trim() === '') {
      setFormError('Informe o nome e o sobrenome do cliente.');
      return;
    }

    const input: CreateClientInput = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim() || null,
      cidade: form.cidade.trim() || null,
      uf: form.uf.trim().toUpperCase() || null,
      observacoes: form.observacoes.trim() || null,
    };

    setIsSaving(true);
    setFormError(null);
    try {
      await clientsService.createClient(input);
      setFormNotice('Cliente cadastrado com sucesso.');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 400 || status === 422) {
        setFormError('Confira os dados do cliente e tente de novo.');
        setIsSaving(false);
        return;
      }
      if (status !== undefined) {
        setFormError('Não foi possível salvar o cliente. Tente de novo.');
        setIsSaving(false);
        return;
      }
      // Sem resposta do servidor (sem conexão): guarda no celular e envia depois.
      try {
        await clientsService.savePendingClient(input);
        setFormNotice('Sem conexão. Cliente salvo no celular e será enviado quando a conexão voltar.');
      } catch {
        setFormError('Não foi possível salvar o cliente no celular.');
        setIsSaving(false);
        return;
      }
    }

    setForm(EMPTY_CLIENT_FORM);
    setShowForm(false);
    setIsSaving(false);
    loadClients(searchQuery);
  };

  const renderForm = () => {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity
            testID="clientes-form-back-button"
            accessibilityRole="button"
            accessibilityLabel="Cancelar cadastro de cliente"
            style={styles.headerBack}
            onPress={closeForm}
            activeOpacity={0.7}
          >
            <Text style={styles.headerBackText}>‹ Cancelar</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Novo cliente</Text>
        </View>

        <Card testID="clientes-form">
          <Input
            testID="clientes-form-first-name"
            label="Nome"
            required
            value={form.firstName}
            onChangeText={(v) => updateForm('firstName', v)}
          />
          <Input
            testID="clientes-form-last-name"
            label="Sobrenome"
            required
            value={form.lastName}
            onChangeText={(v) => updateForm('lastName', v)}
          />
          <Input
            testID="clientes-form-phone"
            label="Telefone / WhatsApp"
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={(v) => updateForm('phone', v)}
          />
          <Input
            testID="clientes-form-city"
            label="Cidade"
            value={form.cidade}
            onChangeText={(v) => updateForm('cidade', v)}
          />
          <Input
            testID="clientes-form-uf"
            label="UF"
            autoCapitalize="characters"
            maxLength={2}
            value={form.uf}
            onChangeText={(v) => updateForm('uf', v)}
          />
          <Input
            testID="clientes-form-notes"
            label="Observações"
            multiline
            value={form.observacoes}
            onChangeText={(v) => updateForm('observacoes', v)}
          />

          {formError ? (
            <Text style={styles.errorText} testID="clientes-form-error">
              {formError}
            </Text>
          ) : null}

          <Button
            title="Salvar cliente"
            fullWidth
            isLoading={isSaving}
            disabled={isSaving}
            onPress={handleSaveClient}
            testID="clientes-form-save-button"
          />
        </Card>
      </ScrollView>
    );
  };

  const renderDetail = () => {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity
            testID="clientes-detail-back-button"
            accessibilityRole="button"
            accessibilityLabel="Voltar para a lista de clientes"
            style={styles.headerBack}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <Text style={styles.headerBackText}>‹ Voltar</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cliente</Text>
        </View>

        {detailLoading ? (
          <View style={styles.loadingWrapper}>
            <ActivityIndicator size="small" color={colors.brand[600]} testID="client-detail-loading" />
          </View>
        ) : detailError ? (
          <Card variant="subtle" testID="client-detail-error">
            <Text style={styles.detailErrorText}>{detailError}</Text>
            <Button
              title="Tentar novamente"
              variant="outline"
              onPress={handleRetry}
              testID="client-detail-retry-button"
            />
          </Card>
        ) : selectedClient ? (
          <Card testID="client-detail-card">
            <ClientDetail client={selectedClient} testID="client-detail" />
          </Card>
        ) : null}
      </ScrollView>
    );
  };

  const renderList = () => {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity
            testID="clientes-back-button"
            accessibilityRole="button"
            accessibilityLabel="Voltar ao módulo anterior"
            style={styles.headerBack}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.headerBackText}>‹ Voltar</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Clientes</Text>
        </View>

        {formNotice ? (
          <Card variant="subtle" testID="clientes-notice">
            <Text style={styles.errorText}>{formNotice}</Text>
          </Card>
        ) : null}

        <Button
          title="Novo cliente"
          fullWidth
          onPress={openForm}
          testID="clientes-new-button"
        />

        <View style={styles.searchWrapper}>
          <Input
            testID="clientes-search-input"
            placeholder="Buscar por nome ou telefone"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {isLoading ? (
          <View style={styles.loadingWrapper}>
            <ActivityIndicator size="small" color={colors.brand[600]} testID="clientes-loading" />
          </View>
        ) : error ? (
          <Card variant="subtle" testID="clientes-error">
            <Text style={styles.errorText}>{error}</Text>
            <Button
              title="Tentar novamente"
              variant="outline"
              onPress={handleRetry}
              testID="clientes-retry-button"
            />
          </Card>
        ) : clients.length === 0 ? (
          <View style={styles.emptyWrapper} testID="clientes-empty">
            <Text style={styles.emptyTitle}>Nenhum cliente</Text>
            <Text style={styles.emptyHint}>
              {searchQuery.trim().length > 0
                ? 'Nenhum cliente corresponde à busca.'
                : 'Os clientes sincronizados aparecerão aqui.'}
            </Text>
          </View>
        ) : (
          <View style={styles.list} testID="clientes-list">
            {clients.map((client) => (
              <Card
                key={client.id}
                onPress={() => openDetail(client.id)}
                testID={`client-card-${client.id}`}
                touchableProps={{ accessibilityLabel: 'Ver detalhes do cliente' }}
              >
                <ClientCard client={client} testID="client-card-body" bare />
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {selectedClient !== null || detailLoading || detailError
        ? renderDetail()
        : showForm
          ? renderForm()
          : renderList()}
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
    padding: spacing.none,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerBack: {
    minHeight: minTouchTarget,
    justifyContent: 'center',
  },
  headerBackText: {
    fontSize: typography.fontSizes.base,
    color: colors.neutral.textSecondary,
  },
  headerTitle: {
    fontSize: typography.fontSizes.xl,
    fontWeight: typography.fontWeights.bold,
    color: colors.neutral.textPrimary,
  },
  searchWrapper: {
    marginBottom: spacing.md,
  },
  loadingWrapper: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyWrapper: {
    alignItems: 'center',
    paddingVertical: spacing['3xl'],
  },
  emptyTitle: {
    fontSize: typography.fontSizes.lg,
    fontWeight: typography.fontWeights.semibold,
    color: colors.neutral.textPrimary,
  },
  emptyHint: {
    fontSize: typography.fontSizes.sm,
    color: colors.neutral.textMuted,
    textAlign: 'center',
  },
  errorText: {
    fontSize: typography.fontSizes.sm,
    color: colors.neutral.textSecondary,
    marginBottom: spacing.sm,
  },
  detailErrorText: {
    fontSize: typography.fontSizes.sm,
    color: colors.neutral.textSecondary,
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
});