import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { base, mockApi, renderApp } from './helpers';

afterEach(() => vi.unstubAllGlobals());

describe('Home', () => {
  it('mostra servicos e portfolio vindos da API, com espacos reservados identificados', async () => {
    mockApi(base());
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Manicure em Gel' })).toBeInTheDocument();
    expect(screen.getByText('R$ 80,00')).toBeInTheDocument();
    expect(screen.getByText('1h30')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Nude clássico/ })).toBeInTheDocument();
    expect(screen.getAllByText(/foto será adicionada|foto de destaque será adicionada|foto da profissional/i).length).toBeGreaterThan(0);
  });

  it('frase padrao: duas ultimas palavras em destaque', async () => {
    mockApi(base());
    renderApp('/');
    const h1 = await screen.findByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent('Suas unhas ainda mais incríveis');
    expect(h1.querySelector('em')).toHaveTextContent('mais incríveis');
  });

  it('NAO tem agendamento online para clientes', async () => {
    mockApi(base({ whatsapp: '11912345678' }));
    renderApp('/');
    await screen.findByRole('heading', { name: 'Manicure em Gel' });
    expect(screen.queryByText(/agendar/i)).not.toBeInTheDocument();
    expect(document.querySelector('a[href*="agendamento"]')).toBeNull();
  });

  it('sem WhatsApp configurado: nenhum botao/link de WhatsApp (nao inventa numero)', async () => {
    mockApi(base());
    renderApp('/');
    await screen.findByRole('heading', { name: 'Manicure em Gel' });
    expect(document.querySelector('a[href*="wa.me"]')).toBeNull();
    expect(screen.queryByLabelText(/whatsapp/i)).not.toBeInTheDocument();
  });

  it('com WhatsApp configurado: botao flutuante abre a conversa com o numero certo', async () => {
    mockApi(base({ whatsapp: '(11) 91234-5678' }));
    renderApp('/');
    const flutuante = await screen.findByLabelText(/Conversar com a Natyelle no WhatsApp/);
    expect(flutuante).toHaveAttribute('href', expect.stringMatching(/^https:\/\/wa\.me\/5511912345678\?text=/));
    expect(flutuante).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('erro na API de servicos: mostra mensagem e permite tentar novamente', async () => {
    let tentativas = 0;
    mockApi({
      ...base(),
      'GET /api/public/servicos': () => (++tentativas === 1 ? new Error('rede') : { body: [{ id: 1, nome: 'Esmaltação', descricao: null, imagemUrl: null, preco: 40, duracaoMinutos: 60 }] }),
    });
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Não foi possível conectar/);
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { name: 'Esmaltação' })).toBeInTheDocument();
  });

  it('site continua funcionando se os dados do estabelecimento falharem', async () => {
    mockApi({ ...base(), 'GET /api/public/estabelecimento': { status: 500, body: { status: 500, mensagem: 'x' } } });
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Manicure em Gel' })).toBeInTheDocument();
    expect(screen.getAllByText(/em breve/i).length).toBeGreaterThan(0);
  });
});

describe('Servicos', () => {
  it('lista todos os servicos com preco e duracao', async () => {
    mockApi(base());
    renderApp('/servicos');
    expect(await screen.findByRole('heading', { name: 'Alongamento' })).toBeInTheDocument();
    expect(screen.getByText('R$ 150,50')).toBeInTheDocument();
    expect(screen.getByText('2h30')).toBeInTheDocument();
  });
  it('lista vazia mostra aviso', async () => {
    mockApi({ ...base(), 'GET /api/public/servicos': { body: [] } });
    renderApp('/servicos');
    expect(await screen.findByText(/Nenhum serviço disponível/)).toBeInTheDocument();
  });
});

describe('Portfolio', () => {
  it('filtra por categoria', async () => {
    mockApi(base());
    renderApp('/portfolio');
    await screen.findByRole('link', { name: /Nude clássico/ });
    expect(screen.getAllByRole('link', { name: /Ver detalhes/ })).toHaveLength(3);
    await userEvent.click(screen.getByRole('button', { name: 'Nail Art' }));
    const links = screen.getAllByRole('link', { name: /Ver detalhes/ });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName(/Folhas delicadas/);
    expect(screen.getByRole('button', { name: 'Nail Art' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Todas' }));
    expect(screen.getAllByRole('link', { name: /Ver detalhes/ })).toHaveLength(3);
  });

  it('detalhe: mostra o trabalho e navega entre os trabalhos pelas setas', async () => {
    mockApi(base());
    renderApp('/portfolio/10');
    expect(await screen.findByRole('heading', { level: 1, name: 'Nude clássico' })).toBeInTheDocument();
    expect(screen.getByText('Acabamento liso')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Próximo trabalho' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Folhas delicadas' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Trabalho anterior' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Nude clássico' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Trabalho anterior' }));   // volta ao ultimo (circular)
    expect(await screen.findByRole('heading', { level: 1, name: 'Vermelho intenso' })).toBeInTheDocument();
  });

  it('detalhe: setas do teclado navegam', async () => {
    mockApi(base());
    renderApp('/portfolio/10');
    await screen.findByRole('heading', { level: 1, name: 'Nude clássico' });
    await userEvent.keyboard('{ArrowRight}');
    expect(await screen.findByRole('heading', { level: 1, name: 'Folhas delicadas' })).toBeInTheDocument();
  });

  it('detalhe: id inexistente mostra aviso, nao quebra', async () => {
    mockApi(base());
    renderApp('/portfolio/999');
    expect(await screen.findByText('Trabalho não encontrado.')).toBeInTheDocument();
  });
});

describe('Localizacao', () => {
  it('sem endereco: mensagem e nenhum mapa (nao inventa localizacao)', async () => {
    mockApi(base());
    renderApp('/localizacao');
    expect(await screen.findByText(/endereço será informado em breve/i)).toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.queryByRole('link', { name: /Google Maps/ })).not.toBeInTheDocument();
  });

  it('com coordenadas: mapa embutido, abrir e traçar rota', async () => {
    mockApi(base({ endereco: 'Rua Exemplo, 10', bairro: 'Centro', cidade: 'Cidade', estado: 'SP', latitude: -23.55, longitude: -46.63 }));
    renderApp('/localizacao');
    const iframe = await waitFor(() => { const f = document.querySelector('iframe'); expect(f).not.toBeNull(); return f!; });
    expect(iframe.getAttribute('src')).toContain('output=embed');
    expect(iframe).toHaveAttribute('title', expect.stringMatching(/Mapa/));
    expect(screen.getByRole('link', { name: 'Abrir no Google Maps' })).toHaveAttribute('href', expect.stringContaining('maps/search'));
    expect(screen.getByRole('link', { name: 'Traçar rota' })).toHaveAttribute('href', expect.stringContaining('maps/dir'));
    expect(screen.getByText('Rua Exemplo, 10')).toBeInTheDocument();
  });
});

describe('Sobre', () => {
  it('sem textos: aviso; com textos: listas', async () => {
    mockApi(base());
    renderApp('/sobre');
    expect(await screen.findByText(/apresentação da profissional será adicionada/i)).toBeInTheDocument();
  });
  it('renderiza especialidades, experiencia e diferenciais editaveis', async () => {
    mockApi(base({ sobreTexto: 'Texto da Natyelle', sobreEspecialidades: 'Gel; Alongamento', sobreExperiencia: '5 anos', sobreDiferenciais: 'Pontualidade' }));
    renderApp('/sobre');
    expect(await screen.findByText('Texto da Natyelle')).toBeInTheDocument();
    const lista = screen.getByRole('heading', { name: 'Especialidades' }).parentElement!;
    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Gel', 'Alongamento']);
    expect(screen.getByText('Pontualidade')).toBeInTheDocument();
  });
});

describe('Navegacao', () => {
  it('menu mobile abre e fecha com aria-expanded', async () => {
    mockApi(base());
    renderApp('/');
    const botao = await screen.findByRole('button', { name: /Abrir menu/ });
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(botao);
    expect(screen.getByRole('button', { name: /Fechar menu/ })).toHaveAttribute('aria-expanded', 'true');
  });
  it('rota inexistente mostra pagina 404 amigavel', async () => {
    mockApi(base());
    renderApp('/xyz');
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
  });
});

describe('Estrutura das paginas', () => {
  it.each([
    ['/servicos', 'Serviços'], ['/portfolio', 'Nosso portfólio'], ['/sobre', 'Sobre a Natyelle'], ['/localizacao', 'Localização'],
  ])('%s tem exatamente um h1 (no banner)', async (rota, titulo) => {
    mockApi(base());
    renderApp(rota);
    const h1 = await screen.findByRole('heading', { level: 1, name: titulo });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(h1.closest('.banner')).not.toBeNull();
  });
  it('home: um unico h1 e diferenciais com icone', async () => {
    mockApi(base());
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(document.querySelectorAll('.faixa-icone svg')).toHaveLength(3);
  });
});

describe('Portfolio em destaque na Home', () => {
  it('mostra no maximo 5 trabalhos, mesmo com mais cadastrados', async () => {
    const muitos = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, titulo: `Trabalho ${i + 1}`, descricao: null, categoria: i % 2 ? 'Gel' : 'Nail Art', imagemUrl: null }));
    mockApi({ ...base(), 'GET /api/public/portfolio': { body: muitos } });
    renderApp('/');
    await screen.findByRole('link', { name: /Trabalho 1$/ });
    expect(document.querySelectorAll('.grade-portfolio .portfolio-card')).toHaveLength(5);
  });
  it('com menos de 5, mostra todos', async () => {
    mockApi(base());   // 3 trabalhos
    renderApp('/');
    await screen.findByRole('link', { name: /Nude clássico/ });
    expect(document.querySelectorAll('.grade-portfolio .portfolio-card')).toHaveLength(3);
  });
});
