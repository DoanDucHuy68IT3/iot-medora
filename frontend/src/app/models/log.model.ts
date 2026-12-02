export interface SensorLog { id: number; mcuId: string; temperature: number; humidity: number; heart: number; createdAt?: string; }
export type SensorLogRequest = Pick<SensorLog, 'mcuId' | 'temperature' | 'humidity' | 'heart'>;

export interface PersonCountLog { id: number; cameraId: string; number: number; createdAt?: string; }
export type PersonCountRequest = Pick<PersonCountLog, 'cameraId' | 'number'>;

export interface DetectPersonLog {
  id: number; cameraId: string; userId: number;
  imageUrl?: string; imagePath?: string; image?: string; createdAt?: string;
}
