import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class TeslaFleetAPIToken {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  timestamp: Date;

  @Column()
  access_token: string;

  @Column()
  expires: Date;

  @Column()
  id_token: string;

  @Column()
  refresh_token: string;
}