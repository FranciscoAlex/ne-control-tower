import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, IconButton, Stack,
  Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import { KeyRound, RefreshCw, ShieldCheck, ShieldOff, UserPlus } from 'lucide-react';

// Account management. Calls /api/v1/admin/users (ADMIN only); the session token is added by main.tsx.
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const USERS_API = `${API_BASE}/admin/users`;

type User = {
  id: number; username: string; email: string; fullName?: string;
  roles: string[]; lastLoginAt?: string | null;
};

const empty = { fullName: '', username: '', email: '', password: '', admin: false };

async function errorText(res: Response): Promise<string> {
  const b = await res.json().catch(() => null);
  return b?.message || b?.error || `Erro ${res.status}`;
}

export default function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ ...empty });
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(USERS_API);
      if (!res.ok) throw new Error(await errorText(res));
      setUsers(await res.json());
    } catch (e) {
      setMsg({ type: 'error', text: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setMsg(null);
    const res = await fetch(USERS_API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    if (!res.ok) { setMsg({ type: 'error', text: await errorText(res) }); return; }
    setMsg({ type: 'success', text: `Conta "${form.username}" criada.` });
    setForm({ ...empty });
    load();
  };

  const resetPassword = async (u: User) => {
    const pw = window.prompt(`Nova palavra-passe para "${u.username}" (mínimo 10 caracteres):`);
    if (!pw) return;
    const res = await fetch(`${USERS_API}/${u.id}/password`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }),
    });
    setMsg(res.ok ? { type: 'success', text: `Palavra-passe de "${u.username}" alterada.` } : { type: 'error', text: await errorText(res) });
  };

  const toggleAdmin = async (u: User, admin: boolean) => {
    if (!window.confirm(admin ? `Dar permissão de administração a "${u.username}"?` : `Retirar a permissão de administração a "${u.username}"?`)) return;
    const res = await fetch(`${USERS_API}/${u.id}/admin`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ admin }),
    });
    if (!res.ok) { setMsg({ type: 'error', text: await errorText(res) }); return; }
    setMsg({ type: 'success', text: admin ? `"${u.username}" é agora administrador.` : `"${u.username}" deixou de ser administrador.` });
    load();
  };

  const isAdmin = (u: User) => u.roles?.includes('ADMIN');
  const canCreate = form.fullName.trim() && form.username.trim() && form.email.trim() && form.password.length >= 10;

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography fontWeight={800}>Contas de utilizador</Typography>
        <IconButton size="small" onClick={load} disabled={loading}><RefreshCw size={16} /></IconButton>
      </Stack>

      {msg && <Alert severity={msg.type} sx={{ mb: 2 }} onClose={() => setMsg(null)}>{msg.text}</Alert>}

      {loading ? <CircularProgress size={24} /> : (
        <Table size="small" sx={{ mb: 4 }}>
          <TableHead>
            <TableRow>
              <TableCell>Nome</TableCell><TableCell>Utilizador</TableCell><TableCell>E-mail</TableCell>
              <TableCell>Perfil</TableCell><TableCell>Último acesso</TableCell><TableCell align="right">Acções</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map(u => (
              <TableRow key={u.id}>
                <TableCell>{u.fullName || '–'}</TableCell>
                <TableCell>{u.username}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>{isAdmin(u) ? <Chip size="small" color="primary" label="Administrador" /> : <Chip size="small" label="Investidor" />}</TableCell>
                <TableCell>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('pt-PT') : '–'}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Redefinir palavra-passe"><IconButton size="small" onClick={() => resetPassword(u)}><KeyRound size={16} /></IconButton></Tooltip>
                  {isAdmin(u)
                    ? <Tooltip title="Retirar administração"><IconButton size="small" onClick={() => toggleAdmin(u, false)}><ShieldOff size={16} /></IconButton></Tooltip>
                    : <Tooltip title="Tornar administrador"><IconButton size="small" onClick={() => toggleAdmin(u, true)}><ShieldCheck size={16} /></IconButton></Tooltip>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Typography fontWeight={800} sx={{ mb: 1.5 }}>Criar nova conta</Typography>
      <Stack spacing={1.5}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField size="small" fullWidth label="Nome completo" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} />
          <TextField size="small" fullWidth label="Nome de utilizador" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField size="small" fullWidth type="email" label="E-mail" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <TextField size="small" fullWidth type="password" label="Palavra-passe (mín. 10)" autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        </Stack>
        <FormControlLabel
          control={<Checkbox checked={form.admin} onChange={e => setForm({ ...form, admin: e.target.checked })} />}
          label="Administrador (acesso a este painel)"
        />
        <Box>
          <Button variant="contained" startIcon={<UserPlus size={16} />} disabled={!canCreate} onClick={create}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
            Criar conta
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}
