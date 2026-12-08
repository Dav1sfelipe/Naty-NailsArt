import { screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.unstubAllGlobals());

it('ponto de entrada real (main.tsx) renderiza layout completo mesmo com o backend desligado', async () => {
  document.body.innerHTML = '<div id="root"></div>';
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));   // backend fora do ar
  await import('../main');
  expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  expect(document.querySelector('.cabecalho')).not.toBeNull();                       // cabecalho
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Suas unhas ainda mais incríveis');
  expect(screen.getByRole('link', { name: 'Serviços' })).toBeInTheDocument();
  expect(await screen.findAllByRole('alert')).not.toHaveLength(0);                   // avisos de erro, mas a pagina existe
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();                       // rodape
  console.log('TEXTO VISIVEL:', document.body.textContent?.replace(/\s+/g, ' ').slice(0, 400));
});
