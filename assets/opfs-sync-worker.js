// SPDX-License-Identifier: AGPL-3.0-only
// Worker fino do OPFS sync: createSyncAccessHandle so existe em
// Dedicated Worker. A logica auditada vive em opfs-sync-core.js.
import { criarManipuladorOpfsSync } from './opfs-sync-core.js?v=1.2.124';
const tratar = criarManipuladorOpfsSync({ storage: navigator.storage });
self.onmessage = async ev => {
  const resp = await tratar(ev.data || {});
  if (resp.buffer instanceof ArrayBuffer)
    self.postMessage(resp, [resp.buffer]);
  else self.postMessage(resp);
};
self.addEventListener('close', () => tratar.fecharTodos());
