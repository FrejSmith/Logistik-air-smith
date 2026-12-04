/** Véhicule électrique de la flotte. */
export interface Vehicle {
  readonly id: string;
  readonly name: string;
  readonly maxPayloadKg: number;
}

/** Colis à livrer. `vehicleId === null` signifie « non affecté ». */
export interface Parcel {
  readonly id: string;
  readonly recipient: string;
  readonly weightKg: number;
  readonly vehicleId: string | null;
}
