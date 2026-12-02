export const API_URL =
  `http://${window.location.hostname}:8000`;

export const API_PYTHON_URL =
  `http://${window.location.hostname}:8000`;

/** Ảnh trả về từ backend có thể là URL tuyệt đối hoặc đường dẫn tương đối */
export function imageUrl(path?: string | null): string {
  if (!path) return '';

  return /^(https?:|data:)/.test(path)
    ? path
    : `${API_URL}/${path.replace(/^\/+/, '')}`;
}