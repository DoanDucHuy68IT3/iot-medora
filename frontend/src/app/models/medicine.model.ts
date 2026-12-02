export interface Medicine {
  id: number;
  userId: number;
  name: string;
  dosageQuantity: number;
  dosageTime: string;
  endTime: string;
  expiryDate: string;
  description: string;
}

export type MedicineRequest = Omit<Medicine, 'id'>;

export interface MedicineDevice {
  id: number;
  medicineId: number;
  deviceId: string;
  servoPin: number;
}

export type MedicineDeviceRequest = Omit<MedicineDevice, 'id'>;