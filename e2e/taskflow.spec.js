import { expect, test } from '@playwright/test';
import process from 'node:process';
import { randomUUID } from 'node:crypto';

async function login(page, senha) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill('ana@email.com');
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
}

test('CT-08: sem sessão, redireciona ao login', async ({page}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});

test('CT-02: visitante não salva sem descrição', async ({page}) => {
  await page.goto('/visitante');
  await page.getByRole('button',{name:'Adicionar tarefa em A Fazer'}).click();
  await page.getByRole('button',{name:'Salvar'}).click();
  await expect(page.getByText('Descreva a tarefa antes de salvar.')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test.describe('API e banco isolado', () => {
  test.skip(!process.env.TASKFLOW_BACKEND_DIR, 'Configure TASKFLOW_BACKEND_DIR para testar com a API real.');

  test('CT-07: senha incorreta mantém a tela de login', async ({page}) => {
    await login(page,'senha-errada');
    await expect(page.getByRole('alert')).toHaveText('Credenciais inválidas', {timeout: 20000});
    await expect(page).toHaveURL(/\/login$/);
  });

  test('CT-01, CT-03 e CT-04: cria, move e remove com persistência', async ({page,request}) => {
    await login(page,'123456');
    const adicionar = page.getByRole('button',{name:'Adicionar tarefa em A Fazer'});
    await expect(adicionar).toBeVisible();
    const texto = 'Playwright ' + randomUUID();
    const card = page.getByRole('listitem',{name:'Tarefa: '+texto,exact:true});
    let id;
    const token = await page.evaluate(() => localStorage.getItem('token'));
    try {
      await adicionar.click();
      await page.getByLabel('Tarefa',{exact:true}).fill(texto);
      const resposta = page.waitForResponse(r => r.url().endsWith('/tarefas') && r.request().method()==='POST');
      await page.getByRole('button',{name:'Salvar'}).click();
      const criada = await resposta;
      expect(criada.status()).toBe(201);
      id = (await criada.json()).id;
      await page.reload();
      await expect(card).toBeVisible();
      await card.getByRole('combobox').selectOption('andamento');
      const destino = page.locator('.coluna').filter({has: page.getByRole('heading',{name:'Em Andamento',exact:true})});
      await expect(destino.getByText(texto,{exact:true})).toBeVisible();
      await page.reload();
      await expect(destino.getByText(texto,{exact:true})).toBeVisible();
      await card.getByRole('button',{name:'X',exact:true}).click();
      await page.getByRole('button',{name:'Confirmar exclusão'}).click();
      await expect(card).toHaveCount(0);
      id = undefined;
      await page.reload();
      await expect(adicionar).toBeVisible();
      await expect(card).toHaveCount(0);
    } finally {
      if (id) await request.delete('http://127.0.0.1:3018/tarefas/'+id,{headers:{Authorization:'Bearer '+token}});
    }
  });
});
