import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, IconButton, InputAdornment, Stack, Table, TableBody, TableCell, TableHead, TableRow,
  TextField, Tooltip, Typography,
} from '@mui/material';
import type { TextFieldProps } from '@mui/material';
import { Eye, EyeOff, KeyRound, RefreshCw, ShieldCheck, ShieldOff, UserPlus } from 'lucide-react';

// Account management. Calls /api/v1/admin/users (ADMIN only); the session token is added by main.tsx.
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const USERS_API = `${API_BASE}/admin/users`;

type User = {
  id: number; username: string; email: string; fullName?: string;
  roles: string[]; lastLoginAt?: string | null;
};

const empty = { fullName: '', email: '', password: '', admin: false };

// Username is generated from the full name (not editable): "Edilson Ferraz" -> "edilson.ferraz".
// First + last name, lowercase, no accents; a number is added if it is already taken.
function makeUsername(fullName: string, taken: string[]): string {
  const parts = fullName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  const base = parts.length > 1 ? `${parts[0]}.${parts[parts.length - 1]}` : parts[0];
  let name = base, n = 2;
  while (taken.includes(name)) name = `${base}${n++}`;
  return name;
}

/** Password input, masked by default, with an eye button to show or hide what was typed. */
function PasswordField(props: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      InputProps={{
        ...props.InputProps,
        endAdornment: (
          <InputAdornment position="end">
            <Tooltip title={visible ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}>
              <IconButton
                size="small"
                edge="end"
                aria-label={visible ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                onClick={() => setVisible(v => !v)}
                onMouseDown={e => e.preventDefault()}
              >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </IconButton>
            </Tooltip>
          </InputAdornment>
        ),
      }}
    />
  );
}

async function errorText(res: Response): Promise<string> {
  const b = await res.json().catch(() => null);
  return b?.message || b?.error || `Erro ${res.status}`;
}

export default function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ ...empty });
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);   // account whose password is being reset
  const [resetPw, setResetPw] = useState('');
  const [saving, setSaving] = useState(false);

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

  const username = makeUsername(form.fullName, users.map(u => u.username.toLowerCase()));

  const create = async () => {
    setMsg(null);
    const res = await fetch(USERS_API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, username }),
    });
    if (!res.ok) { setMsg({ type: 'error', text: await errorText(res) }); return; }
    setMsg({ type: 'success', text: `Conta criada. Nome de utilizador: "${username}".` });
    setForm({ ...empty });
    load();
  };

  const closeReset = () => { setResetUser(null); setResetPw(''); };   // never keep the typed password

  const saveReset = async () => {
    if (!resetUser || resetPw.length < 10) return;
    setSaving(true);
    try {
      const res = await fetch(`${USERS_API}/${resetUser.id}/password`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: resetPw }),
      });
      setMsg(res.ok ? { type: 'success', text: `Palavra-passe de "${resetUser.username}" alterada.` } : { type: 'error', text: await errorText(res) });
    } finally {
      setSaving(false);
      closeReset();
    }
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
  const canCreate = form.fullName.trim() && username && form.email.trim() && form.password.length >= 10;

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
                  <Tooltip title="Redefinir palavra-passe"><IconButton size="small" onClick={() => { setResetPw(''); setResetUser(u); }}><KeyRound size={16} /></IconButton></Tooltip>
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
          <TextField size="small" fullWidth label="Nome de utilizador (gerado automaticamente)" value={username}
            InputProps={{ readOnly: true }} helperText="Gerado a partir do nome; é com ele que a pessoa inicia sessão." />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField size="small" fullWidth type="email" label="E-mail" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <PasswordField size="small" fullWidth label="Palavra-passe (mín. 10)" autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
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

      <Dialog open={!!resetUser} onClose={saving ? undefined : closeReset} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Redefinir palavra-passe</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Conta: <strong>{resetUser?.username}</strong>{resetUser?.fullName ? ` (${resetUser.fullName})` : ''}
          </Typography>
          <PasswordField
            autoFocus
            fullWidth
            size="small"
            label="Nova palavra-passe"
            autoComplete="new-password"
            value={resetPw}
            onChange={e => setResetPw(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && resetPw.length >= 10) saveReset(); }}
            error={resetPw.length > 0 && resetPw.length < 10}
            helperText={resetPw.length > 0 && resetPw.length < 10 ? `Faltam ${10 - resetPw.length} caracteres (mínimo 10).` : 'Mínimo 10 caracteres.'}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeReset} disabled={saving} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button variant="contained" onClick={saveReset} disabled={saving || resetPw.length < 10}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
            {saving ? 'A guardar…' : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
