import * as Location from 'expo-location';
import { Alert } from 'react-native';
import { ConfirmActivityInput } from '../types';

export const CHECKIN_LOCATION_TIMEOUT_MS = 15000;

export type CheckinLocationErrorCode =
  | 'SERVICES_OFF'
  | 'PERMISSION_DENIED'
  | 'PERMISSION_BLOCKED'
  | 'UNAVAILABLE';

export class CheckinLocationError extends Error {
  code: CheckinLocationErrorCode;
  constructor(code: CheckinLocationErrorCode, message: string) {
    super(message);
    this.name = 'CheckinLocationError';
    this.code = code;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new CheckinLocationError(
          'UNAVAILABLE',
          'Não foi possível obter a localização a tempo. Ative o GPS e tente em local aberto.'
        )
      );
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function toInput(pos: Location.LocationObject): ConfirmActivityInput {
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracyMeters: pos.coords.accuracy ?? 0,
  };
}

// Aviso exigido pela Play Store antes do prompt de localização (só primeiro plano).
function confirmLocationRationale(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      'Uso da sua localização',
      'O LarviFort usa sua localização apenas no momento do check-in de visitas e atividades, ' +
        'para registrar onde e quando a atividade foi feita. ' +
        'A localização não é coletada em segundo plano nem quando o app está fechado.',
      [
        { text: 'Agora não', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Continuar', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

/**
 * Obtém coordenadas para o check-in de atividade.
 *
 * Fluxo robusto: GPS ligado? → permissão (com saída para Ajustes se bloqueada)
 * → posição atual com timeout → fallback última posição conhecida.
 */
export async function getCheckinCoords(
  timeoutMs: number = CHECKIN_LOCATION_TIMEOUT_MS,
  options: { highAccuracy?: boolean; allowLastKnown?: boolean } = {}
): Promise<ConfirmActivityInput> {
  const { highAccuracy = false, allowLastKnown = true } = options;
  const servicesOn = await Location.hasServicesEnabledAsync();
  if (!servicesOn) {
    throw new CheckinLocationError(
      'SERVICES_OFF',
      'O GPS está desligado. Ative a localização do aparelho para concluir a atividade.'
    );
  }

  const current = await Location.getForegroundPermissionsAsync();
  if (current.status !== 'granted' && current.canAskAgain && !(await confirmLocationRationale())) {
    throw new CheckinLocationError(
      'PERMISSION_DENIED',
      'Permita o acesso à localização para concluir a atividade (check-in com coordenadas).'
    );
  }

  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') {
    if (!perm.canAskAgain) {
      throw new CheckinLocationError(
        'PERMISSION_BLOCKED',
        'A permissão de localização foi bloqueada. Abra os Ajustes do aparelho para permitir.'
      );
    }
    throw new CheckinLocationError(
      'PERMISSION_DENIED',
      'Permita o acesso à localização para concluir a atividade (check-in com coordenadas).'
    );
  }

  try {
    const position = await withTimeout(
      Location.getCurrentPositionAsync({
        accuracy: highAccuracy ? Location.Accuracy.High : Location.Accuracy.Balanced,
      }),
      timeoutMs
    );
    return toInput(position);
  } catch {
    // Visita: posição antiga não vale como prova de presença, então não cai no cache.
    const lastKnown = allowLastKnown ? await Location.getLastKnownPositionAsync() : null;
    if (lastKnown) {
      return toInput(lastKnown);
    }
    throw new CheckinLocationError(
      'UNAVAILABLE',
      'Não foi possível obter a localização. Ative o GPS e tente em local aberto.'
    );
  }
}
