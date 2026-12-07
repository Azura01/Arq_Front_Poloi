import type { MountFn, MountProps, RemoteModule } from '@novamarket/contracts';
import './components/nm-account-page';
import './components/nm-user-menu';
import { getAccountService } from './services';

type PropsElement = HTMLElement & Partial<MountProps>;

/**
 * Adapter para Web Components: crear el elemento, asignar propiedades y
 * agregarlo al contenedor. Las actualizaciones son asignaciones de propiedades.
 */
function toMountFn(tagName: 'nm-account-page' | 'nm-user-menu'): MountFn {
  return (container, props) => {
    getAccountService(); // garantiza la restauración de sesión y la escucha de order:placed
    const element = document.createElement(tagName) as PropsElement;
    Object.assign(element, props);
    container.append(element);

    return {
      update(next) {
        Object.assign(element, next);
      },
      unmount() {
        element.remove();
      },
    };
  };
}

const mount = toMountFn('nm-account-page');

const remote: RemoteModule = {
  name: 'account',
  version: '1.0.0',
  mount,
  widgets: {
    userMenu: toMountFn('nm-user-menu'),
  },
};

export default remote;
export { mount };
