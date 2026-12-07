import { describe, it } from 'vitest';
import { verifyRemoteContract } from '@novamarket/contracts/testing';
import remote from './remoteEntry';

/**
 * Prueba de contrato: se ejecuta en el pipeline de ESTE dominio y garantiza, antes de
 * desplegar, que el Shell podrá cargar, montar, actualizar y desmontar el remoto.
 */
describe('contrato público del remoto "account"', () => {
  it('cumple RemoteModule: mount/update/unmount y widgets comprometidos', async () => {
    await verifyRemoteContract(remote, {
      expectedName: 'account',
      expectedWidgets: ['userMenu'],
      basePath: '/cuenta',
    });
  });
});
