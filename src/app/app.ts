import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VehicleCardComponent } from './components/vehicle-card/vehicle-card';
import { FleetDispatchService } from './services/fleet-dispatch.service';

@Component({
  selector: 'app-root',
  imports: [VehicleCardComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  /** Injection via inject(), sans constructeur. */
  protected readonly fleet = inject(FleetDispatchService);

  protected assign(parcelId: string, vehicleId: string): void {
    this.fleet.assignParcel(parcelId, vehicleId);
  }

  protected remove(parcelId: string): void {
    this.fleet.removeParcel(parcelId);
  }
}
