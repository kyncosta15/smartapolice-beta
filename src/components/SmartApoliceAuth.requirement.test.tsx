import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SmartApoliceAuth from '@/components/SmartApoliceAuth';

const login = vi.fn(async () => ({ success: true }));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, profile: null, isLoading: false, login, register: vi.fn() }),
}));
vi.mock('@/hooks/useSystemStatus', () => ({
  useSystemStatus: () => ({ status: 'operational', message: '' }),
}));
vi.mock('@/hooks/useClienteLookup', () => ({
  useClienteLookup: () => ({
    result: { loading: false, found: false, alreadyRegistered: false, name: null },
    searchByDocument: vi.fn(),
    reset: vi.fn(),
  }),
}));
// A cena usa WebGL, que não existe no ambiente de teste.
vi.mock('@/components/brand/OperationArt', () => ({
  OperationArt: ({ children }: { children?: React.ReactNode }) => <aside>{children}</aside>,
}));

const open = () =>
  render(
    <MemoryRouter>
      <SmartApoliceAuth />
    </MemoryRouter>,
  );

describe('A entrada tem uma tela só, com entrar e criar conta no mesmo painel', () => {
  it('O visitante vê o título da cena e o formulário de entrar na mesma tela', () => {
    open();
    expect(screen.getByText(/Transforme a gestão/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('link', { name: 'Status do sistema' })).toHaveAttribute('href', '/status');
  });

  it('O visitante mostra e oculta a senha digitada', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
  });

  it('O visitante entra com o e-mail e a senha que digitou', async () => {
    open();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@exemplo.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'segredo1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(login).toHaveBeenCalledWith('ana@exemplo.com', 'segredo1'));
  });

  it('O visitante abre o cadastro no mesmo painel e volta para entrar pelo botão Voltar', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(screen.getByRole('heading', { name: 'Crie sua conta' })).toBeInTheDocument();
    expect(screen.getByText(/Transforme a gestão/)).toBeInTheDocument();
    expect(screen.getByLabelText('CPF *')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument();
  });
});
