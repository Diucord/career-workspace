// 첨부 파일 본문은 이 브라우저의 IndexedDB에만 저장한다. 서버·저장소로는 올라가지 않는다.
const DB = 'cw-files', STORE = 'blobs'
const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE)
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error)
})
const run = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open()
  return new Promise<T>((res, rej) => { const q = f(db.transaction(STORE, mode).objectStore(STORE)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) })
}
export const putFile = (id: string, b: Blob) => run('readwrite', (s) => s.put(b, id))
export const getFile = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(id))
export const delFile = (id: string) => run('readwrite', (s) => s.delete(id))
export const MAX_FILE = 25 * 1024 * 1024
