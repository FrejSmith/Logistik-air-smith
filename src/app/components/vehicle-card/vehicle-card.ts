import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Parcel, Vehicle } from '../../models/logistics.model';

@Component({
  selector: 'app-vehicle-card',
  templateUrl: './vehicle-card.html',
  styleUrl: './vehicle-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehicleCardComponent {
  /** Signal Inputs (obligatoires). */
  readonly vehicle = input.required<Vehicle>();
  readonly parcels = input.required<readonly Parcel[]>();
  readonly currentLoad = input.required<number>();

  /** Émet l'id du colis à retirer vers le parent. */
  readonly remove = output<string>();

  /** Pourcentage de remplissage, borné entre 0 et 100. */
  readonly loadPercent = computed(() => {
    const max = this.vehicle().maxPayloadKg;
    if (max <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((this.currentLoad() / max) * 100));
  });

  onRemove(parcelId: string): void {
    this.remove.emit(parcelId);
  }
}
