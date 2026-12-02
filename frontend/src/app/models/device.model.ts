export interface Mcu { mcuId: string; userId: number; location: string; status: boolean; }
export type McuUpdate = Omit<Mcu, 'mcuId'>;

export interface Camera { cameraId: string; userId: number; location: string; status: number; }
export type CameraUpdate = Omit<Camera, 'cameraId'>;
