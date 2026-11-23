import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  Paper,
  Slider,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import PageUrlBanner from './PageUrlBanner';
import SharedFilePicker from './SharedFilePicker';
import MarkdownRenderer from './MarkdownRenderer';
import { BarChart2, Check, ChevronDown, ChevronRight, FileText, Pencil, Plus, Search, Trash2, TrendingUp, Upload, X } from 'lucide-react';
import { RefreshCw } from 'lucide-react';

const KPI_COLORS = ['#164993', '#e63c2e', '#f59e0b', '#10b981', '#8b5cf6', '#06b6d4'];

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'}/investor-content`;

// --- Types ---
type FinancialStatement = {
  id?: number;
  year: number;
  title: string;
  documentUrl: string;
  statementType: string;
  language: string;
};

type GovernanceReport = {
  id?: number;
  title: string;
  documentUrl: string;
  reportYear: number;
  language: string;
};

// These values MUST match exactly what the frontend pages filter by.
// 'Relatório Anual'     → /relatorio-contas
// 'Relatório Semestral' → /relatorio-semestral
// 'Relatório Trimestral'→ /relatorio-trimestral
// 'Fundo de Pensões'    → /fundo-pensoes
const STATEMENT_TYPES = [
  'Relatório Anual',
  'Relatório Semestral',
  'Relatório Trimestral',
  'Fundo de Pensões',
  'Demonstração Financeira',
  'Relatório de Auditoria',
  'Outro',
];

const STATEMENT_TYPE_PAGE: Record<string, string> = {
  'Relatório Anual':       '→ /relatorio-contas',
  'Relatório Semestral':   '→ /relatorio-semestral',
  'Relatório Trimestral':  '→ /relatorio-trimestral',
  'Fundo de Pensões':      '→ /fundo-pensoes',
  'Demonstração Financeira': '→ arquivo geral',
  'Relatório de Auditoria':  '→ arquivo geral',
  'Outro':                   '→ arquivo geral',
};

const LANGUAGES = ['PT', 'EN'];

const STATEMENT_TYPE_COLORS: Record<string, { border: string; chipBg: string; chipText: string }> = {
  'Relatório Anual':         { border: '#3b82f6', chipBg: '#eff6ff', chipText: '#1d4ed8' },
  'Relatório Semestral':     { border: '#10b981', chipBg: '#f0fdf4', chipText: '#065f46' },
  'Relatório Trimestral':    { border: '#f59e0b', chipBg: '#fffbeb', chipText: '#b45309' },
  'Fundo de Pensões':        { border: '#0ea5e9', chipBg: '#f0f9ff', chipText: '#0369a1' },
  'Demonstração Financeira': { border: '#6366f1', chipBg: '#eef2ff', chipText: '#4338ca' },
  'Relatório de Auditoria':  { border: '#8b5cf6', chipBg: '#f5f3ff', chipText: '#6d28d9' },
  'Outro':                   { border: '#94a3b8', chipBg: '#f1f5f9', chipText: '#475569' },
};
const GOV_REPORT_COLOR = { border: '#14b8a6', chipBg: '#f0fdfa', chipText: '#0f766e' };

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

// ---- Financial Statement Card (grid card + edit dialog) ----
function StatementCard({ item, onSave, onDelete }: {
  item: FinancialStatement;
  onSave: (i: FinancialStatement) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<FinancialStatement>(item);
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

  const typeColor = STATEMENT_TYPE_COLORS[item.statementType] || STATEMENT_TYPE_COLORS['Outro'];

  return (
    <>
      {/* Visual grid card */}
      <Paper
        elevation={0}
        onClick={handleOpen}
        sx={{
          p: 2.5,
          border: '1px solid #e2e8f0',
          borderLeft: `4px solid ${typeColor.border}`,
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
            label={item.statementType}
            size="small"
            sx={{ height: 18, fontWeight: 600, fontSize: '0.65rem', bgcolor: typeColor.chipBg, color: typeColor.chipText }}
          />
          <Chip
            label={item.language}
            size="small"
            sx={{ height: 18, fontWeight: 600, fontSize: '0.65rem', bgcolor: '#f0fdf4', color: '#166534' }}
          />
        </Stack>

      </Paper>

      {/* Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <FileText size={18} color={typeColor.border} />
            <span>{item.id ? 'Editar Demonstração' : 'Nova Demonstração'}</span>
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
                label="Tipo / Página de Destino"
                value={draft.statementType}
                onChange={e => setDraft(p => ({ ...p, statementType: e.target.value }))}
                size="small"
                fullWidth
                SelectProps={{ native: true }}
                helperText={STATEMENT_TYPE_PAGE[draft.statementType] || ''}
              >
                {STATEMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </TextField>
              <TextField
                select
                label="Idioma"
                value={draft.language}
                onChange={e => setDraft(p => ({ ...p, language: e.target.value }))}
                size="small"
                sx={{ minWidth: 100 }}
                SelectProps={{ native: true }}
              >
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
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

// ---- Governance Report Card (grid card + edit dialog) ----
function GovReportCard({ item, onSave, onDelete }: {
  item: GovernanceReport;
  onSave: (i: GovernanceReport) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<GovernanceReport>(item);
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
          borderLeft: `4px solid ${GOV_REPORT_COLOR.border}`,
          borderRadius: 3,
          cursor: 'pointer',
          position: 'relative',
          bgcolor: '#fafafa',
          transition: 'box-shadow 0.15s, background-color 0.15s',
          '&:hover': { boxShadow: '0 2px 12px rgba(20,184,166,0.12)', bgcolor: 'white' },
        }}
      >
        {/* action buttons */}
        <Tooltip title="Editar" sx={{ position: 'absolute', top: 8, right: 8 }}>
          <IconButton size="small" onClick={e => { e.stopPropagation(); handleOpen(); }} sx={{ bgcolor: '#f0fdfa', '&:hover': { bgcolor: '#ccfbf1' } }}>
            <Pencil size={13} />
          </IconButton>
        </Tooltip>

        {/* year badge */}
        <Chip
          label={String(item.reportYear)}
          size="small"
          sx={{ height: 18, fontWeight: 700, fontSize: '0.65rem', bgcolor: GOV_REPORT_COLOR.chipBg, color: GOV_REPORT_COLOR.chipText, mb: 1 }}
        />

        {/* title */}
        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', pr: 7, mb: 1, lineHeight: 1.35 }}>
          {item.title || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Sem título</span>}
        </Typography>

        {/* language chip */}
        <Chip
          label={item.language}
          size="small"
          sx={{ height: 18, fontWeight: 600, fontSize: '0.65rem', bgcolor: '#f0fdf4', color: '#166534' }}
        />

      </Paper>

      {/* Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <FileText size={18} color={GOV_REPORT_COLOR.border} />
            <span>Editar Relatório de Governação</span>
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
                value={draft.reportYear}
                onChange={e => setDraft(p => ({ ...p, reportYear: Number(e.target.value) }))}
                size="small"
                sx={{ minWidth: 110 }}
              />
              <TextField
                select
                label="Idioma"
                value={draft.language}
                onChange={e => setDraft(p => ({ ...p, language: e.target.value }))}
                size="small"
                sx={{ minWidth: 100 }}
                SelectProps={{ native: true }}
              >
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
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

// ---- New forms ----
function NewStatementForm({ onSubmit, onCancel, defaultType }: { onSubmit: (i: FinancialStatement) => Promise<void>; onCancel: () => void; defaultType?: string }) {
  const [data, setData] = useState<FinancialStatement>({ year: new Date().getFullYear(), title: '', documentUrl: '', statementType: defaultType || 'Relatório Anual', language: 'PT' });
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [err, setErr] = useState('');
  const submit = async () => {
    if (!data.title.trim()) { setErr('Título obrigatório.'); return; }
    try { setSaving(true); await onSubmit(data); } catch { setErr('Erro ao criar.'); } finally { setSaving(false); }
  };
  return (
    <Paper sx={{ p: 3, mb: 3, borderRadius: 4, border: '2px dashed #164993', bgcolor: '#f9fbff' }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#164993', mb: 2 }}>Nova Demonstração Financeira</Typography>
      <Stack spacing={2}>
        <TextField label="Título *" value={data.title} onChange={e => setData(p => ({ ...p, title: e.target.value }))} size="small" fullWidth autoFocus />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField label="Ano" type="number" value={data.year} onChange={e => setData(p => ({ ...p, year: Number(e.target.value) }))} size="small" sx={{ minWidth: 110 }} />
          <TextField select label="Tipo / Página de Destino" value={data.statementType} onChange={e => setData(p => ({ ...p, statementType: e.target.value }))} size="small" sx={{ minWidth: 240 }} SelectProps={{ native: true }} helperText={STATEMENT_TYPE_PAGE[data.statementType] || ''}>
            {STATEMENT_TYPES.map(t => <option key={t} value={t}>{t} {STATEMENT_TYPE_PAGE[t] || ''}</option>)}
          </TextField>
          <TextField select label="Idioma" value={data.language} onChange={e => setData(p => ({ ...p, language: e.target.value }))} size="small" sx={{ minWidth: 100 }} SelectProps={{ native: true }}>
            {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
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
          {data.documentUrl ? 'Substituir ficheiro' : 'Anexar ficheiro (PDF, etc.)'}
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

function NewGovReportForm({ onSubmit, onCancel }: { onSubmit: (i: GovernanceReport) => Promise<void>; onCancel: () => void }) {
  const [data, setData] = useState<GovernanceReport>({ reportYear: new Date().getFullYear(), title: '', documentUrl: '', language: 'PT' });
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [err, setErr] = useState('');
  const submit = async () => {
    if (!data.title.trim()) { setErr('Título obrigatório.'); return; }
    try { setSaving(true); await onSubmit(data); } catch { setErr('Erro ao criar.'); } finally { setSaving(false); }
  };
  return (
    <Paper sx={{ p: 3, mb: 3, borderRadius: 4, border: '2px dashed #7c3aed', bgcolor: '#fdf9ff' }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#7c3aed', mb: 2 }}>Novo Relatório de Governação</Typography>
      <Stack spacing={2}>
        <TextField label="Título *" value={data.title} onChange={e => setData(p => ({ ...p, title: e.target.value }))} size="small" fullWidth autoFocus />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField label="Ano" type="number" value={data.reportYear} onChange={e => setData(p => ({ ...p, reportYear: Number(e.target.value) }))} size="small" sx={{ minWidth: 110 }} />
          <TextField select label="Idioma" value={data.language} onChange={e => setData(p => ({ ...p, language: e.target.value }))} size="small" sx={{ minWidth: 100 }} SelectProps={{ native: true }}>
            {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
          </TextField>
        </Stack>
        {/* File picker */}
        {data.documentUrl ? (
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ bgcolor: '#f5f3ff', borderRadius: 2, px: 1.5, py: 0.75, border: '1px solid #ddd6fe' }}>
            <FileText size={14} color="#7c3aed" />
            <Typography variant="caption" sx={{ fontWeight: 600, color: '#5b21b6', flex: 1 }}>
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
          sx={{ borderRadius: 2, textTransform: 'none', borderStyle: 'dashed', color: '#7c3aed', borderColor: '#7c3aed', alignSelf: 'flex-start' }}
        >
          {data.documentUrl ? 'Substituir ficheiro' : 'Anexar ficheiro (PDF, etc.)'}
        </Button>
        <SharedFilePicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={f => { setData(p => ({ ...p, documentUrl: f.url })); setPickerOpen(false); }}
          title="Selecionar Ficheiro do Relatório"
        />
        {err && <Alert severity="error" sx={{ borderRadius: 2 }}>{err}</Alert>}
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={submit} disabled={saving || !data.title.trim()} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' } }}>Criar</Button>
          <Button onClick={onCancel} startIcon={<X size={13} />} sx={{ borderRadius: 2, textTransform: 'none' }}>Cancelar</Button>
        </Stack>
      </Stack>
    </Paper>
  );
}

// ---- Destaque Editor ----
type StatCard = {
  id: string;
  label: string;
  value: string;
  trend: string;
  progressValue: number;
  showProgress: boolean;
  note: string;
};

type DestaqueData = {
  updatedAt: string;
  badgeLabel: string;
  subtitle: string;
  headline: string;
  description: string;
  downloadUrl: string;
  downloadLabel: string;
  statCards: StatCard[];
};

const DESTAQUE_DEFAULTS: DestaqueData = {
  updatedAt: '',
  badgeLabel: 'DESTAQUE 2024',
  subtitle: 'Relatório e Contas Consolidado',
  headline: 'Resultados que reflectem a nossa Solidez',
  description: '',
  downloadUrl: '',
  downloadLabel: 'Baixar Relatório Completo',
  statCards: [
    { id: 'premios-brutos', label: 'Prémios Brutos Emitidos', value: '473.1B AOA', trend: '+12.5% vs 2023', progressValue: 0, showProgress: false, note: '' },
    { id: 'resultado-liquido', label: 'Resultado Líquido', value: '18.4B AOA', trend: '+8.2% vs 2023', progressValue: 0, showProgress: false, note: '' },
    { id: 'quota-mercado', label: 'Quota de Mercado', value: '37%', trend: '+2.1% vs 2023', progressValue: 37, showProgress: true, note: '' },
    { id: 'capital-proprio', label: 'Capital Próprio', value: '98.4B AOA', trend: '+5.4% vs 2023', progressValue: 0, showProgress: false, note: '' },
  ],
};

// ---- KPI Cards Grid + Edit Dialog ----
interface KpiCardsGridProps {
  cards: StatCard[];
  onUpdate: (idx: number, card: StatCard) => void;
  onDelete: (idx: number) => void;
  onAdd: () => void;
  onReset: () => void;
}

function KpiCardsGrid({ cards, onUpdate, onDelete, onAdd, onReset }: KpiCardsGridProps) {
  const [editCard, setEditCard] = useState<{ idx: number; draft: StatCard } | null>(null);

  const handleOpen = (idx: number) => setEditCard({ idx, draft: { ...cards[idx] } });
  const handleClose = () => setEditCard(null);
  const handleSave = () => {
    if (!editCard) return;
    onUpdate(editCard.idx, editCard.draft);
    setEditCard(null);
  };
  const patchDraft = (patch: Partial<StatCard>) =>
    setEditCard(p => p ? { ...p, draft: { ...p.draft, ...patch } } : p);

  return (
    <>
      <Paper sx={{ p: 3, borderRadius: 3, border: '1px solid #e2e8f0' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2.5 }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1e293b' }}>
              Cartões de Métricas KPI
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b' }}>
              Cartões visíveis em <code>/relatorio-contas</code> abaixo do banner azul — (ex: Prémios Brutos, Resultado Líquido…). Clique no lápis para editar.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0, ml: 2 }}>
            <Tooltip title="Apagar todos e voltar aos valores originais">
              <Button
                size="small"
                variant="outlined"
                color="warning"
                startIcon={<RefreshCw size={13} />}
                onClick={onReset}
                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
              >
                Repor
              </Button>
            </Tooltip>
          </Stack>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          {cards.map((card, idx) => (
            <Paper
              key={card.id || idx}
              elevation={0}
              sx={{
                p: 2.5,
                border: '1px solid #e2e8f0',
                borderRadius: 3,
                position: 'relative',
                bgcolor: '#fafafa',
                transition: 'box-shadow 0.15s',
                '&:hover': { boxShadow: '0 2px 12px rgba(22,73,147,0.10)' },
              }}
            >
              {/* action buttons */}
              <Stack direction="row" spacing={0.5} sx={{ position: 'absolute', top: 8, right: 8 }}>
                <Tooltip title="Editar cartão">
                  <IconButton size="small" onClick={() => handleOpen(idx)} sx={{ bgcolor: '#f1f5f9', '&:hover': { bgcolor: '#e2e8f0' } }}>
                    <Pencil size={13} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Remover">
                  <IconButton size="small" color="error" onClick={() => onDelete(idx)} sx={{ bgcolor: '#fff1f2', '&:hover': { bgcolor: '#ffe4e6' } }}>
                    <Trash2 size={13} />
                  </IconButton>
                </Tooltip>
              </Stack>

              {/* colour indicator bar */}
              <Box sx={{ width: 32, height: 4, borderRadius: 2, bgcolor: KPI_COLORS[idx % KPI_COLORS.length], mb: 1.5 }} />

              {/* label */}
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'block', mb: 0.5, pr: 6, lineHeight: 1.3 }}>
                {card.label || <span style={{ color: '#cbd5e1', fontStyle: 'italic' }}>Sem título</span>}
              </Typography>

              {/* value */}
              <Typography variant="h5" sx={{ fontWeight: 900, color: '#0f172a', mb: 0.5, lineHeight: 1.1 }}>
                {card.value || <span style={{ fontSize: '1rem', fontWeight: 400, color: '#94a3b8', fontStyle: 'italic' }}>Sem valor</span>}
              </Typography>

              {/* trend chip */}
              {card.trend && (
                <Chip
                  label={card.trend}
                  size="small"
                  sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#ecfdf5', color: '#059669', mb: 0.5 }}
                />
              )}

              {/* progress bar preview */}
              {card.showProgress && (
                <Box sx={{ mt: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, Math.max(0, card.progressValue))}
                    sx={{ borderRadius: 2, height: 5, bgcolor: '#e2e8f0', '& .MuiLinearProgress-bar': { bgcolor: KPI_COLORS[idx % KPI_COLORS.length] } }}
                  />
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.65rem' }}>{card.progressValue}%</Typography>
                </Box>
              )}

              {/* note */}
              {card.note && (
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 0.75, lineHeight: 1.4 }}>
                  {card.note}
                </Typography>
              )}
            </Paper>
          ))}

          {/* add-card tile */}
          <Paper
            elevation={0}
            onClick={onAdd}
            sx={{
              p: 2.5,
              border: '2px dashed #cbd5e1',
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              minHeight: 120,
              transition: 'all 0.15s',
              '&:hover': { borderColor: '#164993', bgcolor: '#f0f6ff' },
            }}
          >
            <Stack alignItems="center" spacing={0.75}>
              <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: '#e8effb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Plus size={18} color="#164993" />
              </Box>
              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>
                Adicionar Métrica
              </Typography>
            </Stack>
          </Paper>
        </Box>
      </Paper>

      {/* Edit Dialog */}
      <Dialog
        open={!!editCard}
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <BarChart2 size={18} color="#164993" />
            <span>Editar Cartão KPI</span>
          </Stack>
        </DialogTitle>

        <DialogContent>
          {editCard && (
            <Stack spacing={2.5} sx={{ pt: 1.5 }}>
              <TextField
                label="Título da Métrica"
                value={editCard.draft.label}
                onChange={e => patchDraft({ label: e.target.value })}
                size="small"
                fullWidth
                autoFocus
                placeholder='ex: "Prémios Brutos Emitidos"'
                helperText="Nome curto que aparece no topo do cartão."
              />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Valor"
                  value={editCard.draft.value}
                  onChange={e => patchDraft({ value: e.target.value })}
                  size="small"
                  fullWidth
                  placeholder='ex: "473.1B AOA"'
                  helperText="Número ou texto em destaque."
                />
                <TextField
                  label="Tendência"
                  value={editCard.draft.trend}
                  onChange={e => patchDraft({ trend: e.target.value })}
                  size="small"
                  fullWidth
                  placeholder='ex: "+12.5% vs 2023"'
                  helperText="Aparece como chip verde."
                />
              </Stack>

              <TextField
                label="Nota (texto secundário)"
                value={editCard.draft.note}
                onChange={e => patchDraft({ note: e.target.value })}
                size="small"
                fullWidth
                placeholder='ex: "Relativo ao ano fiscal 2024."'
              />

              <Divider />

              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>Barra de progresso</Typography>
                  <Typography variant="caption" sx={{ color: '#64748b' }}>
                    Mostrar uma barra de progresso no cartão (ex: quota de mercado: 37%).
                  </Typography>
                </Box>
                <Switch
                  checked={editCard.draft.showProgress}
                  onChange={e => patchDraft({ showProgress: e.target.checked })}
                  size="small"
                />
              </Stack>

              {editCard.draft.showProgress && (
                <Box>
                  <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', minWidth: 80 }}>
                      Percentagem
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#164993', minWidth: 48, textAlign: 'right' }}>
                      {editCard.draft.progressValue}%
                    </Typography>
                    <TextField
                      type="number"
                      value={editCard.draft.progressValue}
                      onChange={e => patchDraft({ progressValue: Math.min(100, Math.max(0, Number(e.target.value))) })}
                      size="small"
                      sx={{ width: 80 }}
                      inputProps={{ min: 0, max: 100 }}
                    />
                  </Stack>
                  <Slider
                    value={editCard.draft.progressValue}
                    onChange={(_e, val) => patchDraft({ progressValue: val as number })}
                    min={0}
                    max={100}
                    step={1}
                    valueLabelDisplay="auto"
                    valueLabelFormat={v => `${v}%`}
                    sx={{
                      color: '#164993',
                      '& .MuiSlider-thumb': { width: 20, height: 20 },
                      '& .MuiSlider-track': { height: 8, borderRadius: 4 },
                      '& .MuiSlider-rail': { height: 8, borderRadius: 4, bgcolor: '#e2e8f0' },
                    }}
                  />
                  <LinearProgress
                    variant="determinate"
                    value={editCard.draft.progressValue}
                    sx={{ borderRadius: 2, height: 6, mt: 0.5, bgcolor: '#e2e8f0', '& .MuiLinearProgress-bar': { bgcolor: '#164993' } }}
                  />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="caption" sx={{ color: '#94a3b8' }}>0%</Typography>
                    <Typography variant="caption" sx={{ color: '#94a3b8' }}>100%</Typography>
                  </Stack>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleClose} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={handleSave}
            startIcon={<Check size={14} />}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
          >
            Guardar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function DestaqueEditor() {
  const [data, setData] = useState<DestaqueData>(DESTAQUE_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [downloadPickerOpen, setDownloadPickerOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/annual-report-destaque`)
      .then(r => (r.ok ? r.json() : Promise.reject(r)))
      .then((d: DestaqueData) => {
        const initialised = d.statCards && d.statCards.length > 0 ? d : { ...d, statCards: DESTAQUE_DEFAULTS.statCards };
        setData(initialised);
        if (!d.statCards || d.statCards.length === 0) {
          // auto-seed the 4 KPI cards into the backend
          fetch(`${API_BASE}/annual-report-destaque`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(initialised),
          }).catch(() => { /* silent — user can always save manually */ });
        }
      })
      .catch(() => {
        setData(DESTAQUE_DEFAULTS);
        fetch(`${API_BASE}/annual-report-destaque`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(DESTAQUE_DEFAULTS),
        }).catch(() => { /* silent */ });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await fetch(`${API_BASE}/annual-report-destaque`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      const updated: DestaqueData = await res.json();
      setData(updated);
      setMsg({ type: 'success', text: 'Destaque guardado com sucesso.' });
    } catch {
      setMsg({ type: 'error', text: 'Erro ao guardar.' });
    } finally {
      setSaving(false);
    }
  };

  const updateCard = (idx: number, updated: StatCard) =>
    setData(p => ({ ...p, statCards: p.statCards.map((c, i) => (i === idx ? updated : c)) }));

  const deleteCard = (idx: number) =>
    setData(p => ({ ...p, statCards: p.statCards.filter((_, i) => i !== idx) }));

  const addCard = () =>
    setData(p => ({
      ...p,
      statCards: [
        ...p.statCards,
        { id: `card-${p.statCards.length + 1}`, label: '', value: '', trend: '', progressValue: 0, showProgress: false, note: '' },
      ],
    }));

  if (loading) return <Stack alignItems="center" sx={{ py: 8 }}><CircularProgress /></Stack>;

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b' }}>
            Cartão Destaque (banner azul)
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b' }}>
            Banner principal no topo da página <code>/ensa/relatorio-contas</code>, incluindo os cartões de métricas KPI (Prémios Brutos, Resultado Líquido, Capital Próprio, etc.).
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={14} color="inherit" /> : <Check size={14} />}
          disabled={saving}
          onClick={handleSave}
          sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
        >
          {saving ? 'A guardar…' : 'Guardar Destaque'}
        </Button>
      </Stack>

      {msg && <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mb: 2, borderRadius: 2 }}>{msg.text}</Alert>}

      {/* Editorial content */}
      <Paper sx={{ p: 3, borderRadius: 3, border: '1px solid #e2e8f0', mb: 3 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>Conteúdo Editorial</Typography>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label='Etiqueta do Badge (ex: "DESTAQUE 2024")'
              value={data.badgeLabel}
              onChange={e => setData(p => ({ ...p, badgeLabel: e.target.value }))}
              size="small"
              fullWidth
            />
            <TextField
              label='Subtítulo (ex: "Relatório e Contas Consolidado")'
              value={data.subtitle}
              onChange={e => setData(p => ({ ...p, subtitle: e.target.value }))}
              size="small"
              fullWidth
            />
          </Stack>
          <TextField
            label="Título Principal (headline)"
            value={data.headline}
            onChange={e => setData(p => ({ ...p, headline: e.target.value }))}
            size="small"
            fullWidth
          />
          <TextField
            label="Descrição / Corpo do texto"
            value={data.description}
            onChange={e => setData(p => ({ ...p, description: e.target.value }))}
            size="small"
            fullWidth
            multiline
            minRows={3}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#64748b', mb: 0.5, display: 'block' }}>Ficheiro para Download</Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Upload size={14} />}
                  onClick={() => setDownloadPickerOpen(true)}
                  sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, flexShrink: 0 }}
                >
                  Biblioteca
                </Button>
                {data.downloadUrl ? (
                  <Chip
                    icon={<FileText size={13} />}
                    label={data.downloadUrl.split('/').pop() || data.downloadUrl}
                    onDelete={() => setData(p => ({ ...p, downloadUrl: '' }))}
                    size="small"
                    sx={{ fontWeight: 600, fontSize: '0.7rem', maxWidth: 260, overflow: 'hidden' }}
                  />
                ) : (
                  <Typography variant="caption" sx={{ color: '#94a3b8' }}>Nenhum ficheiro seleccionado (botão de download oculto)</Typography>
                )}
              </Stack>
              <SharedFilePicker
                open={downloadPickerOpen}
                onClose={() => setDownloadPickerOpen(false)}
                onSelect={f => { setData(p => ({ ...p, downloadUrl: f.url })); setDownloadPickerOpen(false); }}
              />
            </Box>
            <TextField
              label="Texto do Botão de Download"
              value={data.downloadLabel}
              onChange={e => setData(p => ({ ...p, downloadLabel: e.target.value }))}
              size="small"
              sx={{ flex: 0.6 }}
              placeholder='ex: "Baixar Relatório Completo (12.4 MB)"'
            />
          </Stack>
        </Stack>
      </Paper>

      {/* Stat cards — visual grid with edit popup */}
      <KpiCardsGrid
        cards={data.statCards}
        onUpdate={updateCard}
        onDelete={deleteCard}
        onAdd={addCard}
        onReset={async () => {
          setData(p => ({ ...p, statCards: DESTAQUE_DEFAULTS.statCards }));
          try {
            setSaving(true);
            const res = await fetch(`${API_BASE}/annual-report-destaque`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...data, statCards: DESTAQUE_DEFAULTS.statCards }),
            });
            if (!res.ok) throw new Error();
            setMsg({ type: 'success', text: 'Cartões repostos para os valores padrão.' });
          } catch {
            setMsg({ type: 'info', text: 'Cartões repostos localmente (API offline).' });
          } finally {
            setSaving(false);
          }
        }}
      />
    </Box>
  );
}

// ---- Document list filters (search, year, language, sort) ----
type DocSort = 'year-desc' | 'year-asc' | 'title-asc' | 'title-desc' | 'added-desc' | 'added-asc';
type DocFilters = { query: string; year: string; lang: string; sort: DocSort };
const DOC_FILTERS_DEFAULT: DocFilters = { query: '', year: 'all', lang: 'all', sort: 'year-desc' };
const DOC_SORTS: { value: DocSort; label: string }[] = [
  { value: 'year-desc', label: 'Ano (mais recente primeiro)' },
  { value: 'year-asc', label: 'Ano (mais antigo primeiro)' },
  { value: 'title-asc', label: 'Título (A–Z)' },
  { value: 'title-desc', label: 'Título (Z–A)' },
  { value: 'added-desc', label: 'Adicionados recentemente' },
  { value: 'added-asc', label: 'Adicionados primeiro' },
];

const foldText = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const byTitle = (a: string, b: string) => (a || '').trim().localeCompare((b || '').trim(), 'pt', { sensitivity: 'base', numeric: true });

function filterAndSortDocs<T extends { id?: number; title: string; language: string }>(docs: T[], yearOf: (d: T) => number, f: DocFilters): T[] {
  const q = foldText(f.query);
  const list = docs.filter(d =>
    (!q || foldText(d.title || '').includes(q)) &&
    (f.year === 'all' || String(yearOf(d)) === f.year) &&
    (f.lang === 'all' || (d.language || '').toUpperCase() === f.lang));
  const sign = f.sort.endsWith('asc') ? 1 : -1;
  return list.sort((a, b) => {
    if (f.sort.startsWith('title')) return sign * byTitle(a.title, b.title) || yearOf(b) - yearOf(a);
    if (f.sort.startsWith('added')) return sign * ((a.id ?? 0) - (b.id ?? 0));   // ids grow with each upload
    return sign * (yearOf(a) - yearOf(b)) || byTitle(a.title, b.title);
  });
}

function DocListToolbar({ docs, filters, onChange, shown }: {
  docs: { year: number; language: string }[];
  filters: DocFilters;
  onChange: (f: DocFilters) => void;
  shown: number;
}) {
  const years = Array.from(new Set(docs.map(d => d.year))).sort((a, b) => b - a);
  const languages = Array.from(new Set(docs.map(d => (d.language || '').toUpperCase()).filter(Boolean))).sort();
  const filtering = filters.query !== '' || filters.year !== 'all' || filters.lang !== 'all';
  const set = (patch: Partial<DocFilters>) => onChange({ ...filters, ...patch });
  return (
    <Paper elevation={0} sx={{ p: 1.5, mb: 2, borderRadius: 3, border: '1px solid #e2e8f0' }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', md: 'center' }}>
        <TextField
          size="small"
          placeholder="Pesquisar por título..."
          value={filters.query}
          onChange={e => set({ query: e.target.value })}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search size={15} color="#94a3b8" /></InputAdornment> }}
          sx={{ flex: 1, minWidth: 200 }}
        />
        <TextField select size="small" label="Ano" value={filters.year} onChange={e => set({ year: e.target.value })} SelectProps={{ native: true }} sx={{ minWidth: 120 }}>
          <option value="all">Todos</option>
          {years.map(y => <option key={y} value={String(y)}>{y}</option>)}
        </TextField>
        {languages.length > 1 && (
          <TextField select size="small" label="Idioma" value={filters.lang} onChange={e => set({ lang: e.target.value })} SelectProps={{ native: true }} sx={{ minWidth: 110 }}>
            <option value="all">Todos</option>
            {languages.map(l => <option key={l} value={l}>{l}</option>)}
          </TextField>
        )}
        <TextField select size="small" label="Ordenar por" value={filters.sort} onChange={e => set({ sort: e.target.value as DocSort })} SelectProps={{ native: true }} sx={{ minWidth: 230 }}>
          {DOC_SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </TextField>
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>
            {filtering ? `${shown} de ${docs.length} documentos` : `${docs.length} documentos`}
          </Typography>
          {filtering && (
            <Button size="small" startIcon={<X size={14} />} onClick={() => onChange({ ...DOC_FILTERS_DEFAULT, sort: filters.sort })} sx={{ textTransform: 'none', fontWeight: 700 }}>
              Limpar
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}

// Order of the documents on the site's /fundo-pensoes page — stored in card-visuals (pensionFundSort)
function PensionSortSetting() {
  const [value, setValue] = useState<'upload' | 'alpha' | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/card-visuals`)
      .then(r => r.json())
      .then(d => setValue(d?.pensionFundSort === 'alpha' ? 'alpha' : 'upload'))
      .catch(() => setValue(null));
  }, []);

  const save = async (next: 'upload' | 'alpha') => {
    const previous = value;
    setValue(next);
    setSaving(true);
    try {
      // Re-read and merge so the other card-visuals settings stay as they are
      const current = await fetch(`${API_BASE}/card-visuals`).then(r => {
        if (!r.ok) throw new Error();
        return r.json();
      });
      const res = await fetch(`${API_BASE}/card-visuals`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...current, pensionFundSort: next }),
      });
      if (!res.ok) throw new Error();
      setMsg({ type: 'success', text: next === 'alpha' ? 'O site mostra agora os documentos por ordem alfabética (A–Z).' : 'O site mostra agora os documentos pela ordem de carregamento.' });
    } catch {
      setValue(previous);
      setMsg({ type: 'error', text: 'Erro ao guardar a ordem dos documentos.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper elevation={0} sx={{ p: 2, mb: 2, borderRadius: 3, border: '1px solid #bae6fd', bgcolor: '#f0f9ff' }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', md: 'center' }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0369a1' }}>Ordem no site (/fundo-pensoes)</Typography>
          <Typography variant="caption" sx={{ color: '#64748b' }}>
            Como os documentos aparecem dentro de cada ano na página pública. A lista abaixo tem a sua própria ordenação.
          </Typography>
        </Box>
        <TextField
          select
          size="small"
          label="Ordem dos documentos"
          value={value ?? ''}
          disabled={value === null || saving}
          onChange={e => save(e.target.value as 'upload' | 'alpha')}
          SelectProps={{ native: true }}
          sx={{ minWidth: 240 }}
        >
          {value === null && <option value="">A carregar…</option>}
          <option value="upload">Ordem de carregamento</option>
          <option value="alpha">Alfabética (A–Z)</option>
        </TextField>
        {saving && <CircularProgress size={18} />}
      </Stack>
      {msg && <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mt: 1.5, borderRadius: 2 }}>{msg.text}</Alert>}
    </Paper>
  );
}

const NoMatchingDocs = ({ onClear }: { onClear: () => void }) => (
  <Paper elevation={0} sx={{ p: 5, textAlign: 'center', borderRadius: 4, border: '2px dashed #e2e8f0' }}>
    <Typography variant="body2" sx={{ color: '#94a3b8', mb: 1.5 }}>Nenhum documento corresponde aos filtros.</Typography>
    <Button size="small" onClick={onClear} sx={{ textTransform: 'none', fontWeight: 700 }}>Limpar filtros</Button>
  </Paper>
);

// ---- Main Editor ----
export default function RelatoriosEditor() {
  const [tab, setTab] = useState(0);
  const [statements, setStatements] = useState<FinancialStatement[]>([]);
  const [govReports, setGovReports] = useState<GovernanceReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [filters, setFilters] = useState<DocFilters>(DOC_FILTERS_DEFAULT);
  const clearFilters = () => setFilters(f => ({ ...DOC_FILTERS_DEFAULT, sort: f.sort }));

  const load = async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        fetch(`${API_BASE}/financial-statements`),
        fetch(`${API_BASE}/corporate-governance-reports`),
      ]);
      const data1 = await r1.json();
      setStatements(Array.isArray(data1) ? data1 : []);
      const gr = await r2.json();
      setGovReports(Array.isArray(gr) ? gr : []);
    } catch { setMsg({ type: 'error', text: 'Erro ao carregar.' }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  // --- Statements CRUD ---
  const createStatement = async (i: FinancialStatement) => {
    const r = await fetch(`${API_BASE}/financial-statements`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(i) });
    if (!r.ok) throw new Error();
    const saved = await r.json();
    setStatements(p => [saved, ...p]);
    setShowNew(false);
    setMsg({ type: 'success', text: 'Criado.' });
  };
  const saveStatement = async (i: FinancialStatement) => {
    const r = await fetch(`${API_BASE}/financial-statements/${i.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(i) });
    if (!r.ok) throw new Error();
    const saved = await r.json();
    setStatements(p => p.map(x => x.id === saved.id ? saved : x));
  };
  const deleteStatement = async (id: number) => {
    await fetch(`${API_BASE}/financial-statements/${id}`, { method: 'DELETE' });
    setStatements(p => p.filter(x => x.id !== id));
    setMsg({ type: 'success', text: 'Removido.' });
  };

  // --- Gov Reports CRUD ---
  const createGovReport = async (i: GovernanceReport) => {
    const r = await fetch(`${API_BASE}/corporate-governance-reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(i) });
    if (!r.ok) throw new Error();
    const saved = await r.json();
    setGovReports(p => [saved, ...p]);
    setShowNew(false);
    setMsg({ type: 'success', text: 'Criado.' });
  };
  const saveGovReport = async (i: GovernanceReport) => {
    const r = await fetch(`${API_BASE}/corporate-governance-reports/${i.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(i) });
    if (!r.ok) throw new Error();
    const saved = await r.json();
    setGovReports(p => p.map(x => x.id === saved.id ? saved : x));
  };
  const deleteGovReport = async (id: number) => {
    await fetch(`${API_BASE}/corporate-governance-reports/${id}`, { method: 'DELETE' });
    setGovReports(p => p.filter(x => x.id !== id));
    setMsg({ type: 'success', text: 'Removido.' });
  };

  return (
    <Box sx={{ pb: 6 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>Demonstrações financeiras e relatórios de governação corporativa.</Typography>
        </Box>
        {tab !== 4 && tab !== 5 && (
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setShowNew(v => !v)} sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}>Novo Documento</Button>
        )}
      </Stack>

      {/* Page routing info banner */}
      <Paper elevation={0} sx={{ p: 2.5, mb: 3, borderRadius: 3, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          📋 Roteamento de Documentos — o tipo define em qual página o ficheiro aparece
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} flexWrap="wrap" useFlexGap>
          {[
            { label: 'Relatório Anual', page: '/relatorio-contas', color: '#3b82f6', bg: '#eff6ff' },
            { label: 'Relatório Semestral', page: '/relatorio-semestral', color: '#10b981', bg: '#f0fdf4' },
            { label: 'Relatório Trimestral', page: '/relatorio-trimestral', color: '#f59e0b', bg: '#fffbeb' },
            { label: 'Fundo de Pensões', page: '/fundo-pensoes', color: '#0ea5e9', bg: '#f0f9ff' },
          ].map(r => (
            <Stack key={r.label} direction="row" alignItems="center" spacing={0.75} sx={{ px: 1.5, py: 0.75, borderRadius: 2, bgcolor: r.bg, border: `1px solid ${r.color}22` }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: r.color, flexShrink: 0 }} />
              <Typography variant="caption" sx={{ fontWeight: 700, color: r.color }}>{r.label}</Typography>
              <Typography variant="caption" sx={{ color: '#94a3b8' }}>→</Typography>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#64748b', fontFamily: 'monospace' }}>{r.page}</Typography>
            </Stack>
          ))}
        </Stack>
      </Paper>

      <PageUrlBanner urls={[
        { label: 'Relatórios Anuais', path: '/relatorio-contas' },
        { label: 'R. Trimestral', path: '/relatorio-trimestral' },
        { label: 'R. Semestral', path: '/relatorio-semestral' },
        { label: 'Fundo de Pensões', path: '/fundo-pensoes' },
      ]} />
      {msg && <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mb: 2, borderRadius: 2 }}>{msg.text}</Alert>}

      <Tabs value={tab} onChange={(_, v) => { setTab(v); setShowNew(false); clearFilters(); }} sx={{ mb: 3, '& .MuiTab-root': { fontWeight: 700, textTransform: 'none' } }}>
        <Tab label={
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#3b82f6' }} />
            <span>Anuais</span>
            <Chip label={statements.filter(s => s.statementType === 'Relatório Anual').length} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#eff6ff', color: '#1d4ed8' }} />
          </Stack>
        } />
        <Tab label={
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981' }} />
            <span>Semestrais</span>
            <Chip label={statements.filter(s => s.statementType === 'Relatório Semestral').length} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#f0fdf4', color: '#065f46' }} />
          </Stack>
        } />
        <Tab label={
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#f59e0b' }} />
            <span>Trimestrais</span>
            <Chip label={statements.filter(s => s.statementType === 'Relatório Trimestral').length} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#fffbeb', color: '#b45309' }} />
          </Stack>
        } />
        <Tab label={
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#0ea5e9' }} />
            <span>Fundo de Pensões</span>
            <Chip label={statements.filter(s => s.statementType === 'Fundo de Pensões').length} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#f0f9ff', color: '#0369a1' }} />
          </Stack>
        } />
        <Tab label={<Stack direction="row" spacing={1} alignItems="center"><span>Governação</span><Chip label={govReports.length} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#f1f5f9', color: '#64748b' }} /></Stack>} />
        <Tab label="🔵 Destaque + Métricas KPI" />
      </Tabs>

      {tab === 5 ? (
        <DestaqueEditor />
      ) : tab === 4 ? (
        <>
          {loading
            ? <Stack alignItems="center" sx={{ py: 8 }}><CircularProgress /></Stack>
            : govReports.length === 0
              ? <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 4 }}><Typography variant="body2" sx={{ color: '#94a3b8' }}>Sem relatórios de governação.</Typography></Paper>
              : (() => {
                  const shown = filterAndSortDocs(govReports, r => r.reportYear, filters);
                  return (
                    <>
                      <DocListToolbar docs={govReports.map(r => ({ year: r.reportYear, language: r.language }))} filters={filters} onChange={setFilters} shown={shown.length} />
                      {shown.length === 0
                        ? <NoMatchingDocs onClear={clearFilters} />
                        : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2 }}>
                            {shown.map(r => <GovReportCard key={r.id} item={r} onSave={saveGovReport} onDelete={deleteGovReport} />)}
                          </Box>}
                    </>
                  );
                })()
          }
          {showNew && <NewGovReportForm onSubmit={createGovReport} onCancel={() => setShowNew(false)} />}
        </>
      ) : (
        <>
          {tab === 3 && <PensionSortSetting />}
          {/* Page-scoped "new document" form */}
          {showNew && (() => {
            const typeMap: Record<number, string> = { 0: 'Relatório Anual', 1: 'Relatório Semestral', 2: 'Relatório Trimestral', 3: 'Fundo de Pensões' };
            return <NewStatementForm key={tab} defaultType={typeMap[tab]} onSubmit={createStatement} onCancel={() => setShowNew(false)} />;
          })()}

          {loading
            ? <Stack alignItems="center" sx={{ py: 8 }}><CircularProgress /></Stack>
            : (() => {
                const typeMap: Record<number, string> = { 0: 'Relatório Anual', 1: 'Relatório Semestral', 2: 'Relatório Trimestral', 3: 'Fundo de Pensões' };
                const filtered = statements.filter(s => s.statementType === typeMap[tab]);
                if (filtered.length === 0 && !showNew) return (
                  <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 4, border: '2px dashed #e2e8f0' }}>
                    <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
                      Nenhum documento do tipo <strong>{typeMap[tab]}</strong> encontrado.
                    </Typography>
                    <Button variant="outlined" startIcon={<Plus size={16} />} onClick={() => setShowNew(true)} sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}>
                      Adicionar Primeiro Documento
                    </Button>
                  </Paper>
                );
                if (filtered.length === 0) return null;
                const shown = filterAndSortDocs(filtered, s => s.year, filters);
                return (
                  <>
                    <DocListToolbar docs={filtered} filters={filters} onChange={setFilters} shown={shown.length} />
                    {shown.length === 0
                      ? <NoMatchingDocs onClear={clearFilters} />
                      : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2 }}>
                          {shown.map(s => <StatementCard key={s.id} item={s} onSave={saveStatement} onDelete={deleteStatement} />)}
                        </Box>}
                  </>
                );
              })()
          }
        </>
      )}
    </Box>
  );
}
