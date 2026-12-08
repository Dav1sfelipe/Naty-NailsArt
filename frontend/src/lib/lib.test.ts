import { describe, it, expect } from 'vitest';
import { formatPreco, formatDuracao, paraLista } from './format';
import { normalizarWhatsapp, linkWhatsapp, linkSocial, linksMapa, enderecoCompleto } from './contato';
import type { Estabelecimento } from '../services/types';

export const vazio: Estabelecimento = {
  nome: 'N', frase: null, endereco: null, bairro: null, cidade: null, estado: null, cep: null,
  latitude: null, longitude: null, whatsapp: null, instagram: null, facebook: null, sobreTexto: null,
  sobreEspecialidades: null, sobreExperiencia: null, sobreDiferenciais: null, fotoProfissionalUrl: null,
};

describe('format', () => {
  it('formata preco em reais', () => expect(formatPreco(80).replace(/\s/g, ' ')).toBe('R$ 80,00'));
  it('formata duracao', () => {
    expect(formatDuracao(45)).toBe('45 min');
    expect(formatDuracao(60)).toBe('1h');
    expect(formatDuracao(90)).toBe('1h30');
    expect(formatDuracao(125)).toBe('2h05');
  });
  it('paraLista separa por linha e ponto e virgula', () =>
    expect(paraLista('a;b\n c \r\n\n')).toEqual(['a', 'b', 'c']));
  it('paraLista aceita vazio', () => { expect(paraLista(null)).toEqual([]); expect(paraLista('  ')).toEqual([]); });
});

describe('whatsapp', () => {
  it('nao inventa numero: vazio/invalido => null', () => {
    expect(normalizarWhatsapp(null)).toBeNull();
    expect(normalizarWhatsapp('')).toBeNull();
    expect(normalizarWhatsapp('123')).toBeNull();
    expect(linkWhatsapp(null)).toBeNull();
  });
  it('adiciona 55 quando vem DDD + numero', () => expect(normalizarWhatsapp('(11) 91234-5678')).toBe('5511912345678'));
  it('mantem numero ja com 55', () => expect(normalizarWhatsapp('+55 11 91234-5678')).toBe('5511912345678'));
  it('monta link com mensagem codificada', () =>
    expect(linkWhatsapp('11912345678', 'Olá! Quero um horário')).toBe(
      'https://wa.me/5511912345678?text=Ol%C3%A1!%20Quero%20um%20hor%C3%A1rio'));
});

describe('redes sociais', () => {
  it('vazio => null', () => expect(linkSocial('', 'https://instagram.com/')).toBeNull());
  it('@usuario => URL', () => expect(linkSocial('@natyelle', 'https://instagram.com/')).toBe('https://instagram.com/natyelle'));
  it('URL completa passa', () => expect(linkSocial('https://instagram.com/x', 'https://instagram.com/')).toBe('https://instagram.com/x'));
  it('bloqueia javascript:', () => expect(linkSocial('javascript:alert(1)', 'https://instagram.com/')).toBeNull());
});

describe('mapa', () => {
  it('sem endereco nem coordenadas => null (nada inventado)', () => {
    expect(linksMapa(null)).toBeNull();
    expect(linksMapa(vazio)).toBeNull();
    expect(enderecoCompleto(vazio)).toBeNull();
  });
  it('usa coordenadas quando existem', () => {
    const l = linksMapa({ ...vazio, latitude: -23.55, longitude: -46.63 })!;
    expect(l.embed).toContain('q=-23.55%2C-46.63');
    expect(l.rota).toContain('destination=-23.55%2C-46.63');
    expect(l.abrir).toContain('query=-23.55%2C-46.63');
  });
  it('usa endereco quando nao ha coordenadas', () => {
    const e = { ...vazio, endereco: 'Rua A, 10', bairro: 'Centro', cidade: 'Campinas', estado: 'SP' };
    expect(enderecoCompleto(e)).toBe('Rua A, 10, Centro, Campinas - SP');
    expect(linksMapa(e)!.embed).toContain(encodeURIComponent('Rua A, 10, Centro, Campinas - SP'));
  });
});
