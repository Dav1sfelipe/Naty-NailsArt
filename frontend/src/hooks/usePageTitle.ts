import { useEffect } from 'react';
export function usePageTitle(titulo?: string) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | NATYELLE NAIL DESIGNER` : 'NATYELLE NAIL DESIGNER';
  }, [titulo]);
}
