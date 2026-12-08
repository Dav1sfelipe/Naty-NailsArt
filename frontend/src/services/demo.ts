import type { Estabelecimento, ItemPortfolio, Servico } from './types';

/** DADOS DE EXEMPLO — usados somente na versao de demonstracao (arquivo unico). Nada aqui e real. */
export const DEMO_SERVICOS: Servico[] = [
  { id: 1, nome: 'Manicure em Gel (exemplo)', descricao: 'Exemplo de serviço. Edite descrição, preço e duração no painel.', imagemUrl: null, preco: 80, duracaoMinutos: 90 },
  { id: 2, nome: 'Alongamento (exemplo)', descricao: 'Exemplo de serviço. Edite descrição, preço e duração no painel.', imagemUrl: null, preco: 150, duracaoMinutos: 150 },
  { id: 3, nome: 'Esmaltação Tradicional (exemplo)', descricao: 'Exemplo de serviço. Edite descrição, preço e duração no painel.', imagemUrl: null, preco: 40, duracaoMinutos: 60 },
  { id: 4, nome: 'Nail Art (exemplo)', descricao: 'Exemplo de serviço. Edite descrição, preço e duração no painel.', imagemUrl: null, preco: 30, duracaoMinutos: 45 },
];

const sem = 'Espaço reservado: a foto real será adicionada pela profissional.';
const CATEGORIAS = ['Nail Art', 'Gel', 'Alongamento'];
/** 15 espacos reservados: 5 por categoria, intercalados (a Home mostra os 5 primeiros, com mistura). */
export const DEMO_PORTFOLIO: ItemPortfolio[] = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1, titulo: `Foto de exemplo ${i + 1}`, descricao: sem, categoria: CATEGORIAS[i % 3], imagemUrl: null,
}));

/** Contato e endereco ficam vazios de proposito (nao inventamos dados reais). Textos "Sobre" sao exemplos. */
export const DEMO_ESTABELECIMENTO: Estabelecimento = {
  nome: 'NATYELLE NAIL DESIGNER', frase: null, endereco: null, bairro: null, cidade: null, estado: null, cep: null,
  latitude: null, longitude: null, whatsapp: null, instagram: null, facebook: null,
  sobreTexto: 'Texto de exemplo: aqui entra a apresentação da Natyelle, escrita por ela no painel administrativo.',
  sobreEspecialidades: 'Especialidade de exemplo 1; Especialidade de exemplo 2',
  sobreExperiencia: 'Experiência de exemplo: informe aqui sua trajetória profissional.',
  sobreDiferenciais: 'Diferencial de exemplo 1; Diferencial de exemplo 2',
  fotoProfissionalUrl: null,
};
