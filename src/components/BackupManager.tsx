import { useEffect, useState, useCallback } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  Chip,
} from '@mui/material';
import {
  DatabaseBackup,
  RefreshCw,
  Trash2,
  RotateCcw,
  Play,
  AlertTriangle,
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const BACKUP_API = `${API_BASE}/admin/backups`;

type Backup = {
  filename: string;
  sizeBytes: number;
  createdAt: string;
};

function formatBytes(bytes: number): string {
  if (!bytes) return '–';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  if (!iso) return '–';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-PT');
}

function parseFilenameDate(filename: string): string {
  const m = filename.match(/backup_(\d{4}-\d{2}-\d{2})_(\d{2}-\d{2}-\d{2})/);
  if (!m) return filename;
  return `${m[1]} ${m[2].replace(/-/g, ':')}`;
}

// ---------------------------------------------------------------------------
// Confirm dialog for destructive actions
// ---------------------------------------------------------------------------
function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  danger,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 800 }}>
        <Stack direction="row" alignItems="center" gap={1}>
          <AlertTriangle size={20} color={danger ? '#ef4444' : undefined} />
          {title}
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">{message}</Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} color="inherit">Cancelar</Button>
        <Button
          variant="contained"
          color={danger ? 'error' : 'primary'}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function BackupManager() {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmRestore, setConfirmRestore] = useState<Backup | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Backup | null>(null);

  const loadBackups = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(BACKUP_API);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: Backup[] = await res.json();
      setBackups(data);
    } catch {
      setMessage({ type: 'error', text: 'Não foi possível carregar a lista de backups.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadBackups(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTrigger = async () => {
    setTriggering(true);
    setMessage(null);
    try {
      const res = await fetch(`${BACKUP_API}/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const result = await res.json();
      setMessage({ type: 'success', text: `Backup criado: ${result.filename} (${formatBytes(result.sizeBytes)})` });
      await loadBackups();
    } catch (err: any) {
      setMessage({ type: 'error', text: `Falha ao criar backup: ${err.message}` });
    } finally {
      setTriggering(false);
    }
  };

  const handleRestore = async (backup: Backup) => {
    setConfirmRestore(null);
    setActionLoading(backup.filename);
    setMessage(null);
    try {
      const res = await fetch(`${BACKUP_API}/${encodeURIComponent(backup.filename)}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      setMessage({ type: 'success', text: `Base de dados restaurada a partir de: ${backup.filename}` });
    } catch (err: any) {
      setMessage({ type: 'error', text: `Falha ao restaurar: ${err.message}` });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (backup: Backup) => {
    setConfirmDelete(null);
    setActionLoading(backup.filename);
    setMessage(null);
    try {
      const res = await fetch(`${BACKUP_API}/${encodeURIComponent(backup.filename)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setBackups(prev => prev.filter(b => b.filename !== backup.filename));
      setMessage({ type: 'success', text: `Backup eliminado: ${backup.filename}` });
    } catch (err: any) {
      setMessage({ type: 'error', text: `Falha ao eliminar: ${err.message}` });
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="center" gap={1.5}>
          <DatabaseBackup size={28} color="#1e293b" />
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              Backups da Base de Dados
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Backups automáticos diários às 02:00 · Armazenados em disco junto aos ficheiros de upload
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" gap={1}>
          <Button
            variant="outlined"
            size="small"
            startIcon={loading ? <CircularProgress size={14} /> : <RefreshCw size={16} />}
            onClick={loadBackups}
            disabled={loading}
          >
            Actualizar
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={triggering ? <CircularProgress size={14} color="inherit" /> : <Play size={16} />}
            onClick={handleTrigger}
            disabled={triggering}
          >
            Criar Backup Agora
          </Button>
        </Stack>
      </Stack>

      {/* Alert */}
      {message && (
        <Alert severity={message.type} onClose={() => setMessage(null)} sx={{ mb: 2, borderRadius: 2 }}>
          {message.text}
        </Alert>
      )}

      {/* Backup list */}
      {loading ? (
        <Box sx={{ py: 8, textAlign: 'center' }}>
          <CircularProgress />
          <Typography color="text.secondary" sx={{ mt: 2 }}>A carregar backups…</Typography>
        </Box>
      ) : backups.length === 0 ? (
        <Paper
          elevation={0}
          sx={{ p: 6, textAlign: 'center', borderRadius: 4, border: '1px dashed #cbd5e1', bgcolor: '#f8fafc' }}
        >
          <DatabaseBackup size={48} color="#94a3b8" style={{ marginBottom: 16 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Nenhum backup encontrado</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            O primeiro backup será criado automaticamente às 02:00. Pode também criar um agora.
          </Typography>
          <Button
            variant="contained"
            startIcon={triggering ? <CircularProgress size={14} color="inherit" /> : <Play size={16} />}
            onClick={handleTrigger}
            disabled={triggering}
          >
            Criar Backup Agora
          </Button>
        </Paper>
      ) : (
        <Paper elevation={0} sx={{ borderRadius: 4, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <Box sx={{ px: 3, py: 2, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b' }}>
                {backups.length} backup{backups.length !== 1 ? 's' : ''} disponível{backups.length !== 1 ? 'is' : ''}
              </Typography>
              <Chip
                label="Máx. 30 backups retidos automaticamente"
                size="small"
                sx={{ fontSize: 11, bgcolor: '#e0f2fe', color: '#0369a1', fontWeight: 600 }}
              />
            </Stack>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f8fafc' }}>
                  <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Ficheiro</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Data do Backup</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Tamanho</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Última modificação</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: '#475569' }}>Acções</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {backups.map((backup, idx) => {
                  const isNewest = idx === 0;
                  const busy = actionLoading === backup.filename;
                  return (
                    <TableRow
                      key={backup.filename}
                      sx={{
                        '&:last-child td': { border: 0 },
                        bgcolor: isNewest ? 'rgba(34,197,94,0.04)' : undefined,
                        '&:hover': { bgcolor: '#f8fafc' },
                      }}
                    >
                      <TableCell>
                        <Stack direction="row" alignItems="center" gap={1}>
                          <DatabaseBackup size={16} color="#64748b" />
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: 12, color: '#1e293b' }}>
                            {backup.filename}
                          </Typography>
                          {isNewest && (
                            <Chip label="mais recente" size="small" color="success" sx={{ fontSize: 10, height: 18, ml: 0.5 }} />
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12 }}>
                          {parseFilenameDate(backup.filename)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12 }}>
                          {formatBytes(backup.sizeBytes)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12 }}>
                          {formatDate(backup.createdAt)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" justifyContent="flex-end" gap={0.5}>
                          <Tooltip title="Restaurar base de dados a partir deste backup">
                            <span>
                              <IconButton size="small" color="primary" disabled={busy} onClick={() => setConfirmRestore(backup)}>
                                {busy ? <CircularProgress size={16} /> : <RotateCcw size={16} />}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Eliminar este backup">
                            <span>
                              <IconButton size="small" color="error" disabled={busy} onClick={() => setConfirmDelete(backup)}>
                                <Trash2 size={16} />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <Divider sx={{ my: 3 }} />
      <Alert severity="info" icon={<DatabaseBackup size={18} />} sx={{ borderRadius: 2 }}>
        <Typography variant="body2">
          <strong>Como funciona:</strong> O backup é executado diariamente às 02:00 usando{' '}
          <code>mysqldump</code>. Os ficheiros comprimidos (.sql.gz) são guardados em{' '}
          <code>{'{uploadDir}'}/backups/</code>. São mantidos automaticamente até 30 backups.
          A restauração substitui os dados actuais pela snapshot seleccionada.
        </Typography>
      </Alert>

      <ConfirmDialog
        open={!!confirmRestore}
        title="Confirmar Restauro"
        message={`Tem a certeza que deseja restaurar a base de dados a partir de "${confirmRestore?.filename}"? Esta acção irá substituir todos os dados actuais. Não pode ser revertida.`}
        confirmLabel="Restaurar"
        onConfirm={() => confirmRestore && handleRestore(confirmRestore)}
        onCancel={() => setConfirmRestore(null)}
        danger
      />

      <ConfirmDialog
        open={!!confirmDelete}
        title="Eliminar Backup"
        message={`Tem a certeza que deseja eliminar permanentemente "${confirmDelete?.filename}"?`}
        confirmLabel="Eliminar"
        onConfirm={() => confirmDelete && handleDelete(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
        danger
      />
    </Box>
  );
}

