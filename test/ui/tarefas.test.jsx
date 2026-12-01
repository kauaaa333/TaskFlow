import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ListaTarefas from '../../src/componentes/ListaTarefas';

test('coluna vazia não tem cards', () => {
  render(<ListaTarefas tarefas={[]} />);
  expect(screen.getByText('Nenhuma tarefa nesta coluna.')).toBeVisible();
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
});

test('mostra cards e encaminha as ações da tarefa certa', async () => {
  const user = userEvent.setup();
  const tarefas = [1, 2, 3].map(id => ({ id, texto: 'Tarefa ' + id, coluna: 'afazer', idprioridade: 4 }));
  const onDeletar = vi.fn(), onEditar = vi.fn(), moverTarefa = vi.fn();
  render(<ListaTarefas tarefas={tarefas} prioridadePorId={{4:{descricao:'alta'}}}
    onDeletar={onDeletar} onEditar={onEditar} moverTarefa={moverTarefa} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  const card = within(screen.getByRole('listitem', {name:'Tarefa: Tarefa 2'}));
  expect(card.getByText(/alt[ao]/i)).toBeVisible();
  await user.dblClick(card.getByText('Tarefa 2'));
  await user.selectOptions(card.getByRole('combobox'), 'andamento');
  await user.click(card.getByRole('button', { name: 'X' }));
  expect(onEditar).toHaveBeenCalledWith(tarefas[1]);
  expect(moverTarefa).toHaveBeenCalledWith(2, 'andamento');
  expect(onDeletar).toHaveBeenCalledWith(2);
});
