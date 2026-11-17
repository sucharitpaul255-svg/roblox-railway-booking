// Swift Rail TTC linking client: browser UI only. Secret remains on the Roblox server.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let csrf = '';
  const message = (text, isError = false) => {
    $('message').textContent = String(text);
    $('message').style.borderColor = isError ? '#de6c73' : '#30516a';
  };
  async function request(path, method = 'GET', data) {
    const response = await fetch(path, {
      method, credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    const value = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(value.error || 'Request failed (HTTP ' + response.status + ')');
    return value;
  }
  async function session() {
    try {
      const me = await request('/api/me');
      if (!me.user) throw new Error('Sign in first.');
      csrf = me.csrf || '';
      if (!csrf) throw new Error('Could not load session CSRF token. Sign in again.');
      $('auth').textContent = 'Signed in as ' + String(me.user.username || 'Discord member');
      await status();
    } catch (err) {
      $('auth').replaceChildren();
      const link = document.createElement('a');
      link.href = '/auth/discord';
      link.className = 'action';
      link.textContent = 'Sign in with Discord';
      $('auth').append(link);
      message(err.message + ' Use the Discord sign-in above.', true);
    }
  }
  async function status() {
    if (!csrf) return message('Please sign in with Discord first.', true);
    try {
      const result = await request('/api/ttc/link/status');
      message((result.linked ? 'Linked Roblox: @' + result.robloxUsername + ' (' + result.robloxUserId + ')' : 'No Roblox account linked yet.') +
        '\nTTC role: ' + (result.eligible ? 'VERIFIED ✓' : (result.roleConfigured ? 'NOT GRANTED' : 'NOT CONFIGURED')) +
        '\nAfter linking, return to Roblox and press CHECK TTC ACCESS.');
    } catch (err) { message(err.message, true); }
  }
  $('link').addEventListener('click', async () => {
    const code = $('code').value.trim().toUpperCase().replace(/[\s-]/g, '');
    if (!/^[A-F0-9]{10}$/.test(code)) return message('Enter the exact 10-character code displayed by Roblox.', true);
    $('link').disabled = true;
    try {
      const result = await request('/api/ttc/link/confirm', 'POST', { code });
      message('SUCCESS! Discord TTC role verified. Linked to Roblox @' + result.robloxUsername + '.\nReturn to Roblox and choose CHECK TTC ACCESS.');
      $('code').value = '';
    } catch (err) { message(err.message, true); }
    finally { $('link').disabled = false; }
  });
  $('status').addEventListener('click', status);
  session();
})();
