import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? 8081);
const users = new Map([
  ['librarian', { password: '123456', displayName: '图书管理员' }],
  ['reader', { password: '123456', displayName: '示例读者' }],
]);
const books = [
  { id: 'BK-1001', title: '深入理解计算机系统', author: 'Randal E. Bryant', category: '计算机', availableCopies: 3 },
  { id: 'BK-1002', title: '代码整洁之道', author: 'Robert C. Martin', category: '软件工程', availableCopies: 2 },
  { id: 'BK-1003', title: '人类简史', author: '尤瓦尔·赫拉利', category: '历史', availableCopies: 4 },
  { id: 'BK-1004', title: '三体', author: '刘慈欣', category: '科幻', availableCopies: 1 },
];
const loans = [];

function send(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function ok(response, data, message = 'success') {
  send(response, 200, { code: 200, message, data });
}

function fail(response, status, message) {
  send(response, status, { code: status, message, data: null });
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function currentUser(request) {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer demo-')) return undefined;
  return header.slice('Bearer demo-'.length);
}

function requireUser(request, response) {
  const username = currentUser(request);
  if (!username || !users.has(username)) {
    fail(response, 401, '请先登录');
    return undefined;
  }
  return username;
}

function bookView(book) {
  return { ...book, available: book.availableCopies > 0 };
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const { pathname } = url;

  try {
    if (request.method === 'GET' && pathname === '/api/health') {
      return ok(response, { status: 'UP' });
    }

    if (request.method === 'POST' && pathname === '/api/auth/login') {
      const { username, password } = await readJson(request);
      const user = users.get(username);
      if (!user || user.password !== password) return fail(response, 401, '用户名或密码错误');
      return ok(response, { token: `demo-${username}`, username, displayName: user.displayName }, '登录成功');
    }

    if (request.method === 'POST' && pathname === '/api/auth/register') {
      const { username, password, displayName } = await readJson(request);
      if (!username || !password) return fail(response, 400, '用户名和密码不能为空');
      if (users.has(username)) return fail(response, 409, '用户名已存在');
      users.set(username, { password, displayName: displayName || username });
      return ok(response, { token: `demo-${username}`, username, displayName: displayName || username }, '注册成功');
    }

    if (request.method === 'GET' && pathname === '/api/books') {
      const query = url.searchParams.get('query')?.trim().toLowerCase() ?? '';
      const category = url.searchParams.get('category')?.trim() ?? '';
      const result = books.filter((book) => {
        const matchedQuery = !query || [book.title, book.author, book.category].some((value) => value.toLowerCase().includes(query));
        return matchedQuery && (!category || book.category === category);
      }).map(bookView);
      return ok(response, result);
    }

    const bookMatch = pathname.match(/^\/api\/books\/([^/]+)$/);
    if (request.method === 'GET' && bookMatch) {
      const book = books.find((item) => item.id === decodeURIComponent(bookMatch[1]));
      if (!book) return fail(response, 404, '图书不存在');
      return ok(response, bookView(book));
    }

    if (request.method === 'POST' && pathname === '/api/loans') {
      const username = requireUser(request, response);
      if (!username) return;
      const { bookId, borrowerName } = await readJson(request);
      const book = books.find((item) => item.id === bookId);
      if (!book) return fail(response, 404, '图书不存在');
      if (book.availableCopies < 1) return fail(response, 409, '该图书暂无可借副本');
      book.availableCopies -= 1;
      const loan = {
        id: `LN-${String(loans.length + 1).padStart(4, '0')}`,
        bookId: book.id,
        bookTitle: book.title,
        borrowerName: borrowerName || users.get(username).displayName,
        username,
        status: 'BORROWED',
        borrowedAt: new Date().toISOString(),
      };
      loans.push(loan);
      return ok(response, loan, '借阅成功');
    }

    if (request.method === 'GET' && pathname === '/api/loans/mine') {
      const username = requireUser(request, response);
      if (!username) return;
      return ok(response, loans.filter((loan) => loan.username === username));
    }

    const returnMatch = pathname.match(/^\/api\/loans\/([^/]+)\/return$/);
    if (request.method === 'POST' && returnMatch) {
      const username = requireUser(request, response);
      if (!username) return;
      const loan = loans.find((item) => item.id === decodeURIComponent(returnMatch[1]));
      if (!loan) return fail(response, 404, '借阅记录不存在');
      if (loan.username !== username) return fail(response, 403, '无权归还此借阅记录');
      if (loan.status === 'RETURNED') return fail(response, 409, '图书已经归还');
      loan.status = 'RETURNED';
      loan.returnedAt = new Date().toISOString();
      const book = books.find((item) => item.id === loan.bookId);
      if (book) book.availableCopies += 1;
      return ok(response, loan, '归还成功');
    }

    return fail(response, 404, '接口不存在');
  } catch (error) {
    return fail(response, 400, error instanceof SyntaxError ? '请求体必须是 JSON' : '请求处理失败');
  }
});

server.listen(port, () => {
  console.log(`[library-backend] 已启动：http://localhost:${port}`);
});
