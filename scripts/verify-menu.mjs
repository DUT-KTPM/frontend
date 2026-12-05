import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

// Offline checks using installed Vite and Node assertions; no extra test runner.
const server = await createServer({ server: { middlewareMode: true } });
try {
  const { readProductForm, productChanges } = await server.ssrLoadModule(
    '/src/features/menu/product-form.ts',
  );
  const api = await server.ssrLoadModule('/src/features/menu/api.ts');
  const { apiClient } = await server.ssrLoadModule('/src/api/client.ts');
  const { describeMenuError } = await server.ssrLoadModule(
    '/src/features/menu/presentation.ts',
  );
  const { useMenuError } = await server.ssrLoadModule(
    '/src/features/menu/useMenuError.ts',
  );
  const { AuthContext } = await server.ssrLoadModule(
    '/src/contexts/auth-context.ts',
  );
  const sessionNotices = [];
  let handleError;
  function ErrorProbe() {
    handleError = useMenuError();
    return null;
  }
  renderToString(
    createElement(
      AuthContext.Provider,
      {
        value: { endSession: (message) => sessionNotices.push(message) },
      },
      createElement(ErrorProbe),
    ),
  );
  const product = {
    id: '4a76da5b-5465-41e4-8e68-6e3f20424e43',
    name: 'Cà phê sữa',
    sellingPrice: 30000,
    category: 'DRINK',
    description: null,
    imageUrl: null,
    status: 'AVAILABLE',
    createdAt: '2026-12-05T01:00:00.000Z',
    updatedAt: '2026-12-05T01:00:00.000Z',
  };
  const values = {
    name: product.name,
    sellingPrice: product.sellingPrice,
    category: product.category,
    description: null,
    imageUrl: null,
  };
  function fields(overrides = {}) {
    const form = new FormData();
    for (const [key, value] of Object.entries({
      name: product.name,
      sellingPrice: '30000',
      category: 'DRINK',
      descriptionAbsent: 'on',
      imageUrlAbsent: 'on',
      ...overrides,
    })) {
      if (value !== undefined) form.set(key, value);
    }
    return form;
  }
  assert.deepEqual(readProductForm(fields()), values);
  assert.equal(
    readProductForm(fields({ name: '😀'.repeat(150) })).name.length,
    300,
  );
  for (const name of ['', '😀'.repeat(151)])
    assert.throws(() => readProductForm(fields({ name })));
  for (const sellingPrice of [
    '',
    '0',
    '-1',
    '1.5',
    '1e3',
    ' 20 ',
    '9007199254740992',
  ])
    assert.throws(() => readProductForm(fields({ sellingPrice })));
  assert.equal(
    readProductForm(fields({ sellingPrice: '9007199254740991' })).sellingPrice,
    Number.MAX_SAFE_INTEGER,
  );
  assert.throws(() => readProductForm(fields({ category: 'OTHER' })));
  assert.equal(
    readProductForm(fields({ descriptionAbsent: undefined, description: '' }))
      .description,
    '',
  );
  assert.throws(() => productChanges(product, values));
  assert.deepEqual(
    productChanges(product, { ...values, sellingPrice: 35000 }),
    { sellingPrice: 35000 },
  );
  assert.deepEqual(productChanges({ ...product, description: 'Old' }, values), {
    description: null,
  });
  assert.deepEqual(productChanges(product, { ...values, imageUrl: '' }), {
    imageUrl: '',
  });
  assert.throws(() =>
    productChanges(product, {
      ...values,
      description: undefined,
      imageUrl: undefined,
    }),
  );

  const calls = [];
  let response = { data: product };
  apiClient.defaults.adapter = async (config) => {
    calls.push({
      method: config.method,
      url: config.url,
      params: config.params,
      body: config.data ? JSON.parse(config.data) : undefined,
      authorization: config.headers.get('Authorization'),
    });
    return {
      data: response,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
  const signal = new AbortController().signal;
  response = { data: [product], meta: { page: 1, limit: 20, total: 1 } };
  await api.listProducts(
    'offline-test',
    { search: 'cà phê', category: 'DRINK', status: 'UNAVAILABLE' },
    1,
    signal,
  );
  assert.deepEqual(calls.at(-1).params, {
    search: 'cà phê',
    category: 'DRINK',
    status: 'UNAVAILABLE',
    page: 1,
    limit: 20,
  });
  response = { data: product };
  await api.readProduct('offline-test', product.id, signal);
  await api.createProduct('offline-test', values);
  await api.updateProduct('offline-test', product.id, { sellingPrice: 35000 });
  await api.changeProductStatus('offline-test', product.id, {
    status: 'UNAVAILABLE',
  });
  assert.deepEqual(
    calls.map(({ method, url }) => `${method} ${url}`),
    [
      'get /products',
      `get /products/${product.id}`,
      'post /products',
      `patch /products/${product.id}`,
      `patch /products/${product.id}/status`,
    ],
  );
  assert.deepEqual(calls[3].body, { sellingPrice: 35000 });
  assert.deepEqual(calls[4].body, { status: 'UNAVAILABLE' });
  assert.ok(
    calls.every(({ authorization }) => authorization === 'Bearer offline-test'),
  );
  await assert.rejects(api.updateProduct('offline-test', product.id, {}));
  await assert.rejects(
    api.updateProduct('offline-test', product.id, { name: undefined }),
  );
  assert.equal(calls.length, 5);
  for (const invalid of [
    null,
    { data: null },
    { data: { ...product, sellingPrice: 0 } },
    { data: { ...product, category: 'OTHER' } },
    { data: { ...product, description: undefined } },
  ]) {
    response = invalid;
    await assert.rejects(api.readProduct('offline-test', product.id, signal));
  }
  response = { data: [product], meta: { page: 1, limit: 101, total: 1 } };
  await assert.rejects(
    api.listProducts(
      'offline-test',
      { search: '', category: '', status: '' },
      1,
      signal,
    ),
  );
  for (const code of [
    'UNAUTHORIZED',
    'ACCOUNT_LOCKED',
    'FORBIDDEN',
    'PRODUCT_NOT_FOUND',
    'VALIDATION_ERROR',
    'DEPENDENCY_UNAVAILABLE',
    'INTERNAL_SERVER_ERROR',
  ]) {
    const message = describeMenuError({
      isAxiosError: true,
      response: {
        data: {
          error: { code, message: 'RAW_ERROR_MUST_NOT_RENDER', details: null },
        },
      },
    });
    assert.ok(
      message.length > 0 && !message.includes('RAW_ERROR_MUST_NOT_RENDER'),
    );
    assert.ok(!message.includes('User Service'));
    handleError({
      isAxiosError: true,
      response: { data: { error: { code } } },
    });
  }
  assert.equal(
    sessionNotices.length,
    3,
    'Only UNAUTHORIZED, ACCOUNT_LOCKED and FORBIDDEN end the session',
  );
  console.log(
    'PASS: Menu Unicode/price/null/patch validation, five public API operations, bearer headers, response boundaries and error-code mapping (offline).',
  );
} finally {
  await server.close();
}
