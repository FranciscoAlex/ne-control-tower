import { useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
  alpha,
  Tooltip,
} from '@mui/material';
import { 
  Plus, 
  Save, 
  Trash2, 
  UserPlus, 
  Edit2, 
  X,
  Briefcase,
  Upload,
  Download,
  Crop
} from 'lucide-react';
import PageUrlBanner from './PageUrlBanner';
import SharedFilePicker from './SharedFilePicker';
import ImagePositionDialog from './ImagePositionDialog';
import RichTextEditor from './RichTextEditor';

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'}/investor-content`;

type OrganMember = {
  name: string;
  role: string;
  photoUrl: string;
  bio?: string;
};

type Organ = {
  id: string;
  title: string;
  description: string;
  color: string;
  transparencyTitle?: string;
  transparencyText?: string;
  stat1Value?: string;
  stat1Label?: string;
  stat2Value?: string;
  stat2Label?: string;
  card1Title?: string;
  card1Text?: string;
  card2Title?: string;
  card2Text?: string;
  teamPhotoUrl?: string;
  teamPhotoPosition?: string;
  members: OrganMember[];
};

type OrganMembersData = {
  updatedAt: string;
  organs: Organ[];
};

const DEFAULTS: OrganMembersData = {
  updatedAt: '',
  organs: [],
};

const EXECUTIVE_ORGAN_ID = 'corpo-diretivo';

/**
 * Member Dialog specifically for Corpo Diretivo
 */
function MemberEditDialog({
  open,
  onClose,
  member,
  color,
  onSave,
  onOpenLibrary,
}: {
  open: boolean;
  onClose: () => void;
  member: OrganMember | null;
  color: string;
  onSave: (updated: OrganMember) => void;
  onOpenLibrary: () => void;
}) {
  const [localMember, setLocalMember] = useState<OrganMember>({ name: '', role: '', photoUrl: '', bio: '' });

  useEffect(() => {
    if (member) {
      setLocalMember(member);
    } else {
      setLocalMember({ name: '', role: '', photoUrl: '', bio: '' });
    }
  }, [member, open]);

  const currentInitials = localMember.name
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="sm" 
      fullWidth
      PaperProps={{
        sx: { borderRadius: 4, overflow: 'hidden' }
      }}
    >
      <DialogTitle sx={{ p: 3, pb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          {member ? 'Editar Membro Executivo' : 'Novo Membro Executivo'}
        </Typography>
        <IconButton onClick={onClose} size="small">
          <X size={20} />
        </IconButton>
      </DialogTitle>
      
      <DialogContent sx={{ p: 3, pt: 1 }}>
        <Stack spacing={3}>
          <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
            <Box sx={{ position: 'relative' }}>
              <Avatar
                src={localMember.photoUrl}
                sx={{
                  width: 100,
                  height: 100,
                  bgcolor: color + '15',
                  color: color,
                  fontSize: 32,
                  fontWeight: 900,
                  border: `2px solid ${alpha(color, 0.1)}`
                }}
              >
                {currentInitials}
              </Avatar>
            </Box>
            <Stack spacing={1} sx={{ flex: 1 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>FOTO DO PERFIL / BG</Typography>
              <Button 
                size="small" 
                variant="outlined" 
                onClick={onOpenLibrary}
                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, alignSelf: 'flex-start' }}
              >
                Biblioteca
              </Button>
            </Stack>
          </Box>

          <TextField
            fullWidth
            label="Nome Completo"
            value={localMember.name}
            onChange={e => setLocalMember(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Ex: Dr. Mário Mota Lemos"
            InputProps={{ sx: { borderRadius: 2 } }}
          />

          <TextField
            fullWidth
            label="Cargo Executivo"
            value={localMember.role}
            onChange={e => setLocalMember(prev => ({ ...prev, role: e.target.value }))}
            placeholder="Ex: Presidente da Comissão Executiva (CEO)"
            InputProps={{ sx: { borderRadius: 2 } }}
          />

          <TextField
            fullWidth
            label="URL Foto (opcional)"
            value={localMember.photoUrl}
            onChange={e => setLocalMember(prev => ({ ...prev, photoUrl: e.target.value }))}
            placeholder="https://..."
            InputProps={{ sx: { borderRadius: 2 } }}
          />

          <Box>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'block', mb: 1 }}>
              BIOGRAFIA EXECUTIVA
            </Typography>
            <RichTextEditor
              value={localMember.bio || ''}
              onChange={html => setLocalMember(prev => ({ ...prev, bio: html }))}
              minHeight={200}
            />
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 0.5 }}>
              Use a barra de ferramentas para negrito, itálico, listas e títulos — a formatação é
              apresentada tal e qual no site.
            </Typography>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button 
          variant="contained" 
          onClick={() => onSave(localMember)}
          disabled={!localMember.name}
          sx={{ borderRadius: 2, px: 4, fontWeight: 700 }}
        >
          Guardar Membro
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function MemberCard({
  member,
  color,
  onEdit,
  onDelete,
}: {
  member: OrganMember;
  color: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const initials = member.name
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: 3,
        border: '1px solid #e2e8f0',
        transition: 'all 0.2s',
        '&:hover': {
          borderColor: color,
          boxShadow: `0 4px 20px ${alpha(color, 0.08)}`,
          transform: 'translateY(-2px)'
        },
        position: 'relative'
      }}
    >
      <Stack direction="row" spacing={2} alignItems="center">
        <Avatar
          src={member.photoUrl}
          sx={{
            width: 56,
            height: 56,
            bgcolor: color + '12',
            color: color,
            fontWeight: 800,
            fontSize: '1.2rem',
            border: `1px solid ${alpha(color, 0.05)}`
          }}
        >
          {initials}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, color: '#1e293b', fontSize: '0.95rem' }}>
            {member.name || '(sem nome)'}
          </Typography>
          <Typography variant="caption" noWrap sx={{ color: '#64748b', display: 'block', fontWeight: 500 }}>
            {member.role || '(sem cargo)'}
          </Typography>
        </Box>
        <Stack direction="row">
          <Tooltip title="Editar">
            <IconButton size="small" onClick={onEdit} sx={{ color: '#64748b', '&:hover': { color: color, bgcolor: color + '10' } }}>
              <Edit2 size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Eliminar">
            <IconButton size="small" onClick={onDelete} sx={{ color: '#ef4444', '&:hover': { bgcolor: '#fef2f2' } }}>
              <Trash2 size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
    </Paper>
  );
}

export default function CorpoDiretivoEditor() {
  const [data, setData] = useState<OrganMembersData>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  const [editingMemberIdx, setEditingMemberIdx] = useState<number | null | 'NEW'>(null);
  const [imageLibraryTarget, setImageLibraryTarget] = useState(false);
  const [teamPickerOpen, setTeamPickerOpen] = useState(false);
  const [posDialogOpen, setPosDialogOpen] = useState(false);
  const [pendingUrl, setPendingUrl] = useState('');

  const handleExport = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `corpo-diretivo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed: OrganMembersData = JSON.parse(ev.target?.result as string);
        if (!Array.isArray(parsed.organs)) throw new Error('Formato inválido');
        setData(parsed);
        showMsg('success', 'Dados importados. Clique em "Gravar Alterações" para guardar.');
      } catch {
        showMsg('error', 'Ficheiro JSON inválido ou formato não reconhecido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/organ-members`)
      .then(r => (r.ok ? r.json() : Promise.reject(r)))
      .then((d: OrganMembersData) => setData(d))
      .catch(() => setData(DEFAULTS))
      .finally(() => setLoading(false));
  }, []);

  const showMsg = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      const res = await fetch(`${API_BASE}/organ-members`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      const updated: OrganMembersData = await res.json();
      setData(updated);
      showMsg('success', 'Corpo Directivo guardado com sucesso.');
    } catch {
      showMsg('error', 'Erro ao guardar os dados do Corpo Directivo.');
    } finally {
      setSaving(false);
    }
  };

  // Saves the whole document but is triggered from the team-photo section and
  // verifies the server echoed the photo back (surfaces an out-of-date backend).
  const handleSavePhoto = async (url: string, position: string) => {
    try {
      setSavingPhoto(true);
      const newData: OrganMembersData = {
        ...data,
        organs: data.organs.map(o =>
          o.id === EXECUTIVE_ORGAN_ID ? { ...o, teamPhotoUrl: url, teamPhotoPosition: position } : o
        ),
      };
      setData(newData);
      const res = await fetch(`${API_BASE}/organ-members`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newData),
      });
      if (!res.ok) throw new Error();
      const updated: OrganMembersData = await res.json();
      setData(updated);
      const savedUrl = (updated.organs?.find(o => o.id === EXECUTIVE_ORGAN_ID)?.teamPhotoUrl || '').trim();
      if (url && savedUrl !== url.trim()) {
        showMsg('error', 'Guardado, mas o servidor não devolveu a foto. O backend (API) precisa de ser actualizado/redeployado com o campo "teamPhotoUrl".');
      } else {
        showMsg('success', url ? 'Foto de equipa guardada com sucesso.' : 'Foto removida com sucesso.');
      }
    } catch {
      showMsg('error', 'Erro ao guardar a foto.');
    } finally {
      setSavingPhoto(false);
    }
  };

  const ensureExecutiveOrgan = (currentData: OrganMembersData): { executive: Organ; updatedData: OrganMembersData } => {
    const existing = currentData.organs.find(o => o.id === EXECUTIVE_ORGAN_ID);
    if (existing) return { executive: existing, updatedData: currentData };

    const newExecutive: Organ = {
      id: EXECUTIVE_ORGAN_ID,
      title: 'Corpo Directivo',
      description: 'O Corpo Directivo é responsável por tomar as decisões estratégicas da Sociedade.',
      color: '#164993',
      transparencyTitle: 'Transparência e Ética',
      transparencyText: 'O modelo de governação da ENSA assenta numa separação clara de poderes e num rigoroso sistema de fiscalização interna e externa. Somos uma sociedade aberta com compromissos públicos perante a BODIVA e o mercado de capitais de Angola.',
      stat1Value: '1978',
      stat1Label: 'História e Legado',
      stat2Value: '100%',
      stat2Label: 'Foco em Compliance',
      card1Title: 'Relatório de Sustentabilidade',
      card1Text: 'Acesse os nossos compromissos ESG.',
      card2Title: 'Canal de Ética',
      card2Text: 'Denúncias e conduta ética corporativa.',
      members: [
        { name: 'Dr. Mário Mota Lemos', role: 'Presidente da Comissão Executiva (CEO)', photoUrl: '', bio: '' },
        { name: 'Dr.ª Matilde Guebe', role: 'Administradora Executiva', photoUrl: '', bio: '' },
        { name: 'Dr.ª Amália Quintão Barbosa', role: 'Administradora Executiva', photoUrl: '', bio: '' },
        { name: 'Dr. Ildo do Nascimento', role: 'Administrador Executivo', photoUrl: '', bio: '' },
        { name: 'Dr. Silvano Pinto Adriano', role: 'Administrador Executivo', photoUrl: '', bio: '' }
      ]
    };
    const clonedData = { ...currentData, organs: [...currentData.organs, newExecutive] };
    return { executive: newExecutive, updatedData: clonedData };
  };

  const { executive, updatedData } = ensureExecutiveOrgan(data);
  // Optional: keep local state consistently synced if it wasn't there
  useEffect(() => {
    if (!data.organs.find(o => o.id === EXECUTIVE_ORGAN_ID) && !loading) {
      setData(updatedData);
    }
  }, [data, loading, updatedData]);

  const updateExecutiveOrgan = (changes: Partial<Organ>) => {
    setData(prev => ({
      ...prev,
      organs: prev.organs.map(o => o.id === EXECUTIVE_ORGAN_ID ? { ...o, ...changes } : o),
    }));
  };

  const handleMemberSave = (updated: OrganMember) => {
    setData(prev => {
      return {
        ...prev,
        organs: prev.organs.map(o => {
          if (o.id !== EXECUTIVE_ORGAN_ID) return o;
          
          let newMembers = [...o.members];
          if (editingMemberIdx === 'NEW') {
            newMembers.push(updated);
          } else if (typeof editingMemberIdx === 'number') {
            newMembers[editingMemberIdx] = updated;
          }
          return { ...o, members: newMembers };
        })
      };
    });
    setEditingMemberIdx(null);
  };

  const deleteMember = (memberIdx: number) => {
    if (!confirm('Tem a certeza que deseja remover este executivo?')) return;
    setData(prev => ({
      ...prev,
      organs: prev.organs.map(o =>
        o.id === EXECUTIVE_ORGAN_ID ? { ...o, members: o.members.filter((_, j) => j !== memberIdx) } : o
      ),
    }));
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 20, gap: 2 }}>
        <CircularProgress size={40} thickness={4} />
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>A carregar Corpo Directivo...</Typography>
      </Box>
    );
  }

  const currentEditedMemberData = typeof editingMemberIdx === 'number'
    ? executive.members[editingMemberIdx]
    : null;

  return (
    <Box sx={{ pb: 10, maxWidth: '1200px', mx: 'auto' }}>
      <PageUrlBanner urls={{ path: '/corpo-diretivo', label: 'Governança — Corpo Directivo' }} />

      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} sx={{ mb: 4, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 900, color: '#1e293b' }}>
            Editor do Corpo Directivo
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
            Faça a gestão exclusiva do Corpo Directivo e seus membros.
          </Typography>
        </Box>
        <Stack direction="row" spacing={2} sx={{ width: { xs: '100%', md: 'auto' } }}>
          <Button
            component="label"
            variant="outlined"
            startIcon={<Upload size={16} />}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none', px: 3 }}
          >
            Importar
            <input type="file" accept="application/json" hidden onChange={handleImport} />
          </Button>
          <Button
            variant="outlined"
            startIcon={<Download size={16} />}
            onClick={handleExport}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none', px: 3 }}
          >
            Exportar
          </Button>
          <Button
            variant="contained"
            disableElevation
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save size={16} />}
            onClick={handleSaveAll}
            disabled={saving}
            sx={{ borderRadius: 3, fontWeight: 700, textTransform: 'none', px: 4 }}
          >
            {saving ? 'A guardar…' : 'Gravar Alterações'}
          </Button>
        </Stack>
      </Stack>

      {msg && (
        <Alert severity={msg.type} onClose={() => setMsg(null)} sx={{ mb: 3, borderRadius: 3, fontWeight: 600 }}>
          {msg.text}
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          borderRadius: 4,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          mb: 3,
          bgcolor: 'white',
          boxShadow: '0 10px 40px -10px rgba(0,0,0,0.05)'
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 3,
            py: 2.5,
            bgcolor: alpha(executive.color, 0.02),
            borderLeft: `5px solid ${executive.color}`,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              width: 32,
              height: 32,
              borderRadius: 1.5,
              bgcolor: executive.color + '15',
              color: executive.color
            }}>
              <Briefcase size={18} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', fontSize: '1.05rem', lineHeight: 1.2 }}>
                Informações da Comissão
              </Typography>
            </Box>
          </Stack>
          <Chip
            label={`ID: ${executive.id}`}
            size="small"
            sx={{ bgcolor: '#f1f5f9', color: '#64748b', fontWeight: 700, fontSize: 11 }}
          />
        </Box>

        <Box sx={{ p: 3 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                label="Título Principal"
                value={executive.title}
                onChange={e => updateExecutiveOrgan({ title: e.target.value })}
                fullWidth
                InputProps={{ sx: { borderRadius: 2 } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Cor (Herança)"
                value={executive.color}
                onChange={e => updateExecutiveOrgan({ color: e.target.value })}
                fullWidth
                InputProps={{
                  sx: { borderRadius: 2 },
                  startAdornment: (
                    <Box sx={{ width: 18, height: 18, borderRadius: '4px', bgcolor: executive.color, mr: 1, border: '1px solid rgba(0,0,0,0.05)' }} />
                  ),
                }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                label="Descrição Executiva"
                value={executive.description}
                onChange={e => updateExecutiveOrgan({ description: e.target.value })}
                fullWidth
                multiline
                minRows={2}
                InputProps={{ sx: { borderRadius: 2 } }}
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Box
                sx={{
                  display: 'flex',
                  gap: 2.5,
                  alignItems: 'center',
                  p: 2,
                  borderRadius: 2,
                  border: '1px dashed #cbd5e1',
                  bgcolor: '#f8fafc',
                }}
              >
                <Box
                  sx={{
                    width: 140,
                    height: 84,
                    borderRadius: 2,
                    overflow: 'hidden',
                    flexShrink: 0,
                    bgcolor: alpha(executive.color, 0.06),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid rgba(0,0,0,0.05)',
                  }}
                >
                  {executive.teamPhotoUrl ? (
                    <Box component="img" src={executive.teamPhotoUrl} sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: executive.teamPhotoPosition || 'center' }} />
                  ) : (
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700 }}>Sem foto</Typography>
                  )}
                </Box>
                <Stack spacing={1} sx={{ flex: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748b', letterSpacing: 0.5 }}>
                    FOTO DE EQUIPA (CARD DESTACADO)
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                    Opcional. Aparece como um card em destaque acima da grelha de membros. Sem foto, o card não é mostrado.
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ pt: 0.5 }} flexWrap="wrap" useFlexGap>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => setTeamPickerOpen(true)}
                      sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                    >
                      Selecionar da Biblioteca
                    </Button>
                    {executive.teamPhotoUrl && (
                      <Button
                        size="small"
                        variant="contained"
                        disableElevation
                        startIcon={<Crop size={14} />}
                        onClick={() => { setPendingUrl(executive.teamPhotoUrl || ''); setPosDialogOpen(true); }}
                        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                      >
                        Ajustar posição
                      </Button>
                    )}
                    {executive.teamPhotoUrl && (
                      <Button
                        size="small"
                        color="error"
                        disabled={savingPhoto}
                        onClick={() => handleSavePhoto('', '')}
                        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                      >
                        Remover
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Box>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mt: 2, mb: 1 }}>Secção Transparência e Ética</Typography>
            </Grid>
            
            <Grid size={{ xs: 12 }}>
              <TextField
                label="Título Transparência"
                value={executive.transparencyTitle || ''}
                onChange={e => updateExecutiveOrgan({ transparencyTitle: e.target.value })}
                fullWidth
                placeholder="Transparência e Ética"
                InputProps={{ sx: { borderRadius: 2 } }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                label="Texto Transparência"
                value={executive.transparencyText || ''}
                onChange={e => updateExecutiveOrgan({ transparencyText: e.target.value })}
                fullWidth
                multiline
                minRows={3}
                placeholder="O modelo de governação da ENSA assenta..."
                InputProps={{ sx: { borderRadius: 2 } }}
              />
            </Grid>

            {/* Statistics */}
            <Grid size={{ xs: 12 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', mt: 1, display: 'block' }}>ESTATÍSTICAS (KPIs)</Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Stack spacing={2}>
                <TextField
                  label="Stat 1: Valor"
                  value={executive.stat1Value || ''}
                  onChange={e => updateExecutiveOrgan({ stat1Value: e.target.value })}
                  fullWidth
                  placeholder="1978"
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
                <TextField
                  label="Stat 1: Etiqueta"
                  value={executive.stat1Label || ''}
                  onChange={e => updateExecutiveOrgan({ stat1Label: e.target.value })}
                  fullWidth
                  placeholder="História e Legado"
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Stack spacing={2}>
                <TextField
                  label="Stat 2: Valor"
                  value={executive.stat2Value || ''}
                  onChange={e => updateExecutiveOrgan({ stat2Value: e.target.value })}
                  fullWidth
                  placeholder="100%"
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
                <TextField
                  label="Stat 2: Etiqueta"
                  value={executive.stat2Label || ''}
                  onChange={e => updateExecutiveOrgan({ stat2Label: e.target.value })}
                  fullWidth
                  placeholder="Foco em Compliance"
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
              </Stack>
            </Grid>

            {/* Link Cards */}
            <Grid size={{ xs: 12 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', mt: 1, display: 'block' }}>CARDS DE LINK / APOIO</Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Stack spacing={2}>
                <TextField
                  label="Card 1: Título"
                  value={executive.card1Title || ''}
                  onChange={e => updateExecutiveOrgan({ card1Title: e.target.value })}
                  fullWidth
                  placeholder="Relatório de Sustentabilidade"
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
                <TextField
                  label="Card 1: Texto"
                  value={executive.card1Text || ''}
                  onChange={e => updateExecutiveOrgan({ card1Text: e.target.value })}
                  fullWidth
                  placeholder="Acesse os nossos compromissos ESG."
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Stack spacing={2}>
                <TextField
                  label="Card 2: Título"
                  value={executive.card2Title || ''}
                  onChange={e => updateExecutiveOrgan({ card2Title: e.target.value })}
                  fullWidth
                  placeholder="Canal de Ética"
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
                <TextField
                  label="Card 2: Texto"
                  value={executive.card2Text || ''}
                  onChange={e => updateExecutiveOrgan({ card2Text: e.target.value })}
                  fullWidth
                  placeholder="Denúncias e conduta ética corporativa."
                  InputProps={{ sx: { borderRadius: 2 } }}
                />
              </Stack>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          borderRadius: 4,
          border: '1px solid #e2e8f0',
          p: 3,
          bgcolor: '#fff'
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
            Directores ({executive.members.length})
          </Typography>
          <Button
            size="small"
            variant="contained"
            disableElevation
            startIcon={<UserPlus size={16} />}
            onClick={() => setEditingMemberIdx('NEW')}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, bgcolor: executive.color, '&:hover': { bgcolor: executive.color, opacity: 0.9 }, px: 3, py: 1 }}
          >
            Adicionar Membro
          </Button>
        </Stack>

        {executive.members.length === 0 ? (
          <Box sx={{ py: 8, textAlign: 'center', border: '1px dashed #e2e8f0', borderRadius: 4, bgcolor: '#f8fafc' }}>
            <Typography variant="body2" color="text.secondary">Nenhum membro configurado no Corpo Directivo.</Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {executive.members.map((member, memberIdx) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={memberIdx}>
                <MemberCard
                  member={member}
                  color={executive.color}
                  onEdit={() => setEditingMemberIdx(memberIdx)}
                  onDelete={() => deleteMember(memberIdx)}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>

      {/* Member Editor Popup */}
      <MemberEditDialog
        open={editingMemberIdx !== null}
        onClose={() => setEditingMemberIdx(null)}
        member={currentEditedMemberData}
        color={executive.color}
        onSave={handleMemberSave}
        onOpenLibrary={() => setImageLibraryTarget(true)}
      />

      <SharedFilePicker
        open={imageLibraryTarget}
        onClose={() => setImageLibraryTarget(false)}
        onSelect={(f) => {
          setImageLibraryTarget(false);
        }}
        title="Biblioteca de Imagens"
      />

      <SharedFilePicker
        open={teamPickerOpen}
        onClose={() => setTeamPickerOpen(false)}
        onSelect={(f) => {
          setTeamPickerOpen(false);
          setPendingUrl(f.url);
          setPosDialogOpen(true);
        }}
        title="Biblioteca de Imagens"
      />

      <ImagePositionDialog
        open={posDialogOpen}
        src={pendingUrl}
        initialPosition={pendingUrl === executive.teamPhotoUrl ? executive.teamPhotoPosition : '50% 50%'}
        saving={savingPhoto}
        onClose={() => setPosDialogOpen(false)}
        onSave={async position => {
          await handleSavePhoto(pendingUrl, position);
          setPosDialogOpen(false);
        }}
      />
    </Box>
  );
}
