/** Modo aislado del equipo Clientes. */
import '@novamarket/design-tokens/tokens.css';
import remote from './remoteEntry';

const basePath = '/cuenta';
const navigate = (to: string) => page.update({ basePath, pathname: to, navigate });
const page = remote.mount(document.getElementById('app')!, {
  basePath,
  pathname: basePath,
  navigate,
});
remote.widgets!.userMenu!(document.getElementById('menu')!, {
  basePath,
  pathname: basePath,
  navigate,
});
