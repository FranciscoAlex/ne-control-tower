import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, Paper, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import PageUrlBanner from './PageUrlBanner';
import SharedFilePicker from './SharedFilePicker';
import { Check, FileText, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'}/investor-content`;

type InvestorDocument = {
  id?: number;
  year: number;
  title: string;
  documentUrl: string;
  category: string;
};

const CATEGORIES = ['Documento', 'PDF', 'Excel', 'Outro'];

// ---- Generic document row card ----
function DocRow({ label, url }: { label: string; url: string }) {
  if (!url) return null;
  return (
    <Chip
      icon={<FileText size={13} />}
      label={label}
      component="a"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      clickable
      size="small"
      sx={{ fontWeight: 600, fontSize: '0.7rem' }}
    />
  );
}

// ---- Document Card (grid card + edit dialog) ----
function DocumentCard({ item, onSave, onDelete }: {
  item: InvestorDocument;
  onSave: (i: InvestorDocument) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<InvestorDocument>(item);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => { setDraft(item); }, [item]);

  const handleOpen = () => { setDraft({ ...item }); setDialogOpen(true); };
  const handleClose = () => { setDialogOpen(false); setMsg(null); setConfirmDelete(false); };

  const handleSave = async () => {
    try {
      setSaving(true);
      await onSave(draft);
      handleClose();
    } catch { setMsg({ type: 'error', text: 'Erro ao guardar.' }); }
    finally { setSaving(false); }
  };

  return (
    <>
      {/* Visual grid card */}
      <Paper
        elevation={0}
        onClick={handleOpen}
        sx={{
          p: 2.5,
          border: '1px solid #e2e8f0',
          borderLeft: `4px solid #164993`,
          borderRadius: 3,
          cursor: 'pointer',
          position: 'relative',
          bgcolor: '#fafafa',
          transition: 'box-shadow 0.15s, background-color 0.15s',
          '&:hover': { boxShadow: '0 2px 12px rgba(22,73,147,0.10)', bgcolor: 'white' },
        }}
      >
        {/* action buttons */}
        <Tooltip title="Editar" sx={{ position: 'absolute', top: 8, right: 8 }}>
          <IconButton size="small" onClick={e => { e.stopPropagation(); handleOpen(); }} sx={{ bgcolor: '#f1f5f9', '&:hover': { bgcolor: '#e2e8f0' } }}>
            <Pencil size={13} />
          </IconButton>
        </Tooltip>

        {/* year badge */}
        <Chip
          label={String(item.year)}
          size="small"
          sx={{ height: 18, fontWeight: 700, fontSize: '0.65rem', bgcolor: '#eef4ff', color: '#164993', mb: 1 }}
        />

        {/* title */}
        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', pr: 7, mb: 1, lineHeight: 1.35 }}>
          {item.title || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Sem título</span>}
        </Typography>

        {/* chips row */}
        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
          <Chip
            label={item.category}
            size="small"
            sx={{ height: 18, fontWeight: 600, fontSize: '0.65rem', bgcolor: '#eff6ff', color: '#1d4ed8' }}
          />
        </Stack>

      </Paper>

      {/* Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <FileText size={18} color="#164993" />
            <span>{item.id ? 'Editar Documento' : 'Novo Documento'}</span>
          </Stack>
        </DialogTitle>
        <DialogContent>
          {msg && <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mb: 2, mt: 1, borderRadius: 2 }}>{msg.text}</Alert>}
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Título *"
              value={draft.title}
              onChange={e => setDraft(p => ({ ...p, title: e.target.value }))}
              size="small"
              fullWidth
              autoFocus
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Ano"
                type="number"
                value={draft.year}
                onChange={e => setDraft(p => ({ ...p, year: Number(e.target.value) }))}
                size="small"
                sx={{ minWidth: 110 }}
              />
              <TextField
                select
                label="Categoria"
                value={draft.category}
                onChange={e => setDraft(p => ({ ...p, category: e.target.value }))}
                size="small"
                fullWidth
                SelectProps={{ native: true }}
              >
                {CATEGORIES.map(t => <option key={t} value={t}>{t}</option>)}
              </TextField>
            </Stack>
            {draft.documentUrl && (
              <Stack direction="row" alignItems="center" spacing={0.5} sx={{ bgcolor: '#f8fafc', borderRadius: 2, px: 1.5, py: 0.75 }}>
                <FileText size={14} color="#64748b" />
                <Typography variant="caption" sx={{ fontWeight: 600, color: '#475569', flex: 1 }}>
                  {draft.documentUrl.split('/').pop() || draft.documentUrl}
                </Typography>
                <Tooltip title="Remover documento">
                  <IconButton size="small" onClick={() => setDraft(p => ({ ...p, documentUrl: '' }))} sx={{ p: 0.25 }}>
                    <X size={13} />
                  </IconButton>
                </Tooltip>
              </Stack>
            )}
            <Button
              size="small"
              variant="outlined"
              startIcon={<Upload size={13} />}
              onClick={() => setPickerOpen(true)}
              sx={{ borderRadius: 2, textTransform: 'none', borderStyle: 'dashed', color: '#64748b', borderColor: '#cbd5e1', alignSelf: 'flex-start' }}
            >
              Biblioteca
            </Button>
            <SharedFilePicker
              open={pickerOpen}
              onClose={() => setPickerOpen(false)}
              onSelect={f => { setDraft(p => ({ ...p, documentUrl: f.url })); setPickerOpen(false); }}
            />
          </Stack>

          {confirmDelete && (
            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
              Tem a certeza? Esta acção não pode ser desfeita.
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Button size="small" color="error" variant="contained" onClick={() => { onDelete(item.id!); handleClose(); }} sx={{ textTransform: 'none' }}>
                  Sim, remover
                </Button>
                <Button size="small" onClick={() => setConfirmDelete(false)} sx={{ textTransform: 'none' }}>
                  Cancelar
                </Button>
              </Stack>
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {item.id && !confirmDelete && (
            <Button
              color="error"
              startIcon={<Trash2 size={14} />}
              onClick={() => setConfirmDelete(true)}
              sx={{ textTransform: 'none', mr: 'auto' }}
            >
              Remover
            </Button>
          )}
          <Button onClick={handleClose} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving || !draft.title.trim()}
            startIcon={saving ? <CircularProgress size={13} color="inherit" /> : <Check size={14} />}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
          >
            Guardar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

// ---- New form ----
function NewDocumentForm({ onSubmit, onCancel }: { onSubmit: (i: InvestorDocument) => Promise<void>; onCancel: () => void }) {
  const [data, setData] = useState<InvestorDocument>({ year: new Date().getFullYear(), title: '', documentUrl: '', category: 'Documento' });
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [err, setErr] = useState('');
  const submit = async () => {
    if (!data.title.trim()) { setErr('Título obrigatório.'); return; }
    try { setSaving(true); await onSubmit(data); } catch { setErr('Erro ao criar.'); } finally { setSaving(false); }
  };
  return (
    <Paper sx={{ p: 3, mb: 3, borderRadius: 4, border: '2px dashed #164993', bgcolor: '#f9fbff' }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#164993', mb: 2 }}>Novo Documento de Apoio</Typography>
      <Stack spacing={2}>
        <TextField label="Título *" value={data.title} onChange={e => setData(p => ({ ...p, title: e.target.value }))} size="small" fullWidth autoFocus />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField label="Ano" type="number" value={data.year} onChange={e => setData(p => ({ ...p, year: Number(e.target.value) }))} size="small" sx={{ minWidth: 110 }} />
          <TextField select label="Categoria" value={data.category} onChange={e => setData(p => ({ ...p, category: e.target.value }))} size="small" sx={{ minWidth: 240 }} SelectProps={{ native: true }}>
            {CATEGORIES.map(t => <option key={t} value={t}>{t}</option>)}
          </TextField>
        </Stack>
        {/* File picker */}
        {data.documentUrl ? (
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ bgcolor: '#f0fdf4', borderRadius: 2, px: 1.5, py: 0.75, border: '1px solid #bbf7d0' }}>
            <FileText size={14} color="#16a34a" />
            <Typography variant="caption" sx={{ fontWeight: 600, color: '#166534', flex: 1 }}>
              {data.documentUrl.split('/').pop() || data.documentUrl}
            </Typography>
            <Tooltip title="Remover documento">
              <IconButton size="small" onClick={() => setData(p => ({ ...p, documentUrl: '' }))} sx={{ p: 0.25 }}>
                <X size={13} />
              </IconButton>
            </Tooltip>
          </Stack>
        ) : null}
        <Button
          size="small"
          variant="outlined"
          startIcon={<Upload size={13} />}
          onClick={() => setPickerOpen(true)}
          sx={{ borderRadius: 2, textTransform: 'none', borderStyle: 'dashed', color: '#164993', borderColor: '#164993', alignSelf: 'flex-start' }}
        >
          {data.documentUrl ? 'Substituir ficheiro' : 'Anexar ficheiro (PDF, Excel, etc.)'}
        </Button>
        <SharedFilePicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={f => { setData(p => ({ ...p, documentUrl: f.url })); setPickerOpen(false); }}
          title="Selecionar Ficheiro do Relatório"
        />
        {err && <Alert severity="error" sx={{ borderRadius: 2 }}>{err}</Alert>}
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={submit} disabled={saving || !data.title.trim()} startIcon={saving ? <CircularProgress size={13} /> : <Check size={13} />} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>Criar</Button>
          <Button onClick={onCancel} startIcon={<X size={13} />} sx={{ borderRadius: 2, textTransform: 'none' }}>Cancelar</Button>
        </Stack>
      </Stack>
    </Paper>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function InvestorDocumentsEditor() {
  const [documents, setDocuments] = useState<InvestorDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNewDocument, setShowNewDocument] = useState(false);

  const fetchDocuments = async () => {
    try {
      const r = await fetch(`${API_BASE}/investor-documents`);
      if (!r.ok) throw new Error('Erro ao carregar documentos.');
      const data = await r.json();
      setDocuments(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const saveDocument = async (doc: InvestorDocument) => {
    const isNew = !doc.id;
    const url = isNew ? `${API_BASE}/investor-documents` : `${API_BASE}/investor-documents/${doc.id}`;
    const r = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc),
    });
    if (!r.ok) throw new Error('Falha ao guardar.');
    await fetchDocuments();
    if (isNew) setShowNewDocument(false);
  };

  const deleteDocument = async (id: number) => {
    const r = await fetch(`${API_BASE}/investor-documents/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Falha ao remover.');
    await fetchDocuments();
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress sx={{ color: '#164993' }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4, maxWidth: 800, mx: 'auto' }}>
        <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto', p: { xs: 2, md: 4 } }}>
      <PageUrlBanner urls={{ path: '/documentos-investidor', label: 'Documentos de Apoio ao Investidor' }} />

      {/* Documentos */}
      <Box sx={{ mb: 6 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#164993', display: 'flex', alignItems: 'center', gap: 1 }}>
              <FileText size={20} />
              Documentos de Apoio
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Faça a gestão dos documentos de apoio aos investidores.
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<Plus size={16} />}
            onClick={() => setShowNewDocument(true)}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
          >
            Novo Documento
          </Button>
        </Stack>

        {showNewDocument && <NewDocumentForm onSubmit={saveDocument} onCancel={() => setShowNewDocument(false)} />}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' }, gap: 2 }}>
          {documents.map(s => (
            <DocumentCard key={s.id} item={s} onSave={saveDocument} onDelete={deleteDocument} />
          ))}
          {documents.length === 0 && !showNewDocument && (
            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3, gridColumn: '1 / -1', bgcolor: '#f8fafc', border: '1px dashed #cbd5e1' }}>
              <Typography variant="body2" sx={{ color: '#64748b' }}>Nenhum documento registado.</Typography>
            </Paper>
          )}
        </Box>
      </Box>
    </Box>
  );
}
