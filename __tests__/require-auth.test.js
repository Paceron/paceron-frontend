import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

let mockAuthState = { userId: 1, hydrated: true };
let mockPathname = '/teams/5';
let mockParams = { teamId: '5', tab: 'corredores' };
const mockRedirect = jest.fn(() => null);

jest.mock('../store/auth-store.js', () => ({
  useAuthStore: (selector) => selector(mockAuthState),
}));

jest.mock('expo-router', () => ({
  Redirect: (props) => mockRedirect(props),
  usePathname: () => mockPathname,
  useGlobalSearchParams: () => mockParams,
}));

const { RequireAuth } = require('../components/guards/require-auth.jsx');

describe('RequireAuth', () => {
  beforeEach(() => {
    mockAuthState = { userId: 1, hydrated: true };
    mockPathname = '/teams/5';
    mockParams = { teamId: '5', tab: 'corredores' };
    mockRedirect.mockClear();
  });

  test('no redirige ni renderiza contenido antes de hidratar la sesión', () => {
    mockAuthState = { userId: null, hydrated: false };
    const { queryByText } = render(<RequireAuth><Text>contenido</Text></RequireAuth>);

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(queryByText('contenido')).toBeNull();
  });

  test('manda a login conservando el destino completo', () => {
    mockAuthState = { userId: null, hydrated: true };
    const { queryByText } = render(<RequireAuth><Text>contenido</Text></RequireAuth>);

    expect(queryByText('contenido')).toBeNull();
    expect(mockRedirect).toHaveBeenCalledWith({
      href: {
        pathname: '/login',
        params: { returnTo: '/teams/5?tab=corredores' },
      },
    });
  });

  test('renderiza el contenido con sesión hidratada', () => {
    const { getByText } = render(<RequireAuth><Text>contenido</Text></RequireAuth>);

    expect(getByText('contenido')).toBeTruthy();
    expect(mockRedirect).not.toHaveBeenCalled();
  });
});
