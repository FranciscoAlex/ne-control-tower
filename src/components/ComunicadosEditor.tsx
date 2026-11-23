import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  FormGroup,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FileText,
  Image,
  Link,
  ListChecks,
  Move,
  Pencil,
  Plus,
  Star,
  Tags,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import ImagePositionDialog from './ImagePositionDialog';
import PageUrlBanner from './PageUrlBanner';
import RichTextEditor from './RichTextEditor';
import InlineRichText from './InlineRichText';
import SharedFilePicker from './SharedFilePicker';
import MarkdownRenderer from './MarkdownRenderer';

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'}/investor-content`;

type Communication = {
  id?: number;
  title: string;
  communicationType: string;
  category: string;
  summary: string;
  contentHtml: string;
  publishedAt: string;       // ISO: "2025-04-15T00:00:00"
  slugId: string;
  author: string;
  documentUrl: string;
  imageUrl: string;
  displaySections: string;   // comma-separated: "HOME,COMUNICADOS,RELATORIOS"
};

// Section options
export const DISPLAY_SECTIONS = [
  { key: 'HOME',        label: 'Página Inicial (Notícias)' },
  { key: 'COMUNICADOS', label: 'Comunicados (/ensa/comunicados)' },
  { key: 'RELATORIOS',  label: 'Relatórios (/ensa/relatorios)' },
];

// Special token stored in displaySections: marks the item as the featured
// (primary) news on the home page. Not a section — kept out of DISPLAY_SECTIONS.
export const FEATURED_KEY = 'DESTAQUE';

/** Builds a URL-friendly slug so articles get a readable link instead of /90.html */
function slugifyTitle(title: string): string {
  return (title || '')
    .replace(/<[^>]*>/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// ---- Cover-image focal point ----
// Stored inside imageUrl as a fragment: "/uploads/x.jpg#pos=30-45" means CSS
// object-position "30% 45%". Fragments never reach the server, so the image
// URL keeps working everywhere and no backend field is required. The public
// site (App.tsx / PressReleases / NewsDetail) parses the same format.
const IMG_POS_RE = /#pos=(\d{1,3})-(\d{1,3})$/;

/** CSS object-position encoded in the URL, or centre when absent. */
function imagePosOf(url: string): string {
  const m = (url || '').match(IMG_POS_RE);
  return m ? `${m[1]}% ${m[2]}%` : '50% 50%';
}

/** The URL without the focal-point fragment (safe to use as <img src>). */
function imageSrcOf(url: string): string {
  return (url || '').replace(IMG_POS_RE, '');
}

/** Re-encode a chosen object-position ("30% 45%") into the URL fragment. */
function withImagePos(url: string, position: string): string {
  const clean = imageSrcOf(url);
  if (!clean) return clean;
  const parts = position.trim().split(/\s+/);
  const x = Math.round(parseFloat(parts[0]));
  const y = Math.round(parseFloat(parts[1] ?? parts[0]));
  if (!Number.isFinite(x) || !Number.isFinite(y)) return clean;
  return `${clean}#pos=${x}-${y}`;
}

/** Plain-text version of a possibly-HTML title, for list headers. */
function stripHtml(html: string): string {
  return html ? html.replace(/<[^>]*>/g, '') : '';
}

const COMM_TYPES = ['PressRelease', 'NotaImprensa', 'Comunicado', 'Notícia', 'Aviso', 'Outro'];

// ---- Categories ----
// Managed in the "Categorias" dialog and stored by the API (/communication-categories).
// All appear as filters on the site's /comunicados page in this order; the featured
// one (★) is shown in its own colour. Items store the category name.
type CommCategory = { id: string; name: string; featured: boolean };

// Used only while the API list is loading or unreachable (same as the API default)
const DEFAULT_CATEGORIES: CommCategory[] = [
  { id: 'comunicado-ao-mercado', name: 'Comunicado ao Mercado', featured: true },
  ...['Finanças', 'Resultados', 'Corporativo', 'Operacional', 'Estratégia', 'Governança', 'Outro']
    .map(name => ({ id: slugifyTitle(name), name, featured: false })),
];

/** Category options for a select; keeps an item's current category even if it is no longer managed. */
function categoryOptions(names: string[], current: string): string[] {
  return current && !names.includes(current) ? [...names, current] : names;
}

const TYPE_COLORS: Record<string, string> = {
  PressRelease: '#164993',
  NotaImprensa: '#0891b2',
  Comunicado:   '#7c3aed',
  Notícia:      '#059669',
  Aviso:        '#b45309',
  Outro:        '#475569',
};

// Format ISO date to "YYYY-MM-DD" for date input
function toDateInput(iso: string) {
  if (!iso) return '';
  return iso.slice(0, 10);
}

// Format date input to ISO string for backend
function toISODateTime(dateInput: string) {
  if (!dateInput) return new Date().toISOString().slice(0, 19);
  return `${dateInput}T00:00:00`;
}

function sectionsToSet(csv: string): Set<string> {
  return new Set(csv ? csv.split(',').map(s => s.trim()).filter(Boolean) : []);
}

function setToSections(s: Set<string>): string {
  return Array.from(s).join(',');
}

function emptyCommunication(defaultSections = 'HOME,COMUNICADOS'): Communication {
  return {
    title: '',
    communicationType: 'PressRelease',
    category: 'Corporativo',
    summary: '',
    contentHtml: '',
    publishedAt: toISODateTime(new Date().toISOString().slice(0, 10)),
    slugId: '',
    author: '',
    documentUrl: '',
    imageUrl: '',
    displaySections: defaultSections,
  };
}

// ---- Visibility checkboxes sub-component ----
function SectionCheckboxes({ value, onChange, disabled }: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const active = sectionsToSet(value);
  const toggle = (key: string) => {
    const next = new Set(active);
    next.has(key) ? next.delete(key) : next.add(key);
    // Featured only makes sense for items shown on the home page
    if (key === 'HOME' && !next.has('HOME')) next.delete(FEATURED_KEY);
    onChange(setToSections(next));
  };
  return (
    <Box>
      <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', letterSpacing: 1, textTransform: 'uppercase' }}>
        Visibilidade — Mostrar em:
      </Typography>
      <FormGroup row sx={{ mt: 0.5, flexWrap: 'wrap' }}>
        {DISPLAY_SECTIONS.map(s => (
          <FormControlLabel
            key={s.key}
            control={<Checkbox size="small" checked={active.has(s.key)} onChange={() => toggle(s.key)} disabled={disabled} sx={{ p: 0.5 }} />}
            label={<Typography variant="caption" sx={{ fontWeight: 600 }}>{s.label}</Typography>}
            sx={{ mr: 2 }}
          />
        ))}
      </FormGroup>
      <FormControlLabel
        control={
          <Checkbox
            size="small"
            checked={active.has(FEATURED_KEY)}
            onChange={() => toggle(FEATURED_KEY)}
            disabled={disabled || !active.has('HOME')}
            sx={{ p: 0.5, color: '#f59e0b', '&.Mui-checked': { color: '#f59e0b' } }}
          />
        }
        label={
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#b45309' }}>
            ★ Notícia principal (destaque na página inicial)
          </Typography>
        }
        sx={{ mt: 0.5 }}
      />
      {!active.has('HOME') && (
        <Typography variant="caption" sx={{ display: 'block', color: '#94a3b8' }}>
          Active "Página Inicial" para poder marcar como notícia principal.
        </Typography>
      )}
    </Box>
  );
}

// ---- Communication Card (expandable) ----
function CommunicationCard({
  comm,
  onSave,
  onDelete,
  selectMode,
  selected,
  onToggleSelect,
  categoryNames,
}: {
  comm: Communication;
  onSave: (c: Communication) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  categoryNames: string[];
  selectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [data, setData] = useState<Communication>(comm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [imageLibraryOpen, setImageLibraryOpen] = useState(false);
  const [fileLibraryOpen, setFileLibraryOpen] = useState(false);
  const [posDialogOpen, setPosDialogOpen] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setData(comm); }, [comm]);

  const handleSave = async () => {
    try {
      setSaving(true);
      setMsg(null);
      await onSave(data);
      setEditing(false);
      setMsg({ type: 'success', text: 'Guardado com sucesso.' });
    } catch {
      setMsg({ type: 'error', text: 'Erro ao guardar. Tente novamente.' });
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !comm.id) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      setUploading(true);
      const res = await fetch(`${API_BASE}/communications/${comm.id}/upload`, { method: 'POST', body: formData });
      if (!res.ok) throw new Error();
      const saved = await res.json();
      setData(p => ({ ...p, documentUrl: saved.url }));
      setMsg({ type: 'success', text: `"${file.name}" carregado — URL actualizado automaticamente.` });
    } catch {
      setMsg({ type: 'error', text: 'Erro ao carregar ficheiro.' });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      setUploadingCover(true);
      const res = await fetch(`${API_BASE}/media-assets/images/upload`, { method: 'POST', body: formData });
      if (!res.ok) throw new Error();
      const saved = await res.json();
      setData(p => ({ ...p, imageUrl: saved.url || saved.imageUrl || p.imageUrl }));
      setMsg({ type: 'success', text: `Imagem "${file.name}" carregada para biblioteca e aplicada.` });
      setPosDialogOpen(true); // let the editor frame the image straight away
    } catch {
      setMsg({ type: 'error', text: 'Erro ao carregar imagem de capa.' });
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const activeSections = sectionsToSet(data.displaySections);
  const typeColor = TYPE_COLORS[data.communicationType] ?? '#475569';

  return (
    <Paper sx={{ borderRadius: 4, border: '1px solid #e2e8f0', overflow: 'hidden', mb: 2 }}>
      {/* Header */}
      <Box
        onClick={() => { if (selectMode && comm.id) { onToggleSelect?.(comm.id); } else { setOpen(v => !v); } }}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, cursor: 'pointer', userSelect: 'none', bgcolor: selected ? '#eff6ff' : open ? '#f8fafc' : 'white', '&:hover': { bgcolor: selected ? '#dbeafe' : '#f8fafc' }, outline: selected ? '2px solid #3b82f6' : 'none', outlineOffset: -2 }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          {selectMode && comm.id ? (
            <Checkbox
              checked={!!selected}
              onChange={() => onToggleSelect?.(comm.id!)}
              onClick={e => e.stopPropagation()}
              size="small"
              sx={{ p: 0.5 }}
            />
          ) : (
            <IconButton size="small" tabIndex={-1} onClick={e => { e.stopPropagation(); setOpen(v => !v); }}>
              {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
            </IconButton>
          )}
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b' }}>
              {stripHtml(data.title) || '(sem título)'}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.3, flexWrap: 'wrap' }}>
              <Chip
                label={data.communicationType}
                size="small"
                sx={{ fontWeight: 700, fontSize: '0.65rem', bgcolor: alpha(typeColor, 0.1), color: typeColor }}
              />
              {data.category && (
                <Chip label={data.category} size="small" sx={{ fontWeight: 600, fontSize: '0.65rem', bgcolor: '#f1f5f9', color: '#64748b' }} />
              )}
              <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                {data.publishedAt ? toDateInput(data.publishedAt) : '—'}
              </Typography>
              {data.author && (
                <Typography variant="caption" sx={{ color: '#94a3b8' }}>{data.author}</Typography>
              )}
              {/* Visibility section badges */}
              {DISPLAY_SECTIONS.filter(s => activeSections.has(s.key)).map(s => (
                <Chip key={s.key} label={s.key} size="small" sx={{ height: 16, fontWeight: 700, fontSize: '0.6rem', bgcolor: '#dcfce7', color: '#166534' }} />
              ))}
              {activeSections.has(FEATURED_KEY) && (
                <Chip label="★ PRINCIPAL" size="small" sx={{ height: 16, fontWeight: 800, fontSize: '0.6rem', bgcolor: '#fef3c7', color: '#b45309' }} />
              )}
            </Stack>
          </Box>
        </Stack>
        <Stack direction="row" spacing={1} onClick={e => e.stopPropagation()}>
          {editing ? (
            <>
              <Button size="small" onClick={handleSave} disabled={saving} startIcon={saving ? <CircularProgress size={14} /> : <Check size={14} />} variant="contained" sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}>Guardar</Button>
              <Button size="small" onClick={() => { setEditing(false); setData(comm); }} startIcon={<X size={14} />} sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}>Cancelar</Button>
            </>
          ) : (
            <Button size="small" onClick={() => { setOpen(true); setEditing(true); }} startIcon={<Pencil size={14} />} sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}>Editar</Button>
          )}
          {comm.id && (
            confirmDelete
              ? <Stack direction="row" spacing={1}>
                  <Button size="small" color="error" variant="contained" onClick={() => onDelete(comm.id!)} sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}>Confirmar</Button>
                  <Button size="small" onClick={() => setConfirmDelete(false)} sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}>Cancelar</Button>
                </Stack>
              : <IconButton size="small" color="error" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /></IconButton>
          )}
        </Stack>
      </Box>

      <Collapse in={open}>
        <Box sx={{ px: 3, pb: 3 }}>
          {msg && (
            <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mb: 2, borderRadius: 2 }}>{msg.text}</Alert>
          )}

          {/* Visibility */}
          <Box sx={{ mb: 3, mt: 1, p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
            <SectionCheckboxes value={data.displaySections} onChange={v => setData(p => ({ ...p, displaySections: v }))} disabled={!editing} />
          </Box>

          {/* Metadata row */}
          <Typography variant="overline" sx={{ fontWeight: 800, color: '#64748b', letterSpacing: 1.5 }}>Metadados</Typography>
          <Stack spacing={2} sx={{ mt: 1.5, mb: 3 }}>
            <InlineRichText
              label="Título *"
              value={data.title}
              onChange={html => setData(p => ({ ...p, title: html }))}
              disabled={!editing}
              placeholder="Título da notícia..."
            />
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <TextField
                select
                label="Tipo"
                value={data.communicationType}
                onChange={e => setData(p => ({ ...p, communicationType: e.target.value }))}
                disabled={!editing}
                size="small"
                sx={{ minWidth: 150 }}
                SelectProps={{ native: true }}
              >
                {COMM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </TextField>
              <TextField
                select
                label="Categoria"
                value={data.category}
                onChange={e => setData(p => ({ ...p, category: e.target.value }))}
                disabled={!editing}
                size="small"
                sx={{ minWidth: 150 }}
                SelectProps={{ native: true }}
              >
                {categoryOptions(categoryNames, data.category).map(c => <option key={c} value={c}>{c}</option>)}
              </TextField>
              <TextField
                label="Data de Publicação"
                type="date"
                value={toDateInput(data.publishedAt)}
                onChange={e => setData(p => ({ ...p, publishedAt: toISODateTime(e.target.value) }))}
                disabled={!editing}
                size="small"
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 180 }}
              />
              <TextField
                label="Autor"
                value={data.author}
                onChange={e => setData(p => ({ ...p, author: e.target.value }))}
                disabled={!editing}
                size="small"
                sx={{ flex: 1 }}
              />
            </Stack>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <TextField
                label="Slug ID"
                value={data.slugId}
                onChange={e => setData(p => ({ ...p, slugId: e.target.value }))}
                disabled={!editing}
                size="small"
                sx={{ flex: 1 }}
                placeholder="PR-2025-001"
              />
              <TextField
                label="URL do Documento"
                value={data.documentUrl}
                onChange={e => setData(p => ({ ...p, documentUrl: e.target.value }))}
                disabled={!editing}
                size="small"
                sx={{ flex: 2 }}
                InputProps={{ startAdornment: data.documentUrl ? <Link size={14} color="#94a3b8" style={{ marginRight: 6, flexShrink: 0 }} /> : undefined }}
              />
            </Stack>
            {/* Document: pick from library (works before saving) or upload directly */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="center" flexWrap="wrap">
              {editing && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<FileText size={14} />}
                  onClick={() => setFileLibraryOpen(true)}
                  sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12, whiteSpace: 'nowrap' }}
                >
                  Biblioteca de Documentos (PDF)
                </Button>
              )}
              {editing && comm.id && (
                <>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={uploading ? <CircularProgress size={13} /> : <Upload size={14} />}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12, whiteSpace: 'nowrap' }}
                  >
                    {uploading ? 'A carregar...' : 'Upload Ficheiro'}
                  </Button>
                  <input ref={fileInputRef} type="file" style={{ display: 'none' }} onChange={handleFileUpload} />
                </>
              )}
              {data.documentUrl && (
                <Button
                  size="small"
                  href={data.documentUrl}
                  target="_blank"
                  rel="noopener"
                  startIcon={<FileText size={14} />}
                  sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}
                >
                  Abrir documento
                </Button>
              )}
            </Stack>
            {data.documentUrl && (
              <Typography variant="caption" sx={{ color: '#059669', fontWeight: 600 }}>
                ✓ Documento anexado — será apresentado dentro da notícia no site.
              </Typography>
            )}
            <TextField
              label="URL da Imagem"
              value={data.imageUrl}
              onChange={e => setData(p => ({ ...p, imageUrl: e.target.value }))}
              disabled={!editing}
              size="small"
              fullWidth
              placeholder="https://..."
            />
            {/* Cover image upload + preview */}
            {(editing || data.imageUrl) && (
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                {editing && (
                  <>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<Image size={14} />}
                      onClick={() => setImageLibraryOpen(true)}
                      sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12, whiteSpace: 'nowrap' }}
                    >
                      Biblioteca
                    </Button>
                    {data.imageUrl && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Move size={14} />}
                        onClick={() => setPosDialogOpen(true)}
                        sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12, whiteSpace: 'nowrap' }}
                      >
                        Ajustar Enquadramento
                      </Button>
                    )}
                  </>
                )}
                {data.imageUrl && (
                  <Box
                    component="img"
                    src={imageSrcOf(data.imageUrl)}
                    sx={{
                      height: 80,
                      maxWidth: 160,
                      width: 160,
                      objectFit: 'cover',
                      objectPosition: imagePosOf(data.imageUrl),
                      borderRadius: 2,
                      border: '1px solid #e2e8f0',
                      bgcolor: '#f8fafc',
                    }}
                  />
                )}
              </Box>
            )}
          </Stack>

          <ImagePositionDialog
            open={posDialogOpen}
            src={imageSrcOf(data.imageUrl) || null}
            initialPosition={imagePosOf(data.imageUrl)}
            title="Ajustar Enquadramento da Imagem"
            aspectRatio="16 / 9"
            saveLabel="Aplicar"
            onClose={() => setPosDialogOpen(false)}
            onSave={(position) => {
              setData(p => ({ ...p, imageUrl: withImagePos(p.imageUrl, position) }));
              setPosDialogOpen(false);
              setMsg({ type: 'success', text: 'Enquadramento aplicado — clique em "Guardar" para publicar.' });
            }}
          />

          <SharedFilePicker
            open={imageLibraryOpen}
            onClose={() => setImageLibraryOpen(false)}
            onSelect={(f) => {
              setData((p) => ({ ...p, imageUrl: f.url }));
              setMsg({ type: 'success', text: 'Imagem seleccionada da biblioteca.' });
              setPosDialogOpen(true); // let the editor frame the image straight away
            }}
            title="Biblioteca de imagens (Notícias)"
            defaultTab={1}
          />

          <SharedFilePicker
            open={fileLibraryOpen}
            onClose={() => setFileLibraryOpen(false)}
            onSelect={(f) => {
              setData((p) => ({ ...p, documentUrl: f.url }));
              setMsg({ type: 'success', text: `Documento "${f.name}" anexado à notícia.` });
            }}
            title="Biblioteca de documentos (PDF)"
            defaultTab={2}
          />

          <Divider sx={{ my: 2 }} />

          {/* Summary */}
          <Typography variant="overline" sx={{ fontWeight: 800, color: '#64748b', letterSpacing: 1.5 }}>Resumo</Typography>
          <TextField
            value={data.summary}
            onChange={e => setData(p => ({ ...p, summary: e.target.value }))}
            disabled={!editing}
            fullWidth
            multiline
            minRows={3}
            size="small"
            sx={{ mt: 1.5, mb: 3 }}
            placeholder="Breve resumo visível na listagem..."
          />

          <Divider sx={{ my: 2 }} />

          {/* Content HTML */}
          <Typography variant="overline" sx={{ fontWeight: 800, color: '#64748b', letterSpacing: 1.5 }}>Conteúdo</Typography>
          <Box sx={{ mt: 1.5 }}>
            <RichTextEditor
              value={data.contentHtml}
              onChange={html => setData(p => ({ ...p, contentHtml: html }))}
              disabled={!editing}
              minHeight={220}
            />
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
}

// ---- New Communication inline form ----
function NewCommunicationForm({
  onSubmit,
  onCancel,
  categoryNames,
  defaultSections = 'HOME,COMUNICADOS',
}: {
  onSubmit: (c: Communication) => Promise<void>;
  onCancel: () => void;
  categoryNames: string[];
  defaultSections?: string;
}) {
  const [data, setData] = useState<Communication>(() => {
    const empty = emptyCommunication(defaultSections);
    return categoryNames.includes(empty.category) ? empty : { ...empty, category: categoryNames[0] ?? '' };
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [imageLibraryOpen, setImageLibraryOpen] = useState(false);
  const [fileLibraryOpen, setFileLibraryOpen] = useState(false);
  const [posDialogOpen, setPosDialogOpen] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadingCover(true);
      const response = await fetch(`${API_BASE}/media-assets/images/upload`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error();
      const payload = await response.json() as { url?: string };
      setData((p) => ({ ...p, imageUrl: payload.url || p.imageUrl }));
      setPosDialogOpen(true); // let the editor frame the image straight away
    } catch {
      setErr('Erro ao carregar imagem para a biblioteca.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!stripHtml(data.title).trim()) { setErr('O título é obrigatório.'); return; }
    if (data.title.length > 500) {
      setErr(`O título excede o limite de 500 caracteres (tem ${data.title.length}). Remova a formatação colada ou encurte o texto.`);
      return;
    }
    // Without a slug the article URL falls back to the numeric id
    const payload = data.slugId.trim() ? data : { ...data, slugId: slugifyTitle(data.title) };
    try {
      setSaving(true);
      setErr('');
      await onSubmit(payload);
    } catch (e: any) {
      // Show the underlying cause so the problem is diagnosable
      setErr(`Erro ao criar comunicação: ${e?.message || 'falha de rede'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mb: 3, borderRadius: 4, border: '2px dashed #164993', bgcolor: '#f9fbff' }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#164993', mb: 2 }}>Nova Comunicação</Typography>
      <Stack spacing={2}>
        <InlineRichText label="Título *" value={data.title} onChange={html => setData(p => ({ ...p, title: html }))} placeholder="Título da notícia..." />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField select label="Tipo" value={data.communicationType} onChange={e => setData(p => ({ ...p, communicationType: e.target.value }))} size="small" sx={{ minWidth: 150 }} SelectProps={{ native: true }}>
            {COMM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </TextField>
          <TextField select label="Categoria" value={data.category} onChange={e => setData(p => ({ ...p, category: e.target.value }))} size="small" sx={{ minWidth: 150 }} SelectProps={{ native: true }}>
            {categoryOptions(categoryNames, data.category).map(c => <option key={c} value={c}>{c}</option>)}
          </TextField>
          <TextField
            label="Data de Publicação"
            type="date"
            value={toDateInput(data.publishedAt)}
            onChange={e => setData(p => ({ ...p, publishedAt: toISODateTime(e.target.value) }))}
            size="small"
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 180 }}
          />
          <TextField label="Autor" value={data.author} onChange={e => setData(p => ({ ...p, author: e.target.value }))} size="small" sx={{ flex: 1 }} />
        </Stack>
        <TextField label="Resumo" value={data.summary} onChange={e => setData(p => ({ ...p, summary: e.target.value }))} fullWidth multiline minRows={2} size="small" placeholder="Breve resumo visível na listagem..." />

        {/* Conteúdo — o corpo da notícia, editável já na criação */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'block', mb: 1 }}>
            CONTEÚDO
          </Typography>
          <RichTextEditor
            value={data.contentHtml}
            onChange={html => setData(p => ({ ...p, contentHtml: html }))}
            minHeight={200}
          />
          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 0.5 }}>
            Corpo da notícia. Use a barra de ferramentas para negrito, itálico, listas e títulos.
          </Typography>
        </Box>

        <TextField
          label="URL da Imagem"
          value={data.imageUrl}
          onChange={e => setData(p => ({ ...p, imageUrl: e.target.value }))}
          fullWidth
          size="small"
          placeholder="https://..."
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Image size={14} />}
            onClick={() => setImageLibraryOpen(true)}
            sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}
          >
            Escolher Imagem
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<FileText size={14} />}
            onClick={() => setFileLibraryOpen(true)}
            sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12 }}
          >
            Anexar Documento (PDF)
          </Button>
        </Stack>
        <TextField
          label="URL do Documento (PDF)"
          value={data.documentUrl}
          onChange={e => setData(p => ({ ...p, documentUrl: e.target.value }))}
          fullWidth
          size="small"
          placeholder="/uploads/shared-files/..."
          helperText={data.documentUrl ? 'Será apresentado dentro da notícia no site.' : ''}
        />
        {data.imageUrl && (
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <Box
              component="img"
              src={imageSrcOf(data.imageUrl)}
              sx={{
                height: 96,
                maxWidth: 180,
                width: 180,
                objectFit: 'cover',
                objectPosition: imagePosOf(data.imageUrl),
                borderRadius: 2,
                border: '1px solid #e2e8f0',
                bgcolor: '#f8fafc',
              }}
            />
            <Button
              size="small"
              variant="outlined"
              startIcon={<Move size={14} />}
              onClick={() => setPosDialogOpen(true)}
              sx={{ borderRadius: 2, textTransform: 'none', fontSize: 12, whiteSpace: 'nowrap' }}
            >
              Ajustar Enquadramento
            </Button>
          </Stack>
        )}
        <ImagePositionDialog
          open={posDialogOpen}
          src={imageSrcOf(data.imageUrl) || null}
          initialPosition={imagePosOf(data.imageUrl)}
          title="Ajustar Enquadramento da Imagem"
          aspectRatio="16 / 9"
          saveLabel="Aplicar"
          onClose={() => setPosDialogOpen(false)}
          onSave={(position) => {
            setData(p => ({ ...p, imageUrl: withImagePos(p.imageUrl, position) }));
            setPosDialogOpen(false);
          }}
        />
        <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
          <SectionCheckboxes value={data.displaySections} onChange={v => setData(p => ({ ...p, displaySections: v }))} />
        </Box>
        {err && <Alert severity="error" sx={{ borderRadius: 2 }}>{err}</Alert>}
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={handleSubmit} disabled={saving || !stripHtml(data.title).trim()} startIcon={saving ? <CircularProgress size={14} /> : <Check size={14} />} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
            Criar Comunicação
          </Button>
          <Button onClick={onCancel} startIcon={<X size={14} />} sx={{ borderRadius: 2, textTransform: 'none' }}>Cancelar</Button>
        </Stack>
      </Stack>

      <SharedFilePicker
        open={imageLibraryOpen}
        onClose={() => setImageLibraryOpen(false)}
        onSelect={(f) => {
          setData((p) => ({ ...p, imageUrl: f.url }));
          setPosDialogOpen(true); // let the editor frame the image straight away
        }}
        title="Biblioteca de imagens (Notícias)"
      />
    </Paper>
  );
}

// ---- Categories manager dialog ----
function CategoriesDialog({
  open,
  categories,
  onClose,
  onSaved,
}: {
  open: boolean;
  categories: CommCategory[];
  onClose: () => void;
  onSaved: (saved: CommCategory[]) => void;
}) {
  const [draft, setDraft] = useState<CommCategory[]>(categories);
  const [newName, setNewName] = useState('');
  const [usage, setUsage] = useState<Record<string, number> | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setDraft(categories);
    setNewName('');
    setErr('');
    setUsage(null);
    // Count items per category across every section, so a category in use is never removed
    fetch(`${API_BASE}/communications`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then((list: Communication[]) => {
        const counts: Record<string, number> = {};
        (Array.isArray(list) ? list : []).forEach(c => { if (c.category) counts[c.category] = (counts[c.category] ?? 0) + 1; });
        setUsage(counts);
      })
      .catch(() => setErr('Não foi possível contar as comunicações por categoria — a remoção fica bloqueada.'));
  }, [open, categories]);

  // Counts belong to the saved name; a renamed category keeps its items
  const usageOf = (c: CommCategory) => usage?.[categories.find(o => o.id === c.id)?.name ?? c.name] ?? 0;

  const update = (id: string, patch: Partial<CommCategory>) =>
    setDraft(p => p.map(c => (c.id === id ? { ...c, ...patch } : c)));
  const setFeatured = (id: string) => setDraft(p => p.map(c => ({ ...c, featured: c.id === id })));
  const move = (idx: number, dir: -1 | 1) => setDraft(p => {
    const next = [...p];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return p;
    [next[idx], next[j]] = [next[j], next[idx]];
    return next;
  });
  const add = () => {
    const name = newName.trim();
    if (!name) return;
    if (draft.some(c => c.name.trim().toLowerCase() === name.toLowerCase())) { setErr(`A categoria "${name}" já existe.`); return; }
    setDraft(p => [...p, { id: `${slugifyTitle(name) || 'categoria'}-${Date.now().toString(36)}`, name, featured: false }]);
    setNewName('');
    setErr('');
  };

  const handleSave = async () => {
    const names = draft.map(c => c.name.trim());
    if (names.some(n => !n)) { setErr('Todas as categorias precisam de um nome.'); return; }
    const dup = names.find((n, i) => names.findIndex(m => m.toLowerCase() === n.toLowerCase()) !== i);
    if (dup) { setErr(`A categoria "${dup}" está repetida.`); return; }
    if (!draft.some(c => c.featured)) { setErr('Escolha a categoria principal (★).'); return; }
    try {
      setSaving(true);
      setErr('');
      const res = await fetch(`${API_BASE}/communication-categories`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ categories: draft.map(c => ({ ...c, name: c.name.trim() })) }),
      });
      if (!res.ok) {
        let detail = '';
        try { const j = await res.json(); detail = j.message || ''; } catch { /* ignore */ }
        throw new Error(detail || `HTTP ${res.status}`);
      }
      const saved = await res.json();
      onSaved(Array.isArray(saved?.categories) ? saved.categories : draft);
    } catch (e: any) {
      setErr(`Erro ao guardar categorias: ${e?.message || 'falha de rede'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 800 }}>Categorias das Comunicações</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
          A categoria principal (<Star size={12} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: -1 }} />) aparece
          com uma cor própria na página <strong>/comunicados</strong>. Todas aparecem como filtros, por esta ordem.
          Mudar o nome actualiza também as comunicações que já usam a categoria.
        </Alert>
        <Stack spacing={1}>
          {draft.map((c, idx) => {
            const count = usageOf(c);
            const lockReason = c.featured
              ? 'A categoria principal não pode ser removida — escolha outra principal primeiro.'
              : usage === null ? 'A contar comunicações...'
              : count > 0 ? `Usada por ${count} comunicação(ões) — altere-as primeiro.` : '';
            return (
              <Stack key={c.id} direction="row" spacing={1} alignItems="center"
                sx={{ p: 1, borderRadius: 2, border: '1px solid', borderColor: c.featured ? '#fcd34d' : '#e2e8f0', bgcolor: c.featured ? '#fffbeb' : 'white' }}>
                <Tooltip title={c.featured ? 'Categoria principal' : 'Tornar categoria principal'}>
                  <IconButton size="small" onClick={() => setFeatured(c.id)}>
                    <Star size={16} color="#f59e0b" fill={c.featured ? '#f59e0b' : 'none'} />
                  </IconButton>
                </Tooltip>
                <TextField
                  value={c.name}
                  onChange={e => update(c.id, { name: e.target.value })}
                  size="small"
                  fullWidth
                  inputProps={{ maxLength: 100 }}
                />
                <Tooltip title="Comunicações com esta categoria">
                  <Chip label={usage === null ? '…' : count} size="small" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#f1f5f9', color: '#64748b' }} />
                </Tooltip>
                <IconButton size="small" onClick={() => move(idx, -1)} disabled={idx === 0}><ArrowUp size={15} /></IconButton>
                <IconButton size="small" onClick={() => move(idx, 1)} disabled={idx === draft.length - 1}><ArrowDown size={15} /></IconButton>
                <Tooltip title={lockReason || 'Remover'}>
                  <span>
                    <IconButton size="small" color="error" disabled={!!lockReason} onClick={() => setDraft(p => p.filter(x => x.id !== c.id))}>
                      <Trash2 size={15} />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            );
          })}
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <TextField
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            size="small"
            fullWidth
            placeholder="Nova categoria..."
            inputProps={{ maxLength: 100 }}
          />
          <Button variant="outlined" startIcon={<Plus size={14} />} onClick={add} disabled={!newName.trim()} sx={{ borderRadius: 2, textTransform: 'none', whiteSpace: 'nowrap' }}>
            Adicionar
          </Button>
        </Stack>
        {err && <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>{err}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving} sx={{ textTransform: 'none' }}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving} startIcon={saving ? <CircularProgress size={14} /> : <Check size={14} />} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Guardar Categorias
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ---- Main Editor ----
export default function ComunicadosEditor({
  sectionFilter,
  pageTitle = 'Comunicados e Mídia',
  pageSlug  = '/ensa/comunicados',
  pageDesc  = 'Gestão de press releases, notas de imprensa e comunicados institucionais.',
  defaultSections = 'HOME,COMUNICADOS',
  pageUrl = '/comunicados',
}: {
  sectionFilter?: string;
  pageTitle?: string;
  pageSlug?: string;
  pageDesc?: string;
  defaultSections?: string;
  pageUrl?: string;
} = {}) {
  const [tab, setTab] = useState(0);
  const [communications, setCommunications] = useState<Communication[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [categories, setCategories] = useState<CommCategory[]>(DEFAULT_CATEGORIES);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const categoryNames = categories.map(c => c.name);

  useEffect(() => {
    fetch(`${API_BASE}/communication-categories`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { if (Array.isArray(d?.categories) && d.categories.length) setCategories(d.categories); })
      .catch(() => { /* keep DEFAULT_CATEGORIES */ });
  }, []);

  const load = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (sectionFilter) params.set('section', sectionFilter);
      const res = await fetch(`${API_BASE}/communications?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCommunications(Array.isArray(data) ? data : []);
    } catch {
      setMsg({ type: 'error', text: 'Erro ao carregar comunicações.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [sectionFilter]);

  const COMM_TYPES_LIST = COMM_TYPES;
  const filtered = tab === 0
    ? communications
    : communications.filter(c => c.communicationType === COMM_TYPES_LIST[tab - 1]);

  const handleCreate = async (newComm: Communication) => {
    const res = await fetch(`${API_BASE}/communications`, {
      method: 'POST',
      // charset matters: titles/summaries carry accented Portuguese characters
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(newComm),
    });
    if (!res.ok) {
      // Surface the real reason instead of a generic "tente novamente"
      let detail = '';
      try {
        const body = await res.text();
        try {
          const j = JSON.parse(body);
          detail = j.message || j.error || body;
        } catch {
          detail = body;
        }
      } catch { /* ignore */ }
      throw new Error(`HTTP ${res.status}${detail ? ` — ${String(detail).slice(0, 300)}` : ''}`);
    }
    const saved = await res.json();
    setCommunications(prev => [saved, ...prev]);
    setShowNewForm(false);
    setMsg({ type: 'success', text: 'Comunicação criada com sucesso.' });
  };

  const handleSave = async (updated: Communication) => {
    if (!updated.id) return;
    const res = await fetch(`${API_BASE}/communications/${updated.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (!res.ok) throw new Error();
    const saved = await res.json();
    setCommunications(prev => prev.map(c => (c.id === saved.id ? saved : c)));
  };

  const handleDelete = async (id: number) => {
    await fetch(`${API_BASE}/communications/${id}`, { method: 'DELETE' });
    setCommunications(prev => prev.filter(c => c.id !== id));
    setMsg({ type: 'success', text: 'Comunicação removida.' });
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Eliminar ${selectedIds.size} comunicação(ões) selecionada(s)?`)) return;
    try {
      setBulkDeleting(true);
      await Promise.all(
        Array.from(selectedIds).map(id =>
          fetch(`${API_BASE}/communications/${id}`, { method: 'DELETE' })
        )
      );
      setCommunications(prev => prev.filter(c => !selectedIds.has(c.id!)));
      setMsg({ type: 'success', text: `${selectedIds.size} comunicação(ões) eliminada(s).` });
      setSelectedIds(new Set());
      setSelectMode(false);
    } catch {
      setMsg({ type: 'error', text: 'Erro ao eliminar algumas entradas.' });
    } finally {
      setBulkDeleting(false);
    }
  };

  return (
    <Box sx={{ pb: 6 }}>
      {/* Page header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Chip label={pageSlug} size="small" sx={{ fontWeight: 700, bgcolor: '#eef4ff', color: '#164993', mb: 1 }} />
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>{pageDesc}</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Tags size={16} />}
            onClick={() => setCategoriesOpen(true)}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            Categorias
          </Button>
          <Button
            variant={selectMode ? 'contained' : 'outlined'}
            color={selectMode ? 'warning' : 'inherit'}
            startIcon={selectMode ? <X size={16} /> : <ListChecks size={16} />}
            onClick={() => { setSelectMode(v => !v); setSelectedIds(new Set()); }}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            {selectMode ? 'Cancelar Seleção' : 'Selecionar'}
          </Button>
          {!selectMode && (
            <Button
              variant="contained"
              startIcon={<Plus size={16} />}
              onClick={() => setShowNewForm(v => !v)}
              sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
            >
              Nova Comunicação
            </Button>
          )}
        </Stack>
      </Stack>
      <PageUrlBanner urls={{ label: pageTitle, path: pageUrl }} />

      {msg && <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mb: 2, borderRadius: 2 }}>{msg.text}</Alert>}

      {showNewForm && (
        <NewCommunicationForm defaultSections={defaultSections} categoryNames={categoryNames} onSubmit={handleCreate} onCancel={() => setShowNewForm(false)} />
      )}

      <CategoriesDialog
        open={categoriesOpen}
        categories={categories}
        onClose={() => setCategoriesOpen(false)}
        onSaved={(saved) => {
          setCategories(saved);
          setCategoriesOpen(false);
          setMsg({ type: 'success', text: 'Categorias guardadas — já visíveis no site.' });
          load(); // renamed categories change the items' category too
        }}
      />

      {/* Type filter tabs */}
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 3, '& .MuiTab-root': { fontWeight: 700, textTransform: 'none', minWidth: 'auto' } }}
        variant="scrollable"
        scrollButtons="auto"
      >
        {['Todos', ...COMM_TYPES].map((label, i) => (
          <Tab
            key={label}
            label={
              <Stack direction="row" spacing={1} alignItems="center">
                <span>{label}</span>
                <Chip
                  label={i === 0 ? communications.length : communications.filter(c => c.communicationType === COMM_TYPES[i - 1]).length}
                  size="small"
                  sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#f1f5f9', color: '#64748b' }}
                />
              </Stack>
            }
          />
        ))}
      </Tabs>

      {/* List */}
      {loading ? (
        <Stack alignItems="center" sx={{ py: 8 }}>
          <CircularProgress />
          <Typography variant="caption" sx={{ mt: 2, color: '#94a3b8' }}>A carregar comunicações...</Typography>
        </Stack>
      ) : filtered.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 4, border: '1px solid #f1f5f9' }}>
          <Typography variant="body2" sx={{ color: '#94a3b8' }}>
            Sem comunicações{tab > 0 ? ` do tipo "${COMM_TYPES[tab - 1]}"` : ''}. Clique em "Nova Entrada" para adicionar.
          </Typography>
        </Paper>
      ) : (
        filtered.map(comm => (
          <CommunicationCard
            key={comm.id}
            comm={comm}
            onSave={handleSave}
            onDelete={handleDelete}
            categoryNames={categoryNames}
            selectMode={selectMode}
            selected={selectedIds.has(comm.id!)}
            onToggleSelect={toggleSelect}
          />
        ))
      )}

      {/* Bulk-select floating action bar */}
      {selectMode && (
        <Paper
          elevation={6}
          sx={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            borderRadius: 4,
            px: 3,
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            zIndex: 1300,
            bgcolor: 'white',
            border: '1px solid #e2e8f0',
            boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
            minWidth: 380,
          }}
        >
          <CheckSquare size={18} color="#3b82f6" />
          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', flex: 1 }}>
            {selectedIds.size} selecionado(s)
          </Typography>
          <Button
            size="small"
            onClick={() => setSelectedIds(new Set(filtered.filter(c => c.id).map(c => c.id!)))}
            disabled={selectedIds.size === filtered.filter(c => c.id).length}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: 12 }}
          >
            Todos
          </Button>
          <Button
            size="small"
            onClick={() => setSelectedIds(new Set())}
            disabled={selectedIds.size === 0}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: 12 }}
          >
            Limpar
          </Button>
          <Button
            size="small"
            variant="contained"
            color="error"
            disabled={selectedIds.size === 0 || bulkDeleting}
            onClick={handleBulkDelete}
            startIcon={bulkDeleting ? <CircularProgress size={13} color="inherit" /> : <Trash2 size={14} />}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
          >
            Eliminar{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
          </Button>
        </Paper>
      )}
    </Box>
  );
}
