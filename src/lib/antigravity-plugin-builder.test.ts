import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildAntigravityMcpConfig,
  buildAntigravityPluginFiles,
  buildAntigravityPluginManifest,
  DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG,
  generateAntigravityPluginZip,
  sanitizePluginSlug,
} from './antigravity-plugin-builder';

describe('antigravity-plugin-builder', () => {
  it('sanitizes Portuguese plugin slugs cleanly', () => {
    assert.equal(
      sanitizePluginSlug('Escola São João — 2026!'),
      'escola-sao-joao-2026'
    );
    assert.equal(sanitizePluginSlug('   '), 'codebody-educacao');
  });

  it('generates an official Google Antigravity plugin.json manifest', () => {
    const manifest = buildAntigravityPluginManifest({
      ...DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG,
      pluginSlug: 'Escola Maker',
      schoolName: 'Colégio Maker',
    });

    assert.equal(
      manifest.$schema,
      'https://antigravity.google/schemas/v1/plugin.json'
    );
    assert.equal(manifest.name, 'escola-maker');
    assert.equal(manifest.version, '1.0.0');
    assert.ok(manifest.description.includes('Colégio Maker'));
    assert.ok(Array.isArray(manifest.suggestedPrompts));
    assert.equal(manifest.suggestedPrompts.length, 4);
  });

  it('generates mcp_config.json referencing the bundled Node stdio MCP server', () => {
    const mcp = buildAntigravityMcpConfig(DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG);
    const server = mcp.mcpServers.codebody_educacao_mcp;
    assert.ok(server);
    assert.equal(server.command, 'node');
    assert.deepEqual(server.args, ['./servers/codebody-mcp/index.mjs']);
    assert.equal(server.env.CODEBODY_DB_PATH, './data/codebody-database.json');
  });

  it('builds all enabled skills, subagent, rules, MCP server, and packs a valid ZIP archive', async () => {
    const config = {
      ...DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG,
      enabledSkills: {
        'planejar-aula': true,
        'organizar-horarios': true,
        'avaliar-turma': false,
        'personalizar-codebody': true,
      },
    };
    const files = buildAntigravityPluginFiles(config, {
      classes: [],
      users: [],
      timetableLessons: [],
    });

    assert.ok(files['plugin.json']);
    assert.ok(files['mcp_config.json']);
    assert.ok(files['servers/codebody-mcp/index.mjs']);
    assert.ok(files['skills/planejar-aula/SKILL.md']);
    assert.ok(files['skills/organizar-horarios/SKILL.md']);
    assert.ok(files['skills/personalizar-codebody/SKILL.md']);
    assert.equal(files['skills/avaliar-turma/SKILL.md'], undefined);
    assert.ok(files['agents/coordenador-pedagogico.md']);
    assert.ok(files['rules/AGENTS.md']);
    assert.ok(files['data/codebody-database.json']);

    // Verify YAML frontmatter in generated SKILL.md
    assert.ok(files['skills/planejar-aula/SKILL.md'].startsWith('---\nname: planejar-aula'));

    const zipBytes = await generateAntigravityPluginZip(config, {
      classes: [],
      users: [],
      timetableLessons: [],
    });
    assert.equal(zipBytes[0], 0x50);
    assert.equal(zipBytes[1], 0x4b);

    const parsedZip = await JSZip.loadAsync(zipBytes);
    assert.ok(parsedZip.file('plugin.json'));
    assert.ok(parsedZip.file('mcp_config.json'));
    assert.ok(parsedZip.file('servers/codebody-mcp/index.mjs'));
    assert.ok(parsedZip.file('skills/personalizar-codebody/SKILL.md'));
    assert.ok(parsedZip.file('data/codebody-database.json'));
  });
});
