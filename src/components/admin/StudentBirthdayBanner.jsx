/* eslint-disable react/prop-types */
import { useState, useMemo } from 'react';
import { Box, Paper, Typography, Button, Chip } from '@mui/material';
import CakeIcon from '@mui/icons-material/Cake';
import CelebrationIcon from '@mui/icons-material/Celebration';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocalPizzaIcon from '@mui/icons-material/LocalPizza';
import {
  getBirthdayBreakdown,
  loadBirthdayTracker,
  saveBirthdayTracker,
  buildBirthdayWhatsAppUrl
} from '../../utils/studentBirthdayUtils';

const StudentBirthdayBanner = ({ studentLists = [], showUpcomingIfEmpty = false }) => {
  const [tracker, setTracker] = useState(() => loadBirthdayTracker());

  const { todayBirthdays, upcomingBirthdays } = useMemo(
    () => getBirthdayBreakdown(studentLists, 7),
    [studentLists]
  );

  const todayStamp = new Date().toISOString().split('T')[0];

  const updateTracker = (studentId, patch) => {
    setTracker((prev) => {
      const next = {
        ...prev,
        [studentId]: {
          ...(prev[studentId] || {}),
          ...patch,
          date: todayStamp
        }
      };
      saveBirthdayTracker(next);
      return next;
    });
  };

  const handleWish = (stu) => {
    const url = buildBirthdayWhatsAppUrl(stu);
    window.open(url, '_blank', 'noopener,noreferrer');
    updateTracker(stu.id, { wished: true });
  };

  const toggleParty = (stu) => {
    const current = tracker[stu.id]?.partyTaken === true;
    updateTracker(stu.id, { partyTaken: !current });
  };

  if (todayBirthdays.length === 0 && (!showUpcomingIfEmpty || upcomingBirthdays.length === 0)) {
    return null;
  }

  return (
    <Paper
      elevation={0}
      sx={{
        mb: 2.5,
        p: { xs: 2, sm: 2.4 },
        borderRadius: '18px',
        border: todayBirthdays.length > 0 ? '2px solid #F43F5E' : '1.5px solid #FDE68A',
        background:
          todayBirthdays.length > 0
            ? 'linear-gradient(135deg, #FFF1F2 0%, #FFFBEB 55%, #FFFFFF 100%)'
            : 'linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 100%)',
        boxShadow:
          todayBirthdays.length > 0
            ? '0 10px 28px -8px rgba(244, 63, 94, 0.22)'
            : '0 4px 14px -4px rgba(217, 119, 6, 0.12)'
      }}
    >
      {todayBirthdays.length > 0 && (
        <>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1.6}>
            <Box display="flex" alignItems="center" gap={1.2}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #F43F5E, #EC4899)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 6px 14px rgba(244, 63, 94, 0.3)'
                }}
              >
                <CakeIcon />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={900} color="#881337" sx={{ lineHeight: 1.2 }}>
                  🎂 Today&rsquo;s Student Birthday{todayBirthdays.length > 1 ? 's' : ''} ({todayBirthdays.length}) — Party Time Ramesh Sir!
                </Typography>
                <Typography variant="caption" color="#9F1239" fontWeight={600}>
                  स्टूडेंट को जन्मदिन की बधाई (WhatsApp Wish) भेजें और आज की पार्टी कन्फर्म करें 🥳
                </Typography>
              </Box>
            </Box>
            <Chip
              size="small"
              icon={<CelebrationIcon sx={{ fontSize: 15, color: '#B45309 !important' }} />}
              label="Birthday & Party Alert"
              sx={{ fontWeight: 800, bgcolor: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D' }}
            />
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: todayBirthdays.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr' },
              gap: 1.5
            }}
          >
            {todayBirthdays.map((stu) => {
              const status = tracker[stu.id] || {};
              const wished = Boolean(status.wished && status.date === todayStamp);
              const partyTaken = Boolean(status.partyTaken && status.date === todayStamp);

              return (
                <Paper
                  key={stu.id}
                  elevation={0}
                  sx={{
                    p: 1.6,
                    borderRadius: '14px',
                    border: '1.5px solid #FECDD3',
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1.4}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: '12px',
                        border: '2px solid #FB7185',
                        bgcolor: '#FFF1F2',
                        color: '#E11D48',
                        fontWeight: 900,
                        fontSize: '1.1rem',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      {stu.photo ? (
                        <img
                          src={stu.photo}
                          alt={stu.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        (stu.name || 'S').charAt(0).toUpperCase()
                      )}
                    </Box>
                    <Box>
                      <Box display="flex" alignItems="center" gap={0.8} flexWrap="wrap">
                        <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                          {stu.name}
                        </Typography>
                        {stu.rollNumber && (
                          <Chip
                            size="small"
                            label={stu.rollNumber}
                            sx={{ height: 19, fontSize: '0.68rem', fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8' }}
                          />
                        )}
                        {stu.age && (
                          <Chip
                            size="small"
                            label={`Turns ${stu.age}`}
                            sx={{ height: 19, fontSize: '0.68rem', fontWeight: 800, bgcolor: '#FCE7F3', color: '#BE185D' }}
                          />
                        )}
                      </Box>
                      <Typography variant="caption" color="#64748B" fontWeight={600}>
                        {stu.course || 'NIICT Student'}
                        {stu.phone ? ` • +91 ${stu.phone}` : ''}
                      </Typography>
                    </Box>
                  </Box>

                  <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                    <Button
                      size="small"
                      variant={wished ? 'outlined' : 'contained'}
                      startIcon={wished ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : <WhatsAppIcon sx={{ fontSize: 16 }} />}
                      onClick={() => handleWish(stu)}
                      sx={{
                        textTransform: 'none',
                        fontWeight: 800,
                        borderRadius: '10px',
                        ...(wished
                          ? { borderColor: '#10B981', color: '#047857', bgcolor: '#ECFDF5' }
                          : { bgcolor: '#16A34A', color: '#fff', '&:hover': { bgcolor: '#15803D' } })
                      }}
                    >
                      {wished ? 'Wished ✓ (Again)' : 'Wish Birthday'}
                    </Button>

                    <Chip
                      clickable
                      onClick={() => toggleParty(stu)}
                      icon={
                        partyTaken ? (
                          <CelebrationIcon sx={{ fontSize: 16, color: '#fff !important' }} />
                        ) : (
                          <LocalPizzaIcon sx={{ fontSize: 16, color: '#B45309 !important' }} />
                        )
                      }
                      label={partyTaken ? 'Party Done 🎉' : 'Party Pending 🍕'}
                      sx={{
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        borderRadius: '10px',
                        height: 31,
                        bgcolor: partyTaken ? '#7C3AED' : '#FEF3C7',
                        color: partyTaken ? '#FFFFFF' : '#92400E',
                        border: partyTaken ? '1px solid #6D28D9' : '1px solid #FCD34D',
                        '&:hover': { opacity: 0.92 }
                      }}
                    />
                  </Box>
                </Paper>
              );
            })}
          </Box>
        </>
      )}

      {upcomingBirthdays.length > 0 && (
        <Box
          mt={todayBirthdays.length > 0 ? 1.5 : 0}
          pt={todayBirthdays.length > 0 ? 1.2 : 0}
          sx={{
            borderTop: todayBirthdays.length > 0 ? '1px dashed #FECDD3' : 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap'
          }}
        >
          <Typography variant="caption" fontWeight={800} color="#92400E" display="flex" alignItems="center" gap={0.5}>
            <CakeIcon sx={{ fontSize: 15, color: '#D97706' }} />
            Upcoming Birthdays (Next 7 Days):
          </Typography>
          {upcomingBirthdays.slice(0, 6).map((u) => (
            <Chip
              key={u.id}
              size="small"
              label={`${u.name} • ${u.daysUntil === 1 ? 'Tomorrow' : u.labelDate}`}
              sx={{
                fontWeight: 700,
                fontSize: '0.72rem',
                bgcolor: '#FFFFFF',
                color: '#92400E',
                border: '1px solid #FDE68A'
              }}
            />
          ))}
        </Box>
      )}
    </Paper>
  );
};

export default StudentBirthdayBanner;
