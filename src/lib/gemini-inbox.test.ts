import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendInboxItem,
  buildGeminiInboxItem,
  clearServerGeminiInbox,
  deleteServerGeminiInboxItem,
  getServerGeminiInbox,
  inferTitleFromGeminiContent,
  pushServerGeminiInbox,
  removeInboxItem,
} from './gemini-inbox';

describe('gemini-inbox', () => {
  it('infers a clean title stripping markdown headings and bullets', () => {
    assert.equal(
      inferTitleFromGeminiContent('## **Plano de Aula — Robótica**\nObjetivo: sensores'),
      'Plano de Aula — Robótica'
    );
    assert.equal(
      inferTitleFromGeminiContent('\n- 1. Atividade de Pensamento Computacional\nDetalhes'),
      'Atividade de Pensamento Computacional'
    );
    assert.equal(
      inferTitleFromGeminiContent('   '),
      'Resposta recebida do Gemini'
    );
  });

  it('builds inbox items, appends immutably with ring-buffer capping, and removes by id', () => {
    const first = buildGeminiInboxItem(
      {
        title: 'Primeiro Roteiro',
        content: 'Conteúdo 1',
        source: 'chrome-extension',
      },
      new Date('2026-04-01T10:00:00.000Z')
    );
    const second = buildGeminiInboxItem(
      {
        content: '# Segundo Roteiro\nDetalhes da atividade',
        source: 'antigravity-plugin',
      },
      new Date('2026-04-01T10:05:00.000Z')
    );

    assert.equal(second.title, 'Segundo Roteiro');
    assert.equal(second.source, 'antigravity-plugin');

    let list = appendInboxItem([], first, 2);
    list = appendInboxItem(list, second, 2);
    assert.equal(list.length, 2);
    assert.equal(list[0].id, second.id);

    const third = buildGeminiInboxItem({
      title: 'Terceiro',
      content: 'Conteúdo 3',
    });
    const capped = appendInboxItem(list, third, 2);
    assert.equal(capped.length, 2);
    assert.equal(capped[0].id, third.id);
    assert.equal(capped[1].id, second.id);

    const afterRemove = removeInboxItem(capped, third.id);
    assert.equal(afterRemove.length, 1);
    assert.equal(afterRemove[0].id, second.id);
  });

  it('persists pushed items in the server store and supports delete/clear', () => {
    clearServerGeminiInbox();
    assert.equal(getServerGeminiInbox().length, 0);

    const created = pushServerGeminiInbox({
      title: 'Roteiro Prático — Pensamento Computacional',
      content: 'Objetivo: trabalhar decomposição em etapas.',
      source: 'chrome-extension',
      sourceUrl: 'https://gemini.google.com/app',
    });

    const items = getServerGeminiInbox();
    assert.equal(items.length, 1);
    assert.equal(items[0].id, created.id);
    assert.equal(items[0].source, 'chrome-extension');

    assert.equal(deleteServerGeminiInboxItem(created.id), true);
    assert.equal(deleteServerGeminiInboxItem('inexistente'), false);
    assert.equal(getServerGeminiInbox().length, 0);
  });
});
