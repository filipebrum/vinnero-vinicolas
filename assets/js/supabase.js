/* ==========================================================================
   Vinnero Vinícolas — Cliente Supabase Isolado
   Conecta ao projeto Supabase Vinnero sem interferir nas tabelas de restaurantes.
   ========================================================================== */

window.VinneroSupabase = (function () {
  var DEFAULT_SUPABASE_URL = 'https://jooagqrgwgtxrmldvwcf.supabase.co';
  var DEFAULT_SUPABASE_ANON_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Impvb2FncXJnd2d0eHJtbGR2d2NmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMzIzMDcsImV4cCI6MjEwODgwODMwN30.6v9s9gMfQUMQM-CJdcXQdGzGhJdBkYAxDmLxnUmwpsc';

  var STORAGE_BUCKET = 'winery-media';
  var clientInstance = null;

  function getCredentials() {
    var storedUrl = '';
    var storedKey = '';
    try {
      storedUrl = localStorage.getItem('vinnero_wineries_supabase_url') || '';
      storedKey = localStorage.getItem('vinnero_wineries_supabase_key') || '';
    } catch (e) {}
    return {
      url: (storedUrl || DEFAULT_SUPABASE_URL).trim().replace(/\/+$/, ''),
      key: (storedKey || DEFAULT_SUPABASE_ANON_KEY).trim()
    };
  }

  function getClient() {
    if (clientInstance) return clientInstance;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Biblioteca @supabase/supabase-js não foi carregada.');
    }
    var creds = getCredentials();
    clientInstance = window.supabase.createClient(creds.url, creds.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'vinnero-wineries-auth'
      }
    });
    return clientInstance;
  }

  return {
    getClient: getClient,
    STORAGE_BUCKET: STORAGE_BUCKET
  };
})();
