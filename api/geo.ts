// Vercel Serverless Function: devuelve ciudad, región y país aproximados
// usando las cabeceras de geolocalización nativas de Vercel (sin límites ni claves externas).
export default function handler(
  req: { headers: Record<string, string | string[] | undefined> },
  res: {
    setHeader: (name: string, value: string) => void;
    status: (code: number) => { json: (body: unknown) => void };
  }
) {
  const getHeader = (name: string): string => {
    const raw = req.headers[name];
    const val = Array.isArray(raw) ? raw[0] : raw;
    if (!val) return '';
    try {
      return decodeURIComponent(val).trim();
    } catch {
      return val.trim();
    }
  };

  const ciudad = getHeader('x-vercel-ip-city');
  const region = getHeader('x-vercel-ip-country-region');
  const pais = getHeader('x-vercel-ip-country');

  const partes = [ciudad, region, pais].filter(Boolean);
  const ubicacion = partes.length > 0 ? partes.join(', ') : '';

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ciudad, region, pais, ubicacion });
}
