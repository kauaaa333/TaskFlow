import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../../src/pages/Dashboard';
import { AuthProvider } from '../../src/contexts/AuthContext';
import api from '../../src/api';

vi.mock('../../src/api', async importOriginal => ({
  ...await importOriginal(), default: { get: vi.fn(), post: vi.fn() },
}));

beforeEach(() => {
  vi.resetAllMocks();
  api.get.mockImplementation(async caminho => ({data: caminho === '/prioridades' ? [{id:3,descricao:'media'}] : []}));
});

function abrir() {
  render(<MemoryRouter><AuthProvider><Dashboard theme="light" /></AuthProvider></MemoryRouter>);
}

test('mostra carregamento enquanto a API não responde', () => {
  api.get.mockImplementation(() => new Promise(() => {}));
  abrir();
  expect(screen.getByText('Carregando tarefas...')).toBeVisible();
});

test('mostra aviso quando não consegue carregar o quadro', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    api.get.mockRejectedValue(new Error('Network Error'));
    abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent(/conectar/i);
  } finally {
    log.mockRestore();
  }
});

test('abre o formulário e não envia descrição vazia', async () => {
  abrir();
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', {name:'Adicionar tarefa em A Fazer'}));
  await user.click(screen.getByRole('button', {name:'Salvar'}));
  expect(screen.getByText('Descreva a tarefa antes de salvar.')).toBeVisible();
  expect(api.post).not.toHaveBeenCalled();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('envia a tarefa preenchida e exibe o card retornado', async () => {
  abrir();
  const user = userEvent.setup();
  api.post.mockResolvedValue({data:{id:1,texto:'Estudar mocks',coluna:'afazer',idprioridade:3}});
  await user.click(await screen.findByRole('button', {name:'Adicionar tarefa em A Fazer'}));
  await user.type(screen.getByLabelText('Tarefa'), 'Estudar mocks');
  await user.click(screen.getByRole('button', {name:'Salvar'}));
  expect(await screen.findByText('Estudar mocks')).toBeVisible();
  expect(api.post).toHaveBeenCalledWith('/tarefas',expect.objectContaining({texto:'Estudar mocks',coluna:'afazer'}));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('exibe erro do servidor e preserva o formulário', async () => {
  abrir();
  const user = userEvent.setup();
  api.post.mockRejectedValue({response:{status:400,data:{erro:{mensagem:'Dados inválidos',detalhes:['Projeto indisponível']}}}});
  await user.click(await screen.findByRole('button', {name:'Adicionar tarefa em A Fazer'}));
  await user.type(screen.getByLabelText('Tarefa'), 'Estudar mocks');
  await user.click(screen.getByRole('button', {name:'Salvar'}));
  expect(await screen.findByText('Projeto indisponível')).toBeVisible();
  expect(screen.getByLabelText('Tarefa')).toHaveValue('Estudar mocks');
});
