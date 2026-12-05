import { getCheckinCoords, CHECKIN_LOCATION_TIMEOUT_MS } from '../location.service';
import * as Location from 'expo-location';
import { Alert } from 'react-native';

jest.mock('expo-location', () => ({
  hasServicesEnabledAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3, High: 4 },
}));

const mockHasServices = Location.hasServicesEnabledAsync as jest.Mock;
const mockGetPerm = Location.getForegroundPermissionsAsync as jest.Mock;
const mockRequestPerm = Location.requestForegroundPermissionsAsync as jest.Mock;
const mockCurrent = Location.getCurrentPositionAsync as jest.Mock;
const mockLastKnown = Location.getLastKnownPositionAsync as jest.Mock;

describe('getCheckinCoords', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHasServices.mockResolvedValue(true);
    mockGetPerm.mockResolvedValue({ status: 'granted', canAskAgain: true });
    mockRequestPerm.mockResolvedValue({ status: 'granted', canAskAgain: true });
  });

  it('returns coords from current position when everything is granted', async () => {
    mockCurrent.mockResolvedValue({
      coords: { latitude: -3.73, longitude: -38.52, accuracy: 12 },
    });

    const result = await getCheckinCoords(1000);

    expect(result).toEqual({ latitude: -3.73, longitude: -38.52, accuracyMeters: 12 });
  });

  it('throws SERVICES_OFF when device location is disabled', async () => {
    mockHasServices.mockResolvedValue(false);

    await expect(getCheckinCoords(50)).rejects.toMatchObject({ code: 'SERVICES_OFF' });
    expect(mockCurrent).not.toHaveBeenCalled();
  });

  it('throws PERMISSION_BLOCKED when denied without ask-again', async () => {
    mockRequestPerm.mockResolvedValue({ status: 'denied', canAskAgain: false });

    await expect(getCheckinCoords(50)).rejects.toMatchObject({ code: 'PERMISSION_BLOCKED' });
  });

  it('throws PERMISSION_DENIED when denied but can ask again', async () => {
    mockRequestPerm.mockResolvedValue({ status: 'denied', canAskAgain: true });

    await expect(getCheckinCoords(50)).rejects.toMatchObject({ code: 'PERMISSION_DENIED' });
  });

  it('falls back to last known position on timeout', async () => {
    mockCurrent.mockReturnValue(new Promise(() => {}));
    mockLastKnown.mockResolvedValue({
      coords: { latitude: 1, longitude: 2, accuracy: null },
    });

    const result = await getCheckinCoords(50);

    expect(result).toEqual({ latitude: 1, longitude: 2, accuracyMeters: 0 });
  });

  it('throws UNAVAILABLE when current and last known both fail', async () => {
    mockCurrent.mockRejectedValue(new Error('no fix'));
    mockLastKnown.mockResolvedValue(null);

    await expect(getCheckinCoords(50)).rejects.toMatchObject({ code: 'UNAVAILABLE' });
  });

  it('exposes a sane default timeout', () => {
    expect(CHECKIN_LOCATION_TIMEOUT_MS).toBeGreaterThanOrEqual(5000);
  });

  it('visita: usa precisão High e não cai no último local conhecido', async () => {
    mockCurrent.mockRejectedValue(new Error('timeout'));
    mockLastKnown.mockResolvedValue({ coords: { latitude: 1, longitude: 2, accuracy: 5 } });

    await expect(
      getCheckinCoords(1000, { highAccuracy: true, allowLastKnown: false })
    ).rejects.toMatchObject({ code: 'UNAVAILABLE' });
    expect(mockCurrent).toHaveBeenCalledWith({ accuracy: 4 });
    expect(mockLastKnown).not.toHaveBeenCalled();
  });

  describe('aviso antes do pedido de permissão', () => {
    let alertSpy: jest.SpyInstance;
    const answer = (buttonIndex: number) =>
      alertSpy.mockImplementation((_t, _m, buttons) => buttons?.[buttonIndex]?.onPress?.());

    beforeEach(() => {
      alertSpy = jest.spyOn(Alert, 'alert');
      mockGetPerm.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
      mockCurrent.mockResolvedValue({ coords: { latitude: 1, longitude: 2, accuracy: 3 } });
    });
    afterEach(() => alertSpy.mockRestore());

    it('explica o uso da localização antes do prompt do sistema', async () => {
      answer(1);

      await getCheckinCoords(1000);

      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy.mock.calls[0][1]).toMatch(/check-in/);
      expect(alertSpy.mock.calls[0][1]).toMatch(/segundo plano/);
      expect(alertSpy.mock.invocationCallOrder[0]).toBeLessThan(
        mockRequestPerm.mock.invocationCallOrder[0]
      );
    });

    it('não abre o prompt do sistema se o usuário recusar o aviso', async () => {
      answer(0);

      await expect(getCheckinCoords(50)).rejects.toMatchObject({ code: 'PERMISSION_DENIED' });
      expect(mockRequestPerm).not.toHaveBeenCalled();
    });

    it('não mostra o aviso quando a permissão já foi concedida', async () => {
      mockGetPerm.mockResolvedValue({ status: 'granted', canAskAgain: true });

      await getCheckinCoords(1000);

      expect(alertSpy).not.toHaveBeenCalled();
    });
  });
});
