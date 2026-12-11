const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const popupSource = fs.readFileSync(path.join(__dirname, '..', 'popup.js'), 'utf8');

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this.value = '';
    this.checked = false;
    this.textContent = '';
    this.innerHTML = '';
    this.listeners = new Map();
    this.classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => this.classes.add(name)),
      remove: (...names) => names.forEach(name => this.classes.delete(name)),
      toggle: (name, force) => {
        const shouldAdd = force === undefined ? !this.classes.has(name) : Boolean(force);
        if (shouldAdd) this.classes.add(name);
        else this.classes.delete(name);
        return shouldAdd;
      },
      contains: name => this.classes.has(name)
    };
  }

  addEventListener(name, callback) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(callback);
  }

  dispatch(name, event = {}) {
    for (const callback of this.listeners.get(name) || []) {
      callback({ key: '', ctrlKey: false, preventDefault() {}, ...event });
    }
  }

  focus() {}
}

function createPopup() {
  const elements = new Map();
  const getElementById = id => {
    if (!elements.has(id)) {
      const element = new FakeElement(id);
      if (['remover-duplicados', 'validar-dv', 'com-mascara'].includes(id)) {
        element.checked = true;
      }
      elements.set(id, element);
    }
    return elements.get(id);
  };
  const radios = ['AUTO', 'CNJ', 'CPF', 'CNPJ', '9_10_digitos'].map(value => {
    const element = new FakeElement(`tipo-${value}`);
    element.value = value;
    element.checked = value === 'CNJ';
    return element;
  });
  let onReady;
  const copied = [];

  const document = {
    addEventListener(name, callback) {
      if (name === 'DOMContentLoaded') onReady = callback;
    },
    getElementById,
    querySelector(selector) {
      if (selector === "input[name='tipo']:checked") return radios.find(item => item.checked) || radios[1];
      return null;
    },
    querySelectorAll(selector) {
      return selector === "input[name='tipo']" ? radios : [];
    }
  };

  const context = {
    document,
    navigator: { clipboard: { writeText: async value => copied.push(value) } },
    chrome: { runtime: { getManifest: () => ({ version: '2.0.3' }), getURL: value => value } },
    window: { setTimeout() {}, focus() {} },
    setTimeout() {},
    console,
    BigInt,
    Set,
    Map
  };

  vm.runInNewContext(popupSource, context, { filename: 'popup.js' });
  onReady();

  const input = getElementById('entrada');
  const output = getElementById('saida');
  const setInput = value => {
    input.value = value;
    input.dispatch('input');
  };
  const setType = value => {
    for (const item of radios) item.checked = item.value === value;
    radios.find(item => item.value === value)?.dispatch('change');
  };

  return { getElementById, input, output, setInput, setType, copied };
}

test('extrai e formata um número de processo CNJ válido', () => {
  const app = createPopup();
  app.setInput('Processo: 0000001-45.2024.8.26.0001');
  assert.equal(app.output.textContent, '0000001-45.2024.8.26.0001');
  assert.equal(app.getElementById('cnt-resultados').textContent, 'Resultados: 1');
});

test('rejeita CNJ com dígito verificador inválido quando a validação está ativa', () => {
  const app = createPopup();
  app.setInput('0000001-00.2024.8.26.0001');
  assert.equal(app.output.textContent, 'Nenhum número encontrado com os critérios atuais.');
  assert.equal(app.getElementById('cnt-invalidos').textContent, 'Rejeitados: 1');
});

test('aceita CPF válido e rejeita sequência repetida inválida', () => {
  const app = createPopup();
  app.setType('CPF');
  app.setInput('529.982.247-25');
  assert.equal(app.output.textContent, '529.982.247-25');

  app.setInput('111.111.111-11');
  assert.equal(app.output.textContent, 'Nenhum número encontrado com os critérios atuais.');
  assert.equal(app.getElementById('cnt-invalidos').textContent, 'Rejeitados: 1');
});

test('valida e formata CNPJ numérico', () => {
  const app = createPopup();
  app.setType('CNPJ');
  app.setInput('11.222.333/0001-81');
  assert.equal(app.output.textContent, '11.222.333/0001-81');
});

test('reconhece CNPJ alfanumérico e preserva as letras em maiúsculas', () => {
  const app = createPopup();
  app.setType('CNPJ');
  app.setInput('12.ABC.345/01DE-35');
  assert.equal(app.output.textContent, '12.ABC.345/01DE-35');
});

test('extrai sequências de 9 e 10 dígitos', () => {
  const app = createPopup();
  app.setType('9_10_digitos');
  app.setInput('IDs 123456789 e 1234567890');
  assert.equal(app.output.textContent, '123456789\n1234567890');
});

test('remove duplicidades sem alterar a ordem da primeira ocorrência', () => {
  const app = createPopup();
  app.setType('CPF');
  app.setInput('52998224725; 11144477735; 529.982.247-25');
  assert.equal(app.output.textContent, '529.982.247-25\n111.444.777-35');
  assert.equal(app.getElementById('cnt-duplicados').textContent, 'Duplicados: 1');
});

test('copia os resultados em uma única linha separados por vírgula', async () => {
  const app = createPopup();
  app.setType('9_10_digitos');
  app.setInput('123456789 1234567890');
  app.getElementById('btn-copiar-linha').dispatch('click');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(app.copied, ['123456789,1234567890']);
});
