import { useState } from 'react';
import { Pill } from '@phosphor-icons/react';

export function MedicineImage({ src, name, large = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  return <div className={`medicine-image ${large ? 'medicine-image-large' : ''}`}>
    {src && src !== failedSrc ? <img src={src} alt={`Presentación de ${name}`} loading="lazy" onError={() => setFailedSrc(src)} />
      : <div className="medicine-fallback"><Pill size={large ? 56 : 30} weight="duotone" aria-hidden="true" /><span className="sr-only">Sin fotografía disponible</span></div>}
  </div>;
}
