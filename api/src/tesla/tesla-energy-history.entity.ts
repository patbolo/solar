import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class TeslaEnergyHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  timestamp: string;

  @Column("float")
  solar_energy_exported: number;

  @Column("float")
  generator_energy_exported: number;

  @Column("float")
  grid_energy_imported: number;

  @Column("float")
  grid_services_energy_imported: number;

  @Column("float")
  grid_services_energy_exported: number;

  @Column("float")
  grid_energy_exported_from_solar: number;

  @Column("float")
  grid_energy_exported_from_generator: number;

  @Column("float")
  grid_energy_exported_from_battery: number;

  @Column("float")
  battery_energy_exported: number;

  @Column("float")
  battery_energy_imported_from_grid: number;

  @Column("float")
  battery_energy_imported_from_solar: number;

  @Column("float")
  battery_energy_imported_from_generator: number;

  @Column("float")
  consumer_energy_imported_from_grid: number;

  @Column("float")
  consumer_energy_imported_from_solar: number;

  @Column("float")
  consumer_energy_imported_from_battery: number;

  @Column("float")
  consumer_energy_imported_from_generator: number;

  @Column("float")
  total_home_usage: number;

  @Column("float")
  total_battery_discharge: number;
}