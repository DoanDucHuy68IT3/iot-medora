export interface UserHealthRequest {
  userId: string;
  gender: string;
  age: number;
  hypertension: boolean;
  heartDisease: boolean;
  smokingHistory: string;
  bmiScore: number;
  haemoglobinLevel: number;
  bloodGlucoseLevel: number;
  isDiabetic?: boolean;
}

export interface UserHealth extends UserHealthRequest {
  id: string;
  isDiabetic: boolean;
}