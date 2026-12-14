// Offline account fixture: the tests never contact accounts or payment services.
export function createClient() {
  const result = () => ({ data: null, error: null });
  const query = new Proxy({}, { get: (_target, name) => name === 'then' ? (resolve) => Promise.resolve(result()).then(resolve) : () => query });
  return {
    auth: {
      onAuthStateChange(callback) {
        let active = true;
        queueMicrotask(() => { if (active) callback('INITIAL_SESSION', globalThis.__testSession || null); });
        return { data: { subscription: { unsubscribe() { active = false; } } } };
      },
      getUser: async () => ({ data: { user: globalThis.__testSession?.user || null }, error: null }),
      getSession: async () => ({ data: { session: globalThis.__testSession || null }, error: null }),
      signInWithPassword: async () => ({ error: { message: 'Invalid login credentials' } }),
      signOut: async () => result(),
    },
    from: () => query,
  };
}
