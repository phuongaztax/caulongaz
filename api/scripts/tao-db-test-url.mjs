/** URL database test: giống DATABASE_URL nhưng tên database là caulongdb_test */
export function urlDbTest(urlGoc = process.env.DATABASE_URL) {
  if (!urlGoc) throw new Error('Thiếu DATABASE_URL');
  const u = new URL(urlGoc);
  u.pathname = '/caulongdb_test';
  return u.toString();
}
