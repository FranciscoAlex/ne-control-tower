import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Drawer, IconButton, InputAdornment, MenuItem, Paper, Select,
  Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import PageUrlBanner from './PageUrlBanner';
import SharedFilePicker from './SharedFilePicker';
import {
  ArrowDownUp, CalendarDays, Check, FileText, Filter, Image,
  Pencil, Plus, Search, Trash2, Upload, X,
} from 'lucide-react';

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'}/investor-content`;

type Newsletter = {
  id?: number;
  title: string;
  description?: string;
  edition?: string;
  publicationDate?: string;
  documentUrl?: string;
  coverImageUrl?: string;
  year: number;
  isPublished?: boolean;
};

// ── inline quick-date cell ──────────────────────────────────────────────────
function QuickDate({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <TextField
        type="date"
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        size="small"
        autoFocus
        InputLabelProps={{ shrink: true }}
        sx={{ width: 150, '& .MuiInputBase-input': { fontSize: '0.78rem', py: 0.5 } }}
      />
    );
  }
  return (
    <Tooltip title="Clique para editar a data">
      <Stack direction="row" alignItems="center" spacing={0.5} onClick={() => setEditing(true)}
        sx={{ cursor: 'pointer', '&:hover .date-label': { color: '#164993', textDecoration: 'underline' } }}>
        <CalendarDays size={13} color="#94a3b8" />
        <Typography className="date-label" variant="caption"
          sx={{ color: '#64748b', fontWeight: 600, fontSize: '0.75rem', transition: 'color 0.15s' }}>
          {value ? new Date(value + 'T00:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
        </Typography>
      </Stack>
    </Tooltip>
  );
}

// ── full edit dialog ────────────────────────────────────────────────────────
function EditDialog({ item, open, onClose, onSave, onDelete }: {
  item: Newsletter; open: boolean;
  onClose: () => void;
  onSave: (i: Newsletter) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Newsletter>(item);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => { if (open) { setDraft({ ...item }); setMsg(null); setConfirmDelete(false); } }, [open, item]);

  const handleSave = async () => {
    try { setSaving(true); await onSave(draft); onClose(); }
    catch { setMsg({ type: 'error', text: 'Erro ao guardar.' }); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1}>
            <FileText size={18} color="#164993" />
            <span>{item.id ? 'Editar Newsletter' : 'Nova Newsletter'}</span>
          </Stack>
          <IconButton size="small" onClick={onClose}><X size={16} /></IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent>
        {msg && <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mb: 2, mt: 1, borderRadius: 2 }}>{msg.text}</Alert>}

        {/* cover preview banner */}
        {draft.coverImageUrl && (
          <Box component="img" src={draft.coverImageUrl} alt="Capa"
            sx={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 2, mb: 2, mt: 1 }} />
        )}

        <Stack spacing={2} sx={{ pt: 1 }}>
          {/* row 1: title */}
          <TextField label="Título *" value={draft.title} onChange={e => setDraft(p => ({ ...p, title: e.target.value }))}
            size="small" fullWidth autoFocus />

          {/* row 2: edition + status */}
          <Stack direction="row" spacing={2}>
            <TextField label="Edição (ex: Q1 2025)" value={draft.edition ?? ''}
              onChange={e => setDraft(p => ({ ...p, edition: e.target.value }))} size="small" fullWidth />
            <TextField select label="Estado" value={draft.isPublished === false ? 'false' : 'true'}
              onChange={e => setDraft(p => ({ ...p, isPublished: e.target.value === 'true' }))}
              size="small" sx={{ minWidth: 140 }} SelectProps={{ native: true }}>
              <option value="true">Publicado</option>
              <option value="false">Rascunho</option>
            </TextField>
          </Stack>

          {/* row 3: year + date */}
          <Stack direction="row" spacing={2}>
            <TextField label="Ano" type="number" value={draft.year}
              onChange={e => setDraft(p => ({ ...p, year: Number(e.target.value) }))}
              size="small" sx={{ width: 120 }} />
            <TextField label="Data de publicação" type="date" value={draft.publicationDate ?? ''}
              onChange={e => setDraft(p => ({ ...p, publicationDate: e.target.value }))}
              size="small" fullWidth InputLabelProps={{ shrink: true }} />
          </Stack>

          {/* description */}
          <TextField label="Descrição" value={draft.description ?? ''}
            onChange={e => setDraft(p => ({ ...p, description: e.target.value }))}
            size="small" fullWidth multiline rows={2} />

          {/* document file */}
          <Box sx={{ bgcolor: '#f8fafc', borderRadius: 2, p: 1.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mb: 1, display: 'block' }}>
              Ficheiro do documento
            </Typography>
            {draft.documentUrl && (
              <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 1 }}>
                <FileText size={13} color="#64748b" />
                <Typography variant="caption" sx={{ fontWeight: 600, color: '#475569', flex: 1 }}>
                  {draft.documentUrl.split('/').pop() || draft.documentUrl}
                </Typography>
                <IconButton size="small" onClick={() => setDraft(p => ({ ...p, documentUrl: '' }))} sx={{ p: 0.25 }}>
                  <X size={13} />
                </IconButton>
              </Stack>
            )}
            <Button size="small" variant="outlined" startIcon={<Upload size={13} />}
              onClick={() => setPickerOpen(true)}
              sx={{ borderRadius: 2, textTransform: 'none', borderStyle: 'dashed', color: '#64748b', borderColor: '#cbd5e1' }}>
              {draft.documentUrl ? 'Substituir' : 'Selecionar ficheiro (PDF, Excel, Word)'}
            </Button>
          </Box>
          <SharedFilePicker open={pickerOpen} onClose={() => setPickerOpen(false)}
            onSelect={f => { setDraft(p => ({ ...p, documentUrl: f.url })); setPickerOpen(false); }} />

          {/* cover image */}
          <Box sx={{ bgcolor: '#f8fafc', borderRadius: 2, p: 1.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mb: 1, display: 'block' }}>
              Imagem de capa
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              <Button size="small" variant="outlined" startIcon={<Image size={13} />}
                onClick={() => setCoverPickerOpen(true)}
                sx={{ borderRadius: 2, textTransform: 'none', borderStyle: 'dashed', color: '#7c3aed', borderColor: '#7c3aed' }}>
                {draft.coverImageUrl ? 'Substituir capa' : 'Selecionar imagem de capa'}
              </Button>
              {draft.coverImageUrl && (
                <Button size="small" onClick={() => setDraft(p => ({ ...p, coverImageUrl: '' }))}
                  startIcon={<X size={13} />} sx={{ textTransform: 'none', color: '#64748b' }}>
                  Remover
                </Button>
              )}
            </Stack>
          </Box>
          <SharedFilePicker open={coverPickerOpen} onClose={() => setCoverPickerOpen(false)}
            onSelect={f => { setDraft(p => ({ ...p, coverImageUrl: f.url })); setCoverPickerOpen(false); }}
            title="Selecionar Imagem de Capa" />
        </Stack>

        {confirmDelete && (
          <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
            Tem a certeza? Esta acção não pode ser desfeita.
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button size="small" color="error" variant="contained"
                onClick={() => { onDelete(item.id!); onClose(); }} sx={{ textTransform: 'none' }}>
                Sim, remover
              </Button>
              <Button size="small" onClick={() => setConfirmDelete(false)} sx={{ textTransform: 'none' }}>Cancelar</Button>
            </Stack>
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {item.id && !confirmDelete && (
          <Button color="error" startIcon={<Trash2 size={14} />} onClick={() => setConfirmDelete(true)}
            sx={{ textTransform: 'none', mr: 'auto' }}>
            Remover
          </Button>
        )}
        <Button onClick={onClose} sx={{ textTransform: 'none' }}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving || !draft.title.trim()}
          startIcon={saving ? <CircularProgress size={13} color="inherit" /> : <Check size={14} />}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Guardar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ── new newsletter drawer ───────────────────────────────────────────────────
function NewDrawer({ open, onClose, onSubmit }: {
  open: boolean; onClose: () => void; onSubmit: (i: Newsletter) => Promise<void>;
}) {
  const blank: Newsletter = { title: '', edition: '', description: '', year: new Date().getFullYear(), documentUrl: '', coverImageUrl: '', isPublished: true };
  const [data, setData] = useState<Newsletter>(blank);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (open) { setData(blank); setErr(''); } }, [open]);

  const submit = async () => {
    if (!data.title.trim()) { setErr('Título obrigatório.'); return; }
    try { setSaving(true); await onSubmit(data); }
    catch { setErr('Erro ao criar.'); } finally { setSaving(false); }
  };

  return (
    <Drawer anchor="right" open={open} onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 480 }, p: 3, borderRadius: '16px 0 0 16px' } }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#164993' }}>Nova Newsletter</Typography>
        <IconButton size="small" onClick={onClose}><X size={18} /></IconButton>
      </Stack>

      <Stack spacing={2} sx={{ flex: 1, overflowY: 'auto' }}>
        <TextField label="Título *" value={data.title} onChange={e => setData(p => ({ ...p, title: e.target.value }))}
          size="small" fullWidth autoFocus />
        <TextField label="Edição (ex: Q1 2025)" value={data.edition ?? ''}
          onChange={e => setData(p => ({ ...p, edition: e.target.value }))} size="small" fullWidth />
        <TextField label="Descrição" value={data.description ?? ''}
          onChange={e => setData(p => ({ ...p, description: e.target.value }))}
          size="small" fullWidth multiline rows={3} />
        <Stack direction="row" spacing={2}>
          <TextField label="Ano" type="number" value={data.year}
            onChange={e => setData(p => ({ ...p, year: Number(e.target.value) }))}
            size="small" sx={{ width: 120 }} />
          <TextField label="Data de publicação" type="date" value={data.publicationDate ?? ''}
            onChange={e => setData(p => ({ ...p, publicationDate: e.target.value }))}
            size="small" fullWidth InputLabelProps={{ shrink: true }} />
        </Stack>
        <TextField select label="Estado" value={data.isPublished === false ? 'false' : 'true'}
          onChange={e => setData(p => ({ ...p, isPublished: e.target.value === 'true' }))}
          size="small" fullWidth SelectProps={{ native: true }}>
          <option value="true">Publicado</option>
          <option value="false">Rascunho</option>
        </TextField>

        {/* document */}
        <Box sx={{ bgcolor: '#f8fafc', borderRadius: 2, p: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mb: 1, display: 'block' }}>Ficheiro</Typography>
          {data.documentUrl && (
            <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 1, bgcolor: '#f0fdf4', borderRadius: 1.5, px: 1.5, py: 0.75, border: '1px solid #bbf7d0' }}>
              <FileText size={13} color="#16a34a" />
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#166534', flex: 1 }}>
                {data.documentUrl.split('/').pop() || data.documentUrl}
              </Typography>
              <IconButton size="small" onClick={() => setData(p => ({ ...p, documentUrl: '' }))} sx={{ p: 0.25 }}>
                <X size={13} />
              </IconButton>
            </Stack>
          )}
          <Button size="small" variant="outlined" startIcon={<Upload size={13} />} onClick={() => setPickerOpen(true)}
            sx={{ borderRadius: 2, textTransform: 'none', borderStyle: 'dashed', color: '#164993', borderColor: '#164993' }}>
            {data.documentUrl ? 'Substituir ficheiro' : 'Anexar ficheiro (PDF, Excel, Word)'}
          </Button>
        </Box>
        <SharedFilePicker open={pickerOpen} onClose={() => setPickerOpen(false)}
          onSelect={f => { setData(p => ({ ...p, documentUrl: f.url })); setPickerOpen(false); }}
          title="Selecionar Ficheiro da Newsletter" />

        {/* cover */}
        <Box sx={{ bgcolor: '#f8fafc', borderRadius: 2, p: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mb: 1, display: 'block' }}>Imagem de capa</Typography>
          {data.coverImageUrl && (
            <Box component="img" src={data.coverImageUrl} alt="Capa"
              sx={{ width: '100%', height: 100, objectFit: 'cover', borderRadius: 1.5, mb: 1 }} />
          )}
          <Stack direction="row" spacing={1} alignItems="center">
            <Button size="small" variant="outlined" startIcon={<Image size={13} />} onClick={() => setCoverPickerOpen(true)}
              sx={{ borderRadius: 2, textTransform: 'none', borderStyle: 'dashed', color: '#7c3aed', borderColor: '#7c3aed' }}>
              {data.coverImageUrl ? 'Substituir capa' : 'Selecionar imagem de capa'}
            </Button>
            {data.coverImageUrl && (
              <Button size="small" onClick={() => setData(p => ({ ...p, coverImageUrl: '' }))}
                startIcon={<X size={13} />} sx={{ textTransform: 'none', color: '#64748b' }}>Remover</Button>
            )}
          </Stack>
        </Box>
        <SharedFilePicker open={coverPickerOpen} onClose={() => setCoverPickerOpen(false)}
          onSelect={f => { setData(p => ({ ...p, coverImageUrl: f.url })); setCoverPickerOpen(false); }}
          title="Selecionar Imagem de Capa" />

        {err && <Alert severity="error" sx={{ borderRadius: 2 }}>{err}</Alert>}
      </Stack>

      <Stack direction="row" spacing={1.5} sx={{ mt: 3, pt: 2, borderTop: '1px solid #f1f5f9' }}>
        <Button onClick={onClose} fullWidth sx={{ textTransform: 'none', borderRadius: 2 }}>Cancelar</Button>
        <Button variant="contained" fullWidth onClick={submit} disabled={saving || !data.title.trim()}
          startIcon={saving ? <CircularProgress size={13} color="inherit" /> : <Check size={14} />}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Criar Newsletter
        </Button>
      </Stack>
    </Drawer>
  );
}

// ── main ────────────────────────────────────────────────────────────────────
export default function NewsletterEditor() {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editItem, setEditItem] = useState<Newsletter | null>(null);

  // filters
  const [search, setSearch] = useState('');
  const [filterYear, setFilterYear] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date_desc');

  const fetchNewsletters = async () => {
    try {
      const r = await fetch(`${API_BASE}/newsletters?all=true`);
      if (!r.ok) throw new Error('Erro ao carregar newsletters.');
      const data = await r.json();
      setNewsletters(Array.isArray(data) ? data : []);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNewsletters(); }, []);

  const saveNewsletter = async (nl: Newsletter) => {
    const isNew = !nl.id;
    const url = isNew ? `${API_BASE}/newsletters` : `${API_BASE}/newsletters/${nl.id}`;
    const r = await fetch(url, { method: isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nl) });
    if (!r.ok) throw new Error('Falha ao guardar.');
    await fetchNewsletters();
    if (isNew) setDrawerOpen(false);
  };

  const deleteNewsletter = async (id: number) => {
    const r = await fetch(`${API_BASE}/newsletters/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Falha ao remover.');
    await fetchNewsletters();
  };

  // quick date save (no dialog)
  const quickSaveDate = async (nl: Newsletter, date: string) => {
    const updated = { ...nl, publicationDate: date, year: date ? new Date(date + 'T00:00:00').getFullYear() : nl.year };
    await saveNewsletter(updated);
  };

  const years = useMemo(() => Array.from(new Set(newsletters.map(n => String(n.year)))).sort((a, b) => Number(b) - Number(a)), [newsletters]);

  const filtered = useMemo(() => {
    let list = [...newsletters];
    if (search) list = list.filter(n => n.title.toLowerCase().includes(search.toLowerCase()) || (n.edition ?? '').toLowerCase().includes(search.toLowerCase()));
    if (filterYear !== 'all') list = list.filter(n => String(n.year) === filterYear);
    if (filterStatus === 'published') list = list.filter(n => n.isPublished !== false);
    if (filterStatus === 'draft') list = list.filter(n => n.isPublished === false);
    if (sortBy === 'date_desc') list.sort((a, b) => (b.publicationDate ?? '') > (a.publicationDate ?? '') ? 1 : -1);
    if (sortBy === 'date_asc') list.sort((a, b) => (a.publicationDate ?? '') > (b.publicationDate ?? '') ? 1 : -1);
    if (sortBy === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'year_desc') list.sort((a, b) => b.year - a.year);
    return list;
  }, [newsletters, search, filterYear, filterStatus, sortBy]);

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress sx={{ color: '#164993' }} /></Box>;
  if (error) return <Box sx={{ p: 4 }}><Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert></Box>;

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', p: { xs: 2, md: 4 } }}>
      <PageUrlBanner urls={{ path: '/newsletter', label: 'Newsletter — Investidores' }} />

      {/* ── header ── */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#164993', display: 'flex', alignItems: 'center', gap: 1 }}>
            <FileText size={20} /> Newsletters
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            {newsletters.length} newsletter{newsletters.length !== 1 ? 's' : ''} registada{newsletters.length !== 1 ? 's' : ''}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setDrawerOpen(true)}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Nova Newsletter
        </Button>
      </Stack>

      {/* ── filter bar ── */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
          <TextField
            placeholder="Pesquisar por título ou edição…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            size="small"
            sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: 'white' } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search size={15} color="#94a3b8" /></InputAdornment> }}
          />

          <Stack direction="row" spacing={1}>
            <Select value={filterYear} onChange={e => setFilterYear(e.target.value)} size="small"
              sx={{ minWidth: 110, borderRadius: 2, bgcolor: 'white', fontSize: '0.82rem' }}
              startAdornment={<Filter size={13} color="#94a3b8" style={{ marginLeft: 8, marginRight: 4 }} />}>
              <MenuItem value="all" sx={{ fontSize: '0.82rem' }}>Todos os anos</MenuItem>
              {years.map(y => <MenuItem key={y} value={y} sx={{ fontSize: '0.82rem' }}>{y}</MenuItem>)}
            </Select>

            <Select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} size="small"
              sx={{ minWidth: 130, borderRadius: 2, bgcolor: 'white', fontSize: '0.82rem' }}>
              <MenuItem value="all" sx={{ fontSize: '0.82rem' }}>Todos os estados</MenuItem>
              <MenuItem value="published" sx={{ fontSize: '0.82rem' }}>Publicados</MenuItem>
              <MenuItem value="draft" sx={{ fontSize: '0.82rem' }}>Rascunhos</MenuItem>
            </Select>

            <Select value={sortBy} onChange={e => setSortBy(e.target.value)} size="small"
              sx={{ minWidth: 150, borderRadius: 2, bgcolor: 'white', fontSize: '0.82rem' }}
              startAdornment={<ArrowDownUp size={13} color="#94a3b8" style={{ marginLeft: 8, marginRight: 4 }} />}>
              <MenuItem value="date_desc" sx={{ fontSize: '0.82rem' }}>Data ↓ (mais recente)</MenuItem>
              <MenuItem value="date_asc" sx={{ fontSize: '0.82rem' }}>Data ↑ (mais antiga)</MenuItem>
              <MenuItem value="year_desc" sx={{ fontSize: '0.82rem' }}>Ano ↓</MenuItem>
              <MenuItem value="title" sx={{ fontSize: '0.82rem' }}>Título A→Z</MenuItem>
            </Select>
          </Stack>
        </Stack>
      </Paper>

      {/* ── list ── */}
      <Stack spacing={1}>
        {filtered.map(nl => (
          <Paper key={nl.id} elevation={0} sx={{
            border: '1px solid #e2e8f0', borderLeft: '4px solid #164993', borderRadius: 2.5,
            p: 0, overflow: 'hidden', bgcolor: 'white',
            transition: 'box-shadow 0.15s',
            '&:hover': { boxShadow: '0 2px 12px rgba(22,73,147,0.08)' },
          }}>
            <Stack direction="row" alignItems="stretch">
              {/* cover thumbnail */}
              <Box sx={{ width: 72, flexShrink: 0, bgcolor: '#eef4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {nl.coverImageUrl
                  ? <Box component="img" src={nl.coverImageUrl} alt="" sx={{ width: 72, height: '100%', minHeight: 72, objectFit: 'cover', display: 'block' }} />
                  : <FileText size={22} color="#93c5fd" />}
              </Box>

              {/* content */}
              <Box sx={{ flex: 1, px: 2, py: 1.5, minWidth: 0 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" spacing={1}>
                  {/* left: title + meta */}
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', mb: 0.25, lineHeight: 1.3 }} noWrap>
                      {nl.title}
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Chip label={String(nl.year)} size="small" sx={{ height: 18, fontWeight: 700, fontSize: '0.6rem', bgcolor: '#eef4ff', color: '#164993' }} />
                      {nl.edition && <Chip label={nl.edition} size="small" sx={{ height: 18, fontWeight: 600, fontSize: '0.6rem', bgcolor: '#f0fdf4', color: '#166534' }} />}
                      {nl.isPublished === false
                        ? <Chip label="Rascunho" size="small" sx={{ height: 18, fontWeight: 700, fontSize: '0.6rem', bgcolor: '#fef3c7', color: '#92400e' }} />
                        : <Chip label="Publicado" size="small" sx={{ height: 18, fontWeight: 700, fontSize: '0.6rem', bgcolor: '#f0fdf4', color: '#166534' }} />}
                      {nl.documentUrl && (
                        <Stack direction="row" alignItems="center" spacing={0.4}>
                          <FileText size={11} color="#10b981" />
                          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem' }}>
                            {nl.documentUrl.split('/').pop()?.split('.').pop()?.toUpperCase()}
                          </Typography>
                        </Stack>
                      )}
                    </Stack>
                  </Box>

                  {/* right: inline date + actions */}
                  <Stack direction="row" alignItems="center" spacing={2} sx={{ flexShrink: 0 }}>
                    <QuickDate
                      value={nl.publicationDate ?? ''}
                      onChange={date => quickSaveDate(nl, date)}
                    />
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => setEditItem(nl)}
                          sx={{ bgcolor: '#f1f5f9', '&:hover': { bgcolor: '#e2e8f0' }, borderRadius: 1.5 }}>
                          <Pencil size={14} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>
                </Stack>
              </Box>
            </Stack>
          </Paper>
        ))}

        {filtered.length === 0 && (
          <Paper sx={{ p: 5, textAlign: 'center', borderRadius: 3, bgcolor: '#f8fafc', border: '1px dashed #cbd5e1' }}>
            <FileText size={32} color="#cbd5e1" style={{ marginBottom: 8 }} />
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              {newsletters.length === 0 ? 'Nenhuma newsletter registada.' : 'Nenhum resultado para os filtros seleccionados.'}
            </Typography>
          </Paper>
        )}
      </Stack>

      {/* ── drawers / dialogs ── */}
      <NewDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} onSubmit={saveNewsletter} />

      {editItem && (
        <EditDialog
          item={editItem}
          open={!!editItem}
          onClose={() => setEditItem(null)}
          onSave={saveNewsletter}
          onDelete={deleteNewsletter}
        />
      )}
    </Box>
  );
}
