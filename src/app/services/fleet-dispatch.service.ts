import { Service, computed, signal } from '@angular/core';
import { MOCK_PARCELS, MOCK_VEHICLES } from '../data/mock-logistics';
import { Parcel, Vehicle } from '../models/logistics.model';

/** Poids appliqué à tout colis dont le poids est invalide (≤ 0 ou NaN). */
export const FALLBACK_WEIGHT_KG = 1;

/**
 * Service métier de répartition des colis sur la flotte.
 * Décoré avec @Service() et consommé via inject(FleetDispatchService) :
 * aucune injection par constructeur.
 */
@Service()
export class FleetDispatchService {
  private readonly _vehicles = signal<readonly Vehicle[]>(MOCK_VEHICLES);
  private readonly _parcels = signal<readonly Parcel[]>(this.normalize(MOCK_PARCELS, MOCK_VEHICLES));

  /** Lecture seule pour les composants. */
  readonly vehicles = this._vehicles.asReadonly();
  readonly parcels = this._parcels.asReadonly();

  /** Message d'erreur métier (null quand tout va bien). */
  readonly errorMessage = signal<string | null>(null);

  /** Colis encore à affecter (vehicleId === null). */
  readonly unassignedParcels = computed(() => this._parcels().filter((p) => p.vehicleId === null));

  /** Nombre de colis restant à affecter. */
  readonly remainingCount = computed(() => this.unassignedParcels().length);

  /** Poids total embarqué sur l'ensemble de la flotte (kg). */
  readonly totalLoadedKg = computed(() =>
    this._parcels()
      .filter((p) => p.vehicleId !== null)
      .reduce((sum, p) => sum + p.weightKg, 0),
  );

  /** Charge actuelle par véhicule (kg), indexée par id de véhicule. */
  readonly loadByVehicle = computed<ReadonlyMap<string, number>>(() => {
    const loads = new Map<string, number>();
    for (const vehicle of this._vehicles()) {
      loads.set(vehicle.id, 0);
    }
    for (const parcel of this._parcels()) {
      if (parcel.vehicleId !== null) {
        loads.set(parcel.vehicleId, (loads.get(parcel.vehicleId) ?? 0) + parcel.weightKg);
      }
    }
    return loads;
  });

  /** Recharge un jeu de colis (normalisé). Utile pour les tests. */
  loadParcels(parcels: readonly Parcel[]): void {
    this._parcels.set(this.normalize(parcels, this._vehicles()));
    this.errorMessage.set(null);
  }

  /** Colis embarqués sur un véhicule donné. */
  parcelsOf(vehicleId: string): Parcel[] {
    return this._parcels().filter((p) => p.vehicleId === vehicleId);
  }

  /** Charge actuelle d'un véhicule (kg). */
  loadOf(vehicleId: string): number {
    return this.loadByVehicle().get(vehicleId) ?? 0;
  }

  /**
   * Affecte un colis à un véhicule si la charge utile maximale le permet.
   * @returns true si l'affectation a été effectuée, false sinon (errorMessage renseigné).
   */
  assignParcel(parcelId: string, vehicleId: string): boolean {
    const vehicle = this._vehicles().find((v) => v.id === vehicleId);
    const parcel = this._parcels().find((p) => p.id === parcelId);

    if (!vehicle) {
      this.errorMessage.set(`Véhicule introuvable : ${vehicleId}`);
      return false;
    }
    if (!parcel) {
      this.errorMessage.set(`Colis introuvable : ${parcelId}`);
      return false;
    }
    if (parcel.vehicleId === vehicle.id) {
      this.errorMessage.set(null);
      return true;
    }

    const projectedLoad = this.loadOf(vehicle.id) + parcel.weightKg;
    if (projectedLoad > vehicle.maxPayloadKg) {
      this.errorMessage.set(
        `Capacité dépassée : charge maximale de ${vehicle.maxPayloadKg} kg atteinte sur ${vehicle.name} ` +
          `(${parcel.id} : ${parcel.weightKg} kg refusé).`,
      );
      return false;
    }

    this._parcels.update((list) =>
      list.map((p) => (p.id === parcel.id ? { ...p, vehicleId: vehicle.id } : p)),
    );
    this.errorMessage.set(null);
    return true;
  }

  /** Retire un colis de son véhicule (vehicleId remis à null). */
  removeParcel(parcelId: string): void {
    this._parcels.update((list) =>
      list.map((p) => (p.id === parcelId ? { ...p, vehicleId: null } : p)),
    );
    this.errorMessage.set(null);
  }

  /**
   * Programmation défensive au chargement :
   * - poids ≤ 0 ou NaN ramené à 1 kg (sans lever d'erreur) ;
   * - véhicule inconnu ramené à null (colis non affecté).
   */
  private normalize(parcels: readonly Parcel[], vehicles: readonly Vehicle[]): Parcel[] {
    const knownIds = new Set(vehicles.map((v) => v.id));
    return parcels.map((p) => ({
      ...p,
      weightKg: Number.isFinite(p.weightKg) && p.weightKg > 0 ? p.weightKg : FALLBACK_WEIGHT_KG,
      vehicleId: p.vehicleId !== null && knownIds.has(p.vehicleId) ? p.vehicleId : null,
    }));
  }
}
