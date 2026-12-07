export async function fetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, init);
  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();

  if (!contentType.toLowerCase().includes('application/json')) {
    if (text.trimStart().startsWith('<')) {
      throw new Error(
        'Server sedang memuat ulang atau mengembalikan halaman HTML, bukan JSON. Silakan coba lagi.'
      );
    }
    throw new Error(
      `Respons server tidak berformat JSON (HTTP ${res.status}).`
    );
  }

  let data: unknown = null;
  if (text.trim().length > 0) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Respons JSON dari server tidak valid.');
    }
  }

  if (!res.ok) {
    const errObj = data as { error?: string; message?: string } | null;
    throw new Error(
      errObj?.error || errObj?.message || `Permintaan gagal (HTTP ${res.status}).`
    );
  }

  return data as T;
}
