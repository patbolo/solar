import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class MeteobluePrediction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  timestamp: Date;

  @Column("integer")
  power: number;
}