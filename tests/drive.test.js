const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const driveSource = fs.readFileSync(path.join(__dirname, '..', 'recorder', 'drive.js'), 'utf8');

class FakeResponse {
  constructor(status, data, headers = {}) {
    this.status = status;
    this.ok = status >= 200 && status < 300;
    this.data = data;
    this.headers = { get: name => headers[name] || headers[name.toLowerCase()] || null };
  }
  async json() { return this.data; }
}

function createDriveContext({ denyPublicSharing = false } = {}) {
  const requests = [];
  const permissions = [];
  const context = {
    Headers,
    Blob,
    console,
    chrome: {
      identity: { getAuthToken: async () => ({ token: 'test-token' }) },
      runtime: { id: 'test-extension', getManifest: () => ({ oauth2: { client_id: 'test-client' } }) }
    },
    fetch: async (url, options = {}) => {
      requests.push({ url, method: options.method || 'GET', body: options.body || null });
      if (url.includes('spaces=drive')) {
        return new FakeResponse(200, { files: [{ id: 'folder-123', name: 'Ext-gravações de tela' }] });
      }
      if (url.includes('uploadType=resumable')) {
        return new FakeResponse(200, {}, { Location: 'https://upload.example/session-123' });
      }
      if (url.includes('/permissions')) {
        permissions.push(JSON.parse(options.body));
        if (denyPublicSharing) {
          return new FakeResponse(403, { error: { message: 'Compartilhamento público bloqueado pela política.' } });
        }
        return new FakeResponse(200, { id: 'permission-123' });
      }
      if (url.includes('fields=id,name,webViewLink')) {
        return new FakeResponse(200, {
          id: 'video-123',
          name: 'gravacao.webm',
          webViewLink: 'https://drive.google.com/file/d/video-123/view'
        });
      }
      throw new Error('Requisição inesperada no teste: ' + url);
    },
    XMLHttpRequest: class {
      constructor() {
        this.upload = {};
        this.headers = {};
        this.status = 0;
        this.responseText = '';
      }
      open(method, url) { this.method = method; this.url = url; }
      setRequestHeader(name, value) { this.headers[name] = value; }
      send(blob) {
        this.sentBlob = blob;
        this.status = 200;
        this.responseText = JSON.stringify({
          id: 'video-123',
          name: 'gravacao.webm',
          webViewLink: 'https://drive.google.com/file/d/video-123/view'
        });
        this.onload();
      }
    }
  };

  vm.runInNewContext(driveSource, context, { filename: 'drive.js' });
  return { context, requests, permissions };
}

test('envia o vídeo e solicita permissão de leitor para qualquer pessoa com o link', async () => {
  const app = createDriveContext();
  const blob = new Blob(['conteúdo de teste'], { type: 'video/webm' });
  const result = await app.context.uploadBlobToDrive(blob, 'gravacao.webm');

  assert.equal(result.id, 'video-123');
  assert.equal(result.folderName, 'Ext-gravações de tela');
  assert.equal(result.url, 'https://drive.google.com/file/d/video-123/view');
  assert.deepEqual(app.permissions, [{ role: 'reader', type: 'anyone' }]);
  assert.ok(app.requests.some(item => item.method === 'POST' && item.url.includes('uploadType=resumable')));
});

test('mantém o upload e retorna aviso quando o Google bloqueia o compartilhamento público', async () => {
  const app = createDriveContext({ denyPublicSharing: true });
  const blob = new Blob(['conteúdo de teste'], { type: 'video/webm' });
  const result = await app.context.uploadBlobToDrive(blob, 'gravacao.webm');

  assert.equal(result.id, 'video-123');
  assert.equal(result.url, 'https://drive.google.com/file/d/video-123/view');
  assert.match(result.shareWarning, /Compartilhamento público bloqueado/);
  assert.deepEqual(app.permissions, [{ role: 'reader', type: 'anyone' }]);
});
