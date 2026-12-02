/** face là embedding (vector số thực), faces có thể là mảng embedding hoặc mảng ảnh base64 tùy xử lý backend */
export interface FaceRequest { 
  userId: number; 
  face?: number[]; 
  faces?: number[][] | string[]; 
}