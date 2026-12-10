import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import { vaultUrl } from '../lib/crypto';

/** כתובת לקובץ מהכספת המוצפנת: undefined בזמן הפענוח, null אם אין קובץ כזה */
export function useVault(path: string | null | undefined): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(path ? undefined : null);
  useEffect(() => {
    let alive = true;
    setUrl(path ? undefined : null);
    if (path) vaultUrl(path).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [path]);
  return url;
}

/** תמונה מהכספת. עד שהיא מפוענחת מוצג מקום ריק באותו גודל. */
export function VaultImg({ path, ...rest }: { path: string } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'>) {
  const url = useVault(path);
  if (!url) return <span className={'vault-ph ' + (rest.className ?? '')} aria-hidden />;
  return <img src={url} {...rest} />;
}
