import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity()
export class Prediction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  siteId: string;

  @CreateDateColumn()
  created: Date;

  @UpdateDateColumn()
  updated: Date;

  @Column()
  timestamp: Date;

  @Column("integer")
  homeUsage: number;

  @Column("integer")
  solarToHome: number;

  @Column("integer")
  solarToBattery: number;

  @Column("integer")
  gridToHome: number;

  @Column("integer")
  gridToBattery: number;

  @Column("integer")
  batteryToHome: number;

  @Column("integer")
  batteryCharge: number;

  @Column("integer")
  batteryPercentage: number;

  @Column("integer")
  solarProduction: number;
}