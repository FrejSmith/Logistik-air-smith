import { TestBed } from '@angular/core/testing';
import { FleetDispatchService } from './fleet-dispatch.service';

describe('FleetDispatchService', () => {
  let service: FleetDispatchService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FleetDispatchService);
  });

  it("affecte un colis (cas nominal) et met à jour le poids total embarqué", () => {
    // État initial : PKG-101 (20 kg) + PKG-102 (100 kg) embarqués
    expect(service.totalLoadedKg()).toBe(120);
    expect(service.remainingCount()).toBe(2);

    const ok = service.assignParcel('PKG-103', 'cargo-bike');

    expect(ok).toBe(true);
    expect(service.errorMessage()).toBeNull();
    expect(service.totalLoadedKg()).toBe(125);
    expect(service.remainingCount()).toBe(1);
    expect(service.loadOf('cargo-bike')).toBe(25);
  });

  it('bloque une affectation dépassant maxPayloadKg et normalise un poids ≤ 0', () => {
    // Normalisation : PKG-104 (-10 kg, véhicule inconnu) → 1 kg, non affecté
    const pkg104 = service.parcels().find((p) => p.id === 'PKG-104');
    expect(pkg104?.weightKg).toBe(1);
    expect(pkg104?.vehicleId).toBeNull();

    service.loadParcels([
      { id: 'PKG-101', recipient: 'Camille Martin', weightKg: 20, vehicleId: 'cargo-bike' },
      { id: 'PKG-105', recipient: 'Liam Dubois', weightKg: 200, vehicleId: null },
      { id: 'PKG-106', recipient: 'Test NaN', weightKg: Number.NaN, vehicleId: null },
    ]);

    const ok = service.assignParcel('PKG-105', 'cargo-bike');

    expect(ok).toBe(false);
    expect(service.errorMessage()).toContain('Capacité dépassée');
    expect(service.loadOf('cargo-bike')).toBe(20);
    expect(service.parcels().find((p) => p.id === 'PKG-105')?.vehicleId).toBeNull();
    expect(service.parcels().find((p) => p.id === 'PKG-106')?.weightKg).toBe(1);
  });
});
